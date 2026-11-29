'use client';

import { forwardRef, ReactNode } from 'react';
import { cn } from '@/utils/helpers';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { useLanguage } from '@/hooks/useLanguage';
import { useAuthStore } from '@/store/auth';

interface HeaderProps {
  title: string;
  subtitle?: string;
  leftAction?: ReactNode;
  rightAction?: ReactNode;
  showProfile?: boolean;
  className?: string;
}

export const Header = forwardRef<HTMLElement, HeaderProps>(
  ({ 
    title, 
    subtitle, 
    leftAction, 
    rightAction, 
    showProfile = true, 
    className 
  }, ref) => {
    const { language, setLanguage, t } = useLanguage();
    const { user } = useAuthStore();
    
    return (
      <header
        ref={ref}
        className={cn(
          'sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-gray-100',
          'px-4 py-3',
          className
        )}
        role="banner"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            {leftAction && (
              <div className="mb-2">{leftAction}</div>
            )}
            <h1 className="text-xl font-semibold text-gray-900 truncate">{title}</h1>
            {subtitle && (
              <p className="text-sm text-gray-500 truncate">{subtitle}</p>
            )}
          </div>
          
          <div className="flex items-center gap-2 shrink-0">
            {rightAction}
            {showProfile && user && (
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
                  className="text-gray-600 hover:text-gray-900"
                  aria-label={language === 'en' ? 'Switch to Hindi' : 'Switch to English'}
                >
                  {language === 'en' ? 'हिंदी' : 'EN'}
                </Button>
                <Avatar name={user.full_name} size="sm" />
              </div>
            )}
          </div>
        </div>
      </header>
    );
  }
);

Header.displayName = 'Header';