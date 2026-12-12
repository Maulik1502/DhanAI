'use client';

import React, { useState } from 'react';
import { DemoSignupModal } from './DemoSignupModal';

interface DemoActionButtonProps {
  label: string;
  icon?: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  title?: string;
  description?: string;
}

export function DemoActionButton({
  label,
  icon,
  variant = 'primary',
  size = 'md',
  className = '',
  title,
  description,
}: DemoActionButtonProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const sizeClasses = {
    sm: 'h-8 px-3 text-xs gap-1.5',
    md: 'h-9 px-4 text-xs font-semibold gap-2',
    lg: 'h-11 px-5 text-sm font-semibold gap-2.5',
  }[size];

  const variantClasses = {
    primary:
      'bg-blue-600 hover:bg-blue-500 text-white shadow-xs shadow-blue-500/20 active:scale-[0.98]',
    secondary:
      'bg-gray-100 hover:bg-gray-200 text-gray-800 dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 active:scale-[0.98]',
    outline:
      'bg-transparent hover:bg-gray-100 dark:hover:bg-white/10 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-700 active:scale-[0.98]',
    danger:
      'bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-600/20 dark:hover:bg-rose-600/30 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 active:scale-[0.98]',
  }[variant];

  return (
    <>
      <button
        type='button'
        onClick={() => setModalOpen(true)}
        className={`inline-flex items-center justify-center rounded-xl transition-all cursor-pointer ${sizeClasses} ${variantClasses} ${className}`}
      >
        {icon && <span className='shrink-0'>{icon}</span>}
        <span>{label}</span>
      </button>

      <DemoSignupModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={title || `Try "${label}" in DhanAI`}
        description={
          description ||
          `Adding or editing data is disabled in the preview. Sign in to customize your portfolio and track your actual net wealth.`
        }
      />
    </>
  );
}
