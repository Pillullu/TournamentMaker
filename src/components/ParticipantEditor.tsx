'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Plus } from 'lucide-react';
import { newId } from '@/lib/tournament-store';
import { resizePhoto } from '@/lib/photo';
import type { Participant, Tournament } from '@/types/tournament';
import ParticipantImage from './ParticipantImage';

type Props = {
  t: Tournament;
  person?: Participant;
  onSave: (next: Tournament) => Promise<void>;
  onClose?: () => void;
};

export default function ParticipantEditor({ t, person, onSave, onClose }: Props) {
  const team = t.kind === 'team';
  const label = team ? 'escudo' : 'foto';
  const [name, setName] = useState(person?.name ?? '');
  const [players, setPlayers] = useState(person?.players?.join('\n') ?? '');
  const [crest, setCrest] = useState(person?.crest);
  const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const disabled = reading || saving;

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    event.currentTarget.value = '';
    setReading(true);
    setError('');
    try { setCrest(await resizePhoto(file, team)); }
    catch (e) { setError(e instanceof Error ? e.message : 'Imagem inválida.'); }
    finally { setReading(false); }
  }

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
      await onSave({ ...t, participants });
      if (onClose) onClose();
      else { setName(''); setCrest(undefined); setPlayers(''); }
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível salvar.'); }
    finally { setSaving(false); }
  }

  return <form className="participant-editor" onSubmit={submit}>
    <div className="photo-controls">
      <ParticipantImage person={{ name: name || 'participante', crest }} kind={t.kind} size={78} />
      <input hidden type="file" ref={input} accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
        onChange={choose} aria-label={team ? 'Escudo da equipe' : 'Foto do jogador'} disabled={disabled} />
      <button className="tm-secondary" type="button" onClick={() => input.current?.click()} disabled={disabled}>
        <ImagePlus size={16}/>{reading ? 'Abrindo…' : (crest ? 'Trocar ' : 'Adicionar ') + label}
      </button>
      {crest && <button className="text-action" type="button" disabled={disabled}
        onClick={() => { setCrest(undefined); setError(''); }}>Remover {label}</button>}
    </div>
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
          {!person && <Plus size={16}/>}{saving ? 'Salvando…' : person ? 'Salvar alterações' : 'Adicionar'}
        </button>
        {onClose && <button type="button" className="tm-secondary" onClick={onClose} disabled={disabled}>Cancelar</button>}
        <small className="tm-muted">Imagem opcional · até 10 MB</small>
      </div>
      {error && <p role="alert" className="tm-error">{error}</p>}
    </div>
  </form>;
}
