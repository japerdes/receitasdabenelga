export type SiteTemplateId = '01' | '02' | '03' | '04' | '05' | '06';

export interface SiteTemplate {
  id: SiteTemplateId;
  code: string;
  name: string;
  shortName: string;
  tag: string;
  description: string;
  themeColor: string;
  isDark?: boolean;
  swatches: [string, string, string, string, string];
}

export const DEFAULT_TEMPLATE_ID: SiteTemplateId = '01';
export const TEMPLATE_STORAGE_KEY = 'benelga_site_template_v1';

export const SITE_TEMPLATES: SiteTemplate[] = [
  {
    id: '01',
    code: 'TEMPLATE 01',
    name: 'Atelier Rosa & Porcelana',
    shortName: 'Rosa',
    tag: 'Clássico Ourém',
    description:
      'Porcelana quente, rosa framboesa artesanal, açafrão e azulejo — a assinatura acolhedora original da casa.',
    themeColor: '#fbf6ef',
    swatches: ['#FBF6EF', '#FFFDF9', '#C83E6B', '#215558', '#1E1513'],
  },
  {
    id: '02',
    code: 'TEMPLATE 02',
    name: 'Terracota de Luanda & Dendê',
    shortName: 'Terracota',
    tag: 'Raízes de Angola',
    description:
      'Calor solar angolano em tons de barro artesanal, óleo de palma dourado, areia quente e cacau torrado.',
    themeColor: '#faf1e4',
    swatches: ['#FAF1E4', '#FFFDF7', '#C4451C', '#D68B19', '#23140D'],
  },
  {
    id: '03',
    code: 'TEMPLATE 03',
    name: 'Azulejo Atlântico & Sal Marinho',
    shortName: 'Azulejo',
    tag: 'Costa Portuguesa',
    description:
      'Frescura costeira inspirada na cerâmica portuguesa e nos pratos de mar — branco cal, azul-petróleo e coral cobre.',
    themeColor: '#f2f7f8',
    swatches: ['#F2F7F8', '#FFFFFF', '#125B6E', '#C85A3B', '#0F2127'],
  },
  {
    id: '04',
    code: 'TEMPLATE 04',
    name: 'Oliveira, Louro & Linho Cru',
    shortName: 'Oliveira',
    tag: 'Horta Botânica',
    description:
      'Estética editorial orgânica de revista gastronómica em linho cru, folha de louro fresca, azeite dourado e figo.',
    themeColor: '#f2f4ec',
    swatches: ['#F2F4EC', '#FCFDF9', '#33613E', '#B67E26', '#162118'],
  },
  {
    id: '05',
    code: 'TEMPLATE 05',
    name: 'Açafrão, Canela & Baunilha',
    shortName: 'Açafrão',
    tag: 'Mesa de Domingo',
    description:
      'Luz dourada de pastelaria tradicional portuguesa com creme baunilha, canela tostada, mel e vinho do Porto.',
    themeColor: '#fcf5e3',
    swatches: ['#FCF5E3', '#FFFEFA', '#B05A11', '#8C2D50', '#23190E'],
  },
  {
    id: '06',
    code: 'TEMPLATE 06',
    name: 'Cacau Noturno & Cobre',
    shortName: 'Cacau',
    tag: 'Gourmet Escuro',
    description:
      'Edição noturna de alta gastronomia em expresso aveludado, tipografia marfim e reflexos cobre e ouro velho.',
    themeColor: '#130f0d',
    isDark: true,
    swatches: ['#130F0D', '#1D1714', '#E07A48', '#E5B254', '#F6EEE5'],
  },
];

export function normalizeTemplateId(raw: string | null | undefined): SiteTemplateId | null {
  if (!raw) return null;
  const cleaned = raw.trim();
  const padded = cleaned.length === 1 ? `0${cleaned}` : cleaned;
  const found = SITE_TEMPLATES.find((t) => t.id === padded);
  return found ? found.id : null;
}
