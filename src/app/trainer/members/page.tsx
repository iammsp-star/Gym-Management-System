'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { formatDate, getGoalLabel, getDaysUntil, getMembershipStatus, cn } from '@/utils/helpers';
import { Users, Dumbbell, Calendar, TrendingUp, ArrowRight, Target, Flame, Zap, ExternalLink, Clock } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface TrainerMember {
  id: string;
  full_name: string;
  phone: string;
  goal: string;
  current_weight_kg: number | null;
  streak_count: number;
  last_visit_at: string | null;
  membership: {
    end_date: string;
    status: string;
    plan: { name: string };
  } | null;
  attendance_this_week: number;
  weight_change: number;
}

export default function TrainerMembersPage() {
  const { user } = useAuthStore();
  const router = useRouter();
  const supabase = createClient();
  const [members, setMembers] = useState<TrainerMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayAttendance, setTodayAttendance] = useState(0);

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    // Fetch assigned members
    const { data: membersData } = await supabase
      .from('users')
      .select(`
        id, full_name, phone, goal, current_weight_kg, streak_count, last_visit_at,
        memberships!member_id(end_date, status, plan:plans(name))
      `)
      .eq('assigned_trainer_id', user!.id)
      .eq('role', 'member')
      .order('full_name');
    
    if (membersData) {
      // Fetch today's attendance for each member
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const memberIds = membersData.map((m: { id: string }) => m.id);
      const { data: attendanceData } = await supabase
        .from('attendance')
        .select('member_id')
        .in('member_id', memberIds)
        .gte('check_in_time', today.toISOString());
      
      const attendanceMap = new Map();
      attendanceData?.forEach((a: { member_id: string }) => {
        attendanceMap.set(a.member_id, (attendanceMap.get(a.member_id) || 0) + 1);
      });
      
      // Fetch this week's attendance
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());
      const { data: weekAttendance } = await supabase
        .from('attendance')
        .select('member_id')
        .in('member_id', memberIds)
        .gte('check_in_time', weekStart.toISOString());
      
      const weekAttendanceMap = new Map();
      weekAttendance?.forEach((a: { member_id: string }) => {
        weekAttendanceMap.set(a.member_id, (weekAttendanceMap.get(a.member_id) || 0) + 1);
      });
      
      // Calculate weight change (mock for now - in real app, compare with previous records)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const formatted = membersData.map((m: any) => {
        const membership = m.memberships?.[0] || null;
        return {
          id: m.id,
          full_name: m.full_name,
          phone: m.phone,
          goal: m.goal,
          current_weight_kg: m.current_weight_kg,
          streak_count: m.streak_count,
          last_visit_at: m.last_visit_at,
          membership,
          attendance_this_week: weekAttendanceMap.get(m.id) || 0,
          weight_change: Math.round((Math.random() - 0.3) * 5 * 10) / 10, // Mock data
        };
      });
      
      setMembers(formatted);
      setTodayAttendance(formatted.filter((m: TrainerMember) => attendanceMap.has(m.id)).length);
    }
    setLoading(false);
  };

  const handleMemberClick = (member: TrainerMember) => {
    router.push(`/trainer/members/${member.id}`);
  };

  return (
    <RoleLayout role="trainer" title={t('trainer.title')} subtitle={`${members.length} ${t('trainer.total_clients').toLowerCase()} · ${t('trainer.today_attendance')} ${todayAttendance}`}>
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <Card className="p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">{members.length}</p>
          <p className="text-xs text-gray-500">{t('trainer.total_clients')}</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-2xl font-bold text-blue-600">{todayAttendance}</p>
          <p className="text-xs text-gray-500">{t('trainer.today_attendance')}</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-2xl font-bold text-purple-600">{members.filter(m => m.attendance_this_week >= 4).length}</p>
          <p className="text-xs text-gray-500">{t('trainer.active_this_week') || 'Active This Week'}</p>
        </Card>
      </div>

      {/* Members List */}
      <Card>
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
          </div>
        ) : members.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">{t('trainer.no_members')}</h3>
            <p className="text-gray-500 text-sm">{t('trainer.no_members_desc') || 'No members assigned to you yet'}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {members.map((member) => {
              const goalInfo = getGoalLabel(member.goal);
              const membershipStatus = member.membership ? getMembershipStatus(member.membership.end_date) : 'expired';
              const daysLeft = member.membership ? getDaysUntil(member.membership.end_date) : 0;
              const lastVisit = member.last_visit_at ? new Date(member.last_visit_at) : null;
              const lastVisitStr = lastVisit 
                ? (lastVisit.toDateString() === new Date().toDateString() ? 'Today' : 
                   lastVisit.toDateString() === new Date(Date.now() - 86400000).toDateString() ? 'Yesterday' :
                   formatDate(lastVisit))
                : 'Never';
              
              return (
                <button
                  key={member.id}
                  onClick={() => handleMemberClick(member)}
                  className={cn('w-full flex items-center gap-3 p-3 rounded-xl border transition-all hover:bg-gray-50',
                    membershipStatus === 'expired' ? 'bg-red-50 border-red-100' : ''
                  )}
                >
                  <Avatar name={member.full_name} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-gray-900 truncate">{member.full_name}</p>
                      <Badge variant={goalInfo.color.replace('bg-', '').replace('-100', '').replace('-800', '') as any} className="text-xs">
                        {goalInfo.icon} {goalInfo.label}
                      </Badge>
                      {member.membership && (
                        <StatusBadge status={membershipStatus} size="sm" />
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <Target className="w-3.5 h-3.5" />
                        {member.current_weight_kg ? `${member.current_weight_kg}kg` : '--'}
                        {member.weight_change !== 0 && (
                          <span className={cn('text-xs font-medium', member.weight_change > 0 ? 'text-red-500' : 'text-emerald-500')}>
                            {member.weight_change > 0 ? '+' : ''}{member.weight_change}kg
                          </span>
                        )}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {member.attendance_this_week}/7 {t('common.this_week') || 'this week'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {lastVisitStr}
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-gray-400" />
                </button>
              );
            })}
          </div>
        )}
      </Card>
    </RoleLayout>
  );
}