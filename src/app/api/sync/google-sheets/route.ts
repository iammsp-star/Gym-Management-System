import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';

interface SyncRequest {
  gymId: string;
  sheetId: string;
  action: 'sync' | 'export' | 'import';
  data?: Record<string, unknown>[];
}

export async function POST(request: NextRequest) {
  try {
    const body: SyncRequest = await request.json();
    const { gymId, sheetId, action, data } = body;

    if (!gymId || !sheetId) {
      return NextResponse.json(
        { error: 'gymId and sheetId are required' },
        { status: 400 }
      );
    }

    const supabase = await createServerClient();

    if (action === 'sync' && data) {
      // Process sync from Google Sheet data
      const added: string[] = [];
      const updated: string[] = [];
      const removed: string[] = [];

      for (const row of data) {
        const memberId = row.member_id as string;
        const fullName = row.full_name as string;
        const phone = row.phone as string;
        const planName = row.plan_name as string;
        const startDate = row.start_date as string;
        const endDate = row.end_date as string;
        const amountPaid = row.amount_paid as number;
        const pendingAmount = row.pending_amount as number;
        const paymentMode = row.payment_mode as string;
        const status = row.status as string;

        if (status === 'removed' || status === 'inactive') {
          // Soft-delete: mark membership as inactive
          const { data: existing } = await supabase
            .from('memberships')
            .select('id')
            .eq('gym_id', gymId)
            .eq('member_id', memberId)
            .single();

          if (existing) {
            await supabase
              .from('memberships')
              .update({ status: 'expired' })
              .eq('id', existing.id);
            removed.push(fullName || phone);
          }
          continue;
        }

        // Check if member exists
        const { data: existingUser } = await supabase
          .from('users')
          .select('id')
          .eq('gym_id', gymId)
          .eq('phone', phone)
          .single();

        if (!existingUser) {
          // Add new member
          const { data: newUser } = await supabase
            .from('users')
            .insert({
              gym_id: gymId,
              full_name: fullName,
              phone,
              role: 'member',
            })
            .select()
            .single();

          if (newUser) {
            // Find or create plan
            let planId: string | null = null;
            if (planName) {
              const { data: plan } = await supabase
                .from('plans')
                .select('id')
                .eq('gym_id', gymId)
                .eq('name', planName)
                .single();
              planId = plan?.id || null;
            }

            if (planId && startDate && endDate) {
              await supabase.from('memberships').insert({
                gym_id: gymId,
                member_id: newUser.id,
                plan_id: planId,
                start_date: startDate,
                end_date: endDate,
                amount_paid: amountPaid || 0,
                pending_amount: pendingAmount || 0,
                payment_mode: paymentMode || 'Cash',
                status: 'active',
              });
            }
            added.push(fullName || phone);
          }
        } else {
          // Update existing member
          await supabase
            .from('users')
            .update({ full_name: fullName })
            .eq('id', existingUser.id);

          // Update membership if exists
          if (planName || endDate || amountPaid !== undefined || pendingAmount !== undefined) {
            const { data: membership } = await supabase
              .from('memberships')
              .select('id')
              .eq('gym_id', gymId)
              .eq('member_id', existingUser.id)
              .single();

            if (membership) {
              const updateData: Record<string, unknown> = {};
              if (endDate) updateData.end_date = endDate;
              if (amountPaid !== undefined) updateData.amount_paid = amountPaid;
              if (pendingAmount !== undefined) updateData.pending_amount = pendingAmount;
              if (paymentMode) updateData.payment_mode = paymentMode;

              await supabase
                .from('memberships')
                .update(updateData)
                .eq('id', membership.id);
            }
          }
          updated.push(fullName || phone);
        }
      }

      // Update last sync time
      await supabase
        .from('gyms')
        .update({ last_sheet_sync_at: new Date().toISOString() })
        .eq('id', gymId);

      return NextResponse.json({
        success: true,
        summary: {
          added: added.length,
          updated: updated.length,
          removed: removed.length,
        },
        details: { added, updated, removed },
      });
    }

    if (action === 'export') {
      // Export current members to sheet format
      const { data: members } = await supabase
        .from('users')
        .select('id, full_name, phone')
        .eq('gym_id', gymId)
        .eq('role', 'member');

      const { data: memberships } = await supabase
        .from('memberships')
        .select('member_id, plan_id, start_date, end_date, amount_paid, pending_amount, payment_mode, status, plan:plans(name)')
        .eq('gym_id', gymId);

      const membershipMap = new Map(
        (memberships || []).map((m: Record<string, unknown>) => [m.member_id, m])
      );

      const sheetData = (members || []).map((member: Record<string, unknown>) => {
        const membership = membershipMap.get(member.id) as Record<string, unknown> | undefined;
        return {
          member_id: member.id,
          full_name: member.full_name,
          phone: member.phone,
          plan_name: (membership?.plan as Record<string, unknown>)?.name || '',
          start_date: membership?.start_date || '',
          end_date: membership?.end_date || '',
          amount_paid: membership?.amount_paid || 0,
          pending_amount: membership?.pending_amount || 0,
          payment_mode: membership?.payment_mode || 'Cash',
          status: membership?.status || 'active',
        };
      });

      return NextResponse.json({
        success: true,
        data: sheetData,
      });
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Google Sheets sync error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const gymId = searchParams.get('gymId');

  if (!gymId) {
    return NextResponse.json({ error: 'gymId is required' }, { status: 400 });
  }

  const supabase = await createServerClient();

  const { data: gym } = await supabase
    .from('gyms')
    .select('*')
    .eq('id', gymId)
    .single();

  return NextResponse.json({
    syncEnabled: gym?.google_sheet_sync_enabled || false,
    sheetId: gym?.google_sheet_id || null,
    lastSyncAt: gym?.last_sheet_sync_at || null,
  });
}
