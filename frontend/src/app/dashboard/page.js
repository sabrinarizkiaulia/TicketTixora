
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  getCurrentUser,
  getDashboardPath,
} from '@/lib/auth';

export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    const user = getCurrentUser();

    if (!user) {
      router.replace('/login');
      return;
    }

    const dashboardPath = getDashboardPath(user.role);

    router.replace(dashboardPath);
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p>Memuat dashboard Tixora...</p>
    </div>
  );
}
