'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUserId, hasUserSession } from '@/lib/localStorage';
import { AuthForm } from '@/components/UserInfoForm';

export default function HomePage() {
  const router = useRouter();
  const [checkedStorage, setCheckedStorage] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  // Check localStorage on mount
  useEffect(() => {
    const id = getUserId();
    setUserId(id);
    setCheckedStorage(true);

    if (id) {
      // User has session, redirect to selection page
      router.push('/select');
    }
  }, [router]);

  // While checking localStorage, show minimal loading
  if (!checkedStorage) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="w-8 h-8 mx-auto mb-3 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500 dark:text-gray-400">กำลังตรวจสอบ...</p>
        </div>
      </div>
    );
  }

  // If user has session, they should be redirected (but show form as fallback)
  if (userId) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="w-8 h-8 mx-auto mb-3 border-3 border-green-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500 dark:text-gray-400">กำลังนำคุณไปหน้าเลือกทีม...</p>
        </div>
      </div>
    );
  }

  // No user session - show the auth form immediately
  return <AuthForm />;
}