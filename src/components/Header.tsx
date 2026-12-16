'use client';

import Link from 'next/link';
import { CircleUserRound } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { useProfile } from '@/lib/profile';

export default function Header() {
  const name = useProfile();
  return (
    <header className="topbar">
      <Link href="/" className="logo">
        <svg viewBox="0 0 396 280" width="36" height="26" aria-hidden="true" focusable="false">
          <path fill="currentColor" d="M67 0H329V40H220V117L198 135L176 117V40H67Z" />
          <path fill="#FF7825" d="M67 65H94L198 150L302 65H329V202H363V251H344V221H268V251H248V202H290V125L198 200L106 125V202H148V251H128V221H53V251H34V202H67Z" />
          <path fill="currentColor" d="M0 250H66V280H0ZM109 250H175V280H109ZM219 250H285V280H219ZM330 250H396V280H330Z" />
        </svg>
        <span>Tournament<span>Maker</span></span>
      </Link>
      <nav className="topbar-navigation" aria-label="Atalhos">
        <Link href="/">Geral</Link>
        <Link href="/campeonatos">Campeonatos</Link>
        <Link href="/resultados">Resultados</Link>
      </nav>
      <div className="topbar-actions">
        <ThemeToggle />
        <Link className="profile-button" href="/conta" aria-label="Minha conta" title={name || 'Minha conta'}>
          <CircleUserRound size={24} />
          <span>{name || 'Minha conta'}</span>
        </Link>
      </div>
    </header>
  );
}
