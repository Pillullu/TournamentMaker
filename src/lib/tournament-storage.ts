import type { Tournament } from '@/types/tournament';
import { parseTournaments } from './backup';

const legacyKey = 'tournamentmaker-tournaments-v1';
const unavailable = 'Não foi possível abrir o banco local. Confira as permissões de armazenamento do navegador e recarregue a página.';
let connection: Promise<IDBDatabase> | undefined;

export function newId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
}

function completed(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(new Error(tx.error?.name === 'QuotaExceededError'
      ? 'Espaço insuficiente no navegador. Faça um backup e libere espaço.'
      : 'A operação no banco local foi interrompida. Tente novamente.'));
  });
}

// O marcador e os dados são escritos na mesma transação, inclusive quando há duas abas abertas.
async function migrate(db: IDBDatabase) {
  const tx = db.transaction(['meta', 'campeonatos'], 'readwrite');
  const meta = tx.objectStore('meta');
  const done = completed(tx);
  let problem: unknown;
  const marker = meta.get(legacyKey);
  marker.onsuccess = () => {
    if (marker.result) return;
    try {
      const records = parseTournaments(localStorage.getItem(legacyKey) ?? '[]');
      for (const record of records) tx.objectStore('campeonatos').add(record);
      meta.put(true, legacyKey);
    } catch (error) {
      problem = error;
      tx.abort();
    }
  };
  try { await done; }
  catch (error) { throw problem instanceof DOMException ? new Error(unavailable) : problem ?? error; }
}

function database() {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error(unavailable));
      const request = indexedDB.open('TournamentMaker', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('campeonatos', { keyPath: 'id' });
        request.result.createObjectStore('meta');
      };
      request.onerror = () => reject(new Error(unavailable));
      let blocked = false;
      request.onblocked = () => {
        blocked = true;
        reject(new Error('Feche as outras abas do TournamentMaker e recarregue a página.'));
      };
      request.onsuccess = () => {
        const db = request.result;
        if (blocked) { db.close(); return; }
        db.onversionchange = () => { db.close(); connection = undefined; };
        db.onclose = () => { connection = undefined; };
        migrate(db).then(() => resolve(db), error => { db.close(); reject(error); });
      };
    }).catch(error => { connection = undefined; throw error; });
  }
  return connection;
}

export async function loadAll(): Promise<Tournament[]> {
  const db = await database();
  const tx = db.transaction('campeonatos');
  const request = tx.objectStore('campeonatos').getAll();
  await completed(tx);
  const tournaments: Tournament[] = request.result;
  return tournaments.sort((a,b) => (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt));
}

// A leitura da revisão e a gravação são atômicas. Uma aba antiga não sobrescreve a atual.
export async function writeTournament(next: Tournament | null, expected?: Tournament) {
  const id = next?.id ?? expected?.id;
  if (!id) throw new Error('Campeonato inválido.');
  const db = await database();
  const tx = db.transaction('campeonatos', 'readwrite');
  const table = tx.objectStore('campeonatos');
  const request = table.get(id);
  let conflict = false;
  const saved = next ? { ...next, updatedAt: new Date().toISOString(), revision: newId() } : null;
  request.onsuccess = () => {
    const stored: Tournament | undefined = request.result;
    if (expected ? !stored || stored.revision !== expected.revision : !!stored) {
      conflict = true;
      return;
    }
    if (saved) table.put(saved);
    else table.delete(id);
  };
  await completed(tx);
  if (conflict) throw new Error('Outra aba alterou este campeonato. Confira os dados e tente novamente.');
  return saved;
}

export async function addMissing(records: Tournament[]) {
  const db = await database();
  const tx = db.transaction('campeonatos', 'readwrite');
  const table = tx.objectStore('campeonatos');
  const keys = table.getAllKeys();
  let count = 0;
  keys.onsuccess = () => {
    const existing = new Set(keys.result);
    for (const record of records) {
      if (existing.has(record.id)) continue;
      table.add({ ...record, revision: newId() });
      count++;
    }
  };
  await completed(tx);
  return count;
}
