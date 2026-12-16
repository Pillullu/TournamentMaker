import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'TournamentMaker',
    short_name: 'TournamentMaker',
    description: 'Crie campeonatos, registre placares e acompanhe a classificação.',
    lang: 'pt-BR',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#171717',
    theme_color: '#171717',
    icons: [
      { src: '/app-icons/icon-192.png?v=2', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/app-icons/icon-512.png?v=2', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/app-icons/maskable-512.png?v=2', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Criar campeonato', url: '/campeonatos/criar' },
      { name: 'Meus campeonatos', url: '/campeonatos' },
      { name: 'Resultados', url: '/resultados' },
    ],
  };
}
