import type { Chronicle, PortalConfig, PortalSection } from '../types/portal';

export const CURATED_GALLERY = [
  {
    id: 'manhattan-bridge-night',
    label: 'Asfalto sob a Ponte · 02h',
    url: '/src/assets/images/hero_manhattan_midnight_1795823055868.jpg',
  },
  {
    id: 'underground-ring',
    label: 'Ringue Clandestino · Loft',
    url: '/src/assets/images/chronicle_underground_ring_1795823058226.jpg',
  },
  {
    id: 'penthouse-rain',
    label: 'Cobertura no Upper East Side',
    url: '/src/assets/images/chronicle_rooftop_penthouse_1795823059655.jpg',
  },
  {
    id: 'bridge-race',
    label: 'Circuito da Ponte Suspensa',
    url: '/src/assets/images/chronicle_bridge_race_1795823060078.jpg',
  },
  {
    id: 'velvet-club',
    label: 'Bastidores · Clube Privado',
    url: '/src/assets/images/chronicle_backstage_velvet_1795823060419.jpg',
  },
] as const;

export const DEFAULT_PORTAL_CONFIG: PortalConfig = {
  siteTitle: 'Aquiles',
  siteSubtitle: 'Do Céu ao Inferno? · O que aconteceu entre a Parte 1 e a Parte 2',
  authorName: 'Lunna Balduíno',
  instagramHandle: '@autoralunna',
  instagramUrl: 'https://www.instagram.com/autoralunna/',
  partOneTitle: 'Aquiles · Parte 1 (Duologia Irmãos Lautner)',
  partTwoTitle: 'Aquiles · Parte 2 (O Retorno)',
  heroNote:
    'Entre o último capítulo da Parte 1 e a primeira página da Parte 2, o asfalto de Manhattan continuou cobrando seu preço. Aqui estão as crônicas clandestinas, os segredos de família e as ilustrações do que aconteceu longe dos holofotes.',
  heroImageUrl: '/src/assets/images/hero_manhattan_midnight_1795823055868.jpg',
  groupingLabel: 'Acontecimentos',
  themePreset: 'asfalto-carmesim',
  customAccentHex: '',
};

export const STARTER_SECTIONS: Omit<PortalSection, 'authorUid' | 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'sec_circuito_inverno',
    name: 'O Circuito da Ponte',
    timeframeLabel: 'Semanas após a Parte 1',
    description:
      'As madrugadas de asfalto molhado em que os motores voltaram a rasgar a neblina do East River sob a bandeira quadriculada.',
    orderIndex: 1,
    visible: true,
  },
  {
    id: 'sec_subsolo_tijolos',
    name: 'Noites no Subsolo',
    timeframeLabel: 'Galpões · Manhattan',
    description:
      'Combates a portas fechadas onde sobrenomes milionários não oferecem proteção e cada golpe cobra uma dívida antiga.',
    orderIndex: 2,
    visible: true,
  },
  {
    id: 'sec_vespera_parte_dois',
    name: 'Véspera da Parte 2',
    timeframeLabel: 'Antes do reencontro',
    description:
      'Segredos de família revelados em silêncio, pactos quebrados e o instante exato em que tudo volta a ruir.',
    orderIndex: 3,
    visible: true,
  },
];

export const STARTER_CHRONICLES: Omit<Chronicle, 'authorUid' | 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'chr_ponte_0240',
    title: 'Três segundos antes da curva da Queensboro',
    description:
      'Ninguém na arquibancada improvisada sabia quem estava atrás do vidro escurecido — até o ronco do motor silenciar a chuva.',
    fictionalDate: '14 de Outubro · 02h40',
    illustrationUrl: '/src/assets/images/chronicle_bridge_race_1795823060078.jpg',
    illustrationDriveFileId: '',
    illustrationCaption: 'Arquivo visual · Travessia sob chuva fina, sentido Manhattan.',
    content:
      'A chuva em Manhattan nunca limpa nada; ela apenas transforma o asfalto em um espelho escuro onde cada farol vermelho parece uma ameaça.\n\nQuarenta dias depois do desfecho da Parte 1, os herdeiros do circuito acreditavam que a pista sob a ponte tinha encontrado um novo dono. Os relógios marcavam duas e quarenta quando o cupê preto alinhou sem piscar os faróis, sem baixar o vidro, sem aceitar a aposta verbal que costumava preceder a largada.\n\nNo painel, o ponteiro tremeu uma única vez antes da bandeira cair na neblina. O que aconteceu naqueles novecentos metros não apareceu em nenhuma coluna social da Quinta Avenida na manhã seguinte — mas mudou quem entraria inteiro na Parte 2.',
    sectionId: 'sec_circuito_inverno',
    featured: true,
    published: true,
    orderIndex: 1,
  },
  {
    id: 'chr_ringue_tijolos',
    title: 'O som seco das bandagens no terceiro andar',
    description:
      'No galpão sem placa em Tribeca, o único holofote aceso não perdoa quem sobe no ringue carregando um segredo.',
    fictionalDate: '29 de Outubro · 01h15',
    illustrationUrl: '/src/assets/images/chronicle_underground_ring_1795823058226.jpg',
    illustrationDriveFileId: '',
    illustrationCaption: 'Registro do galpão · Luta fora do cartão oficial.',
    content:
      'Havia uma regra tácita nos bastidores de Tribeca: nunca olhe para quem paga a bolsa antes de subir nas cordas. A plateia vestia casacos caros demais para o cheiro de ferro e suor daquela sala.\n\nQuando o gongo improvisado soou, não havia rancor no rosto de nenhum dos dois — apenas a precisão fria de quem precisa quitar uma dívida antes que novembro termine. Três rounds bastaram para provar que o silêncio depois da Parte 1 não era rendição; era preparo.',
    sectionId: 'sec_subsolo_tijolos',
    featured: false,
    published: true,
    orderIndex: 2,
  },
  {
    id: 'chr_clube_veludo',
    title: 'Chaves, bandagens e um sobrenome que ninguém pronuncia',
    description:
      'Deixado sobre a poltrona de veludo bordô na sala reservada. Ninguém admitiu ter visto quem saiu pela porta lateral.',
    fictionalDate: '08 de Novembro · 04h05',
    illustrationUrl: '/src/assets/images/chronicle_backstage_velvet_1795823060419.jpg',
    illustrationDriveFileId: '',
    illustrationCaption: 'Peça de arquivo · Sala privada após a corrida.',
    content: '',
    sectionId: 'sec_subsolo_tijolos',
    featured: false,
    published: true,
    orderIndex: 3,
  },
  {
    id: 'chr_cobertura_chuva',
    title: 'Dois copos intactos acima da Quinta Avenida',
    description:
      'A trégua durou exatamente o tempo de o gelo derreter. Quando a porta do elevador fechou, a Parte 2 já tinha começado.',
    fictionalDate: '19 de Novembro · 23h50',
    illustrationUrl: '/src/assets/images/chronicle_rooftop_penthouse_1795823059655.jpg',
    illustrationDriveFileId: '',
    illustrationCaption: 'Terraço no Upper East Side · Véspera do retorno.',
    content:
      'Do quadragésimo andar, Manhattan parece calma o suficiente para enganar quem nunca desceu até a margem do rio depois da meia-noite.\n\nOs dois copos sobre o mármore escuro não foram tocados. A conversa durou menos de sete minutos, interrompida apenas pela chuva batendo contra o vidro panorâmico. Não houve gritos, nem ameaças ensaiadas — apenas um envelope fino deslizado sobre a pedra fria com a data da próxima corrida.\n\nA partir dali, não existia mais espaço para meias verdades.',
    sectionId: 'sec_vespera_parte_dois',
    featured: false,
    published: true,
    orderIndex: 4,
  },
];
