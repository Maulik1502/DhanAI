import { getCurrentUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { WealthTabsView } from '@/components/wealth/wealth-tabs-view';

export default async function WealthPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <div className='space-y-6 pb-8'>
      <WealthTabsView />
    </div>
  );
}
