'use client';

import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { LogOut, Globe, Dumbbell } from 'lucide-react';

export default function TrainerProfilePage() {
  const { user, logout } = useAuthStore();
  const { language, setLanguage } = useLanguage();
  const router = useRouter();
  const supabase = createClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    logout();
    router.push('/login');
    router.refresh();
  };

  return (
    <RoleLayout role="trainer" title={t('nav.profile') || 'Profile'}>
      <Card className="mb-4">
        <div className="flex items-center gap-4">
          <Avatar name={user?.full_name || 'Trainer'} size="xl" />
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{user?.full_name || 'Trainer'}</h2>
            <p className="text-sm text-gray-500">{user?.phone || ''}</p>
            <span className="inline-flex items-center gap-1 mt-2 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">
              <Dumbbell className="w-3.5 h-3.5" />
              Trainer
            </span>
          </div>
        </div>
      </Card>

      <Card className="mb-4">
        <div className="flex items-center justify-between py-2">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-blue-600" />
            <span className="font-medium text-gray-900">{t('profile.language')}</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}>
            {language === 'en' ? 'हिंदी' : 'EN'}
          </Button>
        </div>
      </Card>

      <Button variant="danger" fullWidth onClick={handleLogout}>
        <LogOut className="w-5 h-5 mr-2" />
        {t('profile.logout')}
      </Button>
    </RoleLayout>
  );
}

