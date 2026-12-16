'use client';

import { useAccountProfile } from '@/components/ProfileProvider';
import { useAccount } from '@/components/AccountProvider';
import { useSyncExternalStore } from 'react';

const key = 'tournamentmaker-organizer';
function subscribe(notify: () => void) {
  window.addEventListener('profile-change', notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener('profile-change', notify);
    window.removeEventListener('storage', notify);
  };
}

function read() {
  try { return localStorage.getItem(key) ?? ''; } catch { return ''; }
}

export function useProfile() {
  const { user } = useAccount();
  const { profile } = useAccountProfile();
  const localName = useSyncExternalStore(subscribe, read, () => '');
  if (!user) return localName;
  const name = profile?.nome ?? user.user_metadata.display_name ?? user.user_metadata.full_name;
  return typeof name === 'string' && name.trim() ? name.trim() : user.email?.split('@')[0] ?? 'Organizador';
}

export function saveProfile(name: string) {
  if (name.trim()) localStorage.setItem(key, name.trim());
  else localStorage.removeItem(key);
  window.dispatchEvent(new Event('profile-change'));
}
