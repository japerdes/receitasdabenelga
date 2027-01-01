export interface IngredientItem {
  amount?: number;
  unit?: string;
  item: string;
}

export interface IngredientGroup {
  title: string;
  items: IngredientItem[];
}

export interface StepGroup {
  title?: string;
  steps: string[];
}

export type RecipeCategory =
  | 'todas'
  | 'escritas'
  | 'petiscos'
  | 'peixe'
  | 'carnes'
  | 'doces'
  | 'angola';

export interface Recipe {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  category: Exclude<RecipeCategory, 'todas' | 'escritas'>;
  secondaryCategories?: Array<Exclude<RecipeCategory, 'todas' | 'escritas'>>;
  format: 'escrita' | 'video-reel' | 'album-foto';
  formatLabel: string;
  datePosted: string;
  servingsBase?: number;
  servingsLabel?: string;
  images: string[];
  alt: string;
  intro: string;
  verbatimQuote?: string;
  ingredientGroups: IngredientGroup[];
  stepGroups: StepGroup[];
  servingTip?: string;
  servingTipTitle?: string;
  hashtags: string[];
  facebookUrl: string;
  reelUrl?: string;
  videoDuration?: string;
  views?: string;
  audio?: string;
  engagement?: string;
  featuredInShowcase?: boolean;
  accentColor: string;
}

export interface StoryNote {
  id: string;
  date: string;
  tag: string;
  title: string;
  verbatim: string;
  portrait: string;
  portraitAlt: string;
  permalink: string;
  stats?: string;
}

export interface TimelineItem {
  year: string;
  date: string;
  title: string;
  description: string;
}

export interface ReelItem {
  id: string;
  title: string;
  views: string;
  duration?: string;
  audio?: string;
  caption: string;
  image: string;
  url: string;
  tag: string;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  date: string;
  category: string;
  image: string;
  aspect: 'landscape' | 'portrait' | 'square';
  fbUrl: string;
  note: string;
}

export const PAGE_INFO = {
  name: 'Receitas da Benelga',
  handle: '@receitasdabenelga',
  motto: 'Sabor • Carinho • Tradição',
  coverQuote: 'Receitas feitas com amor para você!',
  greeting: 'Boa tarde, meus amores',
  bio: 'Receitas fáceis e irresistíveis para todos os gostos. Da simplicidade ao sabor sofisticado, inspire-se e faça pratos incríveis!',
  creator: 'Cláudia Marinela',
  category: 'Cozinha / Cozinhar',
  origin: 'Angola & Ourém, Portugal',
  address: 'Ourém, Portugal, 2490-050',
  phoneDisplay: '+351 910 994 908',
  whatsappUrl: 'https://wa.me/351910994908',
  email: 'receitasdabenelga@gmail.com',
  facebookUrl: 'https://www.facebook.com/receitasdabenelga',
  youtubeUrl: 'https://youtube.com/@receitasdabenelga1',
  legacyDomain: 'www.receitasdabenelga.com',
  founded: '7 de abril de 2019',
  companySince: '7 de novembro de 2022',
  followersCount: 58,
  followersDisplay: '58 mil',
  totalPhotosCount: 1076,
  totalPhotosDisplay: '+1.076',
  aboutSnippet:
    'Olá, essa é a minha página de culinária! O meu nome é Cláudia Marinela e aqui partilharemos muitas receitas deliciosas. Sou angolana, residente em Portugal.',
  avatar: 'images/benelga/claudia-avatar.webp',
  coverBanner: 'images/benelga/cover-banner.webp',
};

export const CATEGORY_OPTIONS: Array<{ id: RecipeCategory; label: string }> = [
  { id: 'todas', label: 'Todas' },
  { id: 'escritas', label: 'Receitas Escritas' },
  { id: 'angola', label: 'Raízes de Angola' },
  { id: 'peixe', label: 'Peixe & Polvo' },
  { id: 'carnes', label: 'Carnes & Tacho' },
  { id: 'petiscos', label: 'Petiscos & Entradas' },
  { id: 'doces', label: 'Doces & Bebidas' },
];

export const RECIPES: Recipe[] = [
  {
    id: 'rabanadas-recheadas',
    number: '01',
    title: 'Rabanadas Recheadas com Leite Condensado Cozido',
    shortTitle: 'Rabanadas Recheadas',
    subtitle: 'Receita escrita completa publicada por Cláudia Marinela a 23 de dezembro.',
    category: 'doces',
    format: 'escrita',
    formatLabel: 'Receita Escrita Original',
    datePosted: '23 de dezembro',
    servingsBase: 5,
    servingsLabel: 'fatias',
    images: [
      'images/benelga/rabanadas-1.webp',
      'images/benelga/rabanadas-2.webp',
      'images/benelga/rabanadas-3.webp',
    ],
    alt: 'Fotografia original das rabanadas recheadas com leite condensado cozido publicadas por Receitas da Benelga',
    intro:
      'Publicação escrita original da página Receitas da Benelga com as 3 fotografias reais, os ingredientes exatos e os 8 passos escritos pela própria Cláudia Marinela.',
    verbatimQuote:
      'Uma versão ainda mais gulosa de um doce tradicional que sabe a Natal, a família e a momentos especiais!',
    ingredientGroups: [
      {
        title: 'Ingredientes',
        items: [
          { amount: 5, unit: 'fatias', item: 'pão de forma com aproximadamente 2 cm de espessura' },
          { item: 'Leite condensado cozido q.b. para o recheio' },
          { amount: 3, unit: 'un.', item: 'ovos' },
          { amount: 250, unit: 'ml', item: 'leite' },
          { amount: 1, unit: 'un.', item: 'raspa de limão' },
          { amount: 1, unit: 'pau', item: 'canela' },
          { item: 'Açúcar e canela em pó para envolver.' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Modo de Preparo',
        steps: [
          'Começa por preparar as fatias de pão, abrindo-as cuidadosamente ao meio, sem separar completamente as duas partes.',
          'Recheia cada fatia com leite condensado cozido, espalhando bem.',
          'Num recipiente, mistura o leite com a raspa de limão e o pau de canela.',
          'Noutro recipiente, bate os ovos.',
          'Passa cuidadosamente cada rabanada pela mistura de leite e, de seguida, pelos ovos batidos.',
          'Frita em óleo quente até ficarem bem douradinhas de ambos os lados.',
          'Retira e coloca sobre papel absorvente.',
          'Ainda mornas, passa-as por uma mistura de açúcar e canela.',
        ],
      },
    ],
    hashtags: [],
    facebookUrl:
      'https://www.facebook.com/receitasdabenelga/posts/pfbid02HUPkQCwYugbY6q6JSPuzn1cPH7usFWwzFxjsDie3ytgL16iTuueYHQKd9Awdsozml',
    engagement: '23 de dezembro às 16:32 · 1 reação · 1 partilha',
    featuredInShowcase: true,
    accentColor: 'var(--rose)',
  },
  {
    id: 'banana-dourada-abacate',
    number: '02',
    title: 'Banana Frita com Dourada Frita e Puré de Abacate',
    shortTitle: 'Dourada & Banana Frita',
    subtitle: 'Receita escrita completa e Reel original publicados a 17 de setembro.',
    category: 'angola',
    secondaryCategories: ['peixe'],
    format: 'escrita',
    formatLabel: 'Receita Escrita & Reel Original',
    datePosted: '17 de setembro',
    servingsBase: 2,
    servingsLabel: 'douradas',
    images: [
      'images/benelga/dourada-banana-2.webp',
      'images/benelga/dourada-banana-1.webp',
      'images/benelga/dourada-banana-3.webp',
    ],
    alt: 'Fotografia original da banana frita com dourada frita e puré de abacate publicada por Receitas da Benelga',
    intro:
      'Publicação escrita original da página Receitas da Benelga com as 3 fotografias reais da autora, receita integral e ligação para o Reel com 1,6 mil visualizações.',
    verbatimQuote:
      'O contraste entre a dourada crocante, a banana frita e a cremosidade do puré de abacate torna este prato uma refeição simples, saborosa e muito completa.',
    ingredientGroups: [
      {
        title: 'Para a banana frita',
        items: [
          { amount: 4, unit: 'un.', item: 'bananas' },
          { item: 'Água q.b.' },
          { item: 'Sal q.b.' },
          { item: 'Óleo para fritar' },
        ],
      },
      {
        title: 'Para o peixe',
        items: [
          { amount: 2, unit: 'un.', item: 'douradas' },
          { amount: 2, unit: 'dentes', item: 'alho' },
          { item: 'Sal q.b.' },
          { item: 'Vinagre q.b.' },
          { amount: 1, unit: 'folha', item: 'louro' },
          { item: 'Pimentão-doce q.b.' },
          { item: 'Óleo para fritar' },
        ],
      },
      {
        title: 'Para o puré de abacate',
        items: [
          { amount: 2, unit: 'un.', item: 'abacates maduros' },
          { amount: 0.5, unit: 'un.', item: 'cebola roxa' },
          { item: 'Sal q.b., se necessário' },
          { amount: 1, unit: 'un.', item: 'Sumo de limão' },
        ],
      },
    ],
    stepGroups: [
      {
        title: '1. Preparar a banana',
        steps: [
          'Lave e descasque as bananas. Coloque-as numa panela com água e uma pitada de sal e deixe cozer até ficarem tenras, mas sem se desfazerem.',
          'Escorra as bananas, deixe-as arrefecer ligeiramente e corte-as ao meio, no sentido do comprimento.',
          'Aqueça óleo numa frigideira. Quando estiver bem quente, frite as bananas até ficarem douradas de ambos os lados. Retire-as e coloque-as sobre papel absorvente para eliminar o excesso de óleo.',
        ],
      },
      {
        title: '2. Preparar e fritar a dourada',
        steps: [
          'Limpe as douradas e tempere-as com sal, dentes de alho esmagados, vinagre, folha de louro e pimentão-doce. Deixe repousar durante alguns minutos para que absorvam os temperos.',
          'Aqueça uma quantidade suficiente de óleo numa frigideira. Quando o óleo estiver quente, coloque as douradas e frite-as cuidadosamente dos dois lados, até ficarem bem douradas e cozinhadas no interior.',
          'Retire o peixe da frigideira e coloque-o sobre papel absorvente.',
        ],
      },
      {
        title: '3. Preparar o puré de abacate',
        steps: [
          'Abra o abacate, retire o caroço e coloque a polpa num recipiente.',
          'Junte a cebola roxa, previamente picada, e triture tudo muito bem até obter um puré cremoso e homogéneo. Prove e, se necessário, ajuste o sal.',
        ],
      },
    ],
    servingTipTitle: 'Empratamento Original',
    servingTip:
      'Sirva a dourada frita acompanhada pelas bananas fritas e pelo puré de abacate com cebola roxa. O contraste entre a dourada crocante, a banana frita e a cremosidade do puré de abacate torna este prato uma refeição simples, saborosa e muito completa.',
    hashtags: ['#banana', '#angola'],
    facebookUrl:
      'https://www.facebook.com/receitasdabenelga/posts/pfbid0Dh6jmEhALX5mA87YWsRH7BrsSTiU9A8dGM4YzHw2ozqnesnSTdore6pAQ7q2TFP7l',
    reelUrl: 'https://www.facebook.com/reel/1015700164175806/',
    videoDuration: '1:55',
    views: '1,6 mil visualizações',
    audio: 'The K Club · Can I Ask?',
    engagement: '1,6 mil visualizações no Reel · 6 reações · 5 comentários · 1 partilha',
    featuredInShowcase: true,
    accentColor: 'var(--ceramic-teal)',
  },
  {
    id: 'asas-frango-picles',
    number: '03',
    title: 'Asas de Frango Crocantes com Molho de Picles Simples',
    shortTitle: 'Asas Crocantes',
    subtitle: 'Receita escrita completa e Reel original publicados a 18 de novembro.',
    category: 'carnes',
    secondaryCategories: ['petiscos'],
    format: 'escrita',
    formatLabel: 'Receita Escrita & Reel Original',
    datePosted: '18 de novembro',
    servingsBase: 2,
    servingsLabel: 'kg de asas',
    images: [
      'images/benelga/asas-frango-1.webp',
      'images/benelga/asas-frango-2.webp',
      'images/benelga/asas-frango-3.webp',
    ],
    alt: 'Fotografia original das asas de frango crocantes com molho cremoso de picles publicadas por Receitas da Benelga',
    intro:
      'Publicação escrita original da página Receitas da Benelga com as 3 fotografias reais, os ingredientes exatos da marinada e do molho de picles e ligação para o Reel original.',
    verbatimQuote:
      'Asas de frango douradas e estaladiças por fora, suculentas por dentro, acompanhadas de um molho cremoso de picles, preparado com maionese, ketchup e mostarda. Uma receita simples, cheia de sabor e perfeita para partilhar!',
    ingredientGroups: [
      {
        title: 'Ingredientes para a marinada de asas de frango',
        items: [
          { amount: 2, unit: 'kg', item: 'asas de frango' },
          { amount: 6, unit: 'dentes', item: 'alho' },
          { item: 'Pimentão-doce q.b.' },
          { amount: 1, unit: 'colher de sobremesa', item: 'pimenta-branca' },
          { item: 'Sal q.b.' },
          { amount: 250, unit: 'g', item: 'farinha de trigo' },
          { amount: 50, unit: 'g', item: 'amido de milho (Maizena)' },
          { item: 'Óleo suficiente para fritar' },
        ],
      },
      {
        title: 'Ingredientes para o molho cremoso de picles',
        items: [
          { amount: 250, unit: 'g', item: 'picles' },
          { amount: 4, unit: 'colheres de sopa', item: 'maionese' },
          { amount: 3, unit: 'colheres de sopa', item: 'ketchup' },
          { amount: 2, unit: 'colheres de sopa', item: 'mostarda' },
          { item: 'Um pouco de pimenta-preta' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Preparação para as asas de frango',
        steps: [
          'Comece por limpar as asas de frango e seque-as muito bem com papel de cozinha.',
          'Coloque as asas numa taça grande e tempere com os 6 dentes de alho picados ou esmagados, o pimentão-doce, a pimenta-branca e o sal a gosto.',
          'Envolva muito bem todos os ingredientes, garantindo que as asas ficam bem temperadas.',
          'Numa taça à parte, misture os 250 g de farinha de trigo com os 50 g de amido de milho.',
          'Passe cada asa pela mistura de farinha e amido de milho, cobrindo bem toda a superfície.',
          'Aqueça o óleo numa frigideira funda ou numa fritadeira.',
          'Frite as asas por pequenas quantidades, até ficarem bem douradas, estaladiças e cozinhadas no interior.',
          'Retire-as do óleo e coloque-as sobre uma grelha ou papel absorvente para eliminar o excesso de gordura.',
        ],
      },
      {
        title: 'Preparação do molho',
        steps: [
          'Coloque os 250 g de picles num recipiente alto.',
          'Acrescente a maionese, o ketchup, a mostarda e um pouco de pimenta-preta.',
          'Com a ajuda de uma varinha mágica, triture todos os ingredientes até obter um molho cremoso, homogéneo e com uma textura suave.',
          'Depois de triturado, leve o molho ao frigorífico durante 20 minutos antes de servir, para ficar bem fresco e permitir que os sabores se envolvam.',
        ],
      },
    ],
    servingTipTitle: 'Sugestão de Apresentação Original',
    servingTip:
      'Sirva as asas de frango ainda quentes, bem douradas e crocantes, acompanhadas pelo molho cremoso de picles numa taça à parte. O contraste entre a crocância do frango e a textura cremosa, fresca e ligeiramente ácida do molho torna esta combinação irresistível! Bom apetite!',
    hashtags: [],
    facebookUrl:
      'https://www.facebook.com/receitasdabenelga/posts/pfbid0NsiZheY1zgWW7qhqYMRKnB2w3HMyExWuLvDjmqoVJZ2uPmErt47smvkdwiwZevHEl',
    reelUrl: 'https://www.facebook.com/reel/4557911727796263/',
    videoDuration: '1:49',
    views: '467 visualizações',
    audio: 'Giulio Cercato · Make Me Feel So Good',
    engagement: '467 visualizações no Reel · 7 reações · 7 comentários · 1 partilha',
    featuredInShowcase: true,
    accentColor: 'var(--terracotta)',
  },
  {
    id: 'camembert-compota',
    number: '04',
    title: 'Camembert no Forno com Compota',
    shortTitle: 'Camembert & Compota',
    subtitle: 'Reel e fotografia original do álbum de 23 de junho.',
    category: 'petiscos',
    format: 'video-reel',
    formatLabel: 'Reel & Foto Original',
    datePosted: '23 de junho',
    images: ['images/benelga/gallery-jun23.webp'],
    alt: 'Fotografia original das tostas com camembert e compota publicada por Receitas da Benelga',
    intro:
      'Reel publicado na página Receitas da Benelga com legenda original da autora e fotografia real do álbum de 23 de junho.',
    verbatimQuote:
      'Há petiscos que conquistam à primeira dentada! Camembert no forno com compota: cremoso por dentro, douradinho por fora e com aquele toque doce que combina na perfeição com o sabor intenso do queijo. Uma entrada simples, elegante e irresistível, perfeita para partilhar com quem mais gostamos! Quem também não resistia a esta maravilha?',
    ingredientGroups: [],
    stepGroups: [],
    hashtags: [
      '#CamembertNoForno',
      '#ReceitasDeliciosas',
      '#PetiscosIrresistiveis',
      '#AmorPelaCozinha',
    ],
    facebookUrl: 'https://www.facebook.com/reel/1516334603965280/',
    reelUrl: 'https://www.facebook.com/reel/1516334603965280/',
    videoDuration: '1:00',
    views: '146 visualizações',
    audio: 'Catch Vibes · Kiri T',
    engagement: '146 visualizações',
    featuredInShowcase: true,
    accentColor: 'var(--terracotta)',
  },
  {
    id: 'polvo-a-galega',
    number: '05',
    title: 'Polvo à Galega',
    shortTitle: 'Polvo à Galega',
    subtitle: 'Fotografia do álbum de 5 de agosto de 2025, Reel e vídeo Pota à Lagareiro.',
    category: 'peixe',
    format: 'video-reel',
    formatLabel: 'Reel, Vídeo & Foto Original',
    datePosted: '5 de agosto de 2025',
    images: ['images/benelga/polvo-batata.webp'],
    alt: 'Fotografia original de polvo com batata e cebola publicada por Receitas da Benelga',
    intro:
      'Fotografia original do álbum de 5 de agosto de 2025 acompanhada dos registos em vídeo publicados na página Receitas da Benelga.',
    verbatimQuote: 'POLVO Á GALEGA',
    ingredientGroups: [],
    stepGroups: [],
    hashtags: [],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1276374827197508&set=pb.100044750090954.-2207520000&type=3',
    reelUrl: 'https://www.facebook.com/reel/1040100897930065/',
    videoDuration: '3:51',
    views: '889 visualizações',
    engagement: '255 visualizações no Reel (10 reações) · 889 visualizações em Pota à Lagareiro',
    featuredInShowcase: true,
    accentColor: 'var(--rose-deep)',
  },
  {
    id: 'mufete-peixe-funge',
    number: '06',
    title: 'Peixe Grelhado com Funge e Molho Dourado',
    shortTitle: 'Peixe & Funge',
    subtitle: 'Fotografia original do álbum de 20 de novembro de 2024 e Reel da página.',
    category: 'angola',
    secondaryCategories: ['peixe'],
    format: 'video-reel',
    formatLabel: 'Foto & Reel Original',
    datePosted: '20 de novembro de 2024',
    images: ['images/benelga/gallery-nov20.webp'],
    alt: 'Fotografia original de peixe grelhado com funge, tomate, cebola e molho dourado publicada por Receitas da Benelga',
    intro:
      'Fotografia original do álbum Uploads por telemóvel publicada a 20 de novembro de 2024 (29 reações), sem legenda escrita na página.',
    ingredientGroups: [],
    stepGroups: [],
    hashtags: [],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1090181622483497&set=pb.100044750090954.-2207520000&type=3',
    reelUrl: 'https://www.facebook.com/reel/681777434682566/',
    views: '437 visualizações',
    audio: 'Sugartapes · Dusk',
    engagement: '29 reações na foto original · 437 visualizações no Reel (13 reações)',
    featuredInShowcase: true,
    accentColor: 'var(--saffron)',
  },
  {
    id: 'tempero-caseiro',
    number: '07',
    title: 'Tempero Caseiro',
    shortTitle: 'Tempero Caseiro',
    subtitle: 'Publicação original de 13 de novembro de 2025 com as 2 fotos reais da página.',
    category: 'petiscos',
    secondaryCategories: ['angola'],
    format: 'album-foto',
    formatLabel: 'Publicação Original',
    datePosted: '13 de novembro de 2025',
    images: [
      'images/benelga/gallery-nov14.webp',
      'images/benelga/tempero-caseiro.webp',
    ],
    alt: 'Fotografias originais do tempero caseiro e de Cláudia Marinela com o frasco publicadas por Receitas da Benelga',
    intro:
      'Publicação original de Cláudia Marinela marcando o seu regresso à página em novembro de 2025, com a fotografia do tempero na colher e o retrato com o frasco.',
    verbatimQuote:
      'Depois de um tempinho longe, estou de volta! E para começar com o pé direito, hoje trago para vocês a receitinha deste tempero maravilhoso que vai transformar seus pratos e encantar todos os paladares! Voltando aos poucos, mas com muito carinho, quero compartilhar sabores, dicas e aquela pitada de amor que só a cozinha consegue proporcionar. Façam em casa, experimentem, e não se esqueçam de me contar o que acharam nos comentários! Dica: Esse tempero é perfeito para dar aquele toque especial em carnes, legumes e até em pratos do dia a dia. Vamos juntos deixar a cozinha ainda mais deliciosa!',
    ingredientGroups: [],
    stepGroups: [],
    hashtags: [
      '#Culinária',
      '#ReceitaDoDia',
      '#TemperoCaseiro',
      '#AmorNaCozinha',
      '#DicasDeCozinha',
      '#FeitoComAmor',
    ],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1359268395574817&set=pb.100044750090954.-2207520000&type=3',
    engagement: '17 reações · 4 comentários',
    accentColor: 'var(--louro-green)',
  },
  {
    id: 'pica-pau-vitela',
    number: '08',
    title: 'Pica-Pau de Vitela',
    shortTitle: 'Pica-Pau de Vitela',
    subtitle: 'Reel original com legenda completa da Cláudia e foto de 24 de abril de 2025.',
    category: 'carnes',
    secondaryCategories: ['petiscos'],
    format: 'video-reel',
    formatLabel: 'Reel & Foto Original',
    datePosted: '24 de abril de 2025',
    images: ['images/benelga/gallery-apr24.webp'],
    alt: 'Fotografia original de carne de vitela com batata e pão torrado publicada por Receitas da Benelga',
    intro:
      'Reel publicado na página Receitas da Benelga com a descrição original escrita pela autora, acompanhado da fotografia real de 24 de abril de 2025.',
    verbatimQuote:
      'Pica-Pau de Vitela — Sabor que conta histórias. Suculentos pedaços de vitela, salteados no ponto perfeito, mergulhados num molho rico e aromático que combina temperos tradicionais e um toque de frescor. Cada garfada traz a maciez única da carne e o equilíbrio irresistível entre sabor e textura. Servido com pimentos frescos e aquele pãozinho artesanal para aproveitar até a última gota do molho. Um clássico da cozinha portuguesa, preparado com carinho e pensado para aquecer corações e abrir o apetite!',
    ingredientGroups: [],
    stepGroups: [],
    hashtags: ['#PicaPauDeVitela', '#ComidaPortuguesa', '#picapau', '#aperitivo'],
    facebookUrl: 'https://www.facebook.com/reel/1467292040961576/',
    reelUrl: 'https://www.facebook.com/reel/1467292040961576/',
    views: '377 visualizações',
    audio: 'TitoM · Tshwala Bam (feat. S.N.E)',
    engagement: '377 visualizações no Reel · 9 reações · 2 comentários',
    accentColor: 'var(--terracotta)',
  },
  {
    id: 'tabua-petiscos-domingo',
    number: '09',
    title: 'Tábua de Petiscos Frios, Secos e Frutas',
    shortTitle: 'Tábua de Petiscos',
    subtitle: 'Vídeo completo (3:41), Reel e fotografia original de 24 de novembro de 2024.',
    category: 'petiscos',
    format: 'video-reel',
    formatLabel: 'Vídeo, Reel & Foto Original',
    datePosted: '24 de novembro de 2024',
    images: ['images/benelga/gallery-nov24.webp'],
    alt: 'Fotografia original da tábua de petiscos frios, queijos, azeitonas e uvas em casca de coco publicada por Receitas da Benelga',
    intro:
      'Registo em vídeo completo e fotografia original do álbum de 24 de novembro de 2024 na página Receitas da Benelga.',
    verbatimQuote:
      'TABUA DE PETISCOS FRIOS E SECOS E UMAS FRUTAS DELICIOSAS QUE AMAM TODOS AQUI EM CASA — Aperitivo para o seu domingo',
    ingredientGroups: [],
    stepGroups: [],
    hashtags: ['#ENTRADA'],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1092874275547565&set=pb.100044750090954.-2207520000&type=3',
    reelUrl: 'https://www.facebook.com/reel/1273477927506602/',
    videoDuration: '3:41',
    views: '835 visualizações',
    audio: 'Henrique & Juliano · Recaídas (Ao Vivo)',
    engagement: '835 visualizações no vídeo completo (12 reações) · 222 visualizações no Reel (14 reações)',
    accentColor: 'var(--rose)',
  },
  {
    id: 'gambas-limao-hortela',
    number: '10',
    title: 'Gambas',
    shortTitle: 'Gambas',
    subtitle: 'Reel original (1:06) e fotografia original de 26 de junho.',
    category: 'peixe',
    secondaryCategories: ['petiscos'],
    format: 'video-reel',
    formatLabel: 'Reel & Foto Original',
    datePosted: '26 de junho',
    images: ['images/benelga/porco-feijao-1.webp'],
    alt: 'Fotografia original de gambas com limão e hortelã publicada por Receitas da Benelga',
    intro:
      'Fotografia original do álbum de 26 de junho e Reel original de gambas publicado na página Receitas da Benelga.',
    verbatimQuote: 'GAMBAS',
    ingredientGroups: [],
    stepGroups: [],
    hashtags: ['#camarao', '#petiscos'],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1538040501030938&set=pb.100044750090954.-2207520000&type=3',
    reelUrl: 'https://www.facebook.com/reel/990930220399844/',
    videoDuration: '1:06',
    views: '793 visualizações',
    audio: 'Aarya Ganesan · Hoping (feat. Kapil Raman)',
    engagement: '793 visualizações no Reel · 8 reações · 4 comentários',
    accentColor: 'var(--ceramic-teal)',
  },
  {
    id: 'sopa-caseira',
    number: '11',
    title: 'Sopa Caseira',
    shortTitle: 'Sopa Caseira',
    subtitle: 'Reel original (1:15) e fotografia original de 1 de agosto.',
    category: 'petiscos',
    format: 'video-reel',
    formatLabel: 'Reel & Foto Original',
    datePosted: '1 de agosto',
    images: ['images/benelga/francesinha-1.webp'],
    alt: 'Fotografia original de sopa caseira cremosa publicada por Receitas da Benelga',
    intro:
      'Fotografia original do álbum de 1 de agosto e Reel original de sopa caseira publicado na página Receitas da Benelga.',
    verbatimQuote:
      'Uma receita caseira, fácil de preparar e cheia de cor e sabor, ideal para aquecer o dia e reunir a família à mesa.',
    ingredientGroups: [],
    stepGroups: [],
    hashtags: ['#sopa'],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1567961064705548&set=pb.100044750090954.-2207520000&type=3',
    reelUrl: 'https://www.facebook.com/reel/1572726707861843/',
    videoDuration: '1:15',
    views: '361 visualizações',
    audio: 'Kolektivo · Quiero Que Me Quieras',
    engagement: '361 visualizações no Reel · 2 reações',
    accentColor: 'var(--saffron)',
  },
  {
    id: 'smoothie-frutas-manga',
    number: '12',
    title: 'Smoothie de Frutas Vermelhas com Manga',
    shortTitle: 'Smoothie de Manga',
    subtitle: 'Vídeo original (1:53) de 10 de dezembro e Reel da página.',
    category: 'doces',
    format: 'video-reel',
    formatLabel: 'Vídeo & Reel Original',
    datePosted: '10 de dezembro',
    images: ['images/benelga/video-dec10.webp'],
    alt: 'Imagem original do smoothie de frutas vermelhas com manga e hortelã publicada por Receitas da Benelga',
    intro:
      'Vídeo e Reel originais publicados na página Receitas da Benelga, com a imagem real da bebida partilhada pela autora.',
    verbatimQuote: 'SMOOTHIE DE FRUTAS VERMELHAS COM MANGA',
    ingredientGroups: [],
    stepGroups: [],
    hashtags: [],
    facebookUrl: 'https://www.facebook.com/receitasdabenelga/videos/40515291804785307/',
    reelUrl: 'https://www.facebook.com/reel/1324952629344148/',
    videoDuration: '1:53',
    views: '621 visualizações',
    audio: 'Giulio Cercato · Take Me Home (Loop)',
    engagement: '621 visualizações no vídeo (7 reações) · 255 visualizações no Reel (3 reações)',
    accentColor: 'var(--rose)',
  },
  {
    id: 'francesinha-benelga',
    number: '13',
    title: 'Francesinha Caseira com Ovo Estrelado',
    shortTitle: 'Francesinha Caseira',
    subtitle: 'Fotografia original do álbum de 23 de fevereiro de 2025.',
    category: 'carnes',
    format: 'album-foto',
    formatLabel: 'Foto do Álbum Original',
    datePosted: '23 de fevereiro de 2025',
    images: ['images/benelga/gallery-feb23.webp'],
    alt: 'Fotografia original de francesinha com ovo estrelado publicada por Receitas da Benelga',
    intro:
      'Fotografia original publicada no álbum Uploads por telemóvel de Receitas da Benelga a 23 de fevereiro de 2025, sem legenda escrita na página.',
    ingredientGroups: [],
    stepGroups: [],
    hashtags: [],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1155065509328441&set=pb.100044750090954.-2207520000&type=3',
    engagement: 'Álbum Uploads por telemóvel · 23 de fevereiro de 2025',
    accentColor: 'var(--saffron)',
  },
  {
    id: 'porco-feijao-branco',
    number: '14',
    title: 'Carne de Porco com Feijão Branco e Arroz',
    shortTitle: 'Porco com Feijão Branco',
    subtitle: 'Fotografia original do álbum de 6 de dezembro de 2024.',
    category: 'carnes',
    secondaryCategories: ['angola'],
    format: 'album-foto',
    formatLabel: 'Foto do Álbum Original',
    datePosted: '6 de dezembro de 2024',
    images: ['images/benelga/gallery-dec06.webp'],
    alt: 'Fotografia original de carne de porco com feijão branco e arroz publicada por Receitas da Benelga',
    intro:
      'Fotografia original publicada no álbum Uploads por telemóvel de Receitas da Benelga a 6 de dezembro de 2024, sem legenda escrita na página.',
    ingredientGroups: [],
    stepGroups: [],
    hashtags: [],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1101102948058031&set=pb.100044750090954.-2207520000&type=3',
    engagement: 'Álbum Uploads por telemóvel · 6 de dezembro de 2024',
    accentColor: 'var(--louro-green)',
  },
  {
    id: 'peixe-marinado-salsa',
    number: '15',
    title: 'Filetes de Cavala com Alho, Salsa e Malagueta',
    shortTitle: 'Cavala Marinada',
    subtitle: 'Fotografia original do álbum de 29 de março de 2025.',
    category: 'peixe',
    format: 'album-foto',
    formatLabel: 'Foto do Álbum Original',
    datePosted: '29 de março de 2025',
    images: ['images/benelga/gallery-mar29.webp'],
    alt: 'Fotografia original de filetes de cavala em azeite com alho, salsa e malagueta publicada por Receitas da Benelga',
    intro:
      'Fotografia original publicada no álbum Uploads por telemóvel de Receitas da Benelga a 29 de março de 2025, sem legenda escrita na página.',
    ingredientGroups: [],
    stepGroups: [],
    hashtags: [],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1179608703540788&set=pb.100044750090954.-2207520000&type=3',
    engagement: 'Álbum Uploads por telemóvel · 29 de março de 2025',
    accentColor: 'var(--ceramic-teal)',
  },
  {
    id: 'molho-cremoso-pimentao',
    number: '16',
    title: 'Molho Cremoso com Pimentão-Doce e Malagueta',
    shortTitle: 'Molho Cremoso Caseiro',
    subtitle: 'Fotografia original do álbum de 13 de janeiro de 2025.',
    category: 'petiscos',
    format: 'album-foto',
    formatLabel: 'Foto do Álbum Original',
    datePosted: '13 de janeiro de 2025',
    images: ['images/benelga/gallery-jan13.webp'],
    alt: 'Fotografia original de molho cremoso salpicado com pimentão-doce e malagueta publicada por Receitas da Benelga',
    intro:
      'Fotografia original publicada no álbum Uploads por telemóvel de Receitas da Benelga a 13 de janeiro de 2025, sem legenda escrita na página.',
    ingredientGroups: [],
    stepGroups: [],
    hashtags: [],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1126579892177003&set=pb.100044750090954.-2207520000&type=3',
    engagement: 'Álbum Uploads por telemóvel · 13 de janeiro de 2025',
    accentColor: 'var(--terracotta)',
  },
  {
    id: 'berbigao-espanhola',
    number: '17',
    title: 'Miolo de Berbigão em Molho de Tomate',
    shortTitle: 'Berbigão em Molho',
    subtitle: 'Fotografia original do álbum de 17 de abril de 2025.',
    category: 'peixe',
    format: 'album-foto',
    formatLabel: 'Foto do Álbum Original',
    datePosted: '17 de abril de 2025',
    images: ['images/benelga/gallery-apr17.webp'],
    alt: 'Fotografia original de miolo de berbigão em molho de tomate publicada por Receitas da Benelga',
    intro:
      'Fotografia original publicada no álbum Uploads por telemóvel de Receitas da Benelga a 17 de abril de 2025, sem legenda escrita na página.',
    ingredientGroups: [],
    stepGroups: [],
    hashtags: [],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1194588272042831&set=pb.100044750090954.-2207520000&type=3',
    engagement: 'Álbum Uploads por telemóvel · 17 de abril de 2025',
    accentColor: 'var(--terracotta)',
  },
  {
    id: 'espetadas-salmao-pure',
    number: '18',
    title: 'Espetadas de Salmão com Puré',
    shortTitle: 'Espetadas de Salmão',
    subtitle: 'Fotografia original do álbum de 3 de maio de 2025.',
    category: 'peixe',
    format: 'album-foto',
    formatLabel: 'Foto do Álbum Original',
    datePosted: '3 de maio de 2025',
    images: ['images/benelga/gallery-may03.webp'],
    alt: 'Fotografia original de espetadas de salmão com puré publicadas por Receitas da Benelga',
    intro:
      'Fotografia original publicada no álbum Uploads por telemóvel de Receitas da Benelga a 3 de maio de 2025, sem legenda escrita na página.',
    ingredientGroups: [],
    stepGroups: [],
    hashtags: [],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1206529014182090&set=pb.100044750090954.-2207520000&type=3',
    engagement: 'Álbum Uploads por telemóvel · 3 de maio de 2025',
    accentColor: 'var(--ceramic-teal)',
  },
];

export const TIMELINE: TimelineItem[] = [
  {
    year: '2019',
    date: '7 de abril de 2019',
    title: 'Nasce a página Receitas da Benelga',
    description:
      'Data oficial de fundação indicada na secção Sobre do Facebook de Cláudia Marinela.',
  },
  {
    year: '2022',
    date: '7 de novembro de 2022',
    title: 'Trabalho em Receitas da Benelga',
    description:
      'Marco registado no perfil oficial da página: “Trabalha na empresa Receitas da Benelga — 7 de novembro de 2022 - Presente”.',
  },
  {
    year: '2024–25',
    date: '13 de junho & 13 de novembro de 2025',
    title: 'Mensagens de superação e regresso',
    description:
      'Após um período difícil de saúde e preocupações familiares, Cláudia regressa com publicações de gratidão e o frasco de tempero caseiro.',
  },
  {
    year: 'Hoje',
    date: 'Comunidade no Facebook',
    title: '58 mil seguidores & +1.076 uploads',
    description:
      'Registo atual da página oficial Receitas da Benelga: 58 mil seguidores, 1.076 uploads por telemóvel, 100 fotos, 16 capas e 12 fotos de perfil.',
  },
];

export const STORY_NOTES: StoryNote[] = [
  {
    id: 'nota-identidade',
    date: 'Página Oficial · Apresentação',
    tag: 'Quem é a Cláudia',
    title: 'Raízes em Angola, lar em Ourém',
    verbatim:
      '“Receitas fáceis e irresistíveis para todos os gostos. Da simplicidade ao sabor sofisticado, inspire-se e faça pratos incríveis!”',
    portrait: 'images/benelga/tempero-caseiro.webp',
    portraitAlt: 'Retrato original de Cláudia Marinela segurando o frasco de tempero caseiro',
    permalink: 'https://www.facebook.com/receitasdabenelga/about',
    stats: '58 mil seguidores • Ourém, Portugal',
  },
  {
    id: 'nota-regresso-junho',
    date: '13 de junho',
    tag: 'Diário de Gratidão',
    title: 'Um regresso cheio de força e carinho',
    verbatim:
      '“Não tem sido fácil tudo aquilo por que tenho passado nestes últimos meses. Estive afastada durante um ano, muito tempo, devido a questões de saúde, preocupações familiares, algumas confusões mentais e muitas outras situações. Foi, e continua a ser, uma batalha muito longa. Mas, graças a Deus, tudo correu bem. Conheci médicos extraordinários que me ajudaram imenso nesta nova fase e neste processo tão especial. Hoje partilhei esta fotografia convosco para vos cumprimentar e dizer que, na próxima semana, teremos uma nova receitinha. Fiquem atentos, porque, aos poucos, vou regressando. Vou publicar uma receita por semana, está bem? Um beijinho muito grande para todos vocês e recebam o meu abraço, como sempre fiz.”',
    portrait: 'images/benelga/claudia-regresso.webp',
    portraitAlt: 'Retrato original de Cláudia Marinela publicado a 13 de junho no Facebook',
    permalink:
      'https://www.facebook.com/photo.php?fbid=1527116145456707&set=pb.100044750090954.-2207520000&type=3',
    stats: '38 reações · 49 comentários',
  },
  {
    id: 'nota-tempero-novembro',
    date: '13 de novembro de 2025',
    tag: 'Nota da Cozinha',
    title: '“Voltando aos poucos, mas com muito carinho”',
    verbatim:
      '“Depois de um tempinho longe, estou de volta! E para começar com o pé direito, hoje trago para vocês a receitinha deste tempero maravilhoso que vai transformar seus pratos e encantar todos os paladares! Voltando aos poucos, mas com muito carinho, quero compartilhar sabores, dicas e aquela pitada de amor que só a cozinha consegue proporcionar. Façam em casa, experimentem, e não se esqueçam de me contar o que acharam nos comentários! Dica: Esse tempero é perfeito para dar aquele toque especial em carnes, legumes e até em pratos do dia a dia. Vamos juntos deixar a cozinha ainda mais deliciosa!”',
    portrait: 'images/benelga/gallery-nov14.webp',
    portraitAlt: 'Fotografia original do tempero caseiro na colher publicada a 14 de novembro de 2025',
    permalink:
      'https://www.facebook.com/photo.php?fbid=1359268395574817&set=pb.100044750090954.-2207520000&type=3',
    stats: '17 reações · 4 comentários',
  },
  {
    id: 'nota-natal',
    date: '21 de dezembro',
    tag: 'Época Festiva',
    title: '“Boa tarde meus amores”',
    verbatim:
      '“A nossa próxima receitinha, vai sair hoje antes do natal. Boa tarde meus amores”',
    portrait: 'images/benelga/claudia-natal.webp',
    portraitAlt: 'Retrato original de Cláudia Marinela com uma travessa de espetadinhas publicado a 21 de dezembro',
    permalink:
      'https://www.facebook.com/receitasdabenelga/posts/pfbid0HzRi9APjeNMncXUoNyihNgKUfGxLUean8h6KTbx7XFUaXN7DV7WQ9qYmBLaic1kRl',
    stats: '9 reações · 2 comentários · 1 partilha',
  },
];

export const REELS_SHOWCASE: ReelItem[] = [
  {
    id: 'reel-banana',
    title: 'Banana frita com peixe frito e purê de abacate',
    views: '1,6 mil visualizações',
    duration: '1:55',
    audio: 'The K Club · Can I Ask?',
    caption: 'Banana frita com peixe frito e purê de abacate #banana #angola',
    image: 'images/benelga/dourada-banana-3.webp',
    url: 'https://www.facebook.com/reel/1015700164175806/',
    tag: 'Top #1',
  },
  {
    id: 'reel-camembert',
    title: 'Camembert no forno com compota',
    views: '146 visualizações',
    duration: '1:00',
    audio: 'Catch Vibes · Kiri T',
    caption:
      'Há petiscos que conquistam à primeira dentada! Camembert no forno com compota: cremoso por dentro, douradinho por fora e com aquele toque doce que combina na perfeição com o sabor intenso do queijo.',
    image: 'images/benelga/gallery-jun23.webp',
    url: 'https://www.facebook.com/reel/1516334603965280/',
    tag: 'Recente',
  },
  {
    id: 'reel-asas',
    title: 'Asas de frango com molho cremoso de picles',
    views: '467 visualizações',
    duration: '1:49',
    audio: 'Giulio Cercato · Make Me Feel So Good',
    caption:
      'Asas de frango douradas e estaladiças por fora, suculentas por dentro, acompanhadas de um molho cremoso de picles, preparado com maionese, ketchup e mostarda.',
    image: 'images/benelga/asas-frango-1.webp',
    url: 'https://www.facebook.com/reel/4557911727796263/',
    tag: 'Favorito',
  },
  {
    id: 'reel-gambas',
    title: 'GAMBAS',
    views: '793 visualizações',
    duration: '1:06',
    audio: 'Aarya Ganesan · Hoping (feat. Kapil Raman)',
    caption: 'GAMBAS #camarao #petiscos',
    image: 'images/benelga/porco-feijao-1.webp',
    url: 'https://www.facebook.com/reel/990930220399844/',
    tag: 'Marisco',
  },
  {
    id: 'reel-polvo',
    title: 'POLVO Á GALEGA',
    views: '255 visualizações',
    duration: 'Reel',
    audio: 'Receitas Da Benelga',
    caption: 'POLVO Á GALEGA — 10 reações · 4 comentários.',
    image: 'images/benelga/polvo-batata.webp',
    url: 'https://www.facebook.com/reel/1040100897930065/',
    tag: 'Marisco',
  },
  {
    id: 'reel-picapau',
    title: 'Pica-Pau de Vitela',
    views: '377 visualizações',
    duration: 'Reel',
    audio: 'TitoM · Tshwala Bam (feat. S.N.E)',
    caption:
      'Suculentos pedaços de vitela, salteados no ponto perfeito, mergulhados num molho rico e aromático que combina temperos tradicionais e um toque de frescor.',
    image: 'images/benelga/gallery-apr24.webp',
    url: 'https://www.facebook.com/reel/1467292040961576/',
    tag: 'Clássico',
  },
  {
    id: 'reel-sopa',
    title: 'Sopa Caseira',
    views: '361 visualizações',
    duration: '1:15',
    audio: 'Kolektivo · Quiero Que Me Quieras',
    caption:
      'Uma receita caseira, fácil de preparar e cheia de cor e sabor, ideal para aquecer o dia e reunir a família à mesa. #sopa',
    image: 'images/benelga/francesinha-1.webp',
    url: 'https://www.facebook.com/reel/1572726707861843/',
    tag: 'Tacho',
  },
  {
    id: 'reel-smoothie',
    title: 'SMOOTHIE DE FRUTAS VERMELHAS COM MANGA',
    views: '255 visualizações',
    duration: 'Reel',
    audio: 'Giulio Cercato · Take Me Home (Loop)',
    caption: 'SMOOTHIE DE FRUTAS VERMELHAS COM MANGA',
    image: 'images/benelga/video-dec10.webp',
    url: 'https://www.facebook.com/reel/1324952629344148/',
    tag: 'Bebida',
  },
];

export interface LongVideoItem {
  id: string;
  title: string;
  duration: string;
  views: string;
  reactions: string;
  description: string;
  image: string;
  url: string;
  platform: string;
}

export const LONG_VIDEOS: LongVideoItem[] = [
  {
    id: 'vid-pota-lagareiro',
    title: 'POTA À LAGAREIRO',
    duration: '3:51',
    views: '889 visualizações',
    reactions: '23 reações',
    description: 'Vídeo original publicado há 2 anos na página Receitas da Benelga.',
    image: 'images/benelga/polvo-batata.webp',
    url: 'https://www.facebook.com/receitasdabenelga/videos',
    platform: 'Vídeo no Facebook',
  },
  {
    id: 'vid-tabua-petiscos',
    title: 'TABUA DE PETISCOS FRIOS E SECOS E UMAS FRUTAS DELICIOSAS QUE AMAM TODOS AQUI EM CASA',
    duration: '3:41',
    views: '835 visualizações',
    reactions: '12 reações',
    description: 'Vídeo original publicado há 2 anos na página Receitas da Benelga.',
    image: 'images/benelga/gallery-nov24.webp',
    url: 'https://www.facebook.com/reel/1273477927506602/',
    platform: 'Vídeo no Facebook',
  },
  {
    id: 'vid-caldo-feijao',
    title: 'CALDO DE FEIJÃO PRETO',
    duration: '3:31',
    views: '738 visualizações',
    reactions: '17 reações',
    description: 'Vídeo original publicado há 2 anos (“RECEITA ESCRITA EM www.receitasdabenelga.com”).',
    image: 'images/benelga/gallery-dec06.webp',
    url: 'https://www.facebook.com/receitasdabenelga/videos',
    platform: 'Vídeo no Facebook',
  },
];

export const PHOTO_ARCHIVE: GalleryPhoto[] = [
  // Row 1 (7 + 5) — Original Flagship Photos
  {
    id: 'ph-rabanadas',
    title: 'Rabanadas Recheadas com Leite Condensado Cozido',
    date: '23 de dezembro',
    category: 'Doces',
    image: 'images/benelga/rabanadas-1.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/receitasdabenelga/posts/pfbid02HUPkQCwYugbY6q6JSPuzn1cPH7usFWwzFxjsDie3ytgL16iTuueYHQKd9Awdsozml',
    note: 'Fotografia original da receita escrita publicada a 23 de dezembro.',
  },
  {
    id: 'ph-peixe-funge',
    title: 'Peixe Grelhado com Funge e Molho Dourado',
    date: '20 de novembro de 2024',
    category: 'Angola',
    image: 'images/benelga/gallery-nov20.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1090181622483497&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 29 reações na foto original.',
  },
  // Row 2 (4 + 4 + 4)
  {
    id: 'ph-tabua',
    title: 'Tábua de Petiscos Frios, Queijos e Frutas com Coco',
    date: '24 de novembro de 2024',
    category: 'Petiscos',
    image: 'images/benelga/gallery-nov24.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1092874275547565&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 24 de novembro de 2024.',
  },
  {
    id: 'ph-francesinha',
    title: 'Francesinha Caseira com Ovo Estrelado',
    date: '23 de fevereiro de 2025',
    category: 'Carnes',
    image: 'images/benelga/gallery-feb23.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1155065509328441&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 23 de fevereiro de 2025.',
  },
  {
    id: 'ph-gambas',
    title: 'Gambas com Limão e Hortelã',
    date: '26 de junho',
    category: 'Peixe & Polvo',
    image: 'images/benelga/porco-feijao-1.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1538040501030938&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 26 de junho.',
  },
  // Row 3 (5 + 7)
  {
    id: 'ph-polvo',
    title: 'Polvo à Galega',
    date: '5 de agosto de 2025',
    category: 'Peixe & Polvo',
    image: 'images/benelga/polvo-batata.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1276374827197508&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 5 de agosto de 2025.',
  },
  {
    id: 'ph-asas',
    title: 'Asas de Frango Crocantes com Molho de Picles',
    date: '18 de novembro',
    category: 'Carnes',
    image: 'images/benelga/asas-frango-2.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/receitasdabenelga/posts/pfbid0NsiZheY1zgWW7qhqYMRKnB2w3HMyExWuLvDjmqoVJZ2uPmErt47smvkdwiwZevHEl',
    note: 'Fotografia original da receita escrita publicada a 18 de novembro.',
  },
  // Row 4 (3 + 3 + 3 + 3) — 4 Native Vertical Originals
  {
    id: 'ph-dourada-vertical',
    title: 'Dourada Frita com Banana e Puré de Abacate',
    date: '17 de setembro',
    category: 'Angola',
    image: 'images/benelga/dourada-banana-3.webp',
    aspect: 'portrait',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1607649404070047&set=pb.100044750090954.-2207520000&type=3',
    note: 'Fotografia original vertical da receita escrita de 17 de setembro.',
  },
  {
    id: 'ph-sopa-vertical',
    title: 'Sopa Caseira',
    date: '1 de agosto',
    category: 'Entradas',
    image: 'images/benelga/francesinha-1.webp',
    aspect: 'portrait',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1567961064705548&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 1 de agosto.',
  },
  {
    id: 'ph-smoothie',
    title: 'Smoothie de Frutas Vermelhas com Manga',
    date: '10 de dezembro',
    category: 'Doces',
    image: 'images/benelga/video-dec10.webp',
    aspect: 'portrait',
    fbUrl: 'https://www.facebook.com/receitasdabenelga/videos/40515291804785307/',
    note: 'Miniatura original do vídeo publicado a 10 de dezembro.',
  },
  {
    id: 'ph-claudia-natal',
    title: 'Espetadinhas de Natal com Cláudia',
    date: '21 de dezembro',
    category: 'Carnes',
    image: 'images/benelga/claudia-natal.webp',
    aspect: 'portrait',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1703197344515252&set=pb.100044750090954.-2207520000&type=3',
    note: 'Publicação de 21 de dezembro: “Boa tarde meus amores”.',
  },
  // Row 5 (4 + 4 + 4)
  {
    id: 'ph-camembert',
    title: 'Tostas de Camembert com Compota',
    date: '23 de junho',
    category: 'Petiscos',
    image: 'images/benelga/gallery-jun23.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1535580691276919&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 23 de junho.',
  },
  {
    id: 'ph-salada-pato',
    title: 'Salada de Pato',
    date: '17 de junho',
    category: 'Entradas',
    image: 'images/benelga/gallery-jun17.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1530545771780411&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 17 de junho.',
  },
  {
    id: 'ph-entrecosto',
    title: 'Entrecosto com Tomate e Molho',
    date: '22 de novembro de 2024',
    category: 'Carnes',
    image: 'images/benelga/gallery-nov22.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1091735205661472&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 22 de novembro de 2024.',
  },
  // Row 6 (6 + 6)
  {
    id: 'ph-cavala',
    title: 'Filetes de Cavala com Alho, Salsa e Malagueta',
    date: '29 de março de 2025',
    category: 'Peixe & Polvo',
    image: 'images/benelga/gallery-mar29.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1179608703540788&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 29 de março de 2025.',
  },
  {
    id: 'ph-berbigao',
    title: 'Miolo de Berbigão em Molho de Tomate',
    date: '17 de abril de 2025',
    category: 'Peixe & Polvo',
    image: 'images/benelga/gallery-apr17.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1194588272042831&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 17 de abril de 2025.',
  },
  // Row 7 (4 + 4 + 4)
  {
    id: 'ph-arroz-polvo',
    title: 'Arroz de Polvo',
    date: '2 de julho',
    category: 'Peixe & Polvo',
    image: 'images/benelga/molho-caseiro-1.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1543187953849526&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 2 de julho.',
  },
  {
    id: 'ph-panados',
    title: 'Panados com Limão, Arroz Branco e Salada',
    date: '15 de agosto',
    category: 'Peixe & Polvo',
    image: 'images/benelga/peixe-marinado-1.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1579879133513741&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 15 de agosto.',
  },
  {
    id: 'ph-salmao',
    title: 'Espetadas de Salmão com Puré',
    date: '3 de maio de 2025',
    category: 'Peixe & Polvo',
    image: 'images/benelga/gallery-may03.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1206529014182090&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 3 de maio de 2025.',
  },
  // Row 8 (4 + 4 + 4)
  {
    id: 'ph-porco-feijao',
    title: 'Carne de Porco com Feijão Branco e Arroz',
    date: '6 de dezembro de 2024',
    category: 'Carnes',
    image: 'images/benelga/gallery-dec06.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1101102948058031&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 6 de dezembro de 2024.',
  },
  {
    id: 'ph-pataniscas',
    title: 'Pataniscas sobre Alface',
    date: '21 de novembro de 2024',
    category: 'Petiscos',
    image: 'images/benelga/gallery-nov21.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1090595525775440&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 21 de novembro de 2024.',
  },
  {
    id: 'ph-folhado',
    title: 'Folhado com Sésamo',
    date: '19 de novembro de 2024',
    category: 'Petiscos',
    image: 'images/benelga/gallery-nov19.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1089808279187498&set=pb.100044750090954.-2207520000&type=3',
    note: 'Álbum Uploads por telemóvel · 19 de novembro de 2024.',
  },
];
