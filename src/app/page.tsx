'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  Trophy, UsersRound, Swords, ArrowRight, GitMerge, ListOrdered, Layers3,
  ChevronRight, Plus, Target, Ticket, Smartphone, type LucideIcon,
} from 'lucide-react';
import { useTournamentCollection } from '@/lib/tournament-store';
import { useProfile } from '@/lib/profile';
import { recentResults, summary } from '@/lib/summary';
import { formatNames, formats, statuses, type Tournament } from '@/types/tournament';
import { ResultLink } from '@/components/Scoreboard';
import BrandMark from '@/components/BrandMark';
import Standings from '@/components/Standings';

const icons = { knockout: GitMerge, league: ListOrdered, groups: Layers3 };

function Stat({ icon: Icon, label, count }: { icon: LucideIcon; label: string; count: number }) {
  return <article className="stat-card">
    <div className="stat-icon"><Icon size={23} /></div>
    <div><span>{label}</span><strong>{count}</strong></div>
  </article>;
}

function TournamentCard({ t }: { t: Tournament }) {
  const Icon = icons[t.format];
  const { total, done, progress } = summary(t);
  return <Link className="tournament-card" href={'/campeonatos/' + t.id}>
    <div className="tournament-top">
      <div className="tournament-icon"><Icon size={28} /></div>
      <div className="tournament-info">
        <span className="tournament-category">{t.category}</span>
        <h3>{t.name}</h3>
        <p>{formatNames[t.format]} · {t.participants.length} {t.kind === 'team' ? 'equipes' : 'jogadores'}</p>
      </div>
      <ChevronRight size={18} className="format-arrow" />
    </div>
    <div className="tournament-status">
      <span className="status"><span className="status-dot" />{statuses[t.status]}</span>
      <span>{total ? progress + '%' : 'Gerenciar participantes'}</span>
    </div>
    {total > 0 && <>
      <progress className="progress-track" value={done} max={total} aria-label={'Progresso de ' + t.name} />
      <span className="match-count">{done} de {total} confrontos concluídos</span>
    </>}
  </Link>;
}

function Ranking({ tournaments }: { tournaments: Tournament[] }) {
  const [value, setValue] = useState('');
  const tables = tournaments.filter(t => t.status !== 'draft' && t.format !== 'knockout')
    .flatMap(t => Array.from({ length: t.format === 'league' ? 1 : t.groups }, (_, i) => ({
      t, group: t.format === 'league' ? undefined : i, id: t.id + '/' + i,
      title: t.name + (t.format === 'league' ? '' : ' · Grupo ' + (i+1))
    })));
  const chosen = tables.find(item => item.id === value) ?? tables[0];
  return <section className="panel">
    <div className="panel-heading"><h2>Classificação</h2><ListOrdered size={21} /></div>
    {chosen ? <>
      <div className="rank-filter">
        <select aria-label="Tabela de classificação" value={chosen.id} onChange={e => setValue(e.target.value)}>
          {tables.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
        <Link className="text-action" href={'/campeonatos/' + chosen.t.id}>Tabela completa</Link>
      </div>
      <Standings t={chosen.t} group={chosen.group} compact />
    </> : <p className="empty-copy">Inicie uma liga ou uma fase de grupos para acompanhar a classificação.</p>}
  </section>;
}

export default function Home() {
  const { tournaments, loading, error } = useTournamentCollection();
  const organizer = useProfile();
  const results = recentResults(tournaments).slice(0, 3);
  return <main className="dashboard">
    <div className="page-heading">
      <div><span className="page-caption">Geral</span>
        <h1>Central de competições</h1>
        <p>{organizer ? 'Olá, ' + organizer + '! ' : ''}Crie, organize e acompanhe seus campeonatos.</p>
      </div>
    </div>
    <section className="competition-banner">
      <div className="banner-content">
        <span className="banner-label">TournamentMaker</span>
        <h2>Sua competição.<br />Suas regras.</h2>
        <p>Organize as equipes, registre os placares e acompanhe a classificação até a final.</p>
        <div className="banner-actions">
          <Link href="/campeonatos/criar" className="banner-button">
            <Plus size={19} />Criar campeonato<ArrowRight size={18} />
          </Link>
          <Link href="/participacoes" className="banner-button join-button"><Ticket size={19} />Entrar por código</Link>
        </div>
      </div>
      <div className="banner-art" aria-hidden="true"><div className="brand-frame"><BrandMark /></div></div>
    </section>
    {loading ? <p role="status">Carregando campeonatos…</p> : error ? <p role="alert">{error}</p> : <>
      <section className="stats-grid" aria-label="Resumo">
        <Stat icon={Trophy} label="Campeonatos" count={tournaments.length} />
        <Stat icon={UsersRound} label="Participações" count={tournaments.reduce((n,t) => n+t.participants.length, 0)} />
        <Stat icon={Swords} label="Partidas realizadas" count={tournaments.reduce((n,t) => n+summary(t).games, 0)} />
        <Stat icon={Target} label="Competições ativas" count={tournaments.filter(t => t.status === 'active').length} />
      </section>
      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-heading">
            <div><h2>Campeonatos</h2><p>Últimos atualizados</p></div>
            <Link href="/campeonatos" className="text-action">Ver todos <ArrowRight size={15} /></Link>
          </div>
          {tournaments.length ? <div className="tournament-list">
            {tournaments.slice(0,3).map(t => <TournamentCard key={t.id} t={t} />)}
          </div> : <p className="empty-copy">Você ainda não criou um campeonato. Escolha um formato para começar.</p>}
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div><h2>Resultados recentes</h2><p>Confrontos finalizados</p></div>
            <Link href="/resultados" className="text-action">Ver todos <ArrowRight size={15} /></Link>
          </div>
          {results.length ? <div className="results-list">
            {results.map(({ t,m }) => <ResultLink key={t.id + '/' + m.id} t={t} m={m} />)}
          </div> : <p className="empty-copy">Os placares aparecem aqui quando um confronto termina.</p>}
        </section>
      </div>
      <div className="dashboard-columns">
        <div className="dashboard-stack">
          <Ranking tournaments={tournaments} />
          <Link href="/configuracoes#instalar-app" className="panel home-app-link app-install">
            <div className="stat-icon"><Smartphone size={22} aria-hidden="true" /></div>
            <div>
              <strong>Gostou do site?</strong>
              <span className="text-action">Baixe nosso app agora</span>
            </div>
            <ChevronRight className="format-arrow" size={18} aria-hidden="true" />
          </Link>
        </div>
        <section className="panel">
          <div className="panel-heading"><h2>Formatos de competição</h2></div>
          <div className="format-list">
            {formats.map(({ id, title, slug, help }) => {
              const Icon = icons[id];
              return <Link className="format-card" href={'/campeonatos/criar/' + slug} key={id}>
                <div className="format-icon"><Icon size={24} /></div>
                <div><h3>{title}</h3><p>{help}</p></div>
                <ChevronRight size={18} className="format-arrow" />
              </Link>;
            })}
          </div>
        </section>
      </div>
    </>}
  </main>;
}
