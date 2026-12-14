import Image from 'next/image';
import { Shield, UserRound } from 'lucide-react';
import type { Participant, Tournament } from '@/types/tournament';

export default function ParticipantImage({ person, kind, size = 42 }: {
  person?: Pick<Participant, 'name' | 'crest'>; kind: Tournament['kind']; size?: number;
}) {
  const Icon = kind === 'team' ? Shield : UserRound;
  return <span className={'participant-image ' + kind + (person?.crest ? ' uploaded' : '')}
    style={{ width: size, height: size }}>
    {person?.crest
      ? <Image unoptimized width={size} height={size} src={person.crest}
          alt={(kind === 'team' ? 'Escudo de ' : 'Foto de ') + person.name} />
      : <Icon aria-hidden="true" size={Math.round(size * .55)} />}
  </span>;
}
