'use client';

import { ReactNode } from 'react';
import { Header } from './Header';
import { BottomNavigation } from './BottomNavigation';
import { cn } from '@/utils/helpers';
import { Home, Dumbbell, QrCode, User, Calendar, CreditCard, RotateCcw, MoreHorizontal, Users, ClipboardList, Utensils, BarChart3, UserX, Settings } from 'lucide-react';

interface RoleLayoutProps {
  children: ReactNode;
  role: 'member' | 'reception' | 'trainer' | 'malik';
  title: string;
  subtitle?: string;
}

const roleNavItems: Record<string, Array<{ href: string; label: string; icon: ReactNode }>> = {
  member: [
    { href: '/member/home', label: 'Home', icon: <Home className="w-6 h-6" /> },
    { href: '/member/workout', label: 'Workout', icon: <Dumbbell className="w-6 h-6" /> },
    { href: '/member/qr', label: 'QR Scan', icon: <QrCode className="w-6 h-6" /> },
    { href: '/member/profile', label: 'Profile', icon: <User className="w-6 h-6" /> },
  ],
  reception: [
    { href: '/reception/attendance', label: 'Attendance', icon: <Calendar className="w-6 h-6" /> },
    { href: '/reception/fees', label: 'Fees', icon: <CreditCard className="w-6 h-6" /> },
    { href: '/reception/renewal', label: 'Renewal', icon: <RotateCcw className="w-6 h-6" /> },
    { href: '/reception/more', label: 'More', icon: <MoreHorizontal className="w-6 h-6" /> },
  ],
  trainer: [
    { href: '/trainer/members', label: 'Members', icon: <Users className="w-6 h-6" /> },
    { href: '/trainer/plans', label: 'Workouts', icon: <ClipboardList className="w-6 h-6" /> },
    { href: '/trainer/diet', label: 'Diet', icon: <Utensils className="w-6 h-6" /> },
    { href: '/trainer/profile', label: 'Profile', icon: <User className="w-6 h-6" /> },
  ],
  malik: [
    { href: '/malik/report', label: 'Report', icon: <BarChart3 className="w-6 h-6" /> },
    { href: '/malik/members', label: 'Members', icon: <Users className="w-6 h-6" /> },
    { href: '/malik/fees', label: 'Fees', icon: <CreditCard className="w-6 h-6" /> },
    { href: '/malik/settings', label: 'Settings', icon: <Settings className="w-6 h-6" /> },
  ],
};

export function RoleLayout({ children, role, title, subtitle }: RoleLayoutProps) {
  const navItems = roleNavItems[role];
  
  return (
    <div className={cn('min-h-screen bg-gray-50 pb-20', 'safe-area-bottom')}>
      <Header title={title} subtitle={subtitle} showProfile={true} />
      <main className="pt-4 pb-24 px-4">
        {children}
      </main>
      <BottomNavigation items={navItems} />
    </div>
  );
}