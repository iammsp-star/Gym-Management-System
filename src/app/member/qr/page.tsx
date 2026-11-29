'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { gymConfig } from '@/config/gym.config';
import { formatDate, formatTime, getBatch, getDaysUntil, getMembershipStatus, cn } from '@/utils/helpers';
import { QrCode, Camera, CheckCircle, AlertCircle, Clock, Flame } from 'lucide-react';

const GYM_QR_DATA = gymConfig.gateQrCode;

export default function MemberQRPage() {
  const { user, setUser } = useAuthStore();
  useLanguage();
  const router = useRouter();
  const supabase = createClient();
  const [scanning, setScanning] = useState(false);
  const [lastScan, setLastScan] = useState<{ time: string; batch: string; success: boolean; reason?: string } | null>(null);
  const [membership, setMembership] = useState<{
    status: 'active' | 'expiring_soon' | 'expired';
    daysLeft: number;
    start_date: string;
    end_date: string;
    plan?: { name: string };
  } | null>(null);
  const [streak, setStreak] = useState(0);
  const [weeklyCheckins, setWeeklyCheckins] = useState<boolean[]>(Array(7).fill(false));
  const [loading, setLoading] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scanIntervalRef = useRef<NodeJS.Timeout | undefined>(undefined);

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
        daysLeft: getDaysUntil(membershipData.end_date),
      });
    }

    // Fetch streak and weekly check-ins
    const { data: attendanceData } = await supabase
      .from('attendance')
      .select('check_in_time')
      .eq('member_id', user!.id)
      .gte('check_in_time', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      .order('check_in_time', { ascending: false });
    
    if (attendanceData) {
      // Calculate streak
      let currentStreak = 0;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const checkInDates = new Set(
        attendanceData.map((a: { check_in_time: string }) => new Date(a.check_in_time).toDateString())
      );
      
      let checkDate = new Date(today);
      while (checkInDates.has(checkDate.toDateString())) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      }
      setStreak(currentStreak);

      // Weekly check-ins (Mon-Sun: 0=Mon .. 6=Sun)
      const mondayOffset = (today.getDay() + 6) % 7;
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - mondayOffset);

      const weekly = Array(7).fill(false);
      attendanceData.forEach((a: { check_in_time: string }) => {
        const date = new Date(a.check_in_time);
        const dayIndex = (date.getDay() + 6) % 7;
        if (date >= weekStart) {
          weekly[dayIndex] = true;
        }
      });
      setWeeklyCheckins(weekly);
    }
    
    setLoading(false);
  };

  const startScanner = async () => {
    if (!videoRef.current) return;
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setScanning(true);
      startScanLoop();
    } catch (error) {
      console.error('Camera error:', error);
      alert('Camera access denied. Please enable camera permissions.');
    }
  };

  const stopScanner = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setScanning(false);
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
    }
  };

  const startScanLoop = () => {
    scanIntervalRef.current = setInterval(() => {
      if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
        scanQRCode();
      }
    }, 1000);
  };

  const scanQRCode = () => {
    const video = videoRef.current;
    if (!video) return;
    
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.drawImage(video, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    
    // Simple QR code detection simulation
    // In production, use a proper QR code library like jsQR
    const code = detectQRCode(imageData);
    
    if (code === GYM_QR_DATA) {
      handleCheckIn();
    }
  };

  // Simulated QR detection - in production use jsQR or similar
  const detectQRCode = (imageData: ImageData): string | null => {
    // This is a placeholder - real implementation would use jsQR
    // For demo purposes, we'll simulate a successful scan after 2 seconds
    return null;
  };

  const handleCheckIn = async () => {
    stopScanner();
    
    const now = new Date();
    const batch = getBatch(now.toISOString());
    
    // Check if already checked in today
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    
    const { data: existing } = await supabase
      .from('attendance')
      .select('id')
      .eq('member_id', user!.id)
      .gte('check_in_time', todayStart.toISOString())
      .limit(1);
    
    if (existing && existing.length > 0) {
      setLastScan({
        time: formatTime(now),
        batch,
        success: false,
        reason: 'Already checked in today! Duplicate scan prevented.',
      });
      return;
    }

    // Check membership status
    if (membership && membership.status === 'expired') {
      setLastScan({
        time: formatTime(now),
        batch,
        success: false,
        reason: 'Membership expired! Please renew at reception.',
      });
      return;
    }

    // Insert attendance
    const { error } = await supabase.from('attendance').insert({
      member_id: user!.id,
      check_in_time: now.toISOString(),
      batch,
      method: 'QR',
    });

    if (!error) {
      const nextStreak = streak + 1;
      setLastScan({
        time: formatTime(now),
        batch,
        success: true,
      });
      setStreak(nextStreak);

      // Update weekly check-ins (Mon=0..Sun=6)
      const dayIndex = (now.getDay() + 6) % 7;
      setWeeklyCheckins(prev => {
        const next = [...prev];
        next[dayIndex] = true;
        return next;
      });

      // Update user streak and last_visit_at in database
      await supabase
        .from('users')
        .update({ streak_count: nextStreak, last_visit_at: now.toISOString() })
        .eq('id', user!.id);
      if (user) {
        setUser({ ...user, streak_count: nextStreak, last_visit_at: now.toISOString() });
      }
    } else {
      setLastScan({
        time: formatTime(now),
        batch,
        success: false,
        reason: error.message,
      });
    }
  };

  const handleManualCheckIn = async () => {
    await handleCheckIn();
  };

  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  if (loading) {
    return (
      <RoleLayout role="member" title={t('nav.qr')}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
        </div>
      </RoleLayout>
    );
  }

  const membershipStatus = membership?.status || 'expired';
  const isExpired = membershipStatus === 'expired';
  const isExpiringSoon = membershipStatus === 'expiring_soon';

  return (
    <RoleLayout role="member" title={t('qr.title')} subtitle={isExpired ? t('qr.expired_plan') : ''}>
      {/* Streak Card */}
      <Card className="mb-4 bg-gradient-to-r from-emerald-500 to-emerald-600">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center">
              <Flame className="w-8 h-8 text-white" />
            </div>
            <div>
              <p className="text-white/80 text-sm">{t('qr.streak')}</p>
              <p className="text-4xl font-bold text-white">{streak}</p>
              <p className="text-white/70 text-sm">{streak === 1 ? 'day' : 'days'} {t('common.in_a_row') || 'in a row'}</p>
            </div>
          </div>
          {isExpired && (
            <Badge variant="danger" className="text-base px-4 py-2">
              {t('qr.expired_plan')}
            </Badge>
          )}
        </div>
      </Card>

      {/* Weekly Tracker */}
      <Card className="mb-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900">{t('qr.weekly_tracker')}</h3>
          <span className="text-sm text-gray-500">{t('common.this_week')}</span>
        </div>
        <div className="flex justify-between items-end h-20">
          {weeklyCheckins.map((checked, i) => (
            <div key={i} className="flex flex-col items-center gap-2 flex-1">
              <span className="text-xs text-gray-500">{days[i]}</span>
              <div className={cn(
                'w-10 h-10 rounded-xl flex items-center justify-center transition-all',
                checked 
                  ? 'bg-emerald-100' 
                  : 'bg-gray-100'
              )}>
                {checked ? (
                  <CheckCircle className="w-6 h-6 text-emerald-500" />
                ) : (
                  <div className="w-3 h-3 rounded-full bg-gray-300" />
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* QR Scanner */}
      <Card className="mb-4">
        <div className="relative aspect-square rounded-xl overflow-hidden bg-gray-100">
          {scanning && videoRef.current && (
            <video 
              ref={videoRef} 
              className="w-full h-full object-cover" 
              playsInline 
              muted
            />
          )}
          {!scanning && (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
              <div className="w-32 h-32 rounded-2xl bg-emerald-100 flex items-center justify-center mb-4">
                <QrCode className="w-16 h-16 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">
                {t('qr.scan_button')}
              </h3>
              <p className="text-gray-500 text-sm mb-6">
                {t('qr.scan_instruction') || 'Point camera at the gym gate QR code'}
              </p>
              <Button 
                size="lg" 
                onClick={startScanner}
                className="w-full max-w-xs"
              >
                <Camera className="w-5 h-5 mr-2" />
                {t('qr.start_scanning') || 'Start Scanning'}
              </Button>
            </div>
          )}
          
          {/* Scanner Overlay */}
          {scanning && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-48 h-48 border-2 border-emerald-500 rounded-xl relative">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-500 text-white text-xs px-2 py-1 rounded">
                  {t('qr.align_qr') || 'Align QR code'}
                </div>
                {/* Corner indicators */}
                <div className="absolute -top-2 -left-2 w-4 h-4 border-t-2 border-l-2 border-emerald-500 rounded-tl-md" />
                <div className="absolute -top-2 -right-2 w-4 h-4 border-t-2 border-r-2 border-emerald-500 rounded-tr-md" />
                <div className="absolute -bottom-2 -left-2 w-4 h-4 border-b-2 border-l-2 border-emerald-500 rounded-bl-md" />
                <div className="absolute -bottom-2 -right-2 w-4 h-4 border-b-2 border-r-2 border-emerald-500 rounded-br-md" />
              </div>
            </div>
          )}
          
          {/* Scanning indicator */}
          {scanning && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-white/90 px-4 py-2 rounded-full shadow-lg">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-sm font-medium text-gray-700">{t('qr.scanning') || 'Scanning...'}</span>
            </div>
          )}
        </div>
        
        <div className="mt-4 flex gap-2">
          <Button variant="outline" fullWidth onClick={scanning ? stopScanner : startScanner}>
            {scanning ? t('qr.stop_scanning') : t('qr.start_scanning')}
          </Button>
          <Button variant="secondary" fullWidth onClick={handleManualCheckIn}>
            {t('qr.manual_entry')}
          </Button>
        </div>
      </Card>

      {/* Last Scan Result */}
      {lastScan && (
        <Card className={cn('mb-4 animate-slide-up', lastScan.success ? 'border-emerald-200' : 'border-red-200')}>
          <div className="flex items-center gap-3 p-3 rounded-xl" style={{ backgroundColor: lastScan.success ? '#ecfdf5' : '#fef2f2' }}>
            <div className={cn('w-10 h-10 rounded-full flex items-center justify-center', lastScan.success ? 'bg-emerald-100' : 'bg-red-100')}>
              {lastScan.success ? (
                <CheckCircle className="w-6 h-6 text-emerald-500" />
              ) : (
                <AlertCircle className="w-6 h-6 text-red-500" />
              )}
            </div>
            <div className="flex-1">
              <p className={cn('font-medium', lastScan.success ? 'text-emerald-800' : 'text-red-800')}>
                {lastScan.success ? t('qr.success') : (lastScan.reason || t('qr.already_checked_in') || 'Already checked in')}
              </p>
              <p className={cn('text-sm', lastScan.success ? 'text-emerald-600' : 'text-red-600')}>
                {lastScan.time} · {lastScan.batch} {t('qr.batch')}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Membership Status Alert */}
      {(isExpired || isExpiringSoon) && membership && (
        <Card className={cn('border-2', isExpired ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50')}>
          <div className="flex items-start gap-3">
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', isExpired ? 'bg-red-100' : 'bg-amber-100')}>
              {isExpired ? (
                <AlertCircle className="w-5 h-5 text-red-500" />
              ) : (
                <Clock className="w-5 h-5 text-amber-500" />
              )}
            </div>
            <div className="flex-1">
              <h4 className={cn('font-semibold', isExpired ? 'text-red-800' : 'text-amber-800')}>
                {isExpired ? t('qr.expired_plan') : t('renewal.expiring_soon')}
              </h4>
              <p className={cn('text-sm mt-1', isExpired ? 'text-red-600' : 'text-amber-600')}>
                {isExpired 
                  ? t('qr.plan_expired_msg') || 'Your plan has expired. Please renew to continue.' 
                  : `${t('renewal.days_left')} ${membership.daysLeft} ${t('common.days')}`}
              </p>
              <Button 
                variant={isExpired ? 'danger' : 'outline'} 
                size="sm" 
                className="mt-3"
                onClick={() => router.push('/member/home')}
              >
                {isExpired ? t('qr.renew_now') : t('renewal.renew_now')}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Membership Info */}
      {membership && !isExpired && (
        <Card>
          <h3 className="font-semibold text-gray-900 mb-3">{t('profile.membership')}</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">{t('profile.plan')}</span>
              <span className="font-medium">{membership.plan?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">{t('profile.validity')}</span>
              <span className="font-medium">{formatDate(membership.start_date)} - {formatDate(membership.end_date)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">{t('renewal.days_left')}</span>
              <span className="font-medium text-emerald-600">{membership.daysLeft} {t('common.days')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">{t('profile.status')}</span>
              <StatusBadge status={membershipStatus} size="sm" />
            </div>
          </div>
        </Card>
      )}
    </RoleLayout>
  );
}