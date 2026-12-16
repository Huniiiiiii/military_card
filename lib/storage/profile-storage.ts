import { useSyncExternalStore } from 'react';
import { UserProfile } from '@/types';

const STORAGE_KEY_PROFILE = 'narasarang_user_profile_v3';

export const DEFAULT_USER_PROFILE: UserProfile = {
  owned_card_ids: [],
  primary_card_id: null,
  salary_bank: null,
  savings_bank: null,
  enlistment_date: null,
  military_branch: null,
};

export function getStoredProfile(): UserProfile {
  if (typeof window === 'undefined') return DEFAULT_USER_PROFILE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROFILE);
    if (!raw) return DEFAULT_USER_PROFILE;
    return { ...DEFAULT_USER_PROFILE, ...JSON.parse(raw) };
  } catch (e) {
    console.warn('Failed to parse user profile from localStorage:', e);
    return DEFAULT_USER_PROFILE;
  }
}

export function saveStoredProfile(profile: UserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
    window.dispatchEvent(new Event('narasarang-profile-updated'));
  } catch (e) {
    console.warn('Failed to save user profile to localStorage:', e);
  }
}

function subscribe(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  window.addEventListener('narasarang-profile-updated', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('narasarang-profile-updated', callback);
  };
}

let cachedSnapshot: UserProfile = DEFAULT_USER_PROFILE;
let cachedRaw: string | null = null;

function getSnapshot(): UserProfile {
  if (typeof window === 'undefined') return DEFAULT_USER_PROFILE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROFILE);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedSnapshot = raw ? { ...DEFAULT_USER_PROFILE, ...JSON.parse(raw) } : DEFAULT_USER_PROFILE;
    }
  } catch {
    return DEFAULT_USER_PROFILE;
  }
  return cachedSnapshot;
}

function getServerSnapshot(): UserProfile {
  return DEFAULT_USER_PROFILE;
}

export function useUserProfile(): [UserProfile, (profile: UserProfile) => void] {
  const profile = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return [profile, saveStoredProfile];
}

