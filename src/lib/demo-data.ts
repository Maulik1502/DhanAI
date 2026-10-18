import demoData from '@/data/demo-data.json';

export function isDemoUser(userId?: string | null) {
  if (!userId) return false;
  const normalized = userId.toLowerCase().trim();
  return (
    normalized === 'demo-user-id' ||
    normalized === 'demo@dhanai.com' ||
    normalized.startsWith('demo-')
  );
}

export function getDemoData() {
  return demoData;
}
