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
import { formatDate, formatINR, getMembershipStatus, getGoalLabel, cn } from '@/utils/helpers';
import { useRouter } from 'next/navigation';
import { User, Calendar, Target, Scale, Flame, Zap, Settings, LogOut, Bell, Globe, CreditCard, History, ChevronRight, X, Utensils, QrCode, Dumbbell } from 'lucide-react';

export default function MemberProfilePage() {
  const { user, setUser, logout } = useAuthStore();
  const { language, setLanguage } = useLanguage();
  const supabase = createClient();
  const router = useRouter();
  const [membership, setMembership] = useState<any>(null);
  const [attendanceHistory, setAttendanceHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingWeight, setEditingWeight] = useState(false);
  const [weightValue, setWeightValue] = useState('');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    // Fetch membership
    const { data: membershipData } = await supabase
      .from('memberships')
      .select('*, plan:plans(*)')
      .eq('member_id', user!.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (membershipData) {
      setMembership({
        ...membershipData,
        status: getMembershipStatus(membershipData.end_date),
        daysLeft: Math.ceil((new Date(membershipData.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
      });
    }

    // Fetch attendance history
    const { data: attendanceData } = await supabase
      .from('attendance')
      .select('*')
      .eq('member_id', user!.id)
      .order('check_in_time', { ascending: false })
      .limit(20);
    
    if (attendanceData) {
      setAttendanceHistory(attendanceData);
    }

    setWeightValue(user?.current_weight_kg?.toString() || '');
    setLoading(false);
  };

  const handleWeightSave = async () => {
    const weight = parseFloat(weightValue);
    if (isNaN(weight)) return;
    
    const { error } = await supabase
      .from('users')
      .update({ current_weight_kg: weight })
      .eq('id', user!.id);
    
    if (!error) {
      setUser({ ...user!, current_weight_kg: weight });
      setEditingWeight(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    logout();
    router.push('/login');
    router.refresh();
  };

  if (loading) {
    return (
      <RoleLayout role="member" title={t('profile.title')}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
        </div>
      </RoleLayout>
    );
  }

  const membershipStatus = membership?.status || 'expired';
  const goalInfo = getGoalLabel(user?.goal || 'fitness');

  return (
    <RoleLayout role="member" title={t('profile.title')}>
      {/* Profile Header */}
      <Card className="mb-4">
        <div className="flex items-center gap-4">
          <Avatar name={user?.full_name} size="xl" />
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-semibold text-gray-900 truncate">{user?.full_name}</h2>
            <p className="text-sm text-gray-500">+91 {user?.phone?.slice(-10)}</p>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant={goalInfo.color.replace('bg-', '').replace('-100', '').replace('-800', '') as any} className="text-xs">
                {goalInfo.icon} {goalInfo.label}
              </Badge>
              <StatusBadge status={membershipStatus} size="sm" />
            </div>
          </div>
        </div>
      </Card>

      {/* Membership Card */}
      {membership && (
        <Card className="mb-4">
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-600" />
            {t('profile.membership')}
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
              <div>
                <p className="text-sm text-gray-500">{t('profile.plan')}</p>
                <p className="font-medium text-gray-900">{membership.plan?.name}</p>
              </div>
              <StatusBadge status={membershipStatus} size="md" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-gray-50 rounded-xl">
                <p className="text-xs text-gray-500">{t('profile.validity')}</p>
                <p className="font-medium text-gray-900">{formatDate(membership.start_date)} - {formatDate(membership.end_date)}</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl">
                <p className="text-xs text-gray-500">{t('renewal.days_left')}</p>
                <p className="font-medium text-emerald-600">{membership.daysLeft} {t('common.days')}</p>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
              <div>
                <p className="text-sm text-gray-500">{t('common.amount_paid')}</p>
                <p className="font-medium text-gray-900">{formatINR(membership.amount_paid)}</p>
              </div>
              {membershipStatus !== 'expired' && (
                <Button variant="outline" size="sm" onClick={() => router.push('/member/home')}>
                  {t('common.renew') || 'Renew'}
                </Button>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Stats */}
      <Card className="mb-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Target className="w-5 h-5 text-emerald-600" />
          {t('common.stats') || 'Your Stats'}
        </h3>
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-3 bg-gray-50 rounded-xl">
            <p className="text-2xl font-bold text-emerald-600">{user?.streak_count || 0}</p>
            <p className="text-xs text-gray-500">{t('qr.streak')}</p>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded-xl">
            <p className="text-2xl font-bold text-blue-600">{attendanceHistory.length}</p>
            <p className="text-xs text-gray-500">{t('common.total_visits') || 'Total Visits'}</p>
          </div>
          <div className="text-center p-3 bg-gray-50 rounded-xl">
            <p className="text-2xl font-bold text-purple-600">{user?.current_weight_kg || '--'}</p>
            <p className="text-xs text-gray-500">{t('profile.weight')} (kg)</p>
          </div>
        </div>
      </Card>

      {/* Quick Actions */}
      <Card className="mb-4">
        <h3 className="font-semibold text-gray-900 mb-3">{t('common.quick_actions')}</h3>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" className="h-20 flex flex-col gap-2" onClick={() => router.push('/member/qr')}>
            <QrCode className="w-7 h-7 mx-auto" />
            <span className="text-sm">{t('nav.qr')}</span>
          </Button>
          <Button variant="outline" className="h-20 flex flex-col gap-2" onClick={() => router.push('/member/workout')}>
            <Dumbbell className="w-7 h-7 mx-auto" />
            <span className="text-sm">{t('nav.workout')}</span>
          </Button>
          <Button variant="outline" className="h-20 flex flex-col gap-2" onClick={() => router.push('/member/profile?tab=diet')}>
            <Utensils className="w-7 h-7 mx-auto" />
            <span className="text-sm">{t('nav.diet')}</span>
          </Button>
          <Button variant="outline" className="h-20 flex flex-col gap-2" onClick={() => setEditingWeight(true)}>
            <Scale className="w-7 h-7 mx-auto" />
            <span className="text-sm">{t('profile.update_weight')}</span>
          </Button>
        </div>
      </Card>

      {/* Settings */}
      <Card className="mb-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Settings className="w-5 h-5 text-emerald-600" />
          {t('profile.settings')}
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
                <p className="font-medium text-gray-900">{t('profile.notifications')}</p>
                <p className="text-sm text-gray-500">{t('profile.notifications_desc')}</p>
              </div>
            </div>
            <button
              onClick={() => setNotificationsEnabled(!notificationsEnabled)}
              className={cn('relative w-12 h-6 rounded-full transition-colors', notificationsEnabled ? 'bg-emerald-500' : 'bg-gray-300')}
              role="switch"
              aria-checked={notificationsEnabled}
            >
              <span className={cn('absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform', notificationsEnabled ? 'translate-x-6' : 'translate-x-0.5')} />
            </button>
          </div>
        </div>
      </Card>

      {/* Attendance History */}
      {attendanceHistory.length > 0 && (
        <Card className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <History className="w-5 h-5 text-emerald-600" />
              {t('profile.attendance_history')}
            </h3>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {attendanceHistory.slice(0, 10).map((record) => (
              <div key={record.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-3">
                  <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center text-sm font-medium', 
                    record.batch === 'Morning' ? 'bg-yellow-100 text-yellow-700' : 'bg-orange-100 text-orange-700'
                  )}>
                    {record.batch === 'Morning' ? '☀️' : '🌙'}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{formatDate(record.check_in_time)}</p>
                    <p className="text-xs text-gray-500">{formatDate(record.check_in_time, { hour: '2-digit', minute: '2-digit' })} · {record.batch}</p>
                  </div>
                </div>
                <Badge variant="success" size="sm" className="text-xs">
                  {record.method}
                </Badge>
              </div>
            ))}
          </div>
          {attendanceHistory.length > 10 && (
            <Button variant="ghost" size="sm" className="w-full mt-2">
              {t('common.view_all') || 'View All'} ({attendanceHistory.length})
            </Button>
          )}
        </Card>
      )}

      {/* Logout */}
      <Button 
        variant="danger" 
        fullWidth 
        onClick={handleLogout}
        className="mb-4"
      >
        <LogOut className="w-5 h-5 mr-2" />
        {t('profile.logout')}
      </Button>

      {/* Weight Edit Modal */}
      {editingWeight && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <Card className="w-full max-w-md animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">{t('profile.update_weight')}</h3>
              <Button variant="ghost" size="sm" onClick={() => setEditingWeight(false)}>
                <X className="w-5 h-5" />
              </Button>
            </div>
            <Input
              label={t('profile.weight_label') || 'Weight (kg)'}
              type="number"
              step="0.1"
              value={weightValue}
              onChange={(e) => setWeightValue(e.target.value)}
              placeholder="70.5"
              autoFocus
            />
            <div className="flex gap-3 mt-6">
              <Button variant="secondary" fullWidth onClick={() => setEditingWeight(false)}>
                {t('common.cancel')}
              </Button>
              <Button fullWidth onClick={handleWeightSave}>
                {t('common.save')}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </RoleLayout>
  );
}