/**
 * localStorage utilities for session persistence
 * Only stores userId for quick session check
 * Actual user credentials are verified against Redis
 */

import { UserInfo } from '@/lib/types';

const STORAGE_KEY = 'staff-form-session';

/**
 * Generate a random UUID for user identification
 */
export function generateUserId(): string {
  return crypto.randomUUID();
}

/**
 * Get user session from localStorage
 * Returns userId if exists, null otherwise
 */
export function getUserId(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;

    const parsed = JSON.parse(stored) as { userId: string };
    return parsed.userId || null;
  } catch {
    return null;
  }
}

/**
 * Save user session to localStorage
 */
export function saveUserId(userId: string): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ userId }));
  } catch (error) {
    console.error('Failed to save user session to localStorage:', error);
  }
}

/**
 * Clear user session from localStorage
 */
export function clearUserId(): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear user session from localStorage:', error);
  }
}

/**
 * Check if user has a session
 */
export function hasUserSession(): boolean {
  return getUserId() !== null;
}