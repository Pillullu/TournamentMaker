'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAccount } from '@/components/AccountProvider';
import TournamentDetail from '@/components/TournamentDetail';
import { validateTournaments } from '@/lib/backup';
import { supabase } from '@/lib/supabase';
import type { Tournament } from '@/types/tournament';

function Participation({ id }: { id: string }) {
  const [t, setTournament] = useState<Tournament>();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    let busy = false;
    let revision: string | undefined;
    async function load() {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const { data, error } = await supabase().rpc('tm_participacoes', { inscricao: id, versao: revision });
        if (!active) return;
        if (error) throw error;
        const entry = data[0];
        if (!entry) {
          setTournament(undefined);
          setError('Esta inscrição não está mais disponível.');
          return;
        }
        if (entry.tournament) {
          setTournament(validateTournaments([entry.tournament])[0]);
          revision = entry.revision;
        }
        setError('');
      } catch {
        if (active) setError('Falha ao atualizar o campeonato. Tentando novamente…');
      } finally { busy = false; }
    }
    void load();
    const timer = setInterval(load, 10000);
    window.addEventListener('focus', load);
    return () => { active = false; clearInterval(timer); window.removeEventListener('focus', load); };
  }, [id]);

  if (t) return <>{error && <p role="alert" className="tm-error">{error}</p>}<TournamentDetail t={t} viewer /></>;
  return <main className="dashboard competition-page">
    <p role="status">{error || 'Carregando campeonato…'}</p><Link href="/participacoes">Minhas participações</Link>
  </main>;
}

export default function ParticipationPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAccount();
  if (!user) return <main className="dashboard"><Link href="/conta">Entre na sua conta para ver o campeonato.</Link></main>;
  return <Participation key={id} id={id} />;
}
