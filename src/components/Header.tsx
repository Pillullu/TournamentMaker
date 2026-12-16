'use client';

import Link from 'next/link';
import { CircleUserRound } from 'lucide-react';
import { useAccountProfile } from './ProfileProvider';
import ParticipantImage from './ParticipantImage';
import BrandMark from './BrandMark';
import ThemeToggle from './ThemeToggle';
import { useProfile } from '@/lib/profile';

export default function Header() {
  const name = useProfile();
  const { profile } = useAccountProfile();
  return (
    <header className="topbar">
      <Link href="/" className="logo">
        <BrandMark />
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
          {profile?.foto ? <ParticipantImage person={{ name, crest: profile.foto }} kind="individual" size={34} /> : <CircleUserRound size={24} />}
          <span>{name || 'Minha conta'}</span>
        </Link>
      </div>
    </header>
  );
}
