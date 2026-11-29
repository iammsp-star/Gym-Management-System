'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Input } from '@/components/ui/Input';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { formatDate, getGoalLabel, getMembershipStatus, getDaysUntil, formatINR, cn } from '@/utils/helpers';
import { Users, Search, Filter, TrendingUp, ArrowDownRight, ArrowUpRight, Download, Calendar, Target, Flame, Zap, CreditCard, MoreHorizontal } from 'lucide-react';

interface Member {
  id: string;
  full_name: string;
  phone: string;
  goal: string;
  current_weight_kg: number | null;
  streak_count: number;
  last_visit_at: string | null;
  assigned_trainer_id: string | null;
  trainer: { full_name: string } | null;
  membership: {
    end_date: string;
    status: string;
    plan: { name: string; price_inr: number };
  } | null;
  attendance_this_month: number;
}

export default function MalikMembersPage() {
  const { user } = useAuthStore();
  const supabase = createClient();
  const [members, setMembers] = useState<Member[]>([]);
  const [filteredMembers, setFilteredMembers] = useState<Member[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'expiring' | 'expired'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    const { data: membersData } = await supabase
      .from('users')
      .select(`
        id, full_name, phone, goal, current_weight_kg, streak_count, last_visit_at, assigned_trainer_id,
        memberships!member_id(end_date, status, plan:plans(name, price_inr)),
        trainer:users!assigned_trainer_id(full_name)
      `)
      .eq('role', 'member')
      .order('created_at', { ascending: false });
    
    if (membersData) {
      // Fetch attendance for this month
      const today = new Date();
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const memberIds = membersData.map((m: { id: string }) => m.id);
      
      const { data: attendanceData } = await supabase
        .from('attendance')
        .select('member_id')
        .in('member_id', memberIds)
        .gte('check_in_time', monthStart.toISOString());
      
      const attendanceMap = new Map();
      attendanceData?.forEach((a: { member_id: string }) => {
        attendanceMap.set(a.member_id, (attendanceMap.get(a.member_id) || 0) + 1);
      });
      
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
          assigned_trainer_id: m.assigned_trainer_id,
          trainer: m.trainer,
          membership,
          attendance_this_month: attendanceMap.get(m.id) || 0,
        };
      });
      
      setMembers(formatted);
      applyFilters(formatted);
    }
    setLoading(false);
  };

  const applyFilters = (list: Member[]) => {
    let filtered = list;
    
    if (filter === 'active') {
      filtered = list.filter(m => m.membership?.status === 'active');
    } else if (filter === 'expiring') {
      filtered = list.filter(m => m.membership?.status === 'expiring_soon');
    } else if (filter === 'expired') {
      filtered = list.filter(m => m.membership?.status === 'expired');
    }
    
    if (searchQuery) {
      filtered = filtered.filter(m => 
        m.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.phone.includes(searchQuery)
      );
    }
    
    setFilteredMembers(filtered);
  };

  useEffect(() => {
    applyFilters(members);
  }, [filter, searchQuery, members]);

  const stats = {
    total: members.length,
    active: members.filter(m => m.membership?.status === 'active').length,
    expiring: members.filter(m => m.membership?.status === 'expiring_soon').length,
    expired: members.filter(m => m.membership?.status === 'expired').length,
  };

  return (
    <RoleLayout role="malik" title={t('nav.members')} subtitle={`${stats.total} ${t('common.total_members')} • ${stats.active} ${t('common.active')} • ${stats.expiring} ${t('common.expiring')} • ${stats.expired} ${t('common.expired')}`}>
      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-4">
        <Card className="p-4 text-center">
          <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          <p className="text-xs text-gray-500">{t('common.total_members')}</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">{stats.active}</p>
          <p className="text-xs text-gray-500">{t('common.active')}</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-2xl font-bold text-amber-600">{stats.expiring}</p>
          <p className="text-xs text-gray-500">{t('common.expiring')}</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-2xl font-bold text-red-600">{stats.expired}</p>
          <p className="text-xs text-gray-500">{t('common.expired')}</p>
        </Card>
      </div>

      {/* Search & Filter */}
      <Card className="mb-4">
        <div className="flex gap-3 mb-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              placeholder={t('common.search_members') || 'Search members...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="px-4 py-3 rounded-xl border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 min-w-[150px]"
          >
            <option value="all">{t('common.all')}</option>
            <option value="active">{t('common.active')}</option>
            <option value="expiring">{t('common.expiring')}</option>
            <option value="expired">{t('common.expired')}</option>
          </select>
        </div>
        
        <div className="flex gap-2 overflow-x-auto pb-2">
          {['all', 'active', 'expiring', 'expired'].map((option) => (
            <button
              key={option}
              onClick={() => setFilter(option as any)}
              className={cn('px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all',
                filter === option 
                  ? 'bg-emerald-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              )}
            >
              {t(`common.${option}`) || option}
            </button>
          ))}
        </div>
      </Card>

      {/* Members List */}
      <Card>
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500">{t('common.no_members_found')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredMembers.map((member) => {
              const membershipStatus = member.membership ? getMembershipStatus(member.membership.end_date) : 'expired';
              const daysLeft = member.membership ? getDaysUntil(member.membership.end_date) : 0;
              const goalInfo = getGoalLabel(member.goal);
              
              return (
                <div key={member.id} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:bg-gray-50">
                  <Avatar name={member.full_name} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-gray-900 truncate">{member.full_name}</p>
                      <Badge variant={goalInfo.color.replace('bg-', '').replace('-100', '').replace('-800', '') as any} className="text-xs">
                        {goalInfo.icon} {goalInfo.label}
                      </Badge>
                      {member.membership && (
                        <StatusBadge status={membershipStatus} size="sm" />
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-sm text-gray-500 flex-wrap">
                      <span className="flex items-center gap-1">
                        <Target className="w-3.5 h-3.5" />
                        {member.current_weight_kg ? `${member.current_weight_kg}kg` : '--'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {member.attendance_this_month}/mo
                      </span>
                      <span className="flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5" />
                        {member.streak_count} {t('common.streak')}
                      </span>
                      {member.trainer && (
                        <span className="flex items-center gap-1">
                          <Zap className="w-3.5 h-3.5" />
                          {member.trainer.full_name}
                        </span>
                      )}
                    </div>
                    {member.membership && (
                      <p className="text-xs text-gray-400 mt-1">
                        {t('common.plan')}: {member.membership.plan.name} • {t('common.expires')}: {formatDate(member.membership.end_date)} ({daysLeft > 0 ? daysLeft + ' days' : 'Expired'})
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </RoleLayout>
  );
}