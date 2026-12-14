import { notFound } from 'next/navigation';
import { formats } from '@/types/tournament';
import CreateTournament from '../CreateTournament';

export default async function FormatPage({ params }: { params: Promise<{ formato: string }> }) {
  const { formato } = await params;
  const format = formats.find(item => item.slug === formato);
  if (!format) notFound();
  return <CreateTournament key={format.id} initial={format.id} />;
}
