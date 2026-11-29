'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { getGoalLabel } from '@/utils/helpers';
import { ArrowLeft, Utensils, ClipboardList } from 'lucide-react';

interface MemberDetail {
  id: string;
  full_name: string;
  phone: string;
  goal: string;
  current_weight_kg: number | null;
  streak_count: number;
}

export default function TrainerMemberDetailPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();
  const [member, setMember] = useState<MemberDetail | null>(null);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from('users')
        .select('id, full_name, phone, goal, current_weight_kg, streak_count')
        .eq('id', params.id as string)
        .single();
      if (data) setMember(data);
    };
    if (params.id) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const goalInfo = getGoalLabel(member?.goal || 'fitness');

  return (
    <RoleLayout role="trainer" title={member?.full_name || 'Member'}>
      <Button variant="ghost" size="sm" className="mb-4" onClick={() => router.push('/trainer/members')}>
        <ArrowLeft className="w-4 h-4 mr-1" />
        Back to Members
      </Button>
      {member && (
        <Card className="mb-4">
          <div className="flex items-center gap-4 mb-4">
            <Avatar name={member.full_name} size="xl" />
            <div>
              <h2 className="text-xl font-bold text-gray-900">{member.full_name}</h2>
              <p className="text-sm text-gray-500">{member.phone}</p>
              <p className="text-xs text-emerald-700 mt-1">{goalInfo.icon} {goalInfo.label}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="p-3 bg-gray-50 rounded-xl text-center">
              <p className="text-xl font-bold text-gray-900">{member.current_weight_kg ?? '--'} kg</p>
              <p className="text-xs text-gray-500">Current Weight</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-xl text-center">
              <p className="text-xl font-bold text-emerald-600">{member.streak_count}</p>
              <p className="text-xs text-gray-500">Day Streak</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => router.push('/trainer/plans')}>
              <ClipboardList className="w-4 h-4 mr-2" />
              Workout Plan
            </Button>
            <Button variant="primary" onClick={() => router.push('/trainer/diet')}>
              <Utensils className="w-4 h-4 mr-2" />
              Diet Builder
            </Button>
          </div>
        </Card>
      )}
    </RoleLayout>
  );
}

