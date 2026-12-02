'use client';

import { useState, useEffect, useCallback } from 'react';
import { TeamWithStatus } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/Card';

interface TeamGridProps {
  initialTeams?: TeamWithStatus[];
  userId: string;
}

export function TeamGrid({ initialTeams, userId }: TeamGridProps) {
  const [teams, setTeams] = useState<TeamWithStatus[]>(initialTeams || []);
  const [isLoading, setIsLoading] = useState(!initialTeams);
  const [error, setError] = useState<string | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectingTeamId, setSelectingTeamId] = useState<string | null>(null);
  const [userSelectedTeam, setUserSelectedTeam] = useState<string | null>(null);
  // Pending selection before confirmation (for modal)
  const [pendingTeamId, setPendingTeamId] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Check if user already has a team on mount
  useEffect(() => {
    const checkUserTeam = async () => {
      try {
        const res = await fetch(`/api/teams/user/${userId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.teamId) {
            setUserSelectedTeam(data.teamId);
          }
        }
      } catch {
        // Ignore error, will be caught by main fetch
      }
    };
    checkUserTeam();
  }, [userId]);

  const fetchTeams = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await fetch('/api/teams', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to fetch teams');
      const data = await res.json();
      setTeams(data.teams || []);
    } catch (err) {
      setError('ไม่สามารถโหลดข้อมูลทีมได้ กรุณาลองใหม่');
      console.error('Fetch teams error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialTeams) {
      fetchTeams();
    }
  }, [fetchTeams, initialTeams]);

  const handleSelectTeam = (teamId: string) => {
    // Use the userId prop passed to the component
    if (!userId) {
      alert('กรุณาเข้าสู่ระบบก่อน');
      return;
    }

    // Double-check: prevent if user already has a team
    const myTeam = teams.find(t => t.selectedBy === userId);
    if (myTeam && myTeam.id !== teamId) {
      alert('คุณได้เลือกทีมไปแล้ว ไม่สามารถเลือกทีมเพิ่มเติมได้');
      return;
    }

    // Open confirmation modal
    setPendingTeamId(teamId);
    setShowConfirmModal(true);
  };

  const handleConfirmSelection = async () => {
    if (!pendingTeamId) return;

    setIsSelecting(true);
    setSelectingTeamId(pendingTeamId);
    const teamId = pendingTeamId;

    try {
      const res = await fetch(`/api/teams/${teamId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });

      const data = await res.json();

      if (data.success) {
        // Optimistically update local state
        setTeams(prev =>
          prev.map(t =>
            t.id === teamId ? { ...t, ...data.team, isAvailable: false, selectedBy: userId } : t
          )
        );
        setUserSelectedTeam(teamId);
        setPendingTeamId(null);
        setShowConfirmModal(false);
      } else {
        alert(data.message || 'ไม่สามารถเลือกทีมนี้ได้');
        // Refresh to get latest state
        fetchTeams();
        setPendingTeamId(null);
        setShowConfirmModal(false);
      }
    } catch (err) {
      console.error('Select team error:', err);
      alert('เกิดข้อผิดพลาด กรุณาลองใหม่');
      fetchTeams();
      setPendingTeamId(null);
      setShowConfirmModal(false);
    } finally {
      setIsSelecting(false);
      setSelectingTeamId(null);
    }
  };

  const handleCancelSelection = () => {
    setPendingTeamId(null);
    setShowConfirmModal(false);
  };

  const handleReleaseTeam = async (teamId: string) => {
    if (!userId) {
      alert('กรุณาเข้าสู่ระบบก่อน');
      return;
    }

    // Confirm before releasing
    if (!window.confirm('คุณแน่ใจหรือไม่ว่าต้องการยกเลิกการเลือกทีมนี้?')) {
      return;
    }

    setIsSelecting(true);
    setSelectingTeamId(teamId);

    try {
      const res = await fetch(`/api/teams/${teamId}/release`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });

      const data = await res.json();

      if (data.success) {
        // Optimistically update local state
        setTeams(prev =>
          prev.map(t =>
            t.id === teamId ? { ...t, ...data.team, isAvailable: true, selectedBy: undefined } : t
          )
        );
        setUserSelectedTeam(null);
        alert('ยกเลิกการเลือกทีมสำเร็จ');
      } else {
        alert(data.message || 'ไม่สามารถยกเลิกการเลือกทีมได้');
        // Refresh to get latest state
        fetchTeams();
      }
    } catch (err) {
      console.error('Release team error:', err);
      alert('เกิดข้อผิดพลาด กรุณาลองใหม่');
      fetchTeams();
    } finally {
      setIsSelecting(false);
      setSelectingTeamId(null);
    }
  };

  const availableTeams = teams.filter(t => t.isAvailable);
  const takenTeams = teams.filter(t => !t.isAvailable && t.selectedBy !== userId);
  const myTeam = teams.find(t => t.selectedBy === userId);
  const userHasTeam = !!myTeam;

  // Combine all teams for table display
  const allTeams = [...teams].sort((a, b) => {
    // Sort: available first, then taken, then my team last
    if (a.isAvailable && !b.isAvailable) return -1;
    if (!a.isAvailable && b.isAvailable) return 1;
    if (a.selectedBy === userId && b.selectedBy !== userId) return 1;
    if (b.selectedBy === userId && a.selectedBy !== userId) return -1;
    return 0;
  });

  const getStatusBadge = (team: TeamWithStatus) => {
    const isCurrentUserTeam = team.selectedBy === userId;
    const isTaken = team.selectedBy && !isCurrentUserTeam;
    const isAvailable = team.isAvailable;
    const isPending = pendingTeamId === team.id;

    if (isCurrentUserTeam) {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
          ✓ ทีมของคุณ
        </span>
      );
    }
    if (isTaken) {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
          ✕ ถูกเลือกแล้ว
        </span>
      );
    }
    if (isPending) {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 animate-pulse">
          ⏳ รอการยืนยัน
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
        ○ พร้อมเลือก
      </span>
    );
  };

  const getTeamDescription = (team: TeamWithStatus) => {
    const isCurrentUserTeam = team.selectedBy === userId;
    const isTaken = team.selectedBy && !isCurrentUserTeam;
    const isPending = pendingTeamId === team.id;

    if (isCurrentUserTeam) {
      return (
        <div className="text-xs text-green-600 dark:text-green-400">
          คุณได้เลือกทีมนี้แล้ว • ไม่สามารถเปลี่ยนได้
        </div>
      );
    }
    if (isTaken) {
      return (
        <div className="text-xs text-red-600 dark:text-red-400">
          ถูกเลือกโดย: {team.selectorUsername || 'ผู้อื่น'} • ไม่สามารถเลือกได้
        </div>
      );
    }
    if (isPending) {
      return (
        <div className="text-xs text-yellow-600 dark:text-yellow-400 font-medium">
          ⏳ กรุณากดยืนยันเพื่อเลือกทีมนี้
        </div>
      );
    }
    if (userHasTeam) {
      return (
        <div className="text-xs text-yellow-600 dark:text-yellow-400">
          คุณมีทีมแล้ว • ไม่สามารถเลือกเพิ่มได้
        </div>
      );
    }
    return null;
  };

  if (isLoading && teams.length === 0) {
    return (
      <Card variant="bordered" padding="md">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">ลำดับ</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">ชื่อทีม</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">รายละเอียด</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">สถานะ</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">การกระทำ</th>
              </tr>
            </thead>
            <tbody>
              {[...Array(4)].map((_, i) => (
                <tr key={i} className="animate-pulse border-b border-gray-100 dark:border-gray-800">
                  <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-12" /></td>
                  <td className="px-4 py-3"><div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-3/4" /></td>
                  <td className="px-4 py-3"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full" /></td>
                  <td className="px-4 py-3 text-center"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8 mx-auto" /></td>
                  <td className="px-4 py-3 text-center"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8 mx-auto" /></td>
                  <td className="px-4 py-3 text-center"><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8 mx-auto" /></td>
                  <td className="px-4 py-3"><div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-24" /></td>
                  <td className="px-4 py-3"><div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-24" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    );
  }

  if (error && teams.length === 0) {
    return (
      <Card variant="bordered" padding="lg" className="text-center">
        <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
        <Button onClick={fetchTeams} variant="outline">
          ลองใหม่
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {myTeam && (
        <div className="bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-xl p-4 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
              <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="font-semibold text-green-800 dark:text-green-200">
                คุณได้เลือกทีมแล้ว
              </p>
              <p className="text-green-600 dark:text-green-400 text-sm">
                {myTeam.name}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              loading={isSelecting && selectingTeamId === myTeam.id}
              onClick={() => handleReleaseTeam(myTeam.id)}
              className="text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 border-red-200 dark:border-red-800"
            >
              ยกเลิกการเลือก
            </Button>
          </div>
          <p className="mt-1 text-xs text-green-600 dark:text-green-400">
            กด "ยกเลิกการเลือก" หากต้องการเปลี่ยนทีม
          </p>
        </div>
      )}

      <Card variant="bordered" padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">ลำดับ</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">ชื่อทีม</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">โรงเรียน</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-gray-500 dark:text-gray-400">♂</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-gray-500 dark:text-gray-400">♀</th>
                <th className="px-4 py-3 text-center text-sm font-medium text-gray-500 dark:text-gray-400">⏳</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">สถานะ</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400">การกระทำ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {allTeams.map((team, index) => {
                const isCurrentUserTeam = team.selectedBy === userId;
                const isTaken = team.selectedBy && !isCurrentUserTeam;
                const isAvailable = team.isAvailable;
                const isPending = pendingTeamId === team.id;
                const isThisSelecting = isSelecting && selectingTeamId === team.id;

                return (
                  <tr key={team.id} className={`hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors ${isTaken ? 'opacity-60' : ''} ${isCurrentUserTeam ? 'bg-green-50/50 dark:bg-green-900/20' : ''}`}>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 font-mono">
                      {index + 1}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900 dark:text-gray-100">{team.name}</div>
                      {getTeamDescription(team)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 max-w-xs truncate">
                      {team.school || team.description || '-'}
                    </td>
                    <td className="px-4 py-3 text-center text-sm font-medium text-blue-600 dark:text-blue-400">
                      {team.maleCount ?? 0}
                    </td>
                    <td className="px-4 py-3 text-center text-sm font-medium text-pink-600 dark:text-pink-400">
                      {team.femaleCount ?? 0}
                    </td>
                    <td className="px-4 py-3 text-center text-sm font-medium text-yellow-600 dark:text-yellow-400">
                      {team.pendingCount ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      {getStatusBadge(team)}
                      {team.selectedAt && (
                        <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                          {new Date(team.selectedAt).toLocaleString('th-TH', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isCurrentUserTeam ? (
                        <Button
                          size="sm"
                          variant="outline"
                          loading={isSelecting && selectingTeamId === team.id}
                          onClick={() => handleReleaseTeam(team.id)}
                          className="w-full sm:w-auto text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30"
                        >
                          ยกเลิกการเลือก
                        </Button>
                      ) : isTaken ? (
                        <span className="text-xs text-red-600 dark:text-red-400">ไม่สามารถเลือกได้</span>
                      ) : userHasTeam ? (
                        <span className="text-xs text-yellow-600 dark:text-yellow-400">มีทีมแล้ว</span>
                      ) : isAvailable ? (
                        <Button
                          size="sm"
                          variant="primary"
                          loading={isThisSelecting}
                          onClick={() => handleSelectTeam(team.id)}
                          className="w-full sm:w-auto"
                        >
                          เลือกทีมนี้
                        </Button>
                      ) : (
                        <span className="text-xs text-gray-400 dark:text-gray-500">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {allTeams.length === 0 && (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400">
            ไม่มีข้อมูลทีม
          </div>
        )}
      </Card>

      <div className="flex justify-end">
        <Button
          variant="outline"
          onClick={fetchTeams}
          loading={isLoading}
        >
          รีเฟรชข้อมูล
        </Button>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && pendingTeamId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
          <Card variant="elevated" padding="lg" className="w-full max-w-md animate-slide-up">
            <CardHeader className="text-center">
              <CardTitle className="text-xl">ยืนยันการเลือกทีม</CardTitle>
              <CardDescription>
                คุณกำลังจะเลือกทีม <strong className="text-blue-600 dark:text-blue-400">
                  {teams.find(t => t.id === pendingTeamId)?.name || '...'}
                </strong>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 dark:text-gray-400 text-center mb-4">
                เมื่อยืนยันแล้วจะไม่สามารถเปลี่ยนทีมได้ กรุณาตรวจสอบให้แน่ใจ
              </p>
            </CardContent>
            <CardFooter className="flex gap-3 justify-center">
              <Button
                variant="outline"
                size="md"
                onClick={handleCancelSelection}
                className="w-full sm:w-auto"
              >
                ยกเลิก
              </Button>
              <Button
                variant="primary"
                size="md"
                loading={isSelecting}
                onClick={handleConfirmSelection}
                className="w-full sm:w-auto"
              >
                ยืนยันเลือก
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}
    </div>
  );
}