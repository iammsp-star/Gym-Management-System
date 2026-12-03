'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { cn, formatDate } from '@/utils/helpers';
import { AlertTriangle, Send, Users, CheckCircle } from 'lucide-react';

interface ExpiringMember {
  id: string;
  full_name: string;
  phone: string;
  membership_id: string;
  end_date: string;
  days_left: number;
  status: 'expiring_today' | 'expiring_soon' | 'expired';
}

export default function RenewalsPage() {
  const { user } = useAuthStore();
  const { language } = useLanguage();
  const supabase = createClient();
  const [members, setMembers] = useState<ExpiringMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState<string | null>(null);

  useEffect(() => {
    fetchExpiringMembers();
  }, [user?.id]);

  const fetchExpiringMembers = async () => {
    if (!user?.id) return;
    setLoading(true);

    const { data: memberships } = await supabase
      .from('memberships')
      .select('id, member_id, end_date, status, member:users(full_name, phone)')
      .in('status', ['expiring_soon', 'expired']);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiring = (memberships || []).map((m: Record<string, unknown>) => {
      const endDate = new Date(m.end_date as string);
      endDate.setHours(0, 0, 0, 0);
      const diffTime = endDate.getTime() - today.getTime();
      const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const member = m.member as Record<string, unknown>;

      let status: 'expiring_today' | 'expiring_soon' | 'expired' = 'expiring_soon';
      if (daysLeft < 0) status = 'expired';
      else if (daysLeft === 0) status = 'expiring_today';
      else if (daysLeft <= 7) status = 'expiring_soon';

      return {
        id: m.member_id as string,
        full_name: (member?.full_name as string) || 'Unknown',
        phone: (member?.phone as string) || '',
        membership_id: m.id as string,
        end_date: m.end_date as string,
        days_left: daysLeft,
        status,
      };
    });

    setMembers(expiring);
    setLoading(false);
  };

  const sendReminder = (member: ExpiringMember) => {
    setSending(member.id);
    const gymName = 'Aapka Gym';
    const message = `Hi ${member.full_name}, your membership at ${gymName} expires on ${formatDate(new Date(member.end_date))}. Please renew to continue your workouts!`;
    const whatsappUrl = `https://wa.me/${member.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
    setTimeout(() => setSending(null), 1000);
  };

  const sendAllReminders = () => {
    members.forEach((m, i) => {
      setTimeout(() => sendReminder(m), i * 500);
    });
  };

  const expiringToday = members.filter(m => m.status === 'expiring_today').length;
  const expiringSoon = members.filter(m => m.status === 'expiring_soon').length;
  const expired = members.filter(m => m.status === 'expired').length;

  return (
    <RoleLayout title={t('nav.renewals') || 'Renewals'} subtitle={t('renewal.title') || 'Upcoming Renewals'}>
      {/* Alert Banner */}
      {members.length > 0 && (
        <Card className="mb-4 border-amber-200 bg-amber-50">
          <div className="flex items-center gap-3 p-3">
            <AlertTriangle className="w-6 h-6 text-amber-500 flex-shrink-0" />
            <div className="flex-1">
              <p className="font-medium text-amber-800">
                {expiringToday > 0 && `${expiringToday} member${expiringToday > 1 ? 's' : ''} ki membership aaj khatam ho rahi hai`}
                {expiringSoon > 0 && ` · ${expiringSoon} expiring within 7 days`}
                {expired > 0 && ` · ${expired} expired`}
              </p>
              <p className="text-sm text-amber-600 mt-1">
                Inko reminder bhejo
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Bulk Send Button */}
      {members.length > 0 && (
        <div className="mb-4">
          <Button fullWidth onClick={sendAllReminders}>
            <Send className="w-5 h-5 mr-2" />
            Send Reminder to All ({members.length})
          </Button>
        </div>
      )}

      {/* Members List */}
      {loading ? (
        <div className="text-center py-8 text-gray-500">Loading...</div>
      ) : members.length === 0 ? (
        <Card className="text-center py-8">
          <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
          <p className="text-gray-600">No expiring memberships</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {members.map((member) => (
            <Card key={member.id} className="p-4">
              <div className="flex items-center gap-3">
                <Avatar name={member.full_name} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{member.full_name}</p>
                  <p className="text-sm text-gray-500">{member.phone}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant={member.status === 'expired' ? 'danger' : member.status === 'expiring_today' ? 'warning' : 'info'}>
                      {member.status === 'expired' ? 'Expired' : member.status === 'expiring_today' ? 'Expiring Today' : `${member.days_left} days left`}
                    </Badge>
                    <span className="text-xs text-gray-400">{formatDate(new Date(member.end_date))}</span>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => sendReminder(member)}
                  loading={sending === member.id}
                >
                  <Send className="w-4 h-4 mr-1" />
                  Remind
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </RoleLayout>
  );
}
