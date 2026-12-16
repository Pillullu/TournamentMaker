import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Copy, Check } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useTournamentCollection } from '@/lib/tournament-store';

export default function InviteCode({ id, revision }: { id: string; revision?: string }) {
  const { synced, refresh } = useTournamentCollection();
  const [code, setCode] = useState('');
  const [failed, setFailed] = useState(false);
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    if (!synced) return;
    let active = true;
    let pending = false;
    async function check() {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const { data, error } = await supabase().from('tm_campeonatos').select('codigo,revisao').eq('id', id).maybeSingle();
        if (!active) return;
        setFailed(!!error);
        if (error) return;
        if (data) setCode(data.codigo);
        if (!data || data.revisao !== revision) await refresh();
      } finally { pending = false; }
    }
    void check();
    const timer = setInterval(check, 6500);
    return () => { active = false; clearInterval(timer); };
  }, [id, revision, synced, refresh]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setFeedback('Copiado!');
      setTimeout(() => setFeedback(''), 2500);
    } catch { setFeedback('Selecione e copie o código acima.'); }
  }

  if (!synced) return <p className="tm-muted">Para convidar por código, <Link className="text-action" href="/conta">entre na sua conta</Link> e importe este campeonato do navegador.</p>;
  return <section className="panel tm-section invite-panel">
    <div><h2>Código de convite</h2>
      <p className="tm-muted">Compartilhe com quem vai jogar. As inscrições fecham ao iniciar.</p></div>
    <div className="tm-inline">
      {code && <><code>{code.slice(0,5)}-{code.slice(5)}</code>
        <button type="button" className="tm-secondary" onClick={copy}>
          {feedback === 'Copiado!' ? <><Check size={16}/>Copiado!</> : <><Copy size={16}/>Copiar código</>}
        </button></>}
      {feedback && feedback !== 'Copiado!' && <p role="status">{feedback}</p>}
      {failed ? <p className="tm-error" role="alert">Falha ao atualizar. Tentando novamente…</p> :
        !code && <p role="status">Buscando código…</p>}
    </div>
  </section>;
}
