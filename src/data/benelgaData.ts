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
  format: 'escrita' | 'video-reel';
  formatLabel: string;
  datePosted: string;
  prepTime: string;
  servingsBase: number;
  servingsLabel: string;
  difficulty: 'Fácil' | 'Médio';
  images: string[];
  alt: string;
  intro: string;
  verbatimQuote?: string;
  ingredientGroups: IngredientGroup[];
  stepGroups: StepGroup[];
  servingTip: string;
  hashtags: string[];
  facebookUrl: string;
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
  greeting: 'Boa tarde, meus amores!',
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
    'Olá, essa é a minha página de culinária! O meu nome é Cláudia Marinela e aqui partilhamos muitas receitas deliciosas. Sou angolana, residente em Portugal — unindo o calor dos sabores de casa ao encanto da mesa portuguesa.',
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
    subtitle: 'Uma versão ainda mais gulosa do doce tradicional que sabe a Natal, família e momentos especiais.',
    category: 'doces',
    format: 'escrita',
    formatLabel: 'Receita Escrita Original',
    datePosted: '23 de dezembro',
    prepTime: '30 min',
    servingsBase: 5,
    servingsLabel: 'rabanadas',
    difficulty: 'Fácil',
    images: [
      'images/benelga/rabanadas-editorial.webp',
      'images/benelga/rabanadas-2.webp',
      'images/benelga/rabanadas-3.webp',
    ],
    alt: 'Rabanadas douradas envolvidas em açúcar e canela, recheadas com leite condensado cozido cremoso',
    intro:
      'Publicada originalmente na página antes do Natal, esta receita transforma o clássico pão de rabanada num doce recheado irresistível, crocante por fora, perfumado com limão e canela e a escorrer doce de leite condensado cozido.',
    verbatimQuote:
      'Uma versão ainda mais gulosa de um doce tradicional que sabe a Natal, a família e a momentos especiais!',
    ingredientGroups: [
      {
        title: 'Ingredientes Principais',
        items: [
          { amount: 5, unit: 'fatias', item: 'pão de forma com aproximadamente 2 cm de espessura' },
          { item: 'Leite condensado cozido q.b. para o recheio' },
          { amount: 3, unit: 'un.', item: 'ovos' },
          { amount: 250, unit: 'ml', item: 'leite' },
          { amount: 1, unit: 'un.', item: 'raspa de limão' },
          { amount: 1, unit: 'pau', item: 'canela' },
          { item: 'Açúcar e canela em pó para envolver' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Modo de Preparo Original',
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
    servingTip:
      'Envolva as rabanadas no açúcar e canela enquanto ainda estão mornas para criar uma crosta perfumada e brilhante.',
    hashtags: ['#Rabanadas', '#DocesDeNatal', '#ReceitasDaBenelga', '#FeitoComAmor'],
    facebookUrl:
      'https://www.facebook.com/receitasdabenelga/posts/pfbid02HUPkQCwYugbY6q6JSPuzn1cPH7usFWwzFxjsDie3ytgL16iTuueYHQKd9Awdsozml',
    engagement: 'Publicado a 23 de dezembro · 1 partilha',
    featuredInShowcase: true,
    accentColor: 'var(--rose)',
  },
  {
    id: 'banana-dourada-abacate',
    number: '02',
    title: 'Banana Frita com Dourada Frita e Puré de Abacate',
    shortTitle: 'Dourada & Banana Frita',
    subtitle: 'O encontro luminoso entre Angola e Portugal num prato completo, dourado e cheio de contraste.',
    category: 'angola',
    secondaryCategories: ['peixe'],
    format: 'escrita',
    formatLabel: 'Receita Escrita Original',
    datePosted: '17 de setembro',
    prepTime: '40 min',
    servingsBase: 2,
    servingsLabel: 'doses',
    difficulty: 'Fácil',
    images: [
      'images/benelga/dourada-banana-editorial.webp',
      'images/benelga/dourada-banana-2.webp',
      'images/benelga/dourada-banana-3.webp',
    ],
    alt: 'Prato de cerâmica azul-turquesa com dourada frita crocante, banana frita dourada e tigela terracota de puré de abacate',
    intro:
      'Um dos favoritos absolutos da comunidade (o Reel desta receita soma mais de 1,6 mil visualizações!). A crocância da dourada temperada com alho, louro e pimentão-doce encontra a doçura da banana frita e a frescura do puré de abacate com cebola roxa.',
    verbatimQuote:
      'O contraste entre a dourada crocante, a banana frita e a cremosidade do puré de abacate torna este prato uma refeição simples, saborosa e muito completa.',
    ingredientGroups: [
      {
        title: 'Para a Banana Frita',
        items: [
          { amount: 4, unit: 'un.', item: 'bananas' },
          { item: 'Água q.b.' },
          { item: 'Sal q.b.' },
          { item: 'Óleo para fritar' },
        ],
      },
      {
        title: 'Para o Peixe',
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
        title: 'Para o Puré de Abacate',
        items: [
          { amount: 2, unit: 'un.', item: 'abacates maduros' },
          { amount: 0.5, unit: 'un.', item: 'cebola roxa' },
          { item: 'Sal q.b., se necessário' },
          { amount: 1, unit: 'un.', item: 'sumo de limão' },
        ],
      },
    ],
    stepGroups: [
      {
        title: '1. Preparar a Banana',
        steps: [
          'Lave e descasque as bananas. Coloque-as numa panela com água e uma pitada de sal e deixe cozer até ficarem tenras, mas sem se desfazerem.',
          'Escorra as bananas, deixe-as arrefecer ligeiramente e corte-as ao meio, no sentido do comprimento.',
          'Aqueça óleo numa frigideira. Quando estiver bem quente, frite as bananas até ficarem douradas de ambos os lados. Retire-as e coloque-as sobre papel absorvente para eliminar o excesso de óleo.',
        ],
      },
      {
        title: '2. Preparar e Fritar a Dourada',
        steps: [
          'Limpe as douradas e tempere-as com sal, dentes de alho esmagados, vinagre, folha de louro e pimentão-doce. Deixe repousar durante alguns minutos para que absorvam os temperos.',
          'Aqueça uma quantidade suficiente de óleo numa frigideira. Quando o óleo estiver quente, coloque as douradas e frite-as cuidadosamente dos dois lados, até ficarem bem douradas e cozinhadas no interior.',
          'Retire o peixe da frigideira e coloque-o sobre papel absorvente.',
        ],
      },
      {
        title: '3. Preparar o Puré de Abacate',
        steps: [
          'Abra o abacate, retire o caroço e coloque a polpa num recipiente.',
          'Junte a cebola roxa, previamente picada, e o sumo de limão, e triture tudo muito bem até obter um puré cremoso e homogéneo. Prove e, se necessário, ajuste o sal.',
        ],
      },
    ],
    servingTip:
      'Sirva a dourada frita ainda estaladiça num prato amplo, acompanhada pelas metades de banana frita e pelo puré de abacate numa taça de barro à parte.',
    hashtags: ['#BananaFrita', '#Angola', '#DouradaFrita', '#ReceitasDaBenelga'],
    facebookUrl:
      'https://www.facebook.com/receitasdabenelga/posts/pfbid0Dh6jmEhALX5mA87YWsRH7BrsSTiU9A8dGM4YzHw2ozqnesnSTdore6pAQ7q2TFP7l',
    engagement: '1,6 mil views no Reel · 6 reações · 5 comentários',
    featuredInShowcase: true,
    accentColor: 'var(--ceramic-teal)',
  },
  {
    id: 'asas-frango-picles',
    number: '03',
    title: 'Asas de Frango Crocantes com Molho Cremoso de Picles',
    shortTitle: 'Asas Crocantes',
    subtitle: 'Douradas e estaladiças por fora, suculentas por dentro — com o segredo de um molho fresco de picles.',
    category: 'carnes',
    secondaryCategories: ['petiscos'],
    format: 'escrita',
    formatLabel: 'Receita Escrita Original',
    datePosted: '18 de novembro',
    prepTime: '45 min',
    servingsBase: 6,
    servingsLabel: 'doses',
    difficulty: 'Fácil',
    images: [
      'images/benelga/asas-frango-editorial.webp',
      'images/benelga/asas-frango-2.webp',
      'images/benelga/asas-frango-3.webp',
    ],
    alt: 'Asas de frango panadas super crocantes em taça com molho cremoso de picles ao centro',
    intro:
      'Partilhada por completo no Facebook (tanto em publicação escrita como em Reel), esta receita junta asas marinadas com alho e pimentão-doce a um polme leve de farinha e Maizena que garante crocância extra.',
    verbatimQuote:
      'O contraste entre a crocância do frango e a textura cremosa, fresca e ligeiramente ácida do molho torna esta combinação irresistível! Bom apetite!',
    ingredientGroups: [
      {
        title: 'Marinada e Polme das Asas de Frango',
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
        title: 'Molho Cremoso de Picles',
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
        title: 'Preparação das Asas de Frango',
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
        title: 'Preparação do Molho',
        steps: [
          'Coloque os 250 g de picles num recipiente alto.',
          'Acrescente a maionese, o ketchup, a mostarda e um pouco de pimenta-preta.',
          'Com a ajuda de uma varinha mágica, triture todos os ingredientes até obter um molho cremoso, homogéneo e com uma textura suave.',
          'Depois de triturado, leve o molho ao frigorífico durante 20 minutos antes de servir, para ficar bem fresco e permitir que os sabores se envolvam.',
        ],
      },
    ],
    servingTip:
      'Sirva as asas ainda quentes acompanhadas de batata assada ou frita aos gomos e do molho de picles bem fresco numa taça à parte.',
    hashtags: ['#AsasDeFrango', '#MolhoDePicles', '#Petiscos', '#ReceitasDaBenelga'],
    facebookUrl:
      'https://www.facebook.com/receitasdabenelga/posts/pfbid0NsiZheY1zgWW7qhqYMRKnB2w3HMyExWuLvDjmqoVJZ2uPmErt47smvkdwiwZevHEl',
    engagement: '467 views no Reel · 7 reações · 7 comentários',
    featuredInShowcase: true,
    accentColor: 'var(--terracotta)',
  },
  {
    id: 'francesinha-benelga',
    number: '04',
    title: 'Francesinha Caseira da Benelga com Ovo Estrelado',
    shortTitle: 'Francesinha Caseira',
    subtitle: 'Um ícone da cozinha portuguesa coroado com queijo derretido, ovo no ponto e molho aveludado.',
    category: 'carnes',
    format: 'video-reel',
    formatLabel: 'Especial do Álbum Original',
    datePosted: '1 de agosto',
    prepTime: '45 min',
    servingsBase: 2,
    servingsLabel: 'doses',
    difficulty: 'Médio',
    images: ['images/benelga/francesinha-editorial.webp', 'images/benelga/gallery-feb23.webp'],
    alt: 'Francesinha caseira com queijo derretido, ovo estrelado no topo e molho alaranjado abundante',
    intro:
      'Diretamente do álbum da página de Receitas da Benelga em Ourém: a famosa sandes portuguesa feita em casa com camadas generosas, queijo derretido à perfeição e um molho caseiro aromático.',
    verbatimQuote: 'Um dos grandes clássicos portugueses reinterpretado com o carinho da cozinha da Cláudia.',
    ingredientGroups: [
      {
        title: 'Base Sugerida para Preparação em Casa',
        items: [
          { amount: 4, unit: 'fatias', item: 'pão de forma firme ou pão bijou fatiado' },
          { amount: 2, unit: 'un.', item: 'bifes finos de vaca ou lombo grelhados' },
          { amount: 4, unit: 'fatias', item: 'fiambre e mortadela ou paio' },
          { amount: 2, unit: 'un.', item: 'salsichas frescas abertas ao meio' },
          { amount: 8, unit: 'fatias', item: 'queijo flamengo para cobrir bem' },
          { amount: 2, unit: 'un.', item: 'ovos estrelados' },
          { item: 'Molho quente caseiro de tomate, cerveja, louro e picante q.b.' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Guia de Montagem',
        steps: [
          'Monte as camadas de pão, fiambre, bife, salsicha grelhada e feche com a última fatia de pão.',
          'Cubra toda a francesinha com fatias de queijo e leve ao forno até derreter completamente.',
          'Disponha um ovo estrelado por cima e regue generosamente com o molho quente.',
          'Sirva de imediato com batatas fritas estaladiças.',
        ],
      },
    ],
    servingTip: 'Acompanhe sempre com molheira extra à mesa para molhar as batatas fritas.',
    hashtags: ['#Francesinha', '#ComidaPortuguesa', '#Ourém', '#ReceitasDaBenelga'],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1567961314705523&set=pb.100044750090954.-2207520000&type=3',
    engagement: 'Destaque do Álbum · Agosto',
    featuredInShowcase: true,
    accentColor: 'var(--saffron)',
  },
  {
    id: 'polvo-a-galega',
    number: '05',
    title: 'Polvo à Galega com Cebolinhas Caramelizadas e Pimentão-Doce',
    shortTitle: 'Polvo à Galega',
    subtitle: 'Polvo tenro sobre batatas douradas e cebolas assadas, finalizado com azeite e pimentão-doce.',
    category: 'peixe',
    format: 'video-reel',
    formatLabel: 'Especial em Reel Original',
    datePosted: '5 de agosto de 2025',
    prepTime: '55 min',
    servingsBase: 4,
    servingsLabel: 'doses',
    difficulty: 'Médio',
    images: ['images/benelga/polvo-editorial.webp', 'images/benelga/polvo-batata.webp'],
    alt: 'Prato branco com tentáculos de polvo assado, batatas douradas, cebolinhas e pimentão-doce',
    intro:
      'O polvo é uma das estrelas da cozinha da Cláudia — entre o Polvo à Galega, a Salada de Polvo com 3 Pimentos e os Panados de Polvo, esta travessa polvilhada com pimentão-doce conquista qualquer almoço de domingo.',
    verbatimQuote: 'POLVO Á GALEGA — sabor intenso, textura macia e o perfume irresistível do azeite quente.',
    ingredientGroups: [
      {
        title: 'Base Sugerida para o Prato',
        items: [
          { amount: 1, unit: 'kg', item: 'polvo cozido tenro' },
          { amount: 600, unit: 'g', item: 'batatas para cozer e saltear' },
          { amount: 4, unit: 'un.', item: 'cebolas pequenas cortadas ao meio' },
          { item: 'Azeite virgem extra q.b.' },
          { item: 'Pimentão-doce, alho e sal grosso q.b.' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Como Preparar',
        steps: [
          'Coza o polvo até ficar macio; reserve um pouco da água da cozedura para aromatizar as batatas.',
          'Corte o polvo em pedaços generosos e envolva com as batatas e as cebolas assadas em azeite.',
          'Polvilhe com pimentão-doce e sirva quente num prato amplo.',
        ],
      },
    ],
    servingTip: 'Para um toque extra, adicione um fio de azeite cru acabado de sair do garrafão mesmo antes de servir.',
    hashtags: ['#PolvoAGalega', '#Polvo', '#ComidaPortuguesa', '#AlmocoDeDomingo'],
    facebookUrl: 'https://www.facebook.com/reel/1040100897930065/',
    engagement: '255 views no Reel · 10 reações · 4 comentários',
    featuredInShowcase: true,
    accentColor: 'var(--rose-deep)',
  },
  {
    id: 'mufete-peixe-funge',
    number: '06',
    title: 'Peixe Grelhado com Funge, Tomate e Molho Dourado',
    shortTitle: 'Peixe & Funge',
    subtitle: 'Tradição angolana servida à mesa portuguesa com verduras salteadas e molho picante aveludado.',
    category: 'angola',
    secondaryCategories: ['peixe'],
    format: 'video-reel',
    formatLabel: 'Especial em Reel Original',
    datePosted: '20 de novembro de 2024',
    prepTime: '50 min',
    servingsBase: 3,
    servingsLabel: 'doses',
    difficulty: 'Médio',
    images: ['images/benelga/peixe-funge-reel-editorial.webp'],
    alt: 'Peixe grelhado inteiro com funge amarelo, salada de tomate e cebola, couve verde e tigela de molho dourado cremoso',
    intro:
      'Uma das publicações fotográficas com mais carinho da página (29 reações!). O peixe bem grelhado acompanha funge dourado, salada fresca de tomate com cebola, legumes verdes e um molho rico e colorido que lembra as raízes angolanas da Cláudia.',
    verbatimQuote: 'O encontro autêntico das raízes angolanas com os produtos frescos do dia a dia em Portugal.',
    ingredientGroups: [
      {
        title: 'Componentes do Prato',
        items: [
          { amount: 2, unit: 'un.', item: 'peixes frescos para grelhar (cavala ou carapau grande)' },
          { amount: 250, unit: 'g', item: 'fuba de milho ou mandioca para o funge' },
          { amount: 2, unit: 'un.', item: 'tomates maduros e 1 cebola em meias-luas' },
          { item: 'Verduras verdes frescas (feijão-verde ou couve)' },
          { item: 'Molho dourado de cebola, alho, tomate, louro e azeite ou óleo de palma' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Guia de Preparação',
        steps: [
          'Tempere o peixe com sal, alho e limão e grelhe até ficar dourado e suculento.',
          'Prepare o funge mexendo continuamente até ficar liso e brilhante.',
          'Prepare o refogado dourado aromático numa taça e sirva ao lado com o tomate fresco e as verduras.',
        ],
      },
    ],
    servingTip: 'Coloque a tigela do molho ainda fumegante no centro para cada pessoa regar o peixe e o funge a gosto.',
    hashtags: ['#CozinhaAngolana', '#Funge', '#PeixeGrelhado', '#ReceitasDaBenelga'],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1090181622483497&set=pb.100044750090954.-2207520000&type=3',
    engagement: '29 reações na foto original · 437 views no Reel',
    featuredInShowcase: true,
    accentColor: 'var(--saffron)',
  },
  {
    id: 'camembert-compota',
    number: '07',
    title: 'Camembert no Forno com Compota de Pimentos',
    shortTitle: 'Camembert & Compota',
    subtitle: 'Cremoso por dentro, douradinho por fora e com aquele toque doce que conquista à primeira dentada.',
    category: 'petiscos',
    format: 'video-reel',
    formatLabel: 'Reel Mais Recente',
    datePosted: 'Recente · Há 4 h',
    prepTime: '20 min',
    servingsBase: 4,
    servingsLabel: 'tostas',
    difficulty: 'Fácil',
    images: ['images/benelga/camembert-reel-editorial.webp'],
    alt: 'Tostas douradas sobre ardósia escura cobertas com queijo cremoso derretido e compota colorida de pimentos',
    intro:
      'O Reel mais recente publicado na página Receitas da Benelga! Uma entrada elegante, rápida e cheia de brilho para começar jantares especiais ou tábuas de partilha com quem mais gosta.',
    verbatimQuote:
      'Há petiscos que conquistam à primeira dentada! Camembert no forno com compota: cremoso por dentro, douradinho por fora e com aquele toque doce que combina na perfeição com o sabor intenso do queijo. Uma entrada simples, elegante e irresistível, perfeita para partilhar com quem mais gostamos!',
    ingredientGroups: [
      {
        title: 'Ingredientes Sugeridos',
        items: [
          { amount: 1, unit: 'un.', item: 'queijo camembert cremoso' },
          { amount: 4, unit: 'fatias', item: 'tostas rústicas ou pão torrado' },
          { amount: 3, unit: 'colheres de sopa', item: 'compota doce de pimentos ou frutos vermelhos' },
          { item: 'Azeite ou mel q.b. para finalizar' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Sugestão de Preparo',
        steps: [
          'Leve o queijo camembert ao forno pré-aquecido a 190 °C até amolecer por dentro e dourar ligeiramente por fora.',
          'Distribua o queijo quente sobre as tostas crocantes ou sirva inteiro para mergulhar.',
          'Coroe com a compota colorida de pimentos ainda morna e sirva imediatamente.',
        ],
      },
    ],
    servingTip: 'Sirva numa tábua de ardósia escura para realçar o dourado do queijo e o brilho rubi da compota.',
    hashtags: ['#CamembertNoForno', '#PetiscosIrresistiveis', '#AmorPelaCozinha'],
    facebookUrl: 'https://www.facebook.com/reel/1516334603965280/',
    engagement: '146 views · Áudio: Catch Vibes · Kiri T',
    accentColor: 'var(--terracotta)',
  },
  {
    id: 'tempero-caseiro',
    number: '08',
    title: 'Tempero Caseiro Especial da Cláudia',
    shortTitle: 'Tempero Caseiro',
    subtitle: 'A base aromática dourada que transforma carnes, legumes, peixes e pratos do dia a dia.',
    category: 'petiscos',
    secondaryCategories: ['angola'],
    format: 'video-reel',
    formatLabel: 'Publicação Especial',
    datePosted: '13 de novembro de 2025',
    prepTime: '15 min',
    servingsBase: 1,
    servingsLabel: 'frasco grande',
    difficulty: 'Fácil',
    images: ['images/benelga/tempero-colher-editorial.webp', 'images/benelga/claudia-hero-editorial.webp'],
    alt: 'Colher de tempero caseiro cremoso verde-dourado erguida sobre frasco de vidro junto ao tacho de cobre',
    intro:
      'Para celebrar o regresso à cozinha em novembro de 2025, a Cláudia partilhou o segredo do seu frasco de tempero caseiro — fresco, triturado na hora e pronto a dar sabor profundo a qualquer panela.',
    verbatimQuote:
      'Dica: Esse tempero é perfeito para dar aquele toque especial em carnes, legumes e até em pratos do dia a dia. Vamos juntos deixar a cozinha ainda mais deliciosa!',
    ingredientGroups: [
      {
        title: 'Base Aromática Caseira',
        items: [
          { amount: 1, unit: 'cabeça', item: 'alho descascado' },
          { amount: 1, unit: 'un.', item: 'cebola média' },
          { item: 'Salsa ou coentros frescos q.b.' },
          { item: 'Azeite ou óleo vegetal q.b. para triturar' },
          { item: 'Sal, pimenta e pimentão-doce q.b.' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Como Preparar e Conservar',
        steps: [
          'Triture o alho, a cebola e as ervas frescas com azeite até formar uma pasta homogénea e cremosa.',
          'Ajuste os temperos secos a gosto e transfira para um frasco de vidro esterilizado.',
          'Conserve no frigorífico sempre coberto com um fino fio de azeite por cima.',
        ],
      },
    ],
    servingTip: 'Uma colher de sobremesa basta para perfumar refogados, frango assado, arroz ou peixe no forno.',
    hashtags: ['#TemperoCaseiro', '#DicasDeCozinha', '#AmorNaCozinha'],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1359268395574817&set=pb.100044750090954.-2207520000&type=3',
    engagement: '17 reações · 4 comentários',
    accentColor: 'var(--louro-green)',
  },
  {
    id: 'pica-pau-vitela',
    number: '09',
    title: 'Carne Estufada & Pica-Pau de Vitela Tradicional',
    shortTitle: 'Pica-Pau de Vitela',
    subtitle: 'Suculentos pedaços de vitela mergulhados num molho rico e aromático para aproveitar com pãozinho.',
    category: 'carnes',
    secondaryCategories: ['petiscos'],
    format: 'video-reel',
    formatLabel: 'Especial em Reel Original',
    datePosted: 'Reel de Destaque',
    prepTime: '35 min',
    servingsBase: 4,
    servingsLabel: 'doses',
    difficulty: 'Fácil',
    images: ['images/benelga/picapau-reel-editorial.webp'],
    alt: 'Carne de vitela macia com batata dourada, pão torrado e molho aromático de salsa',
    intro:
      'Um clássico de tasca portuguesa preparado com alma e carinho pela Cláudia. Ideal para petiscar ao fim de semana ou servir sobre pão rústico bem torrado que absorve cada gota do molho.',
    verbatimQuote:
      'Suculentos pedaços de vitela, salteados no ponto perfeito, mergulhados num molho rico e aromático que combina temperos tradicionais e um toque de frescor. Servido com pimentos frescos e aquele pãozinho artesanal para aproveitar até a última gota do molho.',
    ingredientGroups: [
      {
        title: 'Ingredientes Sugeridos',
        items: [
          { amount: 600, unit: 'g', item: 'carne de vitela em cubos ou tiras' },
          { amount: 4, unit: 'dentes', item: 'alho esmagado' },
          { amount: 2, unit: 'folhas', item: 'louro' },
          { item: 'Vinho branco ou cerveja, manteiga, azeite e mostarda q.b.' },
          { item: 'Pimentos frescos, salsa picada e pão artesanal para servir' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Preparo Rápido',
        steps: [
          'Tempere a carne com alho, louro, sal e pimenta. Sele rapidamente em azeite e manteiga bem quentes.',
          'Refresque com vinho branco e um toque de mostarda, deixando o molho encorpar.',
          'Finalize com salsa fresca e sirva bem quente com pão artesanal torrado.',
        ],
      },
    ],
    servingTip: 'Adicione pickles e azeitonas ao lado para uma verdadeira experiência de petisco português.',
    hashtags: ['#PicaPauDeVitela', '#ComidaPortuguesa', '#Aperitivo'],
    facebookUrl: 'https://www.facebook.com/reel/1467292040961576/',
    engagement: '377 views no Reel · 9 reações',
    accentColor: 'var(--terracotta)',
  },
  {
    id: 'porco-feijao-branco',
    number: '10',
    title: 'Carne de Porco Estufada com Feijão Branco e Arroz',
    shortTitle: 'Porco com Feijão Branco',
    subtitle: 'Comida de conforto caseira, cremosa e reconfortante, servida com arroz branco soltinho e salsa.',
    category: 'carnes',
    secondaryCategories: ['angola'],
    format: 'video-reel',
    formatLabel: 'Especial do Álbum Original',
    datePosted: '26 de junho',
    prepTime: '50 min',
    servingsBase: 4,
    servingsLabel: 'doses',
    difficulty: 'Fácil',
    images: ['images/benelga/porco-feijao-editorial.webp', 'images/benelga/gallery-dec06.webp'],
    alt: 'Travessa dourada com carne de porco macia estufada com feijão branco cremoso ao lado de arroz branco com salsa',
    intro:
      'Daquelas panelas que reúnem toda a família à mesa sem pressas: cubos tenros de carne de porco cozinhados lentamente num caldo suave de feijão branco com ervas frescas e arroz soltinho.',
    verbatimQuote: 'Sabor de casa, panela cheia e o carinho de um almoço em família.',
    ingredientGroups: [
      {
        title: 'Ingredientes Sugeridos',
        items: [
          { amount: 700, unit: 'g', item: 'carne de porco em pedaços' },
          { amount: 400, unit: 'g', item: 'feijão branco cozido' },
          { amount: 1, unit: 'un.', item: 'cebola picada e 3 dentes de alho' },
          { item: 'Louro, azeite, sal, pimenta e salsa fresca q.b.' },
          { amount: 250, unit: 'g', item: 'arroz branco agulha para acompanhar' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Preparação Caseira',
        steps: [
          'Estufe a carne com a cebola, o alho, o louro e o azeite até ficar macia e suculenta.',
          'Junte o feijão branco com parte do caldo para dar cremosidade e deixe apurar em lume brando.',
          'Sirva lado a lado com arroz branco soltinho e salsa fresca picada.',
        ],
      },
    ],
    servingTip: 'Se gostar de um toque picante, acrescente um fio de óleo de gindungo ou piripiri ao prato.',
    hashtags: ['#ComidaCaseira', '#FeijaoBranco', '#AlmoçoEmFamilia'],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1538040504364271&set=pb.100044750090954.-2207520000&type=3',
    engagement: 'Destaque do Álbum · Junho',
    accentColor: 'var(--louro-green)',
  },
  {
    id: 'peixe-marinado-salsa',
    number: '11',
    title: 'Filetes de Cavala em Escabeche de Alho, Salsa e Malagueta',
    shortTitle: 'Cavala Marinada',
    subtitle: 'Peixe fresco regado em azeite dourado aromático com alho picado, salsa verde e toque picante.',
    category: 'peixe',
    format: 'video-reel',
    formatLabel: 'Especial do Álbum Original',
    datePosted: '15 de agosto',
    prepTime: '25 min',
    servingsBase: 4,
    servingsLabel: 'doses',
    difficulty: 'Fácil',
    images: ['images/benelga/cavala-escabeche-editorial.webp', 'images/benelga/gallery-mar29.webp'],
    alt: 'Travessa branca com filetes de cavala em azeite dourado com alho laminado, salsa fresca e pequenas malaguetas vermelhas',
    intro:
      'Simples, brilhante e cheio de frescura atlântica: filetes de cavala cuidadosamente preparados e banhados em azeite perfumado com muito alho, salsa picada e malagueta vermelha.',
    verbatimQuote: 'Da simplicidade ao sabor sofisticado — perfeito para os dias quentes de verão.',
    ingredientGroups: [
      {
        title: 'Ingredientes Sugeridos',
        items: [
          { amount: 4, unit: 'un.', item: 'filetes de cavala ou sardinha fresca' },
          { amount: 4, unit: 'dentes', item: 'alho picado' },
          { item: 'Azeite virgem extra e sumo de limão ou vinagre q.b.' },
          { item: 'Salsa fresca picada e malaguetas vermelhas pequenas' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Modo de Preparo',
        steps: [
          'Cozinhe ou grelhe rapidamente os filetes apenas até ficarem no ponto e disponha numa travessa.',
          'Cubra generosamente com azeite, alho picado, salsa fresca, vinagre suave e malaguetas.',
          'Deixe repousar para os sabores se envolverem antes de levar à mesa.',
        ],
      },
    ],
    servingTip: 'Fica ainda mais saboroso servido frio com pão tostado ou batata cozida.',
    hashtags: ['#PeixeFresco', '#Escabeche', '#CozinhaPortuguesa'],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1579879136847074&set=pb.100044750090954.-2207520000&type=3',
    engagement: 'Destaque do Álbum · Agosto',
    accentColor: 'var(--ceramic-teal)',
  },
  {
    id: 'tabua-petiscos-domingo',
    number: '12',
    title: 'Tábua de Petiscos Frios, Queijos e Frutas com Coco',
    shortTitle: 'Tábua de Petiscos',
    subtitle: 'Uvas, queijos em cubos, azeitonas, fiambre em rosa, coco fresco e molho rosado para reunir amigos.',
    category: 'petiscos',
    format: 'video-reel',
    formatLabel: 'Especial em Vídeo & Reel',
    datePosted: '24 de novembro de 2024',
    prepTime: '20 min',
    servingsBase: 6,
    servingsLabel: 'pessoas',
    difficulty: 'Fácil',
    images: ['images/benelga/tabua-petiscos-editorial.webp', 'images/benelga/gallery-nov24.webp'],
    alt: 'Tábua farta de madeira com uvas verdes e roxas em casca de coco, queijos em cubos, azeitonas pretas e verdes, tomate-cereja e fiambre em rosa',
    intro:
      'Uma das criações em vídeo mais vistas da página (835 visualizações!): uma tábua colorida e criativa com fruta fresca servida dentro da própria casca do coco, contrastes de salgado e doce e molhos caseiros.',
    verbatimQuote: 'Tábua de petiscos frios e secos e umas frutas deliciosas que amam todos aqui em casa!',
    ingredientGroups: [
      {
        title: 'Seleção Sugerida',
        items: [
          { item: 'Queijos curados e flamengo em cubos + bolinhas de mozzarella' },
          { item: 'Fiambre fatiado enrolado em rosa e cubos de presunto' },
          { item: 'Uvas verdes e roxas servidas em meias cascas de coco' },
          { item: 'Azeitonas pretas e verdes, tomate-cereja e pepino fresco' },
          { item: 'Tostas e molhos caseiros de pimentão e maionese temperada' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Dicas de Apresentação',
        steps: [
          'Posicione primeiro os recipientes com molhos e as cascas de coco preenchidas com uvas.',
          'Crie contraste visual alternando as cores escuras das azeitonas com o branco dos queijos e o rosado do fiambre.',
          'Complete os espaços livres com tostas crocantes apenas na hora de servir.',
        ],
      },
    ],
    servingTip: 'Perfeita para tardes de domingo em família ou como entrada festiva.',
    hashtags: ['#TabuaDePetiscos', '#Entrada', '#DomingoEmFamilia'],
    facebookUrl: 'https://www.facebook.com/reel/1273477927506602/',
    engagement: '835 views no vídeo · 222 views no Reel',
    accentColor: 'var(--rose)',
  },
  {
    id: 'smoothie-frutas-manga',
    number: '13',
    title: 'Smoothie Cremoso de Frutas Vermelhas com Manga',
    shortTitle: 'Smoothie de Manga',
    subtitle: 'Uma taça rosada, refrescante e naturalmente doce, coroada com folha fresca de hortelã.',
    category: 'doces',
    format: 'video-reel',
    formatLabel: 'Especial em Reel Original',
    datePosted: 'Reel de Destaque',
    prepTime: '10 min',
    servingsBase: 2,
    servingsLabel: 'copos',
    difficulty: 'Fácil',
    images: ['images/benelga/smoothie-reel-editorial.webp'],
    alt: 'Vista de topo de um smoothie rosado cremoso de frutas vermelhas com manga decorado com folhas de hortelã fresca',
    intro:
      'Refrescante e vibrante com a cor assinatura da página — a combinação de frutas vermelhas com manga madura e um toque de hortelã fresca transforma qualquer lanche num momento especial.',
    verbatimQuote: 'SMOOTHIE DE FRUTAS VERMELHAS COM MANGA — frescura e cor num só copo.',
    ingredientGroups: [
      {
        title: 'Ingredientes Sugeridos',
        items: [
          { amount: 150, unit: 'g', item: 'frutas vermelhas congeladas (morangos e framboesas)' },
          { amount: 1, unit: 'un.', item: 'manga madura descascada' },
          { amount: 200, unit: 'ml', item: 'leite, bebida vegetal ou iogurte natural' },
          { item: 'Folhas de hortelã fresca para decorar' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Como Preparar',
        steps: [
          'Coloque as frutas vermelhas congeladas, a manga e o leite no liquidificador.',
          'Triture até ficar bem cremoso e uniforme.',
          'Sirva imediatamente em copos frescos com um raminho de hortelã por cima.',
        ],
      },
    ],
    servingTip: 'Para uma textura mais densa tipo taça, congele também os cubos de manga antes de bater.',
    hashtags: ['#Smoothie', '#FrutasVermelhas', '#Manga', '#BebidasSaudaveis'],
    facebookUrl: 'https://www.facebook.com/reel/1324952629344148/',
    engagement: '255 views no Reel · 3 reações',
    accentColor: 'var(--rose)',
  },
  {
    id: 'molho-cremoso-pimentao',
    number: '14',
    title: 'Molho Cremoso Caseiro com Pimentão-Doce e Malagueta',
    shortTitle: 'Molho Cremoso Caseiro',
    subtitle: 'Textura aveludada e toque picante suave — o acompanhante ideal para carnes, asas e petiscos.',
    category: 'petiscos',
    format: 'video-reel',
    formatLabel: 'Especial do Álbum Original',
    datePosted: '2 de julho',
    prepTime: '15 min',
    servingsBase: 1,
    servingsLabel: 'taça média',
    difficulty: 'Fácil',
    images: ['images/benelga/molho-pimentao-editorial.webp', 'images/benelga/gallery-jan13.webp'],
    alt: 'Taça branca sobre renda rendilhada com molho cremoso bege salpicado de pimentão-doce e uma malagueta ao centro',
    intro:
      'Os molhos caseiros são uma marca registada da Cláudia Marinela. Esta versão cremosa e delicada, polvilhada com pimentão-doce e malagueta vermelha, eleva instantaneamente qualquer tábua de petiscos.',
    verbatimQuote: 'Aquele toque especial que faz toda a diferença na hora de partilhar à mesa.',
    ingredientGroups: [
      {
        title: 'Ingredientes Sugeridos',
        items: [
          { amount: 4, unit: 'colheres de sopa', item: 'maionese ou natas frescas' },
          { amount: 1, unit: 'dente', item: 'alho pequeno' },
          { amount: 1, unit: 'colher de chá', item: 'mostarda suave' },
          { item: 'Pimentão-doce, sumo de limão e malagueta para decorar' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Como Preparar',
        steps: [
          'Triture todos os ingredientes até obter um creme liso e arejado.',
          'Transfira para uma taça branca, alise em espiral com uma colher e polvilhe pimentão-doce.',
          'Leve ao frigorífico 20 minutos antes de servir com a malagueta no centro.',
        ],
      },
    ],
    servingTip: 'Experimente com tostas, batatas rústicas, camarão ou asas de frango crocantes.',
    hashtags: ['#MolhosCaseiros', '#Petiscos', '#DicasDaBenelga'],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1543187957182859&set=pb.100044750090954.-2207520000&type=3',
    engagement: 'Destaque do Álbum · Julho & Janeiro',
    accentColor: 'var(--terracotta)',
  },
  {
    id: 'berbigao-espanhola',
    number: '15',
    title: 'Miolo de Berbigão / Amêijoa em Molho de Tomate e Ervas',
    shortTitle: 'Berbigão em Molho',
    subtitle: 'Um refogado suculento de tomate maduro, azeite e ervas frescas que cheira a mar.',
    category: 'peixe',
    format: 'video-reel',
    formatLabel: 'Especial do Álbum Original',
    datePosted: '17 de abril de 2025',
    prepTime: '30 min',
    servingsBase: 4,
    servingsLabel: 'doses',
    difficulty: 'Fácil',
    images: ['images/benelga/berbigao-tomate-editorial.webp', 'images/benelga/gallery-apr17.webp'],
    alt: 'Prato fundo branco com berbigão/amêijoa envolto em molho rico e avermelhado de tomate e salsa fresca',
    intro:
      'Publicado no álbum da primavera de 2025, este prato vibrante de molho de tomate caseiro e marisco é perfeito para molhar pão fresco e desfrutar em boa companhia.',
    verbatimQuote: 'Aromas do mar envolvidos num molho de tomate rico, simples e acolhedor.',
    ingredientGroups: [
      {
        title: 'Ingredientes Sugeridos',
        items: [
          { amount: 500, unit: 'g', item: 'miolo de berbigão ou amêijoa limpo' },
          { amount: 3, unit: 'un.', item: 'tomates maduros picados' },
          { amount: 1, unit: 'un.', item: 'cebola e 3 dentes de alho' },
          { item: 'Azeite, louro, vinho branco e salsa fresca q.b.' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Modo de Preparo',
        steps: [
          'Faça um refogado apurado com azeite, cebola, alho, louro e tomate maduro.',
          'Refresque com um pouco de vinho branco e deixe reduzir ligeiramente.',
          'Envolva o miolo de berbigão em lume médio por poucos minutos e finalize com salsa fresca.',
        ],
      },
    ],
    servingTip: 'Acompanhe com fatias de pão caseiro torrado ou arroz branco bem solto.',
    hashtags: ['#Marisco', '#CozinhaPortuguesa', '#TomateCaseiro'],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1194588272042831&set=pb.100044750090954.-2207520000&type=3',
    engagement: 'Destaque do Álbum · Abril 2025',
    accentColor: 'var(--terracotta)',
  },
  {
    id: 'espetadas-salmao-pure',
    number: '16',
    title: 'Espetadas de Salmão Grelhado com Puré Rústico',
    shortTitle: 'Espetadas de Salmão',
    subtitle: 'Cubos de salmão caramelizados com salsa e azeite verde ao lado de um puré aveludado.',
    category: 'peixe',
    format: 'video-reel',
    formatLabel: 'Especial do Álbum Original',
    datePosted: '3 de maio de 2025',
    prepTime: '30 min',
    servingsBase: 2,
    servingsLabel: 'doses',
    difficulty: 'Fácil',
    images: ['images/benelga/salmao-espetadas-editorial.webp', 'images/benelga/gallery-may03.webp'],
    alt: 'Espetadas de salmão grelhadas com salsa e azeite servidas ao lado de puré rústico escuro em prato branco',
    intro:
      'Uma apresentação elegante e luminosa da cozinha da Cláudia — espetadas de salmão no ponto certo, regadas com azeite aromático e ervas frescas, servidas com um puré de sabor profundo.',
    verbatimQuote: 'Refeição nutritiva, elegante e cheia de contraste de texturas.',
    ingredientGroups: [
      {
        title: 'Ingredientes Sugeridos',
        items: [
          { amount: 400, unit: 'g', item: 'lombos de salmão em cubos grandes' },
          { item: 'Azeite, limão, alho, salsa fresca e pimenta q.b.' },
          { item: 'Puré rústico de legumes assados ou beringela para acompanhar' },
        ],
      },
    ],
    stepGroups: [
      {
        title: 'Como Preparar',
        steps: [
          'Tempere os cubos de salmão com limão, alho, sal e ervas; enfie em espetos de madeira.',
          'Grelhe em chapa quente virando de todos os lados até ficarem dourados por fora e suculentos por dentro.',
          'Sirva com um fio de azeite de salsa ao lado do puré rústico.',
        ],
      },
    ],
    servingTip: 'Molhe os espetos de madeira em água durante 15 minutos antes de grelhar para não queimarem.',
    hashtags: ['#Salmao', '#Espetadas', '#CozinhaSaudavel'],
    facebookUrl:
      'https://www.facebook.com/photo.php?fbid=1206529014182090&set=pb.100044750090954.-2207520000&type=3',
    engagement: 'Destaque do Álbum · Maio 2025',
    accentColor: 'var(--ceramic-teal)',
  },
];

export const TIMELINE: TimelineItem[] = [
  {
    year: '2019',
    date: '7 de abril de 2019',
    title: 'Nasce a página Receitas da Benelga',
    description:
      'Cláudia Marinela, angolana apaixonada por cozinha a viver em Portugal, começa a partilhar as suas receitas caseiras feitas com amor e simplicidade.',
  },
  {
    year: '2022',
    date: '7 de novembro de 2022',
    title: 'Um projeto oficializado com carinho',
    description:
      'Marco assinalado na página como data oficial de trabalho em “Receitas da Benelga”, consolidando vídeos, receitas escritas, canal no YouTube e a comunidade em Ourém.',
  },
  {
    year: '2024–25',
    date: 'Superação e Regresso',
    title: 'Fé, gratidão e volta à cozinha',
    description:
      'Após um período exigente de saúde e desafios familiares, Cláudia regressa com mensagens emocionantes aos seguidores, prometendo novas receitas semanais com ainda mais força.',
  },
  {
    year: 'Hoje',
    date: 'Comunidade Viva',
    title: '58 mil seguidores & +1.076 memórias',
    description:
      'Uma mesa digital que une a tradição portuguesa de Ourém às cores e afetos da cozinha angolana — celebrada no Facebook, YouTube e agora neste blogue editorial.',
  },
];

export const STORY_NOTES: StoryNote[] = [
  {
    id: 'nota-identidade',
    date: 'Página Oficial · Sobre',
    tag: 'Quem é a Cláudia',
    title: 'Raízes em Angola, lar em Ourém',
    verbatim:
      '“Olá, essa é a minha página de culinária, meu nome é Cláudia Marinela e aqui partilharemos muitas receitas deliciosas. Sou angolana, residente em Portugal — da simplicidade ao sabor sofisticado, inspire-se e faça pratos incríveis!”',
    portrait: 'images/benelga/claudia-hero-editorial.webp',
    portraitAlt: 'Cláudia Marinela sorrindo na sua cozinha luminosa com o frasco de tempero caseiro',
    permalink: 'https://www.facebook.com/receitasdabenelga/about',
    stats: '58 mil seguidores • Ourém, Portugal',
  },
  {
    id: 'nota-regresso-junho',
    date: '13 de junho',
    tag: 'Diário de Gratidão',
    title: 'Um regresso cheio de força e carinho',
    verbatim:
      '“Não tem sido fácil tudo aquilo por que tenho passado nestes últimos meses. Estive afastada durante um ano, muito tempo, devido a questões de saúde, preocupações familiares… Foi, e continua a ser, uma batalha muito longa. Mas, graças a Deus, tudo correu bem. Conheci médicos extraordinários que me ajudaram imenso nesta nova fase… Vou publicar uma receita por semana, está bem? Um beijinho muito grande para todos vocês e recebam o meu abraço, como sempre fiz.”',
    portrait: 'images/benelga/claudia-regresso-editorial.webp',
    portraitAlt: 'Retrato luminoso de Cláudia Marinela vestindo cor-de-rosa vibrante e botas pretas num momento de gratidão e celebração',
    permalink:
      'https://www.facebook.com/photo.php?fbid=1527116145456707&set=pb.100044750090954.-2207520000&type=3',
    stats: '38 reações · 49 comentários de apoio',
  },
  {
    id: 'nota-tempero-novembro',
    date: '13 de novembro de 2025',
    tag: 'Nota da Cozinha',
    title: '“Voltando aos poucos, com aquela pitada de amor”',
    verbatim:
      '“Depois de um tempinho longe, estou de volta! E para começar com o pé direito, hoje trago para vocês a receitinha deste tempero maravilhoso que vai transformar seus pratos e encantar todos os paladares! Voltando aos poucos, mas com muito carinho, quero compartilhar sabores, dicas e aquela pitada de amor que só a cozinha consegue proporcionar.”',
    portrait: 'images/benelga/tempero-colher-editorial.webp',
    portraitAlt: 'Colher de tempero caseiro cremoso verde-dourado sobre frasco de vidro junto ao tacho de cobre em bancada luminosa',
    permalink:
      'https://www.facebook.com/photo.php?fbid=1359268395574817&set=pb.100044750090954.-2207520000&type=3',
    stats: '17 reações · 4 comentários',
  },
  {
    id: 'nota-natal',
    date: '21 de dezembro',
    tag: 'Época Festiva',
    title: '“Boa tarde meus amores!”',
    verbatim:
      '“A nossa próxima receitinha, vai sair hoje antes do natal. Boa tarde meus amores!” — E dois dias depois chegaram as inesquecíveis Rabanadas Recheadas com Leite Condensado Cozido.',
    portrait: 'images/benelga/claudia-natal-editorial.webp',
    portraitAlt: 'Cláudia Marinela sorrindo em camisola rosa pastel atrás de uma travessa de espetadinhas douradas numa cozinha festiva luminosa',
    permalink:
      'https://www.facebook.com/receitasdabenelga/posts/pfbid0HzRi9APjeNMncXUoNyihNgKUfGxLUean8h6KTbx7XFUaXN7DV7WQ9qYmBLaic1kRl',
    stats: '9 reações · 2 comentários · 1 partilha',
  },
];

export const REELS_SHOWCASE: ReelItem[] = [
  {
    id: 'reel-banana',
    title: 'Banana Frita com Peixe Frito e Puré de Abacate',
    views: '1,6 mil views',
    duration: '1:55',
    audio: 'The K Club · Can I Ask?',
    caption: 'O Reel mais visto! Fusão deliciosa entre Angola e Portugal.',
    image: 'images/benelga/dourada-banana-editorial.webp',
    url: 'https://www.facebook.com/reel/1015700164175806/',
    tag: 'Top #1',
  },
  {
    id: 'reel-camembert',
    title: 'Camembert no Forno com Compota',
    views: '146 views',
    duration: 'Novo',
    audio: 'Catch Vibes · Kiri T',
    caption: 'Cremoso por dentro, douradinho por fora e com aquele toque doce irresistível.',
    image: 'images/benelga/camembert-reel-editorial.webp',
    url: 'https://www.facebook.com/reel/1516334603965280/',
    tag: 'Recente',
  },
  {
    id: 'reel-asas',
    title: 'Asas de Frango Crocantes com Molho de Picles',
    views: '467 views',
    duration: 'Reel',
    audio: 'Make Me Feel So Good · Giulio Cercato',
    caption: 'Asas douradas e estaladiças com molho de maionese, ketchup, mostarda e picles.',
    image: 'images/benelga/asas-frango-editorial.webp',
    url: 'https://www.facebook.com/reel/4557911727796263/',
    tag: 'Favorito',
  },
  {
    id: 'reel-tabua',
    title: 'Tábua de Petiscos Frios, Secos e Frutas',
    views: '835 views',
    duration: '3:41',
    audio: 'Vídeo Completo no Facebook',
    caption: 'Queijos, frutas em casca de coco e petiscos que todos adoram lá em casa.',
    image: 'images/benelga/tabua-petiscos-editorial.webp',
    url: 'https://www.facebook.com/reel/1273477927506602/',
    tag: 'Vídeo',
  },
  {
    id: 'reel-pota',
    title: 'Polvo à Galega & Salada de 3 Pimentos',
    views: '475 views',
    duration: 'Reel',
    audio: 'Ana Castela · As Menina da Pecuária',
    caption: 'Os clássicos de polvo e marisco que brilham no canal da Benelga.',
    image: 'images/benelga/polvo-editorial.webp',
    url: 'https://www.facebook.com/reel/1813139475947171/',
    tag: 'Marisco',
  },
  {
    id: 'reel-picapau',
    title: 'Pica-Pau de Vitela Tradicional',
    views: '377 views',
    duration: 'Reel',
    audio: 'TitoM · Tshwala Bam',
    caption: 'Suculentos pedaços de vitela com molho rico e pãozinho artesanal.',
    image: 'images/benelga/picapau-reel-editorial.webp',
    url: 'https://www.facebook.com/reel/1467292040961576/',
    tag: 'Clássico',
  },
  {
    id: 'reel-smoothie',
    title: 'Smoothie de Frutas Vermelhas com Manga',
    views: '255 views',
    duration: 'Reel',
    audio: 'Giulio Cercato · Take Me Home',
    caption: 'Cor vibrante, frescura natural e doçura no ponto certo.',
    image: 'images/benelga/smoothie-reel-editorial.webp',
    url: 'https://www.facebook.com/reel/1324952629344148/',
    tag: 'Bebida',
  },
  {
    id: 'reel-peixe-funge',
    title: 'Peixe Grelhado com Funge e Verduras',
    views: '437 views',
    duration: 'Reel',
    audio: 'Sugartapes · Dusk',
    caption: 'Sabor genuinamente caseiro com alma angolana e apresentação cheia de cor.',
    image: 'images/benelga/peixe-funge-reel-editorial.webp',
    url: 'https://www.facebook.com/reel/681777434682566/',
    tag: 'Angola',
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
    id: 'vid-polvo-lagareiro',
    title: 'Pota & Polvo à Lagareiro',
    duration: '3:51',
    views: '889 views',
    reactions: '23 reações',
    description:
      'O vídeo mais adorado pela comunidade: polvo macio, azeite aromático, cebola assada e pimentão-doce no ponto.',
    image: 'images/benelga/polvo-editorial.webp',
    url: 'https://www.facebook.com/receitasdabenelga/videos',
    platform: 'Vídeo Completo',
  },
  {
    id: 'vid-tabua-petiscos',
    title: 'Tábua de Petiscos Frios, Secos e Frutas',
    duration: '3:41',
    views: '835 views',
    reactions: '12 reações',
    description:
      'Montagem passo a passo da tábua favorita lá de casa com queijos, uvas em casca de coco, azeitonas e molho rosado.',
    image: 'images/benelga/tabua-petiscos-editorial.webp',
    url: 'https://www.facebook.com/reel/1273477927506602/',
    platform: 'Vídeo Completo',
  },
  {
    id: 'vid-caldo-feijao',
    title: 'Caldo & Feijoada Caseira da Benelga',
    duration: '3:31',
    views: '738 views',
    reactions: '17 reações',
    description:
      'Comida quente de tacho que conforta a alma e junta a família inteira à mesa ao fim de semana.',
    image: 'images/benelga/porco-feijao-editorial.webp',
    url: 'https://www.facebook.com/receitasdabenelga/videos',
    platform: 'Vídeo Completo',
  },
];

export const PHOTO_ARCHIVE: GalleryPhoto[] = [
  // Row 1 (7 + 5) — Flagship Editorial Landscapes
  {
    id: 'ph-rabanadas',
    title: 'Rabanadas Recheadas com Leite Condensado Cozido',
    date: '23 de dezembro',
    category: 'Doces',
    image: 'images/benelga/rabanadas-editorial.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/receitasdabenelga/posts/pfbid02HUPkQCwYugbY6q6JSPuzn1cPH7usFWwzFxjsDie3ytgL16iTuueYHQKd9Awdsozml',
    note: 'A doçura quente da canela e do leite condensado cozido em pleno Natal.',
  },
  {
    id: 'ph-dourada',
    title: 'Dourada Frita com Banana e Puré de Abacate',
    date: '17 de setembro',
    category: 'Angola',
    image: 'images/benelga/dourada-banana-editorial.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/receitasdabenelga/posts/pfbid0Dh6jmEhALX5mA87YWsRH7BrsSTiU9A8dGM4YzHw2ozqnesnSTdore6pAQ7q2TFP7l',
    note: 'Servida na porcelana azul-turquesa com taça de barro para o puré.',
  },
  // Row 2 (4 + 4 + 4) — Icons of the Table
  {
    id: 'ph-tabua',
    title: 'Tábua de Petiscos com Coco Fresco',
    date: '24 de novembro de 2024',
    category: 'Petiscos',
    image: 'images/benelga/tabua-petiscos-editorial.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1092874275547565&set=pb.100044750090954.-2207520000&type=3',
    note: 'Uvas dentro da casca do coco, rosa de fiambre, queijos e azeitonas.',
  },
  {
    id: 'ph-francesinha',
    title: 'Francesinha Caseira com Ovo Estrelado',
    date: '1 de agosto',
    category: 'Carnes',
    image: 'images/benelga/francesinha-editorial.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1567961314705523&set=pb.100044750090954.-2207520000&type=3',
    note: 'Queijo totalmente derretido e molho laranja aveludado.',
  },
  {
    id: 'ph-gambas',
    title: 'Gambas com Limão e Hortelã Fresca',
    date: '26 de junho',
    category: 'Peixe & Polvo',
    image: 'images/benelga/gambas-editorial.webp',
    aspect: 'landscape',
    fbUrl: 'https://www.facebook.com/reel/990930220399844/',
    note: 'Servidas na taça de cerâmica azul-turquesa com gomos de limão e hortelã.',
  },
  // Row 3 (5 + 7) — Comfort Classics
  {
    id: 'ph-polvo',
    title: 'Polvo à Galega com Cebolinhas',
    date: '5 de agosto de 2025',
    category: 'Peixe & Polvo',
    image: 'images/benelga/polvo-editorial.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1276374827197508&set=pb.100044750090954.-2207520000&type=3',
    note: 'Cor intensa de pimentão-doce e azeite brilhante sobre o polvo macio.',
  },
  {
    id: 'ph-asas',
    title: 'Asas Crocantes com Molho de Picles',
    date: '18 de novembro',
    category: 'Carnes',
    image: 'images/benelga/asas-frango-editorial.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/receitasdabenelga/posts/pfbid0NsiZheY1zgWW7qhqYMRKnB2w3HMyExWuLvDjmqoVJZ2uPmErt47smvkdwiwZevHEl',
    note: 'Fritura sequinha e crocante por fora graças à farinha e Maizena.',
  },
  // Row 4 (3 + 3 + 3 + 3) — 4 Native Vertical 3:4 Portraits
  {
    id: 'ph-camembert',
    title: 'Tostas de Camembert & Compota',
    date: '23 de junho',
    category: 'Petiscos',
    image: 'images/benelga/camembert-reel-editorial.webp',
    aspect: 'portrait',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1535580691276919&set=pb.100044750090954.-2207520000&type=3',
    note: 'Entrada brilhante em contraste de doce e salgado sobre ardósia.',
  },
  {
    id: 'ph-peixe-funge',
    title: 'Peixe Grelhado com Funge',
    date: '20 de novembro de 2024',
    category: 'Angola',
    image: 'images/benelga/peixe-funge-reel-editorial.webp',
    aspect: 'portrait',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1090181622483497&set=pb.100044750090954.-2207520000&type=3',
    note: 'Uma das fotos mais amadas pela comunidade (29 reações).',
  },
  {
    id: 'ph-picapau',
    title: 'Pica-Pau de Vitela & Pão Torrado',
    date: 'Reel de Destaque',
    category: 'Carnes',
    image: 'images/benelga/picapau-reel-editorial.webp',
    aspect: 'portrait',
    fbUrl: 'https://www.facebook.com/reel/1467292040961576/',
    note: 'Vitela macia em molho rico para aproveitar com pãozinho artesanal.',
  },
  {
    id: 'ph-smoothie',
    title: 'Smoothie de Frutas & Manga',
    date: 'Reel de Destaque',
    category: 'Doces',
    image: 'images/benelga/smoothie-reel-editorial.webp',
    aspect: 'portrait',
    fbUrl: 'https://www.facebook.com/reel/1324952629344148/',
    note: 'Cor vibrante, frescura natural e doçura no ponto certo.',
  },
  // Row 5 (4 + 4 + 4) — Fresh & Roasted Trio
  {
    id: 'ph-salada-pato',
    title: 'Salada de Pato com Balsâmico',
    date: '17 de junho',
    category: 'Entradas',
    image: 'images/benelga/salada-pato-editorial.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1530545771780411&set=pb.100044750090954.-2207520000&type=3',
    note: 'Fatias rosadas de pato com tomate-cereja, milho tostado e cebola roxa.',
  },
  {
    id: 'ph-entrecosto',
    title: 'Entrecosto Dourado com Molho Rústico',
    date: '22 de novembro de 2024',
    category: 'Carnes',
    image: 'images/benelga/entrecosto-editorial.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1091735205661472&set=pb.100044750090954.-2207520000&type=3',
    note: 'Servido com tomate em flor e molho aromático caseiro.',
  },
  {
    id: 'ph-salmao',
    title: 'Espetadas de Salmão com Puré Rústico',
    date: '3 de maio de 2025',
    category: 'Peixe & Polvo',
    image: 'images/benelga/salmao-espetadas-editorial.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1206529014182090&set=pb.100044750090954.-2207520000&type=3',
    note: 'Grelhados com salsa verde e regados com azeite aromático.',
  },
  // Row 6 (6 + 6) — Coastal Finale
  {
    id: 'ph-cavala',
    title: 'Filetes de Cavala em Escabeche de Alho',
    date: '15 de agosto',
    category: 'Peixe & Polvo',
    image: 'images/benelga/cavala-escabeche-editorial.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1579879136847074&set=pb.100044750090954.-2207520000&type=3',
    note: 'Azeite perfumado com alho, salsa fresca e pequenas malaguetas.',
  },
  {
    id: 'ph-berbigao',
    title: 'Berbigão em Molho de Tomate Caseiro',
    date: '17 de abril de 2025',
    category: 'Peixe & Polvo',
    image: 'images/benelga/berbigao-tomate-editorial.webp',
    aspect: 'landscape',
    fbUrl:
      'https://www.facebook.com/photo.php?fbid=1194588272042831&set=pb.100044750090954.-2207520000&type=3',
    note: 'Molho vibrante de tomate e salsa fresca perfumado com mar.',
  },
];
