'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { gymConfig } from '@/config/gym.config';
import { formatINR, formatDate, calculateValidity, getWhatsAppLink, cn } from '@/utils/helpers';
import { Search, CreditCard, Calendar, IndianRupee, Send, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

const plans = gymConfig.defaultPlans;

export default function ReceptionFeesPage() {
  const { user } = useAuthStore();
  const supabase = createClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [selectedPlan, setSelectedPlan] = useState(plans[1]);
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI'>('Cash');
  const [pendingAmount, setPendingAmount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [members, setMembers] = useState<any[]>([]);

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    const { data } = await supabase
      .from('users')
      .select('id, full_name, phone, current_weight_kg')
      .eq('role', 'member')
      .order('full_name');
    
    if (data) setMembers(data);
  };

  const cleanQuery = searchQuery.trim().replace(/^#/, '').toLowerCase();
  const filteredMembers = members.filter(m =>
    m.full_name.toLowerCase().includes(cleanQuery) ||
    m.phone.includes(cleanQuery) ||
    m.id.toLowerCase().includes(cleanQuery)
  );

  const handleMemberSelect = (member: any) => {
    setSelectedMember(member);
    setSelectedPlan(plans[1]);
    setPaymentMode('Cash');
    setPendingAmount(0);
    setSuccess(false);
    setError('');
  };

  const handleSave = async () => {
    if (!selectedMember || !selectedPlan) return;
    
    setSaving(true);
    setError('');
    
    const { start, end } = calculateValidity(selectedPlan.duration_days);
    const amount = selectedPlan.price_inr - pendingAmount;
    
    try {
      // Insert new membership / renewal transaction
      const { error: membershipError } = await supabase
        .from('memberships')
        .insert({
          member_id: selectedMember.id,
          plan_id: selectedPlan.id,
          start_date: start.toISOString().split('T')[0],
          end_date: end.toISOString().split('T')[0],
          status: 'active',
          amount_paid: amount,
          pending_amount: pendingAmount,
          payment_mode: paymentMode,
        });

      if (membershipError) throw membershipError;

      // Send WhatsApp receipt
      await sendWhatsAppReceipt(selectedMember, selectedPlan, start, end, amount, paymentMode);

      setSuccess(true);
      setSelectedMember(null);
      setSearchQuery('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const sendWhatsAppReceipt = async (member: { full_name: string; phone: string }, plan: { name: string }, start: Date, end: Date, amount: number, mode: string) => {
    const message = gymConfig.whatsappTemplates.receipt({
      memberName: member.full_name,
      planName: plan.name,
      amount: formatINR(amount),
      mode,
      startDate: formatDate(start),
      endDate: formatDate(end),
    });

    const whatsappUrl = getWhatsAppLink(member.phone, message);
    window.open(whatsappUrl, '_blank');
  };

  return (
    <RoleLayout role="reception" title={t('fees.title')}>
      {/* Search Member */}
      <Card className="mb-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Search className="w-5 h-5 text-emerald-600" />
          {t('fees.search_member')}
        </h3>
        <Input
          placeholder={t('fees.search_placeholder')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="w-5 h-5" />}
        />
        {searchQuery && filteredMembers.length > 0 && (
          <div className="mt-3 max-h-60 overflow-y-auto">
            {filteredMembers.slice(0, 10).map((member) => (
              <button
                key={member.id}
                onClick={() => handleMemberSelect(member)}
                className={cn('w-full flex items-center gap-3 p-3 rounded-xl border transition-all hover:bg-gray-50',
                  selectedMember?.id === member.id && 'bg-emerald-50 border-emerald-200'
                )}
              >
                <Avatar name={member.full_name} size="sm" />
                <div className="flex-1 text-left">
                  <p className="font-medium text-gray-900">{member.full_name}</p>
                  <p className="text-sm text-gray-500">+91 {member.phone.slice(-10)}</p>
                </div>
                {selectedMember?.id === member.id && (
                  <CheckCircle className="w-5 h-5 text-emerald-500" />
                )}
              </button>
            ))}
          </div>
        )}
      </Card>

      {selectedMember && (
        <>
          {/* Selected Member Info */}
          <Card className="mb-4 bg-emerald-50 border-emerald-100">
            <div className="flex items-center gap-3">
              <Avatar name={selectedMember.full_name} size="lg" />
              <div className="flex-1">
                <p className="font-semibold text-gray-900">{selectedMember.full_name}</p>
                <p className="text-sm text-gray-500">+91 {selectedMember.phone.slice(-10)}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setSelectedMember(null)}>
                ✕
              </Button>
            </div>
          </Card>

          {/* Plan Selection */}
          <Card className="mb-4">
            <h3 className="font-semibold text-gray-900 mb-3">{t('fees.select_plan')}</h3>
            <div className="grid grid-cols-3 gap-3">
              {plans.map((plan) => {
                const { start, end } = calculateValidity(plan.duration_days);
                return (
                  <button
                    key={plan.id}
                    onClick={() => { setSelectedPlan(plan); setPendingAmount(0); }}
                    className={cn('p-4 rounded-xl border-2 text-center transition-all', 
                      selectedPlan.id === plan.id ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200 hover:border-gray-300'
                    )}
                  >
                    <p className="font-medium text-gray-900">{plan.name}</p>
                    <p className="text-2xl font-bold text-emerald-600 mt-1">{formatINR(plan.price_inr)}</p>
                    <p className="text-xs text-gray-500 mt-1">{formatDate(start)} - {formatDate(end)}</p>
                    {selectedPlan.id === plan.id && <CheckCircle className="w-5 h-5 text-emerald-500 mx-auto mt-2" />}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Payment Details */}
          <Card className="mb-4">
            <h3 className="font-semibold text-gray-900 mb-3">{t('fees.payment_mode')}</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setPaymentMode('Cash')}
                className={cn('p-4 rounded-xl border-2 text-center transition-all',
                  paymentMode === 'Cash' ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200 hover:border-gray-300'
                )}
              >
                <IndianRupee className="w-8 h-8 mx-auto text-gray-600 mb-2" />
                <p className="font-medium">{t('fees.cash')}</p>
              </button>
              <button
                onClick={() => setPaymentMode('UPI')}
                className={cn('p-4 rounded-xl border-2 text-center transition-all',
                  paymentMode === 'UPI' ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200 hover:border-gray-300'
                )}
              >
                <CreditCard className="w-8 h-8 mx-auto text-blue-600 mb-2" />
                <p className="font-medium">{t('fees.upi')}</p>
              </button>
            </div>
          </Card>

          {/* Amount & Pending */}
          <Card className="mb-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-gray-500 mb-1">{t('fees.amount')}</label>
                <p className="text-2xl font-bold text-gray-900">{formatINR(selectedPlan.price_inr)}</p>
              </div>
              <div>
                <label className="block text-sm text-gray-500 mb-1">{t('fees.pending')}</label>
                <Input
                  type="number"
                  value={pendingAmount}
                  onChange={(e) => setPendingAmount(Math.max(0, Math.min(selectedPlan.price_inr, parseFloat(e.target.value) || 0)))}
                  placeholder="0"
                />
              </div>
            </div>
            <div className="mt-3 p-3 bg-gray-50 rounded-xl">
              <div className="flex justify-between">
                <span className="text-gray-500">{t('fees.amount')} ({paymentMode})</span>
                <span className="font-semibold text-gray-900">{formatINR(selectedPlan.price_inr - pendingAmount)}</span>
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-gray-500">{t('fees.pending')}</span>
                <span className="font-semibold text-amber-600">{formatINR(pendingAmount)}</span>
              </div>
            </div>
          </Card>

          {/* Validity Preview */}
          <Card className="mb-4">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-600" />
              {t('fees.validity')}
            </h3>
            <div className="p-3 bg-gray-50 rounded-xl">
              {(() => {
                const { start, end } = calculateValidity(selectedPlan.duration_days);
                return (
                  <>
                    <div className="flex justify-between">
                      <span className="text-gray-500">{t('common.from')}</span>
                      <span className="font-medium">{formatDate(start)}</span>
                    </div>
                    <div className="flex justify-between mt-1">
                      <span className="text-gray-500">{t('common.to')}</span>
                      <span className="font-medium">{formatDate(end)}</span>
                    </div>
                  </>
                );
              })()}
              <div className="flex justify-between mt-1 text-emerald-600 font-medium">
                <span>{t('renewal.days_left')}</span>
                <span>{selectedPlan.duration_days} {t('common.days')}</span>
              </div>
            </div>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button 
              variant="secondary" 
              fullWidth 
              onClick={() => setSelectedMember(null)}
            >
              {t('common.cancel')}
            </Button>
            <Button 
              fullWidth 
              loading={saving}
              onClick={handleSave}
              className="flex-1"
            >
              <Send className="w-5 h-5 mr-2" />
              {t('fees.save_receipt')}
            </Button>
          </div>

          {/* Success Message */}
          {success && (
            <Card className="mt-4 border-emerald-200 bg-emerald-50 animate-slide-up">
              <div className="flex items-center gap-3 p-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-emerald-500" />
                </div>
                <div>
                  <p className="font-semibold text-emerald-800">{t('fees.receipt_sent')}</p>
                  <p className="text-sm text-emerald-600">WhatsApp receipt sent to {selectedMember?.full_name}</p>
                </div>
              </div>
            </Card>
          )}

          {/* Error Message */}
          {error && (
            <Card className="mt-4 border-red-200 bg-red-50 animate-slide-up">
              <div className="flex items-center gap-3 p-3">
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                  <AlertCircle className="w-6 h-6 text-red-500" />
                </div>
                <p className="text-red-800">{error}</p>
              </div>
            </Card>
          )}
        </>
      )}

      {selectedMember === null && filteredMembers.length === 0 && searchQuery && (
        <Card className="mt-4 text-center py-8">
          <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No members found matching "{searchQuery}"</p>
        </Card>
      )}
    </RoleLayout>
  );
}