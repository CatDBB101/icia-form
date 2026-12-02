'use client';

import { useState } from 'react';
import { TeamWithStatus } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';

interface TeamCardProps {
  team: TeamWithStatus;
  currentUserId: string;
  currentUserName?: string;
  onSelect: (teamId: string) => void;
  isSelecting?: boolean;
  selectingTeamId?: string | null;
  userHasTeam?: boolean;
}

export function TeamCard({
  team,
  currentUserId,
  currentUserName,
  onSelect,
  isSelecting,
  selectingTeamId,
  userHasTeam = false
}: TeamCardProps) {
  const [showConfirm, setShowConfirm] = useState(false);

  const isCurrentUserTeam = team.selectedBy === currentUserId;
  const isTaken = team.selectedBy && !isCurrentUserTeam;
  const isAvailable = team.isAvailable;
  const isThisSelecting = isSelecting && selectingTeamId === team.id;

  const getStatusBadge = () => {
    if (isCurrentUserTeam) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
          ✓ ทีมของคุณ
        </span>
      );
    }
    if (isTaken) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
          ✕ ถูกเลือกแล้ว
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
        ○ พร้อมเลือก
      </span>
    );
  };

  const handleSelectClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    // Prevent selection if user already has a team
    if (userHasTeam && !isCurrentUserTeam) {
      alert('คุณได้เลือกทีมไปแล้ว ไม่สามารถเลือกทีมเพิ่มเติมได้');
      return;
    }
    // Show confirmation dialog
    setShowConfirm(true);
  };

  const handleConfirm = () => {
    setShowConfirm(false);
    onSelect(team.id);
  };

  const handleCancel = () => {
    setShowConfirm(false);
  };

  // Get selector name if available (would need to be passed or fetched)
  // For now, we'll show "ผู้อื่น" if taken by someone else
  const selectorName = team.selectedBy && !isCurrentUserTeam ? 'ผู้อื่น' : undefined;

  return (
    <Card
      variant="bordered"
      padding="md"
      hover={isAvailable && !isCurrentUserTeam && !userHasTeam}
      className={`
        relative transition-all duration-200
        ${isCurrentUserTeam ? 'ring-2 ring-green-500 dark:ring-green-400' : ''}
        ${isTaken || userHasTeam ? 'opacity-60' : ''}
      `}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 truncate">
            {team.name}
          </h3>
          {team.description && (
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
              {team.description}
            </p>
          )}
        </div>
        <div className="flex-shrink-0 mt-0.5">
          {getStatusBadge()}
        </div>
      </div>

      {isCurrentUserTeam && (
        <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/30 rounded-lg border border-green-200 dark:border-green-800">
          <p className="text-sm font-medium text-green-800 dark:text-green-200">
            คุณได้เลือกทีมนี้แล้ว
          </p>
          <p className="text-xs text-green-600 dark:text-green-400 mt-1">
            ไม่สามารถเปลี่ยนทีมได้
          </p>
        </div>
      )}

      {isTaken && (
        <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/30 rounded-lg border border-red-200 dark:border-red-800">
          <p className="text-sm font-medium text-red-800 dark:text-red-200">
            ทีมนี้ถูกเลือกโดยคนอื่นแล้ว
          </p>
          {team.selectorUsername && (
            <p className="text-xs text-red-600 dark:text-red-400 mt-1">
              ผู้เลือก: {team.selectorUsername}
            </p>
          )}
        </div>
      )}

      {userHasTeam && !isCurrentUserTeam && !isTaken && (
        <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/30 rounded-lg border border-yellow-200 dark:border-yellow-800">
          <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
            คุณได้เลือกทีมอื่นไปแล้ว
          </p>
          <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
            ไม่สามารถเลือกทีมเพิ่มเติมได้
          </p>
        </div>
      )}

      {isAvailable && !isCurrentUserTeam && !userHasTeam && (
        <Button
          className="w-full mt-4"
          size="lg"
          variant="primary"
          loading={isThisSelecting}
          onClick={handleSelectClick}
        >
          เลือกทีมนี้
        </Button>
      )}

      {team.selectedAt && (
        <p className="mt-3 text-xs text-gray-400 dark:text-gray-500 text-right">
          เลือกเมื่อ: {new Date(team.selectedAt).toLocaleString('th-TH')}
        </p>
      )}

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-xl p-6 shadow-xl animate-slide-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">ยืนยันการเลือกทีม</h3>
            </div>

            <p className="text-gray-600 dark:text-gray-300 mb-2">
              คุณแน่ใจหรือไม่ว่าต้องการเลือก <strong className="text-gray-900 dark:text-gray-100">{team.name}</strong> ?
            </p>

            {team.description && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                {team.description}
              </p>
            )}

            <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3 mb-4">
              <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200 flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <strong>เมื่อเลือกแล้วจะไม่สามารถเปลี่ยนทีมได้</strong>
              </p>
              <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
                กรุณาตรวจสอบให้แน่ใจก่อนกดยืนยัน
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={handleCancel}
              >
                ยกเลิก
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                loading={isThisSelecting}
                onClick={handleConfirm}
              >
                ยืนยันเลือก
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}