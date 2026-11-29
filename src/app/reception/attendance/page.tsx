'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Header } from '@/components/layout/Header';
import { Card } from '@/components/ui/Card';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { formatTime, getBatch, cn } from '@/utils/helpers';
import { Calendar, Sun, Moon, UserCheck, TrendingUp, RefreshCw, Clock, Users } from 'lucide-react';

interface CheckIn {
  id: string;
  member_id: string;
  check_in_time: string;
  batch: 'Morning' | 'Evening';
  method: 'QR' | 'Manual';
  member: {
    id: string;
    full_name: string;
    phone: string;
    assigned_trainer_id: string | null;
  };
}

export default function ReceptionAttendancePage() {
  const { user } = useAuthStore();
  const supabase = createClient();
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [stats, setStats] = useState({ total: 0, morning: 0, evening: 0 });
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    fetchAttendance();
    
    if (autoRefresh) {
      const interval = setInterval(fetchAttendance, 10000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const fetchAttendance = async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const { data } = await supabase
      .from('attendance')
      .select(`
        *,
        member:users!member_id(id, full_name, phone, assigned_trainer_id)
      `)
      .gte('check_in_time', today.toISOString())
      .order('check_in_time', { ascending: false });
    
    if (data) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const formatted = data.map((item: any) => ({
        ...item,
        member: item.member as CheckIn['member'],
      })) as CheckIn[];
      
      setCheckIns(formatted);
      setStats({
        total: formatted.length,
        morning: formatted.filter(c => c.batch === 'Morning').length,
        evening: formatted.filter(c => c.batch === 'Evening').length,
      });
    }
    setLoading(false);
  };

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <RoleLayout role="reception" title={t('attendance.title')} subtitle={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}>
      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <Card className="p-4 text-center bg-gradient-to-r from-emerald-500 to-emerald-600">
          <p className="text-white/80 text-sm mb-1">{t('attendance.total_today')}</p>
          <p className="text-3xl font-bold text-white">{stats.total}</p>
        </Card>
        <Card className="p-4 text-center bg-gradient-to-r from-yellow-500 to-orange-500">
          <p className="text-white/80 text-sm mb-1">{t('attendance.morning')}</p>
          <p className="text-3xl font-bold text-white">{stats.morning}</p>
        </Card>
        <Card className="p-4 text-center bg-gradient-to-r from-orange-500 to-red-500">
          <p className="text-white/80 text-sm mb-1">{t('attendance.evening')}</p>
          <p className="text-3xl font-bold text-white">{stats.evening}</p>
        </Card>
      </div>

      {/* Controls */}
      <Card className="mb-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-emerald-600" />
            {t('attendance.live_feed')}
          </h3>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
              />
              {t('common.auto_refresh') || 'Auto Refresh'}
            </label>
            <Button variant="outline" size="sm" onClick={fetchAttendance}>
              <RefreshCw className="w-4 h-4 mr-1" />
              {t('common.refresh')}
            </Button>
          </div>
        </div>
      </Card>

      {/* Live Feed */}
      <Card>
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
          </div>
        ) : checkIns.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <Calendar className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500">{t('attendance.no_checkins')}</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[50vh] overflow-y-auto">
            {checkIns.map((checkIn) => (
              <div 
                key={checkIn.id} 
                className={cn('flex items-center gap-3 p-3 rounded-xl border transition-all animate-slide-up',
                  checkIn.batch === 'Morning' ? 'bg-yellow-50 border-yellow-100' : 'bg-orange-50 border-orange-100'
                )}
              >
                <Avatar name={checkIn.member.full_name} size="md" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900 truncate">{checkIn.member.full_name}</p>
                    {checkIn.member.assigned_trainer_id && (
                      <Badge variant="info" size="sm">{t('attendance.trainer_badge')}</Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 truncate">+91 {checkIn.member.phone.slice(-10)}</p>
                </div>
                <div className="flex items-center gap-3 text-right">
                  <div className={cn('px-3 py-1 rounded-full text-xs font-medium',
                    checkIn.batch === 'Morning' ? 'bg-yellow-100 text-yellow-700' : 'bg-orange-100 text-orange-700'
                  )}>
                    {checkIn.batch === 'Morning' ? <Sun className="w-3 h-3 inline mr-1" /> : <Moon className="w-3 h-3 inline mr-1" />}
                    {checkIn.batch}
                  </div>
                  <span className="text-sm text-gray-500">{formatTime(checkIn.check_in_time)}</span>
                  <Badge variant="outline" size="sm" className="text-xs">{checkIn.method}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </RoleLayout>
  );
}