'use client';

import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';

function subscribe(notify: () => void) {
  function sync(event: StorageEvent) {
    if (event.key !== 'theme' && event.key !== null) return;
    document.documentElement.dataset.theme = event.newValue === 'dark' ? 'dark' : 'light';
    notify();
  }
  window.addEventListener('storage', sync);
  window.addEventListener('theme-change', notify);
  return () => {
    window.removeEventListener('storage', sync);
    window.removeEventListener('theme-change', notify);
  };
}

const isDark = () => document.documentElement.dataset.theme === 'dark';

function toggleTheme() {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  window.dispatchEvent(new Event('theme-change'));
  try { localStorage.setItem('theme', next); }
  catch { /* O tema continua ativo nesta página se o navegador bloquear a gravação. */ }
}

export default function ThemeToggle({ labeled = false }: { labeled?: boolean }) {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  const action = dark ? 'Ativar modo claro' : 'Ativar modo escuro';
  return (
    <button className={labeled ? 'tm-secondary theme-action' : 'theme-toggle'}
      type="button" title={action} aria-label={action} onClick={toggleTheme}>
      {dark ? <Sun size={20} /> : <Moon size={20} />}
      {labeled && action}
    </button>
  );
}
