'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { DEMO_USERS, setDemoCookie } from '@/lib/demo-client';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { gymConfig } from '@/config/gym.config';
import { cn } from '@/utils/helpers';
import type { UserRole } from '@/types';
import { Users, Smartphone, Dumbbell, Crown, Check, ArrowRight, Sparkles } from 'lucide-react';

const roles: Array<{ value: UserRole; labelKey: string; labelFallback: string; icon: React.ReactNode; descriptionKey: string; descriptionFallback: string }> = [
  { value: 'member', labelKey: 'landing.member', labelFallback: 'Member', icon: <Users className="w-6 h-6" />, descriptionKey: 'landing.member_desc', descriptionFallback: 'Track workouts, view diet plans, mark attendance via QR' },
  { value: 'reception', labelKey: 'landing.reception', labelFallback: 'Reception', icon: <Smartphone className="w-6 h-6" />, descriptionKey: 'landing.reception_desc', descriptionFallback: 'Manage check-ins, collect fees, renew memberships' },
  { value: 'trainer', labelKey: 'landing.trainer', labelFallback: 'Trainer', icon: <Dumbbell className="w-6 h-6" />, descriptionKey: 'landing.trainer_desc', descriptionFallback: 'Create workout & diet plans, track member progress' },
  { value: 'malik', labelKey: 'landing.malik', labelFallback: 'Malik (Owner)', icon: <Crown className="w-6 h-6" />, descriptionKey: 'landing.malik_desc', descriptionFallback: 'Full business overview, revenue, staff & member analytics' },
];

const roleRoutes: Record<UserRole, string> = {
  member: '/member/home',
  reception: '/reception/attendance',
  trainer: '/trainer/members',
  malik: '/malik/report',
};

const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

function LandingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { language, setLanguage } = useLanguage();
  const { setUser, setSession } = useAuthStore();
  const supabase = createClient();
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [loadingRole, setLoadingRole] = useState<UserRole | null>(null);
  const [showDemoNotice, setShowDemoNotice] = useState(false);

  const handleRoleClick = async (role: UserRole) => {
    setSelectedRole(role);
    
    if (isDemoMode) {
      setLoadingRole(role);
      await handleDemoQuickLogin(role);
    } else {
      router.push(`/login?role=${role}`);
    }
  };

  const handleDemoQuickLogin = async (role: UserRole) => {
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
    setLoadingRole(null);
  };

  useEffect(() => {
    const roleParam = searchParams.get('role');
    if (roleParam && roles.some(r => r.value === roleParam)) {
      setSelectedRole(roleParam as UserRole);
    }
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white border-b border-gray-100 px-4 py-3">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'var(--primary)' }}>
              <Dumbbell className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">{gymConfig.gymName}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
            className="text-gray-600 hover:text-gray-900"
          >
            {language === 'en' ? 'हिंदी' : 'EN'}
          </Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col max-w-md mx-auto w-full px-4 py-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-2xl mb-4" style={{ backgroundColor: 'var(--primary-light)' }}>
            <Dumbbell className="w-12 h-12" style={{ color: 'var(--primary)' }} />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">{gymConfig.gymName}</h1>
          <p className="text-gray-500 mt-2">{gymConfig.tagline}</p>
          {isDemoMode && (
            <div className="mt-3 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">
              <Sparkles className="w-3 h-3" />
              <span>{t('landing.demo_mode') || 'Demo Mode'}</span>
            </div>
          )}
        </div>

        <p className="text-center text-gray-600 mb-8 px-4">
          {t('landing.choose_role') || 'Choose your role to continue'}
        </p>

        <div className="grid grid-cols-2 gap-4 mb-8">
          {roles.map((role) => (
            <button
              key={role.value}
              onClick={() => handleRoleClick(role.value)}
              disabled={loadingRole !== null}
              className={cn(
                'relative p-5 rounded-2xl border-2 transition-all duration-200 min-h-[140px] flex flex-col items-center justify-center text-center',
                selectedRole === role.value
                  ? 'border-emerald-500 bg-emerald-50 shadow-lg shadow-emerald-100'
                  : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50',
                loadingRole === role.value && 'opacity-75 cursor-wait'
              )}
            >
              {selectedRole === role.value && (
                <div className="absolute top-2 right-2">
                  <Check className="w-5 h-5 text-emerald-500" />
                </div>
              )}
              <div
                className={cn(
                  'w-14 h-14 rounded-xl flex items-center justify-center mb-3',
                  selectedRole === role.value
                    ? 'bg-emerald-100 text-emerald-600'
                    : 'bg-gray-100 text-gray-600'
                )}
              >
                {role.icon}
              </div>
              <span className="font-semibold text-gray-900 text-base">{t(role.labelKey) || role.labelFallback}</span>
              <p className="text-xs text-gray-500 mt-1 px-2 line-clamp-2">{t(role.descriptionKey) || role.descriptionFallback}</p>
              {loadingRole === role.value && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-2xl">
                  <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </button>
          ))}
        </div>

        {selectedRole && !isDemoMode && !loadingRole && (
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-xl">
            <p className="text-sm text-blue-800 text-center mb-3">
              {t('landing.redirecting') || 'Redirecting to login...'}
            </p>
            <Button fullWidth size="lg" onClick={() => router.push(`/login?role=${selectedRole}`)}>
              <ArrowRight className="w-4 h-4 mr-2" />
              {t('landing.continue_to_login') || 'Continue to Login'}
            </Button>
          </div>
        )}

        {isDemoMode && (
          <div className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800 mb-3 text-center">
              {t('landing.instant_access') || 'Instant Demo Access'}
            </p>
            <p className="text-sm text-emerald-700 text-center mb-4">
              {t('landing.no_otp') || 'No OTP, no password — tap any role above to enter instantly'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {roles.map((role) => (
                <Button
                  key={role.value}
                  variant="outline"
                  size="sm"
                  onClick={() => handleDemoQuickLogin(role.value)}
                  disabled={loadingRole !== null}
                  className="min-h-[44px] justify-start gap-2 bg-white"
                >
                  {role.icon}
                  <span>{t(role.labelKey) || role.labelFallback}</span>
                </Button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-auto pt-8 text-center">
          <p className="text-xs text-gray-400">
            {t('landing.terms') || 'By continuing, you agree to our Terms & Conditions'}
          </p>
        </div>
      </main>
    </div>
  );
}

export default function LandingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center">Loading...</div>}>
      <LandingContent />
    </Suspense>
  );
}
