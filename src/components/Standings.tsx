import { groupMembers, standings } from '@/lib/engines/competition';
import type { Tournament } from '@/types/tournament';
import ParticipantImage from './ParticipantImage';

export default function Standings({ t, group, compact = false }: { t: Tournament; group?: number; compact?: boolean }) {
  const participants = group === undefined ? t.participants : groupMembers(t, group);
  const matches = t.matches.filter(m => group === undefined ? m.stage === 'league' : m.stage === 'group' && m.group === group);
  const rows = standings(t, participants, matches);
  const columns = compact ? ['Pos.', 'Participante', 'J', 'V', 'Pts'] : ['Pos.', 'Participante', 'J', 'V', 'E', 'D', 'Saldo', 'Pts'];
  return <div className="table-wrapper">
    <table className="standings-table" aria-label={'Classificação de ' + t.name}>
      <thead><tr>{columns.map(h => <th scope="col" key={h}>{h}</th>)}</tr></thead>
      <tbody>{(compact ? rows.slice(0, 5) : rows).map((r, i) =>
        <tr key={r.id}>
          <td><span className={i === 0 && r.played ? 'position leader' : 'position'}>{i + 1}</span></td>
          <td><span className="table-team"><ParticipantImage person={r} kind={t.kind} size={30} />{r.name}</span></td>
          <td>{r.played}</td><td>{r.wins}</td>
          {!compact && <><td>{r.draws}</td><td>{r.losses}</td><td>{r.difference}</td></>}
          <td className="points">{r.points}</td>
        </tr>)}</tbody>
    </table>
  </div>;
}
