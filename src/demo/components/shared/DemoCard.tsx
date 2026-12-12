import React from 'react';

interface DemoCardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export function DemoCard({ children, className = '', title, subtitle, action }: DemoCardProps) {
  return (
    <div className={`glass-card p-5 sm:p-6 border border-gray-200/80 dark:border-gray-800/80 rounded-2xl shadow-xs ${className}`}>
      {(title || subtitle || action) && (
        <div className='flex items-start justify-between gap-4 pb-4 mb-4 border-b border-gray-100 dark:border-gray-800'>
          <div>
            {title && (
              <h3 className='text-sm sm:text-base font-bold text-gray-900 dark:text-white tracking-tight'>
                {title}
              </h3>
            )}
            {subtitle && (
              <p className='text-xs text-gray-500 dark:text-gray-400 mt-0.5'>{subtitle}</p>
            )}
          </div>
          {action && <div className='shrink-0'>{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
}
