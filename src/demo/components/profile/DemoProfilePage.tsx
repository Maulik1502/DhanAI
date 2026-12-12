'use client';

import React from 'react';
import { ProfileView } from '@/components/profile/profile-view';
import { demoUser } from '@/demo/data/user';

export function DemoProfilePage() {
  return (
    <ProfileView
      user={demoUser}
      canAccessAdmin={false}
      isMfaSetupDone={false}
      isMasterAdmin={false}
    />
  );
}
