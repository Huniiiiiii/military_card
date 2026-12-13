'use client';

import { useCallback, useSyncExternalStore } from 'react';

const RECENT_SEARCHES_KEY = 'hyetaekmoa_recent_searches_v1';
const FAVORITES_KEY = 'hyetaekmoa_favorites_v1';
const PREFS_EVENT = 'hyetaekmoa-prefs-change';

const DEFAULT_RECENT_SEARCHES = ['스타벅스', '기차 할인', 'PX'];
const EMPTY_FAVORITES: string[] = [];

let cachedRecentRaw: string | null = null;
let cachedRecentList: string[] = DEFAULT_RECENT_SEARCHES;

let cachedFavoritesRaw: string | null = null;
let cachedFavoritesList: string[] = EMPTY_FAVORITES;

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(PREFS_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(PREFS_EVENT, callback);
  };
}

function getRecentSnapshot(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (raw === null) {
      return DEFAULT_RECENT_SEARCHES;
    }
    if (raw !== cachedRecentRaw) {
      cachedRecentRaw = raw;
      cachedRecentList = JSON.parse(raw);
    }
    return cachedRecentList;
  } catch {
    return DEFAULT_RECENT_SEARCHES;
  }
}

function getRecentServerSnapshot(): string[] {
  return DEFAULT_RECENT_SEARCHES;
}

function getFavoritesSnapshot(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (raw === null) {
      return EMPTY_FAVORITES;
    }
    if (raw !== cachedFavoritesRaw) {
      cachedFavoritesRaw = raw;
      cachedFavoritesList = JSON.parse(raw);
    }
    return cachedFavoritesList;
  } catch {
    return EMPTY_FAVORITES;
  }
}

function getFavoritesServerSnapshot(): string[] {
  return EMPTY_FAVORITES;
}

function notifyChange() {
  window.dispatchEvent(new Event(PREFS_EVENT));
}

export function useRecentSearches() {
  const recentSearches = useSyncExternalStore(
    subscribe,
    getRecentSnapshot,
    getRecentServerSnapshot
  );

  const addSearch = useCallback((term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    const current = getRecentSnapshot();
    const next = [trimmed, ...current.filter((t) => t !== trimmed)].slice(0, 8);
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      notifyChange();
    } catch {
      // ignore
    }
  }, []);

  const removeSearch = useCallback((term: string) => {
    const current = getRecentSnapshot();
    const next = current.filter((t) => t !== term);
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      notifyChange();
    } catch {
      // ignore
    }
  }, []);

  const clearSearches = useCallback(() => {
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify([]));
      notifyChange();
    } catch {
      // ignore
    }
  }, []);

  return { recentSearches, addSearch, removeSearch, clearSearches };
}

export function useFavoriteBenefits() {
  const favoriteIds = useSyncExternalStore(
    subscribe,
    getFavoritesSnapshot,
    getFavoritesServerSnapshot
  );

  const toggleFavorite = useCallback((benefitId: string) => {
    const current = getFavoritesSnapshot();
    const exists = current.includes(benefitId);
    const next = exists ? current.filter((id) => id !== benefitId) : [...current, benefitId];
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      notifyChange();
    } catch {
      // ignore
    }
  }, []);

  return { favoriteIds, toggleFavorite };
}
