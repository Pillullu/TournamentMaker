'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import {
  House, Trophy, Swords, UsersRound, History, Settings, Plus, ListOrdered, Layers3,
  GitMerge, Ellipsis, type LucideIcon,
} from 'lucide-react';
import { formats } from '@/types/tournament';
import './tournament-navigation.css';

const home = { href: '/', title: 'Visão geral', icon: House };
const competitions = { href: '/campeonatos', title: 'Campeonatos', icon: Trophy };
const results = { href: '/resultados', title: 'Resultados', icon: Swords };
const participations = { href: '/participacoes', title: 'Participações', icon: UsersRound };
const history = { href: '/historico', title: 'Histórico', icon: History };
const settings = { href: '/configuracoes', title: 'Configurações', icon: Settings };
const create = { href: '/campeonatos/criar', title: 'Criar campeonato', icon: Plus };
const icons = { knockout: GitMerge, league: ListOrdered, groups: Layers3 };
const formatLinks = formats.map(({ id, slug, title }) => ({
  href: create.href + '/' + slug, title, icon: icons[id],
}));

type Destination = { href: string; title: string; icon: LucideIcon };

export default function Sidebar() {
  const pathname = usePathname();
  const mobileMenu = useRef<HTMLDivElement>(null);
  const secondary = [participations, history, settings];

  function isCurrent(href: string) {
    return pathname === href || (href === competitions.href &&
      pathname.startsWith(competitions.href + '/') && !pathname.startsWith(create.href));
  }

  function link({ href, title, icon: Icon }: Destination, className = 'sidebar-link', closeMenu = false) {
    const active = isCurrent(href);
    return <Link key={href} href={href} title={title}
      aria-label={title} aria-current={active ? 'page' : undefined}
      className={className + (active ? ' active' : '')}
      onNavigate={closeMenu ? () => mobileMenu.current?.hidePopover() : undefined}>
      <Icon size={20} aria-hidden="true" /><span>{title}</span>
    </Link>;
  }

  return (
    <>
      <nav className="sidebar" aria-label="Menu principal">
        {link(create, 'create-button')}
        <div className="sidebar-group">
          <span className="sidebar-label">Principal</span>
          {[home, competitions, results, participations, history].map(item => link(item))}
        </div>
        <div className="sidebar-group">
          <span className="sidebar-label">Formatos</span>
          {formatLinks.map(item => link(item))}
        </div>
        <div className="sidebar-bottom">{link(settings)}</div>
      </nav>

      <nav className="mobile-nav" aria-label="Menu principal">
        {link({ ...home, title: 'Início' }, 'mobile-tab')}
        {link({ ...competitions, title: 'Torneios' }, 'mobile-tab')}
        {link({ ...create, title: 'Criar' }, 'mobile-tab mobile-create')}
        {link(results, 'mobile-tab')}
        <button type="button" className={'mobile-tab' + (secondary.some(({ href }) => isCurrent(href)) ? ' active' : '')}
          popoverTarget="mobile-menu">
          <Ellipsis size={20} aria-hidden="true" /><span>Mais</span>
        </button>
        <div id="mobile-menu" popover="auto" ref={mobileMenu}>
          {secondary.map(item => link(item, 'mobile-menu-link', true))}
        </div>
      </nav>
    </>
  );
}
