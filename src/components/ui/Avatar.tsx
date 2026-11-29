'use client';

import * as React from 'react';
import { forwardRef, HTMLAttributes, FC } from 'react';
import { cn, getInitials } from '@/utils/helpers';

export interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
  src?: string | null;
  alt?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'circle' | 'square';
  status?: 'online' | 'offline' | 'busy';
}

const sizeClasses = {
  xs: 'w-6 h-6 text-xs',
  sm: 'w-8 h-8 text-sm',
  md: 'w-10 h-10 text-base',
  lg: 'w-12 h-12 text-lg',
  xl: 'w-16 h-16 text-xl',
};

const statusSizeClasses = {
  xs: 'w-1.5 h-1.5',
  sm: 'w-2 h-2',
  md: 'w-2.5 h-2.5',
  lg: 'w-3 h-3',
  xl: 'w-4 h-4',
};

const statusColors = {
  online: 'bg-emerald-500',
  offline: 'bg-gray-400',
  busy: 'bg-red-500',
};

export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(
  ({ className, src, alt, name, size = 'md', shape = 'circle', status, ...props }, ref) => {
    const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-xl';
    const bgColors = [
      'bg-emerald-100 text-emerald-700',
      'bg-blue-100 text-blue-700',
      'bg-purple-100 text-purple-700',
      'bg-pink-100 text-pink-700',
      'bg-orange-100 text-orange-700',
      'bg-teal-100 text-teal-700',
      'bg-indigo-100 text-indigo-700',
      'bg-red-100 text-red-700',
    ];
    
    const colorIndex = name ? name.charCodeAt(0) % bgColors.length : 0;
    const bgColor = bgColors[colorIndex];

    return (
      <div
        ref={ref}
        className={cn('relative inline-flex shrink-0', sizeClasses[size], className)}
        {...props}
      >
        <div className={cn(shapeClass, 'overflow-hidden bg-gray-100 flex items-center justify-center', bgColor)}>
          {src ? (
            <img
              src={src}
              alt={alt || name || 'Avatar'}
              className="w-full h-full object-cover"
            />
          ) : name ? (
            <span className="font-medium">{getInitials(name)}</span>
          ) : (
            <svg className="w-1/2 h-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          )}
        </div>
        {status && (
          <span
            className={cn(
              'absolute bottom-0 right-0 border-2 border-white',
              shapeClass,
              statusSizeClasses[size],
              statusColors[status]
            )}
            aria-label={status}
          />
        )}
      </div>
    );
  }
);

Avatar.displayName = 'Avatar';

export interface AvatarGroupProps extends HTMLAttributes<HTMLDivElement> {
  max?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}

export const AvatarGroup: FC<AvatarGroupProps> = ({ 
  className, 
  max = 5, 
  size = 'md', 
  children 
}) => {
  const kids = Array.isArray(children) ? children : [children];
  const visible = kids.slice(0, max);
  const remaining = kids.length - max;
  
  const overlap = size === 'xs' ? '-space-x-1' : size === 'sm' ? '-space-x-1.5' : '-space-x-2';
  
  return (
    <div className={cn('flex', overlap, className)} role="group" aria-label="Avatar group">
      {visible.map((child, index) => (
        <span key={index} className="relative z-[auto]">
          {React.isValidElement(child) ? 
            React.cloneElement(child as React.ReactElement<any>, { size }) : 
            child
          }
        </span>
      ))}
      {remaining > 0 && (
        <div className={cn(sizeClasses[size], 'rounded-full bg-gray-200 text-gray-600 font-medium flex items-center justify-center border-2 border-white')}>
          +{remaining}
        </div>
      )}
    </div>
  );
};