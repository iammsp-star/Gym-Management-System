'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { gymConfig, type GymPlanConfig } from '@/config/gym.config';
import {
  formatINR,
  formatDate,
  calculateValidity,
  getDaysUntil,
  getMembershipStatus,
  getUPILink,
  getWhatsAppLink,
  cn,
} from '@/utils/helpers';
import { Dumbbell, Flame, Zap, CheckCircle, IndianRupee, QrCode, Tag } from 'lucide-react';

interface ActiveMembership {
  id: string;
  start_date: string;
  end_date: string;
  status: 'active' | 'expiring_soon' | 'expired';
  daysLeft: number;
  amount_paid: number;
  plan?: { name: string };
}

export default function MemberHomePage() {
  const { user } = useAuthStore();
  useLanguage();
  const router = useRouter();
  const supabase = createClient();

  const [membership, setMembership] = useState<ActiveMembership | null>(null);
  const [plans, setPlans] = useState<GymPlanConfig[]>(gymConfig.defaultPlans);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<GymPlanConfig | null>(gymConfig.defaultPlans[1] || gymConfig.defaultPlans[0]);
  const [showPlans, setShowPlans] = useState(false);
  const [coupon, setCoupon] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; label: string } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [upiUri, setUpiUri] = useState<string | null>(null);
  const [welcomeUrl, setWelcomeUrl] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const fetchMembership = async () => {
    if (!user) return;
    const { data: plansData } = await supabase.from('plans').select('*').eq('is_active', true);
    if (plansData && plansData.length > 0) {
      setPlans(plansData);
    }

    const { data } = await supabase
      .from('memberships')
      .select('*, plan:plans(*)')
      .eq('member_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (data) {
      setMembership({
        ...data,
        status: getMembershipStatus(data.end_date),
        daysLeft: getDaysUntil(data.end_date),
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user) {
      fetchMembership();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const applyCoupon = () => {
    setCouponError('');
    if (!selectedPlan) return;
    const code = coupon.trim().toUpperCase();
    if (!code) {
      setAppliedCoupon(null);
      return;
    }
    const found = gymConfig.coupons.find((c) => c.code.toUpperCase() === code);
    if (!found) {
      setAppliedCoupon(null);
      setCouponError('Invalid coupon code');
      return;
    }
    const discount = found.discountPercent
      ? Math.round((selectedPlan.price_inr * found.discountPercent) / 100)
      : found.discountFlat || 0;
    setAppliedCoupon({ code: found.code, discount: Math.min(discount, selectedPlan.price_inr), label: found.label });
  };

  const getFinalPrice = (plan: GymPlanConfig) => {
    if (!appliedCoupon || selectedPlan?.id !== plan.id) return plan.price_inr;
    return Math.max(0, plan.price_inr - appliedCoupon.discount);
  };

  const activateMembership = async (mode: 'UPI' | 'Cash') => {
    if (!selectedPlan || !user) return;
    setPaying(true);
    const { start, end } = calculateValidity(selectedPlan.duration_days);
    const finalAmount = getFinalPrice(selectedPlan);
    const startStr = start.toISOString().split('T')[0];
    const endStr = end.toISOString().split('T')[0];

    await supabase.from('memberships').insert({
      member_id: user.id,
      plan_id: selectedPlan.id,
      start_date: startStr,
      end_date: endStr,
      status: 'active',
      amount_paid: finalAmount,
      pending_amount: 0,
      payment_mode: mode,
    });

    const welcomeMsg = gymConfig.whatsappTemplates.welcome({
      memberName: user.full_name,
      planName: selectedPlan.name,
      startDate: formatDate(start),
      endDate: formatDate(end),
      amount: finalAmount,
    });
    setWelcomeUrl(getWhatsAppLink(user.phone, welcomeMsg));
    setShowPlans(false);
    await fetchMembership();
    setPaying(false);
  };

  const handleUPIPayment = async () => {
    if (!selectedPlan) return;
    const finalAmount = getFinalPrice(selectedPlan);
    const note = `${gymConfig.gymName} - ${selectedPlan.name}`;
    const url = getUPILink(gymConfig.upiId, finalAmount, note);
    setUpiUri(url);
    await activateMembership('UPI');
  };

  const handleCashPayment = async () => {
    await activateMembership('Cash');
  };

  if (loading) {
    return (
      <RoleLayout role="member" title={t('nav.home')}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
        </div>
      </RoleLayout>
    );
  }

  if (membership && membership.status !== 'expired' && !showPlans) {
    const status = membership.status;
    const isExpiringSoon = status === 'expiring_soon';

    return (
      <RoleLayout role="member" title={t('nav.home')} subtitle={t('profile.membership')}>
        {welcomeUrl && (
          <Card className="mb-4 border-emerald-200 bg-emerald-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-emerald-900">Membership activated! Welcome message ready.</p>
              <a
                href={welcomeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-emerald-700 underline shrink-0"
              >
                Open WhatsApp
              </a>
            </div>
            {upiUri && (
              <p className="text-xs text-emerald-700 mt-1 break-all" data-testid="upi-intent-uri">
                {upiUri}
              </p>
            )}
          </Card>
        )}

        <Card className="mb-4" style={{ background: `linear-gradient(135deg, var(--primary) 0%, var(--primary-hover) 100%)` }}>
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-white/90 text-sm font-medium">{membership.plan?.name || 'Active Plan'}</span>
                <StatusBadge status={status} size="sm" />
              </div>
              <p className="text-white text-3xl font-bold mb-1">
                {membership.daysLeft > 0 ? `${membership.daysLeft} ${t('common.days') || 'days'}` : 'Active'}
              </p>
              <p className="text-white/80 text-sm">
                {t('profile.validity')}: {formatDate(membership.start_date)} - {formatDate(membership.end_date)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-white/70 text-xs">{t('profile.plan')}</p>
              <p className="text-white text-xl font-bold">{formatINR(membership.amount_paid)}</p>
            </div>
          </div>
          {isExpiringSoon && (
            <div className="mt-4 p-3 bg-white/10 rounded-xl flex items-center justify-between gap-3">
              <span className="text-white text-sm">⚠️ {t('renewal.expiring_soon') || 'Plan expiring soon!'}</span>
              <Button variant="outline" size="sm" className="bg-white text-emerald-700" onClick={() => setShowPlans(true)}>
                {t('renewal.renew_now') || 'Renew Now'}
              </Button>
            </div>
          )}
        </Card>

        <div className="grid grid-cols-3 gap-3 mb-6">
          <Card className="p-4 text-center">
            <p className="text-2xl font-bold text-emerald-600">{user?.streak_count || 0}</p>
            <p className="text-xs text-gray-500">{t('qr.streak')}</p>
          </Card>
          <Card className="p-4 text-center">
            <p className="text-2xl font-bold text-blue-600">{gymConfig.gymName.split(' ')[0]}</p>
            <p className="text-xs text-gray-500">Gym</p>
          </Card>
          <Card className="p-4 text-center">
            <p className="text-2xl font-bold text-purple-600">{user?.current_weight_kg || '--'}</p>
            <p className="text-xs text-gray-500">{t('profile.weight')}</p>
          </Card>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <Button
            variant="outline"
            fullWidth
            className="h-24 flex flex-col gap-2"
            onClick={() => router.push('/member/qr')}
          >
            <QrCode className="w-8 h-8 mx-auto" />
            <span>{t('nav.qr')}</span>
          </Button>
          <Button
            variant="outline"
            fullWidth
            className="h-24 flex flex-col gap-2"
            onClick={() => router.push('/member/workout')}
          >
            <Dumbbell className="w-8 h-8 mx-auto" />
            <span>{t('nav.workout')}</span>
          </Button>
        </div>

        <Card className="mb-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">{t('join.perks') || 'Your Perks'}</h3>
            <Button variant="ghost" size="sm" onClick={() => setShowPlans(true)}>
              View Plans
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: <Dumbbell className="w-5 h-5" />, label: t('join.perk_gym') || 'Gym + Cardio' },
              { icon: <Flame className="w-5 h-5" />, label: t('join.perk_diet') || 'Free Diet Plan' },
              { icon: <Zap className="w-5 h-5" />, label: t('join.perk_trainer') || 'Trainer Support' },
              { icon: <QrCode className="w-5 h-5" />, label: t('join.perk_qr') || 'QR Entry' },
            ].map((perk, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  {perk.icon}
                </div>
                <span className="text-sm font-medium text-gray-700">{perk.label}</span>
              </div>
            ))}
          </div>
        </Card>
      </RoleLayout>
    );
  }

  return (
    <RoleLayout role="member" title={t('join.title')} subtitle={t('join.subtitle')}>
      {showPlans && (
        <div className="mb-4">
          <Button variant="ghost" size="sm" onClick={() => setShowPlans(false)}>
            ← Back to Membership
          </Button>
        </div>
      )}

      <div className="space-y-4 mb-6">
        {plans.map((plan) => {
          const { start, end } = calculateValidity(plan.duration_days);
          const isSelected = selectedPlan?.id === plan.id;
          const finalPrice = getFinalPrice(plan);

          return (
            <Card
              key={plan.id}
              className={cn(
                'relative overflow-hidden transition-all cursor-pointer',
                isSelected && 'ring-2 ring-emerald-500 bg-emerald-50/40'
              )}
              onClick={() => {
                setSelectedPlan(plan);
                setAppliedCoupon(null);
                setCouponError('');
              }}
            >
              {plan.badge_text && (
                <div className="mb-2">
                  <Badge variant={plan.popular ? 'warning' : 'info'} size="sm">
                    {plan.badge_text}
                  </Badge>
                </div>
              )}

              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{plan.name}</h3>
                  <p className="text-sm text-gray-500">{plan.duration_days} {t('common.days') || 'days'} validity</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-emerald-600">{formatINR(finalPrice)}</p>
                  {isSelected && appliedCoupon && (
                    <p className="text-xs text-gray-400 line-through">{formatINR(plan.price_inr)}</p>
                  )}
                  <p className="text-xs text-gray-500">₹{Math.round((plan.price_inr / plan.duration_days) * 30)}/month</p>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                {plan.features.map((feature, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-gray-100">
                <p className="text-sm text-gray-500">
                  {t('join.validity')} {formatDate(start)} → {formatDate(end)}
                </p>
              </div>

              {isSelected && (
                <div className="pt-4 mt-3 border-t border-gray-200 space-y-3" onClick={(e) => e.stopPropagation()}>
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <Input
                        label={t('join.coupon')}
                        placeholder="e.g. FIT10 or WELCOME200"
                        value={coupon}
                        onChange={(e) => setCoupon(e.target.value)}
                      />
                    </div>
                    <Button variant="outline" size="md" onClick={applyCoupon} className="min-h-[44px]">
                      <Tag className="w-4 h-4 mr-1" />
                      Apply
                    </Button>
                  </div>
                  {couponError && <p className="text-xs text-red-600">{couponError}</p>}
                  {appliedCoupon && (
                    <p className="text-xs text-emerald-700 font-medium">
                      Coupon {appliedCoupon.code} applied ({appliedCoupon.label}) — Saved {formatINR(appliedCoupon.discount)}!
                    </p>
                  )}

                  <div className="flex gap-2">
                    <Button variant="primary" fullWidth loading={paying} onClick={handleUPIPayment}>
                      <IndianRupee className="w-4 h-4 mr-1" />
                      UPI se join karein
                    </Button>
                    <Button variant="secondary" fullWidth loading={paying} onClick={handleCashPayment}>
                      {t('join.pay_cash')}
                    </Button>
                  </div>
                  <p className="text-center text-xs text-gray-500">{t('join.terms')}</p>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </RoleLayout>
  );
}
