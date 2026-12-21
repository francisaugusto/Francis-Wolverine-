import { BlogPost, EventArchive, InstagramPostItem, SiteSettings } from '../types';

export const CLUB_IMAGES = {
  heroPack: '/src/assets/images/hero_insanos_pack_1797820871294.jpg',
  clubhouse: '/src/assets/images/clubhouse_night_garage_1797820871369.jpg',
  highwayOverlook: '/src/assets/images/highway_brotherhood_run_1797820872711.jpg',
  nightRally: '/src/assets/images/event_night_rally_1797820872722.jpg',
  leatherDetail: '/src/assets/images/patch_detail_leather_1797820873197.jpg',
  coastalSunrise: '/src/assets/images/coastal_sunrise_ride_1797820873261.jpg',
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  blogTitle: 'Francis Wolverine_.i.s.s.i',
  memberName: 'Francis Wolverine',
  commandName: 'Diário de Estrada',
  instagramHandle: '@insanosmc',
  instagramProfileUrl: 'https://www.instagram.com/insanosmc/',
  bio: 'Registros reais da estrada, encontros, garagem e ações de irmandade sobre duas rodas. Honra, respeito e lealdade em cada quilômetro rodado.',
};

export const SAMPLE_POSTS: BlogPost[] = [
  {
    id: 'exemplo-comboio-serra',
    title: 'Comboio de fim de tarde rumo à Serra',
    slug: 'comboio-de-fim-de-tarde-rumo-a-serra',
    category: 'Viagens',
    summary:
      'Saída sob nuvens fechadas, asfalto molhado e o ronco fechado dos motores marcando cada curva até o mirante.',
    content:
      'Quando o céu fechou no sábado à tarde, ninguém pensou em voltar para a garagem. Colete ajustado, briefing rápido antes de pegar a pista e o pelotão entrou em formação cerrada.\n\nOs primeiros 90 quilômetros exigiram leitura fina do asfalto úmido. Cada lanterna vermelha à frente funcionava como farol de confiança. Subindo a serra, a neblina abriu espaço para uma vista limpa do vale e o som dos motores ecoou no silêncio da noite.\n\nNa parada do mirante, café quente, revisões rápidas de calibragem e aquela resenha que só quem pega estrada em irmandade entende. Mais um capítulo gravado na memória e nas lentes.',
    coverUrl: CLUB_IMAGES.heroPack,
    mediaItems: [
      {
        type: 'image',
        url: CLUB_IMAGES.heroPack,
        caption: 'Formação do comboio sob céu fechado na saída da serra.',
      },
      {
        type: 'image',
        url: CLUB_IMAGES.highwayOverlook,
        caption: 'Pausa no mirante depois da subida com neblina.',
      },
    ],
    location: 'Serra da Mantiqueira, SP',
    distanceKm: 340,
    eventDate: '14 Nov 2026',
    authorId: 'sample',
    authorName: 'Francis Augusto',
    featured: true,
    createdAtMs: 1763164800000,
    isSample: true,
  },
  {
    id: 'exemplo-noite-na-sede',
    title: 'Sexta de garagem, manutenção e resenha na sede',
    slug: 'sexta-de-garagem-manutencao-e-resenha-na-sede',
    category: 'Garagem',
    summary:
      'Ferramentas na bancada, troca de óleo preventiva e preparação das máquinas antes do próximo bate e volta.',
    content:
      'Antes de qualquer viagem longa, o ritual começa dentro da garagem. Sexta-feira à noite é dia de conferir freios, tensão de correia, iluminação traseira e alinhar o roteiro com os irmãos.\n\nCom o salão iluminado pelas pendentes industriais, os coletes descansam no suporte enquanto cada moto recebe atenção de quem cuida do que leva sua própria vida pela rodovia.\n\nAproveite para registrar nos comentários ou no Instagram o setup que você usa nas viagens noturnas.',
    coverUrl: CLUB_IMAGES.clubhouse,
    mediaItems: [
      {
        type: 'image',
        url: CLUB_IMAGES.clubhouse,
        caption: 'Preparação das motos antes da saída de domingo.',
      },
      {
        type: 'image',
        url: CLUB_IMAGES.leatherDetail,
        caption: 'Acabamento e costura vermelha do colete de estrada.',
      },
    ],
    location: 'Sede Regional, SP',
    distanceKm: 42,
    eventDate: '06 Nov 2026',
    authorId: 'sample',
    authorName: 'Francis Augusto',
    featured: false,
    createdAtMs: 1762387200000,
    isSample: true,
  },
  {
    id: 'exemplo-estrada-litoral',
    title: 'Amanhecer no litoral: curvas, brisa salgada e pista vazia',
    slug: 'amanhecer-no-litoral-curvas-brisa-salgada-e-pista-vazia',
    category: 'Bate e Volta',
    summary:
      'Saída às cinco da manhã para pegar a serra costeira ainda coberta pela cerração do oceano.',
    content:
      'Há uma paz rara em cruzar o litoral quando o resto da cidade ainda dorme. Faróis amarelos abrindo a névoa fina sobre o asfalto escuro e o mar batendo logo abaixo do guard-rail.\n\nFizemos um bate e volta rápido com paradas estratégicas para fotos e vídeos do percurso. A ideia agora é usar este blog como arquivo fixo de cada saída, reunindo vídeos, registros de câmera de ação e postagens do Instagram no mesmo lugar.',
    coverUrl: CLUB_IMAGES.coastalSunrise,
    mediaItems: [
      {
        type: 'image',
        url: CLUB_IMAGES.coastalSunrise,
        caption: 'Trecho costeiro logo nos primeiros minutos do dia.',
      },
    ],
    location: 'Litoral Norte, SP',
    distanceKm: 286,
    eventDate: '25 Out 2026',
    authorId: 'sample',
    authorName: 'Francis Augusto',
    featured: false,
    createdAtMs: 1761350400000,
    isSample: true,
  },
  {
    id: 'exemplo-encontro-noturno',
    title: 'Noite de rock e irmandade no encontro regional',
    slug: 'noite-de-rock-e-irmandade-no-encontro-regional',
    category: 'Eventos',
    summary:
      'Pátio lotado de máquinas custom, som ao vivo até tarde e reencontro com irmãos de várias divisões.',
    content:
      'O encontro regional reuniu dezenas de motos alinhadas diante do palco iluminado em vermelho e âmbar. Uma noite marcada pelo respeito mútuo, histórias antigas e boas-vindas aos integrantes mais novos.\n\nConfira a galeria completa na seção de Eventos Passados e adicione novas fotos e vídeos assim que o seu rolo de câmera atualizar.',
    coverUrl: CLUB_IMAGES.nightRally,
    mediaItems: [
      {
        type: 'image',
        url: CLUB_IMAGES.nightRally,
        caption: 'Pátio principal durante o show de encerramento.',
      },
    ],
    location: 'Osasco, SP',
    distanceKm: 118,
    eventDate: '12 Out 2026',
    authorId: 'sample',
    authorName: 'Francis Augusto',
    featured: false,
    createdAtMs: 1760227200000,
    isSample: true,
  },
];

export const SAMPLE_EVENTS: EventArchive[] = [
  {
    id: 'evt-encontro-nacional-2026',
    title: 'Encontro Noturno de Irmandade',
    dateLabel: 'Outubro 2026',
    location: 'Osasco, SP',
    command: 'Comando Regional',
    description:
      'Reunião anual com palco aberto, bandas de rock clássico, arrecadação solidária de alimentos e alinhamento de motos de diferentes regionais.',
    coverUrl: CLUB_IMAGES.nightRally,
    distanceKm: 118,
    participants: 340,
    galleryUrls: [
      CLUB_IMAGES.nightRally,
      CLUB_IMAGES.clubhouse,
      CLUB_IMAGES.leatherDetail,
    ],
    videoUrl: '',
    authorId: 'sample',
    createdAtMs: 1760227200000,
    isSample: true,
  },
  {
    id: 'evt-subida-mantiqueira-2026',
    title: 'Subida da Serra da Mantiqueira',
    dateLabel: 'Novembro 2026',
    location: 'Campos do Jordão, SP',
    command: 'Bonde da Estrada',
    description:
      'Trajeto sinuoso saindo no fim da tarde com formação fechada até o mirante alto, encerrando com confraternização noturna.',
    coverUrl: CLUB_IMAGES.highwayOverlook,
    distanceKm: 340,
    participants: 68,
    galleryUrls: [
      CLUB_IMAGES.highwayOverlook,
      CLUB_IMAGES.heroPack,
    ],
    videoUrl: '',
    authorId: 'sample',
    createdAtMs: 1763164800000,
    isSample: true,
  },
  {
    id: 'evt-rota-costeira-2026',
    title: 'Rota Costeira ao Amanhecer',
    dateLabel: 'Setembro 2026',
    location: 'São Sebastião, SP',
    command: 'Divisão Litoral',
    description:
      'Bate e volta matinal percorrendo as curvas da rio-santos sob neblina costeira, café na praia e retorno em comboio pela serra.',
    coverUrl: CLUB_IMAGES.coastalSunrise,
    distanceKm: 286,
    participants: 52,
    galleryUrls: [
      CLUB_IMAGES.coastalSunrise,
      CLUB_IMAGES.heroPack,
    ],
    videoUrl: '',
    authorId: 'sample',
    createdAtMs: 1758067200000,
    isSample: true,
  },
  {
    id: 'evt-noite-garagem-2026',
    title: 'Abertura da Garagem e Coletes',
    dateLabel: 'Agosto 2026',
    location: 'Sede Regional, SP',
    command: 'Sede',
    description:
      'Encontro interno focado em revisão mecânica coletiva, entrega de patches e alinhamento do calendário de ações sociais do semestre.',
    coverUrl: CLUB_IMAGES.clubhouse,
    distanceKm: 42,
    participants: 44,
    galleryUrls: [
      CLUB_IMAGES.clubhouse,
      CLUB_IMAGES.leatherDetail,
    ],
    videoUrl: '',
    authorId: 'sample',
    createdAtMs: 1755216000000,
    isSample: true,
  },
];

export const SAMPLE_INSTAGRAM_POSTS: InstagramPostItem[] = [
  {
    id: 'sample-ig-1',
    permalink: 'https://www.instagram.com/insanosmc/',
    shortcode: 'sample1',
    mediaType: 'IMAGE',
    caption: 'Estrada molhada, colete fechado e irmandade na pista. Conecte o link do seu post ou token do Instagram para exibir aqui em tempo real.',
    thumbnailUrl: CLUB_IMAGES.heroPack,
    postedAt: '14 Nov 2026',
    source: 'sample',
  },
  {
    id: 'sample-ig-2',
    permalink: 'https://www.instagram.com/insanosmc/',
    shortcode: 'sample2',
    mediaType: 'REEL',
    caption: 'Noite de encontro regional: pátio cheio, guitarras no talo e respeito em cada aperto de mão.',
    thumbnailUrl: CLUB_IMAGES.nightRally,
    postedAt: '12 Out 2026',
    source: 'sample',
  },
  {
    id: 'sample-ig-3',
    permalink: 'https://www.instagram.com/insanosmc/',
    shortcode: 'sample3',
    mediaType: 'CAROUSEL_ALBUM',
    caption: 'Detalhes da garagem e costura do colete antes de pegar a rodovia.',
    thumbnailUrl: CLUB_IMAGES.leatherDetail,
    postedAt: '06 Nov 2026',
    source: 'sample',
  },
];
