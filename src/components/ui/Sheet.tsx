'use client';

import { Fragment, ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/utils/helpers';
import { Button } from './Button';

export interface SheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'full';
  handle?: boolean;
}

export function Sheet({ 
  isOpen, 
  onClose, 
  title, 
  description, 
  children, 
  size = 'full',
  handle = true 
}: SheetProps) {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-h-[30vh]',
    md: 'max-h-[50vh]',
    lg: 'max-h-[70vh]',
    full: 'max-h-[90vh]',
  };

  return (
    <Fragment>
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="fixed bottom-0 left-0 right-0 z-50 animate-slide-up">
        <div
          className={cn(
            'bg-white rounded-t-2xl shadow-xl',
            sizeClasses[size],
            'overflow-hidden flex flex-col'
          )}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? 'sheet-title' : undefined}
          aria-describedby={description ? 'sheet-description' : undefined}
        >
          <div className="flex items-center justify-between p-4 border-b border-gray-100">
            {handle && (
              <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto" />
            )}
            <div className="flex-1 px-4">
              {title && (
                <h2 id="sheet-title" className="text-lg font-semibold text-gray-900">
                  {title}
                </h2>
              )}
              {description && (
                <p id="sheet-description" className="text-sm text-gray-500">
                  {description}
                </p>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              aria-label="Close sheet"
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 pb-8">{children}</div>
        </div>
      </div>
    </Fragment>
  );
}