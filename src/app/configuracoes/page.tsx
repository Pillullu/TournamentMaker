'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { Download, Upload } from 'lucide-react';
import { useTournamentCollection } from '@/lib/tournament-store';
import { exportTournaments } from '@/lib/backup';
import ThemeToggle from '@/components/ThemeToggle';

export default function SettingsPage() {
  const { tournaments, error, loading, synced, restoreBackup } = useTournamentCollection();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function restore(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    event.currentTarget.value = '';
    setBusy(true);
    setMessage('');
    try {
      const count = await restoreBackup(await file.text());
      setMessage(count ? 'Campeonatos restaurados: ' + count + '.' : 'Nenhum campeonato novo para restaurar.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Não foi possível importar o arquivo.');
    } finally {
      setBusy(false);
    }
  }
  return <main className="dashboard competition-page">
    <div className="page-heading"><div><h1>Configurações</h1><p>Personalize o tema e gerencie seus campeonatos.</p></div></div>
    <section className="panel tm-section">
      <h2>Aparência</h2><div className="tm-inline"><ThemeToggle labeled /></div>
    </section>
    <section id="instalar-app" className="panel tm-section app-install">
      <h2>Instalar o TournamentMaker</h2>
      <div className="tm-inline">
        <a className="tm-primary" href="https://raw.githubusercontent.com/Pillullu/TournamentMaker/main/android/TournamentMaker.apk">
          <Download size={18} aria-hidden="true" /> Baixar APK para Android
        </a>
        <a className="text-action" href="https://github.com/Pillullu/TournamentMaker/tree/main/android">Guia de instalação</a>
      </div>
      <p><strong>Instalar pelo Chrome no Android</strong> · Abra o menu ⋮, toque em <strong>Adicionar à tela inicial</strong> e escolha <strong>Instalar</strong>.</p>
      <p><strong>iPhone:</strong> No Safari, toque em <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.</p>
    </section>
    <section className="panel tm-section">
      <h2>Backup dos campeonatos</h2>
      <p>{synced ? 'O backup inclui os campeonatos vinculados à sua conta.' :
        'Os campeonatos ficam neste navegador. Baixe uma cópia antes de limpar os dados do site ou trocar de computador.'}</p>
      <p className="tm-muted">O arquivo JSON inclui participantes, imagens e placares. A restauração só adiciona campeonatos que ainda não existem aqui.</p>
      <div className="tm-inline">
        <button className="tm-primary" disabled={busy || loading || !!error || !tournaments.length}
          onClick={() => exportTournaments(tournaments)}><Download size={18} />Baixar backup</button>
        <input hidden type="file" ref={input} aria-label="Arquivo de backup" accept=".json,application/json" onChange={restore} />
        <button className="tm-secondary" disabled={busy || loading || !!error}
          onClick={() => input.current?.click()}><Upload size={18} />{busy ? 'Restaurando…' : 'Restaurar backup'}</button>
      </div>
      {error ? <p role="alert">{error}</p> : <p role="status">{message ||
        (loading ? 'Carregando…' : 'Campeonatos salvos: ' + tournaments.length)}</p>}
    </section>
  </main>;
}
