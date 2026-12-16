'use client';

import { createContext, useContext, useSyncExternalStore } from 'react';
import type { Tournament } from '@/types/tournament';
import { addMissing, loadAll, writeTournament } from './tournament-storage';
import { cloudImport, cloudRecords, cloudWrite } from './cloud';
import { parseTournaments } from './backup';
export { newId } from './tournament-storage';

type Snapshot = { loading: boolean; tournaments: Tournament[]; error: string };
const initial: Snapshot = { loading: true, tournaments: [], error: '' };

// Cada sessão tem uma coleção própria. Uma resposta atrasada só alcança a coleção que a solicitou.
export function createCollection(owner?: string) {
  let state = initial;
  let generation = 0;
  let pendingReads = 0;
  const listeners = new Set<() => void>();
  let channel: BroadcastChannel | undefined;

  async function refresh() {
    const current = ++generation;
    pendingReads++;
    try {
      const tournaments = owner ? await cloudRecords(owner) : await loadAll();
      if (current !== generation) return;
      state = { loading: false, tournaments, error: '' };
    } catch (error) {
      if (current !== generation) return;
      state = { loading: false, tournaments: [], error: error instanceof Error ? error.message : 'Erro de leitura.' };
    } finally {
      pendingReads--;
    }
    notify();
  }

  function notify() {
    listeners.forEach(listener => listener());
  }

  function connect() {
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('tournamentmaker-changes-' + (owner ?? 'guest'));
      channel.onmessage = refresh;
    }
    function onFocus() {
      if (!pendingReads) void refresh();
    }
    window.addEventListener('focus', onFocus);
    window.addEventListener('pageshow', onFocus);
    void refresh();
    return () => {
      generation++;
      channel?.close();
      channel = undefined;
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pageshow', onFocus);
    };
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }

  async function persist(next: Tournament | null, expected?: Tournament) {
    let saved: Tournament | null;
    try {
      saved = owner ? await cloudWrite(owner, next, expected) : await writeTournament(next, expected);
    } catch (error) {
      await refresh();
      throw error;
    }

    generation++;
    const tournaments = state.tournaments.filter(t => t.id !== (saved?.id ?? expected?.id));
    if (saved) {
      tournaments.push(saved);
      tournaments.sort((a, b) => Date.parse(b.updatedAt ?? b.createdAt) - Date.parse(a.updatedAt ?? a.createdAt));
    }
    state = { ...state, tournaments };
    notify();
    channel?.postMessage('updated');
    if (pendingReads || state.loading || state.error) void refresh();
  }

  function restoreBackup(raw: string) {
    return importTournaments(parseTournaments(raw));
  }

  async function importTournaments(records: Tournament[]) {
    if (!records.length) return 0;
    try {
      const count = owner ? await cloudImport(owner, records) : await addMissing(records);
      if (count) channel?.postMessage('updated');
      return count;
    } finally {
      await refresh();
    }
  }

  return {
    snapshot: () => state, subscribe, connect, refresh,
    saveTournament: (next: Tournament, expected?: Tournament) => persist(next, expected),
    deleteTournament: (expected: Tournament) => persist(null, expected),
    restoreBackup, importTournaments, synced: Boolean(owner)
  };
}

export const CollectionContext = createContext<ReturnType<typeof createCollection> | null>(null);

export function useTournamentCollection() {
  const collection = useContext(CollectionContext);
  if (!collection) throw new Error('Coleção indisponível.');
  const snapshot = useSyncExternalStore(collection.subscribe, collection.snapshot, () => initial);
  const { saveTournament, deleteTournament, restoreBackup, importTournaments, synced, refresh } = collection;
  return { ...snapshot, saveTournament, deleteTournament, restoreBackup, importTournaments, synced, refresh };
}
