import { useRef, type ChangeEvent } from 'react';
import { ImagePlus } from 'lucide-react';
import { resizePhoto } from '@/lib/photo';
import ParticipantImage from './ParticipantImage';

type Props = {
  name: string;
  team?: boolean;
  profile?: boolean;
  crest?: string;
  disabled: boolean;
  reading: boolean;
  setReading: (reading: boolean) => void;
  setError: (error: string) => void;
  setCrest: (image?: string) => void;
};

export default function PhotoPicker({ name, team, profile, crest, disabled, reading, setReading, setError, setCrest }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const label = team ? 'escudo' : 'foto';
  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    event.currentTarget.value = '';
    setReading(true);
    setError('');
    try { setCrest(await resizePhoto(file, !!team)); }
    catch (e) { setError(e instanceof Error ? e.message : 'Imagem inválida.'); }
    finally { setReading(false); }
  }

  return <div className="photo-controls">
    <ParticipantImage person={{ name: name || 'participante', crest }} kind={team ? 'team' : 'individual'} size={78} />
    <input hidden type="file" ref={input} accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
      onChange={choose} aria-label={profile ? 'Foto de perfil' : team ? 'Escudo da equipe' : 'Foto do jogador'} disabled={disabled} />
    <button className="tm-secondary" type="button" onClick={() => input.current?.click()} disabled={disabled}>
      <ImagePlus size={16}/>{reading ? 'Abrindo…' : (crest ? 'Trocar ' : 'Adicionar ') + label}
    </button>
    {crest && <button className="text-action" type="button" disabled={disabled}
      onClick={() => { setCrest(undefined); setError(''); }}>Remover {label}</button>}
  </div>;
}
