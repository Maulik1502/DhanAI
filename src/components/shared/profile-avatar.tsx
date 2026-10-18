'use client';

import { useState } from 'react';

export function ProfileAvatar({
  src,
  fallbackInitial,
  size = 'lg',
}: {
  src?: string | null;
  fallbackInitial: string;
  size?: 'sm' | 'lg';
}) {
  const [error, setError] = useState(false);

  const sizeClasses = size === 'lg'
    ? 'h-24 w-24 text-3xl ring-4'
    : 'h-9 w-9 text-sm ring-2';

  if (src && !error) {
    return (
      <div className={`${sizeClasses} flex items-center justify-center rounded-full bg-dhan-gradient shadow-xl ring-white dark:ring-gray-900 relative z-10 shrink-0 overflow-hidden`}>
        <img
          src={src}
          alt='Profile'
          className='h-full w-full object-cover'
          onError={() => setError(true)}
          referrerPolicy='no-referrer'
        />
      </div>
    );
  }

  return (
    <div className={`${sizeClasses} flex items-center justify-center rounded-full bg-dhan-gradient text-white font-bold shadow-xl ring-white dark:ring-gray-900 relative z-10 shrink-0`}>
      {fallbackInitial}
    </div>
  );
}
