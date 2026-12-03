'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { DEMO_USERS, setDemoCookie } from '@/lib/demo-client';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { gymConfig } from '@/config/gym.config';
import { cn } from '@/utils/helpers';
import type { UserRole } from '@/types';
import { Check, Smartphone, Users, Dumbbell, Crown } from 'lucide-react';

const roles: Array<{ value: UserRole; labelKey: string; labelFallback: string; icon: React.ReactNode }> = [
  { value: 'member', labelKey: 'login.member', labelFallback: 'Member', icon: <Users className="w-5 h-5" /> },
  { value: 'reception', labelKey: 'login.reception', labelFallback: 'Reception', icon: <Smartphone className="w-5 h-5" /> },
  { value: 'trainer', labelKey: 'login.trainer', labelFallback: 'Trainer', icon: <Dumbbell className="w-5 h-5" /> },
  { value: 'malik', labelKey: 'login.malik', labelFallback: 'Malik', icon: <Crown className="w-5 h-5" /> },
];

const roleRoutes: Record<UserRole, string> = {
  member: '/member/home',
  reception: '/reception/attendance',
  trainer: '/trainer/members',
  malik: '/malik/report',
};

const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { language, setLanguage } = useLanguage();
  const { setUser, setSession } = useAuthStore();
  const supabase = createClient();

  const [step, setStep] = useState<'phone' | 'otp' | 'role'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>(() => {
    const roleParam = searchParams.get('role');
    if (roleParam && roles.some(r => r.value === roleParam)) {
      return roleParam as UserRole;
    }
    return 'member';
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const errorParam = searchParams.get('error');

  const handleDemoQuickLogin = async (role: UserRole) => {
    setLoading(true);
    setError('');
    const demoAccount = DEMO_USERS[role];
    setDemoCookie(role, demoAccount.id);
    setSession(`demo-token-${demoAccount.id}`);

    const { data: profile } = await supabase
      .from('users')
      .select('*')
      .eq('id', demoAccount.id)
      .single();

    if (profile) {
      setUser(profile);
    } else {
      setUser({
        id: demoAccount.id,
        full_name: demoAccount.full_name,
        phone: demoAccount.phone,
        role,
        assigned_trainer_id: null,
        goal: 'fitness',
        current_weight_kg: 72,
        streak_count: 12,
        last_visit_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      });
    }

    router.push(roleRoutes[role]);
    router.refresh();
    setLoading(false);
  };

  const sendOTP = async () => {
    if (!phone || phone.length !== 10) {
      setError(t('login.invalid_phone') || 'Please enter a valid 10-digit number');
      return;
    }

    setLoading(true);
    setError('');

    const { error: otpError } = await supabase.auth.signInWithOtp({
      phone: `+91${phone}`,
    });

    if (otpError) {
      setError(otpError.message);
      setLoading(false);
      return;
    }

    setStep('otp');
    setLoading(false);
  };

  const verifyOTP = async () => {
    if (!otp || otp.length !== 4) {
      setError(t('login.invalid_otp') || 'Please enter the 4-digit OTP');
      return;
    }

    setLoading(true);
    setError('');

    const { data, error: verifyError } = await supabase.auth.verifyOtp({
      phone: `+91${phone}`,
      token: otp,
      type: 'sms',
    });

    if (verifyError) {
      setError(verifyError.message);
      setLoading(false);
      return;
    }

    if (data.user) {
      setSession(data.session?.access_token || null);
      setStep('role');
    }

    setLoading(false);
  };

  const completeLogin = async () => {
    setLoading(true);
    setError('');

    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      await supabase.auth.updateUser({
        data: { role: selectedRole },
      });

      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profile) {
        setUser({ ...profile, role: selectedRole });
      } else {
        const newProfile = {
          id: user.id,
          full_name: user.user_metadata?.full_name || 'User',
          phone: user.phone || `+91${phone}`,
          role: selectedRole,
          assigned_trainer_id: null,
          goal: 'fitness' as const,
          current_weight_kg: null,
          streak_count: 0,
          last_visit_at: null,
          created_at: new Date().toISOString(),
        };

        await supabase.from('users').insert(newProfile);
        setUser(newProfile);
      }

      router.push(roleRoutes[selectedRole]);
      router.refresh();
    }

    setLoading(false);
  };

  const formatPhone = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 10);
    setPhone(digits);
  };

  const formatOTP = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    setOtp(digits);
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md mx-auto">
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

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-emerald-600 mb-4" style={{ backgroundColor: 'var(--primary)' }}>
            <Dumbbell className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">{gymConfig.gymName}</h1>
          <p className="text-gray-500 mt-1">{t('login.subtitle')}</p>
        </div>

        {errorParam === 'no_role' && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-sm">
            Please select your role to continue
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-sm" role="alert">
            {error}
          </div>
        )}

        {step === 'phone' && (
          <Card className="p-6">
            <Input
              label={t('login.phone_label')}
              placeholder={t('login.phone_placeholder')}
              type="tel"
              value={phone}
              onChange={(e) => formatPhone(e.target.value)}
              maxLength={10}
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && sendOTP()}
              leftIcon={<span className="text-gray-400">+91</span>}
            />
            <div className="mt-6">
              <Button fullWidth size="lg" loading={loading} onClick={sendOTP}>
                {t('login.send_otp')}
              </Button>
            </div>
          </Card>
        )}

        {step === 'otp' && (
          <Card className="p-6">
            <p className="text-center text-gray-600 mb-6">
              {t('login.otp_sent_to') || 'OTP sent to'} <span className="font-medium">+91 {phone}</span>
            </p>
            <Input
              label={t('login.otp_label')}
              placeholder={t('login.otp_placeholder')}
              type="tel"
              value={otp}
              onChange={(e) => formatOTP(e.target.value)}
              maxLength={4}
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && verifyOTP()}
            />
            <div className="mt-6">
              <Button fullWidth size="lg" loading={loading} onClick={verifyOTP}>
                {t('login.verify_otp')}
              </Button>
            </div>
            <Button
              variant="ghost"
              fullWidth
              className="mt-4"
              onClick={() => setStep('phone')}
            >
              {t('login.resend_otp') || 'Resend OTP'}
            </Button>
          </Card>
        )}

        {step === 'role' && (
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{t('login.select_role')}</h3>
            <p className="text-sm text-gray-500 mb-6">{t('login.role_helper')}</p>
            <div className="grid grid-cols-2 gap-3">
              {roles.map((role) => (
                <button
                  key={role.value}
                  onClick={() => setSelectedRole(role.value)}
                  className={cn(
                    'relative p-4 rounded-xl border-2 transition-all duration-200 min-h-[44px]',
                    selectedRole === role.value
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-gray-200 hover:border-gray-300'
                  )}
                >
                  {selectedRole === role.value && (
                    <Check className="absolute top-2 right-2 w-5 h-5 text-emerald-500" />
                  )}
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-xl flex items-center justify-center',
                        selectedRole === role.value
                          ? 'bg-emerald-100 text-emerald-600'
                          : 'bg-gray-100 text-gray-600'
                      )}
                    >
                      {role.icon}
                    </div>
                    <span className="font-medium text-gray-900">{t(role.labelKey) || role.labelFallback}</span>
                  </div>
                </button>
              ))}
            </div>
            <div className="mt-6">
              <Button fullWidth size="lg" loading={loading} onClick={completeLogin}>
                {t('login.continue') || 'Continue'}
              </Button>
            </div>
          </Card>
        )}

        {isDemoMode && (
          <Card className="p-4 mt-4 border-emerald-200 bg-emerald-50/60">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800 mb-3 text-center">
              Demo Mode · Quick Role Switch
            </p>
            <div className="grid grid-cols-2 gap-2">
              {roles.map((role) => (
                <Button
                  key={role.value}
                  variant="outline"
                  size="sm"
                  data-testid={`demo-login-${role.value}`}
                  onClick={() => handleDemoQuickLogin(role.value)}
                  className="min-h-[44px] justify-start gap-2 bg-white"
                >
                  {role.icon}
                  <span>{role.labelFallback}</span>
                </Button>
              ))}
            </div>
          </Card>
        )}

        <p className="text-center text-xs text-gray-400 mt-8">
          {t('login.terms') || 'By continuing, you agree to our Terms & Conditions'}
        </p>
      </div>
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}
