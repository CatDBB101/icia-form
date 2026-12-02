'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUserId } from '@/lib/localStorage';
import { TeamGrid } from '@/components/TeamGrid';
import { TeamWithStatus, UserRecord } from '@/lib/types';

export default function SelectPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserRecord | null>(null);
  const [teams, setTeams] = useState<TeamWithStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch user info and teams on mount
  useEffect(() => {
    const init = async () => {
      // Check user session
      const userId = getUserId();
      if (!userId) {
        router.push('/');
        return;
      }

      // Fetch user data from API
      try {
        const userRes = await fetch(`/api/user/${userId}`, { cache: 'no-store' });
        if (!userRes.ok) {
          router.push('/');
          return;
        }
        const userData = await userRes.json();
        if (!userData.user) {
          router.push('/');
          return;
        }
        setUser(userData.user);
      } catch (err) {
        console.error('Fetch user error:', err);
        router.push('/');
        return;
      }

      // Fetch all teams
      try {
        const res = await fetch('/api/teams', { cache: 'no-store' });
        if (!res.ok) throw new Error('Failed to fetch teams');
        const data = await res.json();
        setTeams(data.teams || []);
      } catch (err) {
        console.error('Fetch teams error:', err);
        setError('ไม่สามารถโหลดข้อมูลทีมได้');
      } finally {
        setIsLoading(false);
      }
    };

    init();
  }, [router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500 dark:text-gray-400">กำลังโหลดข้อมูลทีม...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-gray-50 dark:bg-gray-900">
        <div className="w-full max-w-md text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            ลองใหม่
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">เลือกทีม</h1>
              <p className="text-gray-500 dark:text-gray-400 mt-1">
                สวัสดี {user.firstName} {user.lastName}
              </p>
            </div>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              <strong>คำแนะนำ:</strong> กดเลือกทีมที่ยังไม่มีคนเลือก (สถานะ "พร้อมเลือก")
              เมื่อเลือกแล้วจะไม่สามารถเปลี่ยนทีมได้
            </p>
          </div>
        </div>

        {/* Team Grid - handles showing selected team state internally */}
        <TeamGrid
          initialTeams={teams}
          userId={user.userId}
        />
      </div>
    </div>
  );
}

export function SelectPageWrapper() {
  return <SelectPage />;
}