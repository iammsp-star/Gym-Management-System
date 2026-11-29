'use client';

import { forwardRef, ReactNode } from 'react';
import { cn } from '@/utils/helpers';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  badge?: number | string;
}

interface BottomNavigationProps {
  items: NavItem[];
  className?: string;
  safeArea?: boolean;
}

export const BottomNavigation = forwardRef<HTMLDivElement, BottomNavigationProps>(
  ({ items, className, safeArea = true }, ref) => {
    const pathname = usePathname();
    
    return (
      <nav
        ref={ref}
        className={cn(
          'fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200',
          'safe-area-bottom',
          className
        )}
        role="navigation"
        aria-label="Main navigation"
      >
        <div className="grid grid-cols-4 gap-1 px-2 py-2">
          {items.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex flex-col items-center gap-1 px-2 py-2 rounded-xl',
                  'transition-colors duration-200',
                  isActive 
                    ? 'bg-emerald-50 text-emerald-600' 
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50',
                  'active:scale-[0.98]'
                )}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="relative">{item.icon}</span>
                <span className="text-xs font-medium leading-none">{item.label}</span>
                {item.badge && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {typeof item.badge === 'number' && item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
        {safeArea && <div className="h-safe-area-bottom bg-white" />}
      </nav>
    );
  }
);

BottomNavigation.displayName = 'BottomNavigation';