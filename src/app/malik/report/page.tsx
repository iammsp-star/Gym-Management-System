'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { gymConfig } from '@/config/gym.config';
import { formatINR, formatDate, cn } from '@/utils/helpers';
import { BarChart3, TrendingUp, DollarSign, Users, CreditCard, Calendar, Download, Clock, ArrowUpRight, ArrowDownRight, RotateCcw } from 'lucide-react';

interface DailyReport {
  total_collection: number;
  cash_collection: number;
  upi_collection: number;
  pending_amount: number;
  total_checkins: number;
  morning_checkins: number;
  evening_checkins: number;
  new_members: number;
  renewals: number;
  attendance_trend: { day: string; count: number }[];
}

export default function MalikReportPage() {
  const { user } = useAuthStore();
  const supabase = createClient();
  const [report, setReport] = useState<DailyReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReport();
  }, []);

  const fetchReport = async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Fetch today's fee collections
    const { data: feesData } = await supabase
      .from('memberships')
      .select('amount_paid, payment_mode, created_at')
      .gte('created_at', today.toISOString())
      .lt('created_at', tomorrow.toISOString());
    
    let cashCollection = 0;
    let upiCollection = 0;
    feesData?.forEach((f: { payment_mode: string; amount_paid: number }) => {
      if (f.payment_mode === 'Cash') cashCollection += f.amount_paid;
      else upiCollection += f.amount_paid;
    });

    // Fetch today's check-ins
    const { data: attendanceData } = await supabase
      .from('attendance')
      .select('check_in_time, batch')
      .gte('check_in_time', today.toISOString())
      .lt('check_in_time', tomorrow.toISOString());
    
    const morningCheckins = attendanceData?.filter((a: { batch: string }) => a.batch === 'Morning').length || 0;
    const eveningCheckins = attendanceData?.filter((a: { batch: string }) => a.batch === 'Evening').length || 0;

    // Fetch new members today
    const { data: newMembersData } = await supabase
      .from('users')
      .select('id', { count: 'exact' })
      .eq('role', 'member')
      .gte('created_at', today.toISOString())
      .lt('created_at', tomorrow.toISOString());

    // Fetch renewals today (memberships created today for existing members)
    const { data: renewalsData } = await supabase
      .from('memberships')
      .select('id', { count: 'exact' })
      .gte('created_at', today.toISOString())
      .lt('created_at', tomorrow.toISOString());

    // Fetch pending amount
    const { data: pendingData } = await supabase
      .from('memberships')
      .select('pending_amount')
      .eq('status', 'active');
    
    const totalPending = pendingData?.reduce((sum: number, m: { pending_amount?: number }) => sum + (m.pending_amount || 0), 0) || 0;

    // Fetch 7-day attendance trend
    const trend = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date(today);
      day.setDate(day.getDate() - i);
      const nextDay = new Date(day);
      nextDay.setDate(nextDay.getDate() + 1);
      
      const { count } = await supabase
        .from('attendance')
        .select('id', { count: 'exact', head: true })
        .gte('check_in_time', day.toISOString())
        .lt('check_in_time', nextDay.toISOString());
      
      trend.push({
        day: day.toLocaleDateString('en-IN', { weekday: 'short' }),
        count: count || 0,
      });
    }

    setReport({
      total_collection: cashCollection + upiCollection,
      cash_collection: cashCollection,
      upi_collection: upiCollection,
      pending_amount: totalPending,
      total_checkins: morningCheckins + eveningCheckins,
      morning_checkins: morningCheckins,
      evening_checkins: eveningCheckins,
      new_members: newMembersData?.length || 0,
      renewals: renewalsData?.length || 0,
      attendance_trend: trend,
    });
    setLoading(false);
  };

  const downloadReport = async () => {
    // Generate CSV
    const csv = [
      [`${gymConfig.gymName} - Daily Report`, formatDate(new Date())],
      [''],
      ['Metric', 'Value'],
      ["Today's Total Collection", formatINR(report?.total_collection || 0)],
      ['Cash Collection', formatINR(report?.cash_collection || 0)],
      ['UPI Collection', formatINR(report?.upi_collection || 0)],
      ['Total Pending', formatINR(report?.pending_amount || 0)],
      ["Today's Check-ins", report?.total_checkins || 0],
      ['Morning Batch', report?.morning_checkins || 0],
      ['Evening Batch', report?.evening_checkins || 0],
      ['New Members', report?.new_members || 0],
      ['Renewals', report?.renewals || 0],
      [''],
      ['7-Day Attendance Trend'],
      ['Day', 'Count'],
      ...(report?.attendance_trend.map(t => [t.day, t.count]) || []),
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aapka-gym-report-${formatDate(new Date()).replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <RoleLayout role="malik" title={t('report.title')}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
        </div>
      </RoleLayout>
    );
  }

  const trendMax = Math.max(...(report?.attendance_trend.map(t => t.count) || [0]), 1);

  return (
    <RoleLayout role="malik" title={t('report.title')} subtitle={formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}>
      {/* Main Stats */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <Card className="p-4 bg-gradient-to-r from-emerald-500 to-emerald-600">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm">{t('report.total_fees')}</p>
              <p className="text-2xl font-bold text-white">{formatINR(report?.total_collection || 0)}</p>
            </div>
            <DollarSign className="w-10 h-10 text-white/30" />
          </div>
          <div className="flex justify-between text-white/70 text-xs mt-2">
            <span>{t('report.cash')}: {formatINR(report?.cash_collection || 0)}</span>
            <span>{t('report.upi')}: {formatINR(report?.upi_collection || 0)}</span>
          </div>
        </Card>

        <Card className="p-4 bg-gradient-to-r from-amber-500 to-orange-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm">{t('report.pending')}</p>
              <p className="text-2xl font-bold text-white">{formatINR(report?.pending_amount || 0)}</p>
            </div>
            <CreditCard className="w-10 h-10 text-white/30" />
          </div>
        </Card>

        <Card className="p-4 bg-gradient-to-r from-blue-500 to-indigo-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm">{t('report.checkins')}</p>
              <p className="text-2xl font-bold text-white">{report?.total_checkins || 0}</p>
            </div>
            <Users className="w-10 h-10 text-white/30" />
          </div>
          <div className="flex justify-between text-white/70 text-xs mt-2">
            <span>🌅 {report?.morning_checkins || 0}</span>
            <span>🌙 {report?.evening_checkins || 0}</span>
          </div>
        </Card>

        <Card className="p-4 bg-gradient-to-r from-purple-500 to-pink-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm">{t('report.new_members')}</p>
              <p className="text-2xl font-bold text-white">{report?.new_members || 0}</p>
            </div>
            <ArrowUpRight className="w-10 h-10 text-white/30" />
          </div>
          <p className="text-white/70 text-xs mt-2">{t('report.renewals')}: {report?.renewals || 0}</p>
        </Card>
      </div>

      {/* Attendance Trend Chart */}
      <Card className="mb-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-600" />
            {t('report.attendance_trend')}
          </h3>
          <Button variant="outline" size="sm" onClick={downloadReport}>
            <Download className="w-4 h-4 mr-1" />
            {t('report.download')}
          </Button>
        </div>
        
        <div className="h-48 flex items-end justify-around px-2">
          {report?.attendance_trend.map((item, i) => (
            <div key={i} className="flex flex-col items-center justify-end gap-2 flex-1 max-w-[50px] h-full">
              <div
                className="w-full bg-emerald-500 rounded-t transition-all duration-500 hover:bg-emerald-600"
                style={{ height: `${Math.max(4, Math.round((item.count / trendMax) * 140))}px` }}
              />
              <span className="text-xs font-medium text-gray-600">{item.count}</span>
              <span className="text-xs text-gray-400">{item.day}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Detailed Breakdown */}
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-600" />
            {t('common.collection_breakdown') || 'Collection Breakdown'}
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-green-600" />
                </div>
                <span className="font-medium text-gray-900">{t('report.cash')}</span>
              </div>
              <span className="font-bold text-green-600">{formatINR(report?.cash_collection || 0)}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-blue-600" />
                </div>
                <span className="font-medium text-gray-900">{t('report.upi')}</span>
              </div>
              <span className="font-bold text-blue-600">{formatINR(report?.upi_collection || 0)}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-amber-50 rounded-xl border border-amber-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-amber-600" />
                </div>
                <span className="font-medium text-gray-900">{t('report.pending')}</span>
              </div>
              <span className="font-bold text-amber-600">{formatINR(report?.pending_amount || 0)}</span>
            </div>
          </div>
        </Card>

        <Card>
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" />
            {t('common.member_activity') || 'Member Activity'}
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
                  <ArrowUpRight className="w-5 h-5 text-green-600" />
                </div>
                <span className="font-medium text-gray-900">{t('report.new_members')}</span>
              </div>
              <span className="font-bold text-green-600">{report?.new_members || 0}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                  <RotateCcw className="w-5 h-5 text-blue-600" />
                </div>
                <span className="font-medium text-gray-900">{t('report.renewals')}</span>
              </div>
              <span className="font-bold text-blue-600">{report?.renewals || 0}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
                  <Users className="w-5 h-5 text-purple-600" />
                </div>
                <span className="font-medium text-gray-900">{t('report.total_checkins_label') || 'Total Active Members'}</span>
              </div>
              <span className="font-bold text-purple-600">{report?.total_checkins || 0}</span>
            </div>
          </div>
        </Card>
      </div>
    </RoleLayout>
  );
}