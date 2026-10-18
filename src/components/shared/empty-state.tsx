import Link from 'next/link';
import { Sparkles } from 'lucide-react';

type EmptyStateProps = {
  title: string;
  description: string;
  href?: string;
  action?: string;
  icon?: React.ReactNode;
};

export function EmptyState({ title, description, href, action, icon }: EmptyStateProps) {
  return (
    <div className='glass-card rounded-2xl border border-dashed border-gray-200 dark:border-gray-800 p-8 text-center shadow-xs bg-white dark:bg-gray-900'>
      <div className='mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400'>
        {icon || <Sparkles className='h-6 w-6' />}
      </div>
      <h3 className='font-bold text-gray-900 dark:text-white text-base tracking-tight'>{title}</h3>
      <p className='mx-auto mt-1 max-w-md text-xs text-gray-500 dark:text-gray-400 leading-relaxed'>{description}</p>
      {href && action ? (
        <Link
          href={href}
          className='mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/20 hover:bg-blue-500 transition-all'
        >
          {action}
        </Link>
      ) : null}
    </div>
  );
}
