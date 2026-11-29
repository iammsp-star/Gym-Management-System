'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { RoleLayout } from '@/components/layout/RoleLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { useAuthStore } from '@/store/auth';
import { useLanguage, t } from '@/hooks/useLanguage';
import { gymConfig } from '@/config/gym.config';
import { cn, formatDate } from '@/utils/helpers';
import { Building, CreditCard, Bell, LogOut, Palette, Database, Download, Upload, Wifi, Trash2, CheckCircle, QrCode } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function MalikSettingsPage() {
  const { user, setUser, logout } = useAuthStore();
  const { language, setLanguage } = useLanguage();
  const router = useRouter();
  const supabase = createClient();
  const [gymName, setGymName] = useState(gymConfig.gymName);
  const [gymAddress, setGymAddress] = useState(gymConfig.address);
  const [gymPhone, setGymPhone] = useState(gymConfig.phone);
  const [gymEmail, setGymEmail] = useState(gymConfig.email);
  const [upiId, setUpiId] = useState(gymConfig.upiId);
  const [whatsappNumber, setWhatsAppNumber] = useState(gymConfig.whatsappNumber);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [autoBackup, setAutoBackup] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Load settings from localStorage
    const saved = localStorage.getItem('aapka-gym-settings');
    if (saved) {
      const settings = JSON.parse(saved);
      setGymName(settings.gymName || 'Aapka Gym');
      setGymAddress(settings.gymAddress || '');
      setGymPhone(settings.gymPhone || '');
      setGymEmail(settings.gymEmail || '');
      setUpiId(settings.upiId || 'aapkagym@upi');
      setWhatsAppNumber(settings.whatsappNumber || '');
      setNotificationsEnabled(settings.notificationsEnabled !== false);
      setAutoBackup(settings.autoBackup !== false);
      setDarkMode(settings.darkMode || false);
    }
    
    // Load user profile once on mount
    if (user?.id) {
      supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single()
        .then(({ data }: { data: typeof user | null }) => {
          if (data) setUser(data);
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const saveSettings = async () => {
    setSaving(true);
    
    const settings = {
      gymName,
      gymAddress,
      gymPhone,
      gymEmail,
      upiId,
      whatsappNumber,
      notificationsEnabled,
      autoBackup,
      darkMode,
    };
    
    localStorage.setItem('aapka-gym-settings', JSON.stringify(settings));
    
    // Apply dark mode
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    
    setSuccess(true);
    setTimeout(() => setSuccess(false), 2000);
    setSaving(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    logout();
    router.push('/login');
    router.refresh();
  };

  const exportData = async () => {
    // Export all data as JSON
    const { data: users } = await supabase.from('users').select('*');
    const { data: plans } = await supabase.from('plans').select('*');
    const { data: memberships } = await supabase.from('memberships').select('*');
    const { data: attendance } = await supabase.from('attendance').select('*');
    const { data: workouts } = await supabase.from('workouts').select('*');
    const { data: dietPlans } = await supabase.from('diet_plans').select('*');
    
    const exportData = {
      exportDate: new Date().toISOString(),
      gymName,
      users,
      plans,
      memberships,
      attendance,
      workouts,
      dietPlans,
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aapka-gym-backup-${formatDate(new Date()).replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        
        // Restore settings
        if (data.gymName) setGymName(data.gymName);
        if (data.gymAddress) setGymAddress(data.gymAddress);
        if (data.gymPhone) setGymPhone(data.gymPhone);
        if (data.gymEmail) setGymEmail(data.gymEmail);
        if (data.upiId) setUpiId(data.upiId);
        if (data.whatsappNumber) setWhatsAppNumber(data.whatsappNumber);
        if (data.notificationsEnabled !== undefined) setNotificationsEnabled(data.notificationsEnabled);
        if (data.autoBackup !== undefined) setAutoBackup(data.autoBackup);
        if (data.darkMode !== undefined) setDarkMode(data.darkMode);
        
        saveSettings();
      } catch (error) {
        console.error('Failed to import:', error);
        alert('Invalid backup file');
      }
    };
    reader.readAsText(file);
  };

  return (
    <RoleLayout role="malik" title={t('nav.settings')} subtitle={t('common.manage_settings') || 'Manage your gym settings'}>
      {/* Success Message */}
      {success && (
        <Card className="mb-4 border-emerald-200 bg-emerald-50 animate-slide-up">
          <div className="flex items-center gap-3 p-3">
            <CheckCircle className="w-6 h-6 text-emerald-500" />
            <p className="text-emerald-800">{t('common.settings_saved') || 'Settings saved successfully!'}</p>
          </div>
        </Card>
      )}

      {/* Gym Profile */}
      <Card className="mb-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <Building className="w-5 h-5 text-emerald-600" />
            {t('common.gym_profile') || 'Gym Profile'}
          </h3>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">{t('common.public_profile')}</span>
            <button className="relative w-10 h-5 rounded-full bg-emerald-500" />
          </div>
        </div>
        
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar name={gymName} size="xl" />
            <div className="flex-1">
              <Input
                label={t('common.gym_name') || 'Gym Name'}
                value={gymName}
                onChange={(e) => setGymName(e.target.value)}
                placeholder="Aapka Gym"
              />
            </div>
          </div>
          
          <Input
            label={t('common.address') || 'Address'}
            value={gymAddress}
            onChange={(e) => setGymAddress(e.target.value)}
            placeholder="123 Fitness Street, Your City"
          />
          
          <div className="grid grid-cols-2 gap-4">
            <Input
              label={t('common.phone') || 'Phone'}
              type="tel"
              value={gymPhone}
              onChange={(e) => setGymPhone(e.target.value)}
              placeholder="+91 98765 43210"
            />
            <Input
              label={t('common.email') || 'Email'}
              type="email"
              value={gymEmail}
              onChange={(e) => setGymEmail(e.target.value)}
              placeholder="hello@aapkagym.com"
            />
          </div>
        </div>
      </Card>

      {/* Payment Settings */}
      <Card className="mb-4">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-emerald-600" />
          {t('common.payment_settings') || 'Payment Settings'}
        </h3>
        
        <div className="space-y-4">
          <Input
            label={t('common.upi_id') || 'UPI ID'}
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            placeholder="aapkagym@upi"
            helperText={t('common.upi_id_help') || 'Used for receiving payments via UPI'}
          />
          
          <Input
            label={t('common.whatsapp_number') || 'WhatsApp Business Number'}
            type="tel"
            value={whatsappNumber}
            onChange={(e) => setWhatsAppNumber(e.target.value)}
            placeholder="+91 98765 43210"
            helperText={t('common.whatsapp_help') || 'Used for sending automated reminders and receipts'}
          />
        </div>
      </Card>

      {/* Notification Settings */}
      <Card className="mb-4">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Bell className="w-5 h-5 text-emerald-600" />
          {t('common.notification_settings') || 'Notifications'}
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
                <Bell className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{t('common.push_notifications') || 'Push Notifications'}</p>
                <p className="text-sm text-gray-500">{t('common.push_notifications_desc') || 'Receive notifications for new members, payments, and renewals'}</p>
              </div>
            </div>
            <button
              onClick={() => setNotificationsEnabled(!notificationsEnabled)}
              className={cn('relative w-12 h-6 rounded-full transition-colors', notificationsEnabled ? 'bg-emerald-500' : 'bg-gray-300')}
            >
              <span className={cn('absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform', notificationsEnabled ? 'translate-x-6' : 'translate-x-0.5')} />
            </button>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                <Wifi className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{t('common.auto_backup') || 'Auto Backup'}</p>
                <p className="text-sm text-gray-500">{t('common.auto_backup_desc') || 'Automatically backup data daily'}</p>
              </div>
            </div>
            <button
              onClick={() => setAutoBackup(!autoBackup)}
              className={cn('relative w-12 h-6 rounded-full transition-colors', autoBackup ? 'bg-emerald-500' : 'bg-gray-300')}
            >
              <span className={cn('absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform', autoBackup ? 'translate-x-6' : 'translate-x-0.5')} />
            </button>
          </div>
        </div>
      </Card>

      {/* Appearance */}
      <Card className="mb-4">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Palette className="w-5 h-5 text-emerald-600" />
          {t('common.appearance') || 'Appearance'}
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
                <Palette className="w-5 h-5 text-indigo-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{t('common.dark_mode') || 'Dark Mode'}</p>
                <p className="text-sm text-gray-500">{t('common.dark_mode_desc') || 'Use dark theme for the app'}</p>
              </div>
            </div>
            <button
              onClick={() => { setDarkMode(!darkMode); saveSettings(); }}
              className={cn('relative w-12 h-6 rounded-full transition-colors', darkMode ? 'bg-emerald-500' : 'bg-gray-300')}
            >
              <span className={cn('absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform', darkMode ? 'translate-x-6' : 'translate-x-0.5')} />
            </button>
          </div>
          
          <Select
            label={t('profile.language') || 'Language'}
            options={[
              { value: 'en', label: 'English' },
              { value: 'hi', label: 'हिंदी' },
            ]}
            value={language}
            onChange={(e) => setLanguage(e.target.value as any)}
          />
        </div>
      </Card>

      {/* Data Management */}
      <Card className="mb-4">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Database className="w-5 h-5 text-emerald-600" />
          {t('common.data_management') || 'Data Management'}
        </h3>
        
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={exportData}>
            <Download className="w-5 h-5 mr-2" />
            {t('common.export_data') || 'Export Data'}
          </Button>
          <div className="relative">
            <Button variant="outline" className="w-full">
              <Upload className="w-5 h-5 mr-2" />
              {t('common.import_data') || 'Import Data'}
            </Button>
            <input
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
        </div>
        
        <p className="text-xs text-gray-500 mt-3">{t('common.data_help') || 'Export creates a JSON backup of all your data. Import restores from a backup file.'}</p>
      </Card>

      {/* Gate QR Code */}
      <Card className="mb-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <QrCode className="w-5 h-5 text-emerald-600" />
          Gate Check-in QR Code
        </h3>
        <div className="flex items-center justify-between gap-4 p-4 bg-gray-50 rounded-xl">
          <div>
            <p className="font-medium text-gray-900">{gymName} Gate QR</p>
            <p className="text-xs text-gray-500 mt-1">Route: /member/qr?gate={gymConfig.gateQrCode}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const checkInUrl = `${window.location.origin}/member/qr?gate=${encodeURIComponent(gymConfig.gateQrCode)}`;
              const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="260" viewBox="0 0 240 260"><rect width="240" height="260" fill="#ffffff"/><rect x="20" y="20" width="200" height="200" fill="none" stroke="#059669" stroke-width="4"/><text x="120" y="120" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#111827">${gymName}</text><text x="120" y="145" text-anchor="middle" font-family="monospace" font-size="10" fill="#059669">${gymConfig.gateQrCode}</text><text x="120" y="242" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#6b7280">${checkInUrl}</text></svg>`;
              const blob = new Blob([svg], { type: 'image/svg+xml' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `${gymName.toLowerCase().replace(/\s+/g, '-')}-gate-qr.svg`;
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            <Download className="w-4 h-4 mr-1" />
            Download QR
          </Button>
        </div>
      </Card>

      {/* Danger Zone */}
      <Card className="mb-4 border-red-200 bg-red-50">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Trash2 className="w-5 h-5 text-red-600" />
          {t('common.danger_zone') || 'Danger Zone'}
        </h3>
        
        <div className="space-y-3">
          <Button variant="danger" fullWidth onClick={handleLogout}>
            <LogOut className="w-5 h-5 mr-2" />
            {t('profile.logout')}
          </Button>
          
          <p className="text-xs text-gray-500 text-center">{t('common.danger_warning') || 'These actions cannot be undone. Proceed with caution.'}</p>
        </div>
      </Card>

      {/* Save Button */}
      <Button fullWidth loading={saving} onClick={saveSettings}>
        <CheckCircle className="w-5 h-5 mr-2" />
        {saving ? t('common.saving') : t('common.save_settings')}
      </Button>
    </RoleLayout>
  );
}