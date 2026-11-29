'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { gymConfig } from '@/config/gym.config';
import { formatDate, getDaysUntil, getMembershipStatus, getWhatsAppLink, cn } from '@/utils/helpers';
import { UserX, Send, AlertCircle, Calendar, Clock, Loader2, CheckCircle, Filter, Search } from 'lucide-react';

interface AbsentMember {
  id: string;
  full_name: string;
  phone: string;
  days_absent: number;
  last_visit_at: string | null;
  end_date: string;
  status: string;
  plan_name: string;
}

const filterOptions = [
  { value: 'all', label: 'All (7+ days)' },
  { value: 'week', label: '7-14 days' },
  { value: 'month', label: '14-30 days' },
  { value: 'critical', label: '30+ days' },
];

export default function MalikAbsentPage() {
  const { user } = useAuthStore();
  const supabase = createClient();
  const [members, setMembers] = useState<AbsentMember[]>([]);
  const [filteredMembers, setFilteredMembers] = useState<AbsentMember[]>([]);
  const [filter, setFilter] = useState<'all' | 'week' | 'month' | 'critical'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState<Set<string>>(new Set());
  const [success, setSuccess] = useState<string | null>(null);
  const [message, setMessage] = useState(t('absent.default_msg'));
  const [selectAll, setSelectAll] = useState(false);

  useEffect(() => {
    fetchAbsentMembers();
  }, []);

  const fetchAbsentMembers = async () => {
    const today = new Date();
    const weekAgo = new Date(today);
    weekAgo.setDate(today.getDate() - 7);

    // Get all active members
    const { data: membersData } = await supabase
      .from('users')
      .select(`
        id, full_name, phone, last_visit_at,
        memberships!member_id(end_date, status, plan:plans(name))
      `)
      .eq('role', 'member')
      .order('last_visit_at', { ascending: true, nullsFirst: true });
    
    if (membersData) {
      const formatted: AbsentMember[] = [];
      
      for (const m of membersData) {
        const membership = m.memberships?.[0];
        if (!membership || membership.status === 'expired') continue;
        
        let daysAbsent = 999;
        if (m.last_visit_at) {
          const lastVisit = new Date(m.last_visit_at);
          lastVisit.setHours(0, 0, 0, 0);
          const todayStart = new Date(today);
          todayStart.setHours(0, 0, 0, 0);
          daysAbsent = Math.floor((todayStart.getTime() - lastVisit.getTime()) / (1000 * 60 * 60 * 24));
        }
        
        if (daysAbsent >= 7) {
          formatted.push({
            id: m.id,
            full_name: m.full_name,
            phone: m.phone,
            days_absent: daysAbsent,
            last_visit_at: m.last_visit_at,
            end_date: membership.end_date,
            status: membership.status,
            plan_name: membership.plan?.name || '',
          });
        }
      }
      
      setMembers(formatted);
      applyFilters(formatted);
    }
    setLoading(false);
  };

  const applyFilters = (list: AbsentMember[]) => {
    let filtered = list;
    
    if (filter === 'week') {
      filtered = list.filter(m => m.days_absent >= 7 && m.days_absent <= 14);
    } else if (filter === 'month') {
      filtered = list.filter(m => m.days_absent > 14 && m.days_absent <= 30);
    } else if (filter === 'critical') {
      filtered = list.filter(m => m.days_absent > 30);
    }
    
    if (searchQuery) {
      filtered = filtered.filter(m => 
        m.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.phone.includes(searchQuery)
      );
    }
    
    setFilteredMembers(filtered);
    setSelectAll(false);
  };

  useEffect(() => {
    applyFilters(members);
  }, [filter, searchQuery, members]);

  const sendReminder = async (member: AbsentMember) => {
    setSending(prev => new Set(prev).add(member.id));
    setSuccess(null);

    const formattedMessage = gymConfig.whatsappTemplates.absentRetention({
      memberName: member.full_name,
      customMessage: message,
    });
    const whatsappUrl = getWhatsAppLink(member.phone, formattedMessage);
    window.open(whatsappUrl, '_blank');

    setSending(prev => { const next = new Set(prev); next.delete(member.id); return next; });
    setSuccess(`${member.full_name}: ${t('absent.sent')}`);
    setTimeout(() => setSuccess(null), 3000);
  };

  const sendAllReminders = async () => {
    for (const member of filteredMembers) {
      await sendReminder(member);
      await new Promise(r => setTimeout(r, 500));
    }
  };

  const toggleSelectAll = () => {
    setSelectAll(!selectAll);
  };

  return (
    <RoleLayout role="malik" title={t('absent.title')} subtitle={t('absent.subtitle')}>
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <Card className="p-4 text-center bg-red-50 border-red-100">
          <p className="text-2xl font-bold text-red-600">{members.length}</p>
          <p className="text-xs text-gray-500">{t('absent.title')}</p>
        </Card>
        <Card className="p-4 text-center bg-amber-50 border-amber-100">
          <p className="text-2xl font-bold text-amber-600">{members.filter(m => m.days_absent <= 14).length}</p>
          <p className="text-xs text-gray-500">{t('absent.week_range') || '7-14 days'}</p>
        </Card>
        <Card className="p-4 text-center bg-red-50 border-red-100">
          <p className="text-2xl font-bold text-red-600">{members.filter(m => m.days_absent > 30).length}</p>
          <p className="text-xs text-gray-500">{t('absent.critical') || '30+ days'}</p>
        </Card>
      </div>

      {/* Search & Filter */}
      <Card className="mb-4">
        <div className="flex gap-3 mb-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              placeholder={t('common.search') || 'Search members...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="px-4 py-3 rounded-xl border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {filterOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
        
        <div className="flex gap-2 overflow-x-auto pb-2">
          {filterOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setFilter(option.value as any)}
              className={cn('px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all',
                filter === option.value 
                  ? 'bg-emerald-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Bulk Actions */}
      {filteredMembers.length > 0 && (
        <Card className="mb-4 bg-emerald-50 border-emerald-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectAll}
                  onChange={toggleSelectAll}
                  className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="font-medium text-gray-900">{t('common.select_all') || 'Select All'}</span>
              </label>
              <span className="text-sm text-gray-500">{filteredMembers.length} {t('common.selected') || 'selected'}</span>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={sendAllReminders}
              disabled={sending.size > 0}
            >
              {sending.size > 0 ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  {t('common.sending')}
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  {t('absent.send_all')}
                </>
              )}
            </Button>
          </div>
          
          {/* Message Template */}
          <div className="mt-4 pt-4 border-t border-emerald-100">
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('absent.message')}</label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={2}
              placeholder={t('absent.default_msg')}
            />
          </div>
        </Card>
      )}

      {success && (
        <Card className="mb-4 border-emerald-200 bg-emerald-50 animate-slide-up">
          <div className="flex items-center gap-3 p-3">
            <CheckCircle className="w-6 h-6 text-emerald-500" />
            <p className="text-emerald-800">{success}</p>
          </div>
        </Card>
      )}

      {/* Members List */}
      <Card>
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <UserX className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">{t('common.no_results') || 'No absent members found'}</h3>
            <p className="text-gray-500 text-sm">Great! All active members are attending regularly.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredMembers.map((member) => {
              const membershipStatus = getMembershipStatus(member.end_date);
              const isCritical = member.days_absent > 30;
              
              return (
                <div 
                  key={member.id} 
                  className={cn('flex items-center gap-3 p-3 rounded-xl border transition-all',
                    isCritical ? 'bg-red-50 border-red-100' : 'bg-gray-50 border-gray-100'
                  )}
                >
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectAll}
                      onChange={() => {}}
                      className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                    />
                  </label>
                  <Avatar name={member.full_name} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-gray-900 truncate">{member.full_name}</p>
                      <Badge variant={isCritical ? 'danger' : 'warning'} size="sm">
                        {member.days_absent} {t('common.days')} {t('absent.days_absent_suffix') || 'absent'}
                      </Badge>
                      <StatusBadge status={membershipStatus} size="sm" />
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {t('absent.last_visit')}: {member.last_visit_at ? formatDate(member.last_visit_at) : t('common.never')}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {t('absent.plan_ends')}: {formatDate(member.end_date)}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant={sending.has(member.id) ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => sendReminder(member)}
                    disabled={sending.has(member.id)}
                    className="whitespace-nowrap"
                  >
                    {sending.has(member.id) ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-1" />
                        {t('absent.send_one')}
                      </>
                    )}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </RoleLayout>
  );
}