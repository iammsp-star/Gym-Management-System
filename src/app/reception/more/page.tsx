'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { formatDate, formatINR, getMembershipStatus, getDaysUntil, cn } from '@/utils/helpers';
import { Users, Settings, CreditCard, Calendar, Bell, Download, Shield, LogOut, Building, Info, ArrowRight, RotateCcw, BarChart3, Globe } from 'lucide-react';

export default function ReceptionMorePage() {
  const { user, logout } = useAuthStore();
  const { language, setLanguage } = useLanguage();
  const router = useRouter();
  const supabase = createClient();
  const [stats, setStats] = useState({ totalMembers: 0, activeMembers: 0, expiringSoon: 0, expired: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    const { count: total } = await supabase.from('users').select('id', { count: 'exact', head: true }).eq('role', 'member');
    const { data: memberships } = await supabase.from('memberships').select('status');
    
    let active = 0, expiring = 0, expired = 0;
    memberships?.forEach((m: { status: string }) => {
      if (m.status === 'active') active++;
      else if (m.status === 'expiring_soon') expiring++;
      else expired++;
    });
    
    setStats({ totalMembers: total || 0, activeMembers: active, expiringSoon: expiring, expired });
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    logout();
    router.push('/login');
    router.refresh();
  };

  return (
    <RoleLayout role="reception" title={t('nav.more')} subtitle={t('common.manage_settings') || 'Manage settings & view reports'}>
      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <Card className="p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">{stats.totalMembers}</p>
          <p className="text-xs text-gray-500">{t('common.total_members')}</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-2xl font-bold text-green-600">{stats.activeMembers}</p>
          <p className="text-xs text-gray-500">{t('common.active_members')}</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-2xl font-bold text-amber-600">{stats.expiringSoon}</p>
          <p className="text-xs text-gray-500">{t('common.expiring_soon')}</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-2xl font-bold text-red-600">{stats.expired}</p>
          <p className="text-xs text-gray-500">{t('common.expired')}</p>
        </Card>
      </div>

      {/* Settings Sections */}
      <Card className="mb-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Settings className="w-5 h-5 text-emerald-600" />
          {t('common.general_settings')}
        </h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                <Globe className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{t('profile.language')}</p>
                <p className="text-sm text-gray-500">{language === 'en' ? 'English' : 'हिंदी'}</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}>
              {language === 'en' ? 'हिंदी' : 'EN'}
            </Button>
          </div>
          
          <div className="flex items-center justify-between py-2 border-t border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
                <Bell className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{t('common.notifications')}</p>
                <p className="text-sm text-gray-500">{t('common.notification_desc')}</p>
              </div>
            </div>
            <button className="relative w-12 h-6 rounded-full bg-emerald-500" />
          </div>
        </div>
      </Card>

      {/* Quick Actions */}
      <Card className="mb-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <ArrowRight className="w-5 h-5 text-emerald-600" />
          {t('common.quick_actions')}
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" className="h-20 flex flex-col gap-2" onClick={() => router.push('/reception/attendance')}>
            <Calendar className="w-7 h-7 mx-auto" />
            <span className="text-sm">{t('nav.attendance')}</span>
          </Button>
          <Button variant="outline" className="h-20 flex flex-col gap-2" onClick={() => router.push('/reception/fees')}>
            <CreditCard className="w-7 h-7 mx-auto" />
            <span className="text-sm">{t('nav.fees')}</span>
          </Button>
          <Button variant="outline" className="h-20 flex flex-col gap-2" onClick={() => router.push('/reception/renewal')}>
            <RotateCcw className="w-7 h-7 mx-auto" />
            <span className="text-sm">{t('nav.renewal')}</span>
          </Button>
          <Button variant="outline" className="h-20 flex flex-col gap-2" onClick={() => router.push('/malik/report')}>
            <BarChart3 className="w-7 h-7 mx-auto" />
            <span className="text-sm">{t('nav.report')}</span>
          </Button>
        </div>
      </Card>

      {/* Gym Info */}
      <Card className="mb-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Building className="w-5 h-5 text-emerald-600" />
          {t('common.gym_info') || 'Gym Information'}
        </h3>
        <div className="space-y-3 text-sm">
          <div className="flex justify-between p-3 bg-gray-50 rounded-xl">
            <span className="text-gray-500">{t('common.gym_name')}</span>
            <span className="font-medium">Aapka Gym</span>
          </div>
          <div className="flex justify-between p-3 bg-gray-50 rounded-xl">
            <span className="text-gray-500">{t('common.address')}</span>
            <span className="font-medium">123 Fitness Street, Your City</span>
          </div>
          <div className="flex justify-between p-3 bg-gray-50 rounded-xl">
            <span className="text-gray-500">{t('common.phone')}</span>
            <span className="font-medium">+91 98765 43210</span>
          </div>
          <div className="flex justify-between p-3 bg-gray-50 rounded-xl">
            <span className="text-gray-500">{t('common.email')}</span>
            <span className="font-medium">hello@aapkagym.com</span>
          </div>
          <div className="flex justify-between p-3 bg-gray-50 rounded-xl">
            <span className="text-gray-500">{t('common.timings')}</span>
            <span className="font-medium">5:00 AM - 11:00 PM</span>
          </div>
        </div>
      </Card>

      {/* About */}
      <Card className="mb-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Info className="w-5 h-5 text-emerald-600" />
          {t('common.about') || 'About'}
        </h3>
        <div className="space-y-2 text-sm text-gray-600">
          <p>{t('common.about_desc') || 'Aapka Gym - Smart gym management for modern Indian gyms. Built with ❤️ for fitness enthusiasts.'}</p>
          <p className="text-xs text-gray-400">Version 1.0.0</p>
        </div>
      </Card>

      {/* Logout */}
      <Button variant="danger" fullWidth onClick={handleLogout}>
        <LogOut className="w-5 h-5 mr-2" />
        {t('profile.logout')}
      </Button>
    </RoleLayout>
  );
}