'use client';

import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { newId } from '@/lib/tournament-store';
import PhotoPicker from './PhotoPicker';
import type { Participant, Tournament } from '@/types/tournament';

type Props = {
  t: Tournament;
  person?: Participant;
  onSave: (next: Tournament) => Promise<void>;
  onClose?: () => void;
  initial?: never;
  onJoin?: never;
} | {
  t: Pick<Tournament, 'kind' | 'status' | 'participants'>;
  initial: Omit<Participant, 'id'>;
  onJoin: (person: Participant) => Promise<void>;
  person?: never;
  onSave?: never;
  onClose?: never;
};

export default function ParticipantEditor({ t, person, onSave, onClose, onJoin, initial }: Props) {
  const team = t.kind === 'team';
  const [name, setName] = useState(person?.name ?? initial?.name ?? '');
  const [players, setPlayers] = useState((person ?? initial)?.players?.join('\n') ?? '');
  const [crest, setCrest] = useState((person ?? initial)?.crest);
  const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const disabled = reading || saving;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (disabled) return;
    const clean = name.trim();
    if (!clean) return setError('Informe o nome do participante.');
    if (!person && t.participants.length >= 32) return setError('Limite de 32 participantes atingido.');
    if (t.participants.some(p => p.id !== person?.id && p.name.toLocaleLowerCase('pt-BR') === clean.toLocaleLowerCase('pt-BR')))
      return setError('Esse participante já está na lista.');
    const next: Participant = {
      ...person, id: person?.id ?? newId(), name: clean, crest,
      players: team ? players.split(/[,\n]/).map(p => p.trim()).filter(Boolean) : undefined,
    };
    setSaving(true);
    setError('');
    try {
      const participants = person ? t.participants.map(p => p.id === person.id ? next : p) : [...t.participants, next];
      if (onJoin) return await onJoin(next);
      await onSave({ ...t, participants });
      if (onClose) onClose();
      else { setName(''); setCrest(undefined); setPlayers(''); }
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível salvar.'); }
    finally { setSaving(false); }
  }

  return <form className="participant-editor" onSubmit={submit}>
    <PhotoPicker name={name} team={team} crest={crest} disabled={disabled} reading={reading}
      setReading={setReading} setError={setError} setCrest={setCrest} />
    <div className="participant-fields">
      <label>{team ? 'Nome da equipe' : 'Nome do jogador'}
        <input placeholder={team ? 'Nome da equipe' : 'Nome do jogador'} value={name} required maxLength={80}
          readOnly={t.status !== 'draft'} disabled={saving} onChange={e => setName(e.target.value)} />
      </label>
      {team && <label>Jogadores da equipe (opcional)
        <textarea rows={2} value={players} disabled={saving} maxLength={2500}
          onChange={e => setPlayers(e.target.value)} placeholder="Separe os nomes por vírgula ou por linha" />
      </label>}
      <div className="tm-inline">
        <button type="submit" className="tm-primary" disabled={disabled}>
          {!person && <Plus size={16}/>}{saving ? 'Salvando…' : onJoin ? 'Confirmar inscrição' : person ? 'Salvar alterações' : 'Adicionar'}
        </button>
        {onClose && <button type="button" className="tm-secondary" onClick={onClose} disabled={disabled}>Cancelar</button>}
        <small className="tm-muted">Imagem opcional · até 10 MB</small>
      </div>
      {error && <p role="alert" className="tm-error">{error}</p>}
    </div>
  </form>;
}
