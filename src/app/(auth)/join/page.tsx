'use client';

import { Suspense, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useLanguage, t } from '@/hooks/useLanguage';
import { gymConfig, type GymPlanConfig } from '@/config/gym.config';
import { formatINR, formatDate, calculateValidity, getUPILink, getWhatsAppLink, cn } from '@/utils/helpers';
import { Dumbbell, CheckCircle, IndianRupee, ArrowRight, Send, CreditCard } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

const plans = gymConfig.defaultPlans;

function JoinContent() {
  const { language, setLanguage } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();
  
  const [step, setStep] = useState<'details' | 'plan' | 'payment'>('details');
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    goal: 'fitness',
  });
  const [selectedPlan, setSelectedPlan] = useState<typeof plans[1]>(plans[1]);
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI'>('UPI');
  const [coupon, setCoupon] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');

  useEffect(() => {
    const planId = searchParams.get('plan');
    if (planId) {
      const plan = plans.find(p => p.id === planId);
      if (plan) setSelectedPlan(plan);
    }
  }, [searchParams]);

  const handleDetailSubmit = async () => {
    if (!formData.full_name || !formData.phone || formData.phone.length !== 10) {
      setError(t('join.invalid_details') || 'Please enter valid name and 10-digit phone number');
      return;
    }
    
    setLoading(true);
    setError('');
    
    const { error } = await supabase.auth.signInWithOtp({
      phone: `+91${formData.phone}`,
    });
    
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    
    setOtpSent(true);
    setStep('plan');
    setLoading(false);
  };

  const verifyOTP = async () => {
    if (!otp || otp.length !== 4) {
      setError(t('login.invalid_otp') || 'Please enter the 4-digit OTP');
      return;
    }
    
    setLoading(true);
    setError('');
    
    const { data, error } = await supabase.auth.verifyOtp({
      phone: `+91${formData.phone}`,
      token: otp,
      type: 'sms',
    });
    
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    
    if (data.user) {
      // Create user profile
      await supabase.from('users').upsert({
        id: data.user.id,
        full_name: formData.full_name,
        phone: `+91${formData.phone}`,
        role: 'member',
        goal: formData.goal as any,
        assigned_trainer_id: null,
        current_weight_kg: null,
        streak_count: 0,
        last_visit_at: null,
        created_at: new Date().toISOString(),
      }, { onConflict: 'id' });
      
      setStep('payment');
    }
    
    setLoading(false);
  };

  const handlePayment = async () => {
    if (!selectedPlan) return;
    
    setLoading(true);
    setError('');
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError('User not found');
      setLoading(false);
      return;
    }
    
    const { start, end } = calculateValidity(selectedPlan.duration_days);
    const amount = selectedPlan.price_inr;
    
    try {
      // Create membership
      await supabase.from('memberships').insert({
        member_id: user.id,
        plan_id: selectedPlan.id,
        start_date: start.toISOString().split('T')[0],
        end_date: end.toISOString().split('T')[0],
        status: 'active',
        amount_paid: amount,
        pending_amount: 0,
        payment_mode: paymentMode,
      });
      
      // Send welcome WhatsApp
      const message = gymConfig.whatsappTemplates.welcome({
        memberName: formData.full_name,
        planName: selectedPlan.name,
        startDate: formatDate(start),
        endDate: formatDate(end),
        amount,
      });

      const whatsappUrl = getWhatsAppLink(formData.phone, message);
      window.open(whatsappUrl, '_blank');
      
      setSuccess(true);
      setTimeout(() => {
        router.push('/login');
        router.refresh();
      }, 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to create membership');
    } finally {
      setLoading(false);
    }
  };

  const handleUPIPayment = () => {
    if (!selectedPlan) return;
    const note = `${gymConfig.gymName} - ${selectedPlan.name}`;
    const url = getUPILink(gymConfig.upiId, selectedPlan.price_inr, note);
    window.location.href = url;
  };

  const formatPhone = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 10);
    setFormData(prev => ({ ...prev, phone: digits }));
  };

  const formatOTP = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    setOtp(digits);
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md mx-auto">
        {/* Language Toggle */}
        <div className="flex justify-end mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
            className="text-gray-600 hover:text-gray-900"
          >
            {language === 'en' ? 'हिंदी' : 'EN'}
          </Button>
        </div>
        
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-emerald-600 mb-4">
            <Dumbbell className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">{gymConfig.gymName}</h1>
          <p className="text-gray-500 mt-1">{t('join.subtitle')}</p>
        </div>
        
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-sm" role="alert">
            {error}
          </div>
        )}
        
        {success && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm animate-slide-up">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              <span>{t('join.success') || 'Welcome to Aapka Gym! Redirecting to login...'}</span>
            </div>
          </div>
        )}

        {/* Step 1: Personal Details */}
        {step === 'details' && (
          <Card className="p-6 animate-slide-up">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">{t('join.enter_details') || 'Enter Your Details'}</h3>
            
            <Input
              label={t('join.full_name') || 'Full Name'}
              placeholder={t('join.full_name_placeholder') || 'Enter your full name'}
              value={formData.full_name}
              onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
              autoFocus
            />
            
            <Input
              label={t('login.phone_label')}
              placeholder={t('login.phone_placeholder')}
              type="tel"
              value={formData.phone}
              onChange={(e) => formatPhone(e.target.value)}
              maxLength={10}
              leftIcon={<span className="text-gray-400">+91</span>}
            />
            
            <Select
              label={t('join.goal') || 'Fitness Goal'}
              options={[
                { value: 'fat_loss', label: '🔥 ' + t('join.goal_fat_loss') || 'Fat Loss' },
                { value: 'muscle_gain', label: '💪 ' + t('join.goal_muscle_gain') || 'Muscle Gain' },
                { value: 'fitness', label: '⚡ ' + t('join.goal_fitness') || 'General Fitness' },
              ]}
              value={formData.goal}
              onChange={(e) => setFormData(prev => ({ ...prev, goal: e.target.value }))}
            />
            
            <div className="mt-6">
              <Button fullWidth size="lg" loading={loading} onClick={handleDetailSubmit}>
                {t('join.continue') || 'Continue'}
              </Button>
            </div>
          </Card>
        )}
        
        {/* Step 2: Plan Selection (with OTP verification) */}
        {step === 'plan' && (
          <Card className="p-6 animate-slide-up">
            {!otpSent ? (
              <>
                <div className="mb-6 p-4 bg-blue-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                      <Send className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{t('join.otp_sent') || 'OTP Sent'}</p>
                      <p className="text-sm text-gray-500">{t('join.otp_sent_to') + ' +91 ' + formData.phone}</p>
                    </div>
                  </div>
                </div>
                
                <Input
                  label={t('login.otp_label')}
                  placeholder={t('login.otp_placeholder')}
                  type="tel"
                  value={otp}
                  onChange={(e) => formatOTP(e.target.value)}
                  maxLength={4}
                  autoFocus
                />
                
                <div className="mt-6">
                  <Button fullWidth size="lg" loading={loading} onClick={verifyOTP}>
                    {t('login.verify_otp')}
                  </Button>
                </div>
                
                <Button variant="ghost" fullWidth className="mt-4" onClick={() => { setStep('details'); setOtpSent(false); }}>
                  {t('login.resend_otp') || 'Resend OTP'}
                </Button>
              </>
            ) : (
              <>
                <h3 className="text-lg font-semibold text-gray-900 mb-6">{t('join.select_plan')}</h3>
                
                <div className="space-y-3 mb-6">
                  {plans.map((plan) => {
                    const { start, end } = calculateValidity(plan.duration_days);
                    return (
                      <button
                        key={plan.id}
                        onClick={() => setSelectedPlan(plan)}
                        className={cn('w-full p-4 rounded-xl border-2 text-left transition-all', 
                          selectedPlan.id === plan.id ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200 hover:border-gray-300'
                        )}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold text-gray-900">{plan.name}</h4>
                              {plan.badge_text && (
                                <Badge variant={plan.popular ? 'warning' : 'info'} size="sm">{plan.badge_text}</Badge>
                              )}
                            </div>
                            <p className="text-sm text-gray-500 mt-1">{plan.duration_days} {t('common.days')} • {formatDate(start)} - {formatDate(end)}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-2xl font-bold text-emerald-600">{formatINR(plan.price_inr)}</p>
                            {selectedPlan.id === plan.id && <CheckCircle className="w-5 h-5 text-emerald-500 mt-1 ml-auto" />}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                
                <Button fullWidth size="lg" onClick={() => setStep('payment')}>
                  {t('join.continue_to_payment') || 'Continue to Payment'}
                </Button>
              </>
            )}
          </Card>
        )}
        
        {/* Step 3: Payment */}
        {step === 'payment' && !success && (
          <Card className="p-6 animate-slide-up">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">{t('join.payment')}</h3>
            
            <div className="mb-6 p-4 bg-gray-50 rounded-xl">
              <div className="flex justify-between">
                <span className="text-gray-500">{selectedPlan.name}</span>
                <span className="font-bold text-emerald-600 text-xl">{formatINR(selectedPlan.price_inr)}</span>
              </div>
              <div className="flex justify-between mt-2">
                <span className="text-gray-500">{t('join.validity')}</span>
                <span className="font-medium">{formatDate(calculateValidity(selectedPlan.duration_days).start)} - {formatDate(calculateValidity(selectedPlan.duration_days).end)}</span>
              </div>
            </div>
            
            <Input
              label={t('join.coupon')}
              placeholder={t('join.coupon_placeholder')}
              value={coupon}
              onChange={(e) => setCoupon(e.target.value)}
              className="mb-4"
            />
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">{t('fees.payment_mode')}</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setPaymentMode('UPI')}
                  className={cn('p-4 rounded-xl border-2 text-center transition-all',
                    paymentMode === 'UPI' ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200 hover:border-gray-300'
                  )}
                >
                  <IndianRupee className="w-8 h-8 mx-auto text-emerald-600 mb-2" />
                  <p className="font-medium">{t('fees.upi')}</p>
                </button>
                <button
                  onClick={() => setPaymentMode('Cash')}
                  className={cn('p-4 rounded-xl border-2 text-center transition-all',
                    paymentMode === 'Cash' ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200 hover:border-gray-300'
                  )}
                >
                  <CreditCard className="w-8 h-8 mx-auto text-gray-600 mb-2" />
                  <p className="font-medium">{t('fees.cash')}</p>
                </button>
              </div>
            </div>
            
            {paymentMode === 'UPI' && (
              <Button variant="outline" fullWidth className="mb-3" onClick={handleUPIPayment}>
                <IndianRupee className="w-5 h-5 mr-2" />
                {t('join.pay_upi_app') || 'Open UPI App'}
              </Button>
            )}
            
            <div className="flex gap-3">
              <Button variant="secondary" fullWidth onClick={() => setStep('plan')}>
                {t('common.back')}
              </Button>
              <Button fullWidth loading={loading} onClick={handlePayment}>
                <Send className="w-5 h-5 mr-2" />
                {paymentMode === 'UPI' ? t('join.confirm_payment') : t('join.pay_at_gym')}
              </Button>
            </div>
            
            <p className="text-center text-xs text-gray-500 mt-4">{t('join.terms')}</p>
          </Card>
        )}
        
        {/* Footer */}
        <p className="text-center text-xs text-gray-400 mt-8">
          {t('join.footer') || 'Already a member?'} 
          <button onClick={() => router.push('/login')} className="text-emerald-600 font-medium ml-1">
            {t('common.login')}
          </button>
        </p>
      </div>
    </AuthLayout>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <JoinContent />
    </Suspense>
  );
}