'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Input } from '@/components/ui/Input';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { gymConfig } from '@/config/gym.config';
import { formatDate, formatINR, getDaysUntil, getWhatsAppLink, cn } from '@/utils/helpers';
import { RotateCcw, Send, Filter, CheckCircle, Loader2, Users, Calendar, IndianRupee } from 'lucide-react';

interface RenewalMember {
  id: string;
  full_name: string;
  phone: string;
  end_date: string;
  status: string;
  days_left: number;
  plan_name: string;
  amount_paid: number;
}

const filterOptions = [
  { value: 'all', label: 'All' },
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'week', label: 'This Week' },
];

export default function ReceptionRenewalPage() {
  const { user } = useAuthStore();
  const supabase = createClient();
  const [members, setMembers] = useState<RenewalMember[]>([]);
  const [filteredMembers, setFilteredMembers] = useState<RenewalMember[]>([]);
  const [filter, setFilter] = useState<'all' | 'today' | 'tomorrow' | 'week'>('all');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState<Set<string>>(new Set());
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetchRenewals();
  }, []);

  const fetchRenewals = async () => {
    const { data } = await supabase
      .from('memberships')
      .select(`
        *,
        member:users!member_id(id, full_name, phone),
        plan:plans(name)
      `)
      .in('status', ['expiring_soon', 'expired'])
      .order('end_date', { ascending: true });
    
    if (data) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const formatted = data
        .map((item: any) => {
          const daysLeft = getDaysUntil(item.end_date);
          return {
            id: item.member.id,
            full_name: item.member.full_name,
            phone: item.member.phone,
            end_date: item.end_date,
            status: item.status,
            days_left: daysLeft,
            plan_name: item.plan?.name || '',
            amount_paid: item.amount_paid,
          };
        })
        .filter((m: RenewalMember) => m.days_left <= 7);
      setMembers(formatted);
      applyFilter(formatted);
    }
    setLoading(false);
  };

  const applyFilter = (list: RenewalMember[]) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const weekEnd = new Date(today);
    weekEnd.setDate(weekEnd.getDate() + 7);

    let filtered = list;
    if (filter === 'today') {
      filtered = list.filter(m => m.days_left === 0);
    } else if (filter === 'tomorrow') {
      filtered = list.filter(m => m.days_left === 1);
    } else if (filter === 'week') {
      filtered = list.filter(m => m.days_left >= 0 && m.days_left <= 7);
    }
    setFilteredMembers(filtered);
  };

  useEffect(() => {
    applyFilter(members);
  }, [filter, members]);

  const sendReminder = async (member: RenewalMember) => {
    setSending(prev => new Set(prev).add(member.id));
    setSuccess(null);

    const expiryText = member.days_left <= 0 ? 'today' : `in ${member.days_left} days`;
    const message = gymConfig.whatsappTemplates.renewalReminder({
      memberName: member.full_name,
      planName: member.plan_name,
      expiryText,
      endDate: formatDate(member.end_date),
    });

    const whatsappUrl = getWhatsAppLink(member.phone, message);
    window.open(whatsappUrl, '_blank');

    setSending(prev => { const next = new Set(prev); next.delete(member.id); return next; });
    setSuccess(`${member.full_name}: ${t('renewal.reminder_sent')}`);
    setTimeout(() => setSuccess(null), 3000);
  };

  const sendAllReminders = async () => {
    for (const member of filteredMembers) {
      await sendReminder(member);
      // Small delay to prevent spam
      await new Promise(r => setTimeout(r, 500));
    }
  };

  const getUrgencyLabel = (daysLeft: number) => {
    if (daysLeft < 0) return { label: t('renewal.expired'), variant: 'danger' as const };
    if (daysLeft === 0) return { label: t('renewal.expiring_today'), variant: 'danger' as const };
    if (daysLeft === 1) return { label: t('renewal.expiring_tomorrow'), variant: 'warning' as const };
    return { label: `${daysLeft} ${t('common.days')}`, variant: 'info' as const };
  };

  return (
    <RoleLayout role="reception" title={t('renewal.title')}>
      {/* Filter Tabs */}
      <Card className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <Filter className="w-5 h-5 text-emerald-600" />
            {t('common.filter')}
          </h3>
          <span className="text-sm text-gray-500">{filteredMembers.length} {t('common.members')}</span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {filterOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setFilter(option.value as any)}
              className={cn('px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all',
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

      {/* Bulk Action */}
      {filteredMembers.length > 0 && (
        <Card className="mb-4 bg-amber-50 border-amber-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                <RotateCcw className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="font-medium text-amber-800">{t('renewal.send_all')}</p>
                <p className="text-sm text-amber-600">{t('renewal.bulk_reminder_desc') || 'Send WhatsApp reminders to all filtered members'}</p>
              </div>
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
                  {t('renewal.send_all')}
                </>
              )}
            </Button>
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
              <Users className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500">{t('renewal.no_renewals') || 'No renewals due for this filter'}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredMembers.map((member) => {
              const urgency = getUrgencyLabel(member.days_left);
              const isExpired = member.days_left < 0;
              const isToday = member.days_left === 0;
              
              return (
                <div 
                  key={member.id} 
                  className={cn('flex items-center gap-3 p-3 rounded-xl border transition-all', 
                    isExpired ? 'bg-red-50 border-red-100' : 
                    isToday ? 'bg-red-50 border-red-100' :
                    member.days_left <= 3 ? 'bg-amber-50 border-amber-100' : 'bg-gray-50 border-gray-100'
                  )}
                >
                  <Avatar name={member.full_name} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-gray-900 truncate">{member.full_name}</p>
                      <Badge variant={urgency.variant} size="sm">{urgency.label}</Badge>
                    </div>
                    <p className="text-sm text-gray-500 truncate">+91 {member.phone.slice(-10)}</p>
                    <div className="flex items-center gap-4 mt-1 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {t('common.expires')}: {formatDate(member.end_date)}
                      </span>
                      <span className="flex items-center gap-1">
                        <IndianRupee className="w-3 h-3" />
                        {formatINR(member.amount_paid)}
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
                        {t('renewal.send_reminder')}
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