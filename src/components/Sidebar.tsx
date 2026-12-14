'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, Trophy, Swords, UsersRound, History, Settings, Plus, ListOrdered, Layers3, GitMerge } from 'lucide-react';
import { formats } from '@/types/tournament';
import './tournament-navigation.css';

const main = [
  { href: '/', title: 'Visão geral', icon: House },
  { href: '/campeonatos', title: 'Campeonatos', icon: Trophy },
  { href: '/resultados', title: 'Resultados', icon: Swords },
  { href: '/participacoes', title: 'Participações', icon: UsersRound },
  { href: '/historico', title: 'Histórico', icon: History },
];
const icons = { knockout: GitMerge, league: ListOrdered, groups: Layers3 };
const create = '/campeonatos/criar';

export default function Sidebar() {
  const pathname = usePathname();
  function link(href: string, title: string, Icon: typeof House) {
    const selected = pathname === href || (href === '/campeonatos' &&
      pathname.startsWith('/campeonatos/') && !pathname.startsWith(create));
    return <Link key={href} href={href} title={title} aria-label={title} aria-current={selected ? 'page' : undefined}
      className={selected ? 'sidebar-link active' : 'sidebar-link'}>
      <Icon size={19} /><span>{title}</span>
    </Link>;
  }
  return (
    <nav className="sidebar" aria-label="Menu principal">
      <Link href={create} className="create-button" aria-label="Criar campeonato" title="Criar campeonato"
        aria-current={pathname === create ? 'page' : undefined}>
        <Plus size={21} /><span>Criar campeonato</span>
      </Link>
      <div className="sidebar-group">
        <span className="sidebar-label">Principal</span>
        {main.map(item => link(item.href, item.title, item.icon))}
      </div>
      <div className="sidebar-group">
        <span className="sidebar-label">Formatos</span>
        {formats.map(item => link(create + '/' + item.slug, item.title, icons[item.id]))}
      </div>
      <div className="sidebar-bottom">
        {link('/configuracoes', 'Configurações', Settings)}
      </div>
    </nav>
  );
}
