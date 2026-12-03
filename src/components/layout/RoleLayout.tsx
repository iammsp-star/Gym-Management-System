'use client';

import { ReactNode } from 'react';
import { Header } from './Header';
import { BottomNavigation } from './BottomNavigation';
import { cn } from '@/utils/helpers';
import { Home, Users, RotateCcw, Settings, BarChart3, CreditCard } from 'lucide-react';

interface RoleLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
}

const ownerNavItems = [
  { href: '/owner/dashboard', label: 'Dashboard', icon: <BarChart3 className="w-6 h-6" /> },
  { href: '/owner/members', label: 'Members', icon: <Users className="w-6 h-6" /> },
  { href: '/owner/renewals', label: 'Renewals', icon: <RotateCcw className="w-6 h-6" /> },
  { href: '/owner/settings', label: 'Settings', icon: <Settings className="w-6 h-6" /> },
];

export function RoleLayout({ children, title, subtitle }: RoleLayoutProps) {
  return (
    <div className={cn('min-h-screen bg-gray-50 pb-20', 'safe-area-bottom')}>
      <Header title={title} subtitle={subtitle} showProfile={true} />
      <main className="pt-4 pb-24 px-4">
        {children}
      </main>
      <BottomNavigation items={ownerNavItems} />
    </div>
  );
}
