'use client';

import { ReactNode } from 'react';
import { cn } from '@/utils/helpers';
import { Header } from './Header';

interface AuthLayoutProps {
  children: ReactNode;
  className?: string;
}

export function AuthLayout({ children, className }: AuthLayoutProps) {
  return (
    <div className={cn('min-h-screen bg-gray-50 flex flex-col', className)}>
      <Header title="Aapka Gym" showProfile={false} />
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}