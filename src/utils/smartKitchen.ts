import { Recipe } from '../data/benelgaData';

export const KITCHEN_PROGRESS_KEY = 'benelga_kitchen_progress_v1';

export interface RecipeProgressState {
  checkedMap: Record<string, boolean>;
  doneSteps: Record<string, boolean>;
  customServings?: number;
}

export interface SmartQuantity {
  qtyText: string;
  unitText: string;
}

export interface SmartTimerSuggestion {
  seconds: number;
  label: string;
  isSuggested: boolean;
}

export interface ChefInsights {
  scaleNote: string | null;
  techniqueTip: string;
  pairing: string;
  substitutions: Array<{ from: string; to: string }>;
}

const FRACTION_TABLE: Array<[number, string]> = [
  [0, ''],
  [0.25, '¼'],
  [0.333, '⅓'],
  [0.5, '½'],
  [0.667, '⅔'],
  [0.75, '¾'],
  [1, '1'],
];

function formatFraction(val: number): string {
  const whole = Math.floor(val + 0.04);
  const frac = val - whole;
  if (frac < 0.12) return String(Math.max(whole, val > 0 ? 0.25 : 0)).replace('0.25', '¼');

  let bestFrac = '';
  let bestDist = Infinity;
  for (const [f, sym] of FRACTION_TABLE) {
    const dist = Math.abs(frac - f);
    if (dist < bestDist) {
      bestDist = dist;
      bestFrac = sym;
    }
  }

  if (bestFrac === '1') return String(whole + 1);
  if (whole === 0) return bestFrac || val.toFixed(1).replace('.', ',');
  return bestFrac ? `${whole} ${bestFrac}` : String(whole);
}

export function formatSmartQuantity(
  amount: number,
  unit: string | undefined,
  scale: number
): SmartQuantity {
  let val = amount * scale;
  let u = unit ?? '';

  // Auto-upgrade/downgrade metric mass & volume
  if (u === 'g' && val >= 1000) {
    val = val / 1000;
    u = 'kg';
  } else if (u === 'kg' && val > 0 && val < 1) {
    val = Math.round(val * 1000);
    u = 'g';
  } else if (u === 'ml' && val >= 1000) {
    val = val / 1000;
    u = 'L';
  }

  if (u === 'g' || u === 'ml') {
    const rounded = val >= 10 ? Math.round(val) : Math.round(val * 10) / 10;
    return {
      qtyText: String(rounded).replace('.', ','),
      unitText: u,
    };
  }

  if (u === 'kg' || u === 'L') {
    const rounded = Math.round(val * 100) / 100;
    return {
      qtyText: String(rounded).replace('.', ','),
      unitText: u,
    };
  }

  // Countable units with culinary fractions
  return {
    qtyText: formatFraction(val),
    unitText: u,
  };
}

export function parsePrepMinutes(prepTime: string): number {
  const match = prepTime.match(/(\d+)/);
  return match ? Number(match[1]) : 30;
}

export function extractStepSmartTimer(stepText: string): SmartTimerSuggestion | null {
  const explicit = stepText.match(
    /(\d+)\s*(?:a\s*(\d+)\s*)?(minutos?|min|horas?|h\b|segundos?|seg)/i
  );
  if (explicit) {
    const first = Number(explicit[1]);
    const second = explicit[2] ? Number(explicit[2]) : first;
    const target = Math.max(first, second);
    const unitRaw = explicit[3].toLowerCase();
    if (unitRaw.startsWith('h')) {
      return {
        seconds: target * 3600,
        label: `${target} h`,
        isSuggested: false,
      };
    }
    if (unitRaw.startsWith('seg')) {
      return {
        seconds: target,
        label: `${target} seg`,
        isSuggested: false,
      };
    }
    return {
      seconds: target * 60,
      label: `${target} min`,
      isSuggested: false,
    };
  }

  if (/\bfrit(a|e|ar)\b/i.test(stepText)) {
    return { seconds: 240, label: '4 min · fritura', isSuggested: true };
  }
  if (/\bforno\b/i.test(stepText)) {
    return { seconds: 720, label: '12 min · forno', isSuggested: true };
  }
  if (/\b(grelh(a|e|ar)|sel(a|e|ar))\b/i.test(stepText)) {
    return { seconds: 300, label: '5 min · grelha', isSuggested: true };
  }
  if (/\b(estuf(a|e|ar)|apur(a|e|ar)|coz(a|e|er))\b/i.test(stepText)) {
    return { seconds: 600, label: '10 min · lume', isSuggested: true };
  }
  if (/\brepousar\b/i.test(stepText)) {
    return { seconds: 600, label: '10 min · marinada', isSuggested: true };
  }

  return null;
}

function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const STOPWORDS = new Set([
  'para',
  'com',
  'sem',
  'aproximadamente',
  'espessura',
  'suficiente',
  'gosto',
  'pouco',
  'cortadas',
  'cortado',
  'picados',
  'picado',
  'picada',
  'esmagados',
  'esmagado',
  'frescas',
  'frescos',
  'fresca',
  'fresco',
  'virgem',
  'extra',
  'recipiente',
  'mistura',
  'sobre',
  'mais',
  'bem',
  'tipo',
  'grande',
  'grandes',
  'pequena',
  'pequenas',
  'media',
  'medio',
  'maduros',
  'madura',
  'cozido',
  'cozida',
  'recheio',
  'envolver',
  'decorar',
  'servir',
  'acompanhar',
  'necessario',
  'previamente',
  'ou',
  'ate',
  'se',
  'em',
  'de',
  'do',
  'da',
  'dos',
  'das',
]);

const SHORT_FOOD_WORDS = new Set(['ovo', 'ovos', 'sal', 'mel', 'pao', 'alho', 'uva', 'uvas']);

function shortenIngredientName(raw: string): string {
  const cleaned = raw
    .replace(/\bq\.b\.?/gi, '')
    .replace(/\(.*?\)/g, '')
    .split(',')[0]
    .replace(/\bpara\b.*/i, '')
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  return words.slice(0, 3).join(' ');
}

export function matchStepIngredients(
  stepText: string,
  recipe: Recipe,
  scale: number
): Array<{ key: string; text: string }> {
  const normStep = normalizeText(stepText);
  const stepTokens = new Set(normStep.match(/[a-z]{3,}/g) || []);
  const results: Array<{ key: string; text: string }> = [];
  const seen = new Set<string>();

  recipe.ingredientGroups.forEach((group, gIdx) => {
    group.items.forEach((ing, iIdx) => {
      if (results.length >= 4) return;
      const normIng = normalizeText(ing.item);
      const tokens = (normIng.match(/[a-z]{3,}/g) || []).filter(
        (t) => (t.length >= 4 && !STOPWORDS.has(t)) || SHORT_FOOD_WORDS.has(t)
      );

      let matched = false;
      for (const tok of tokens) {
        if (stepTokens.has(tok)) {
          matched = true;
          break;
        }
        // Simple singular/plural prefix match for 5+ char culinary roots
        if (tok.length >= 5) {
          const root = tok.slice(0, tok.length - 1);
          for (const st of stepTokens) {
            if (st.length >= 5 && (st.startsWith(root) || tok.startsWith(st.slice(0, st.length - 1)))) {
              matched = true;
              break;
            }
          }
          if (matched) break;
        }
      }

      if (!matched) return;
      const key = `${gIdx}-${iIdx}`;
      if (seen.has(key)) return;
      seen.add(key);

      const shortName = shortenIngredientName(ing.item);
      if (ing.amount !== undefined) {
        const { qtyText, unitText } = formatSmartQuantity(ing.amount, ing.unit, scale);
        const unitLabel = unitText ? ` ${unitText}` : '';
        results.push({ key, text: `${qtyText}${unitLabel} ${shortName}`.trim() });
      } else {
        results.push({ key, text: shortName });
      }
    });
  });

  return results;
}

export function getSmartChefInsights(recipe: Recipe, scale: number): ChefInsights {
  let scaleNote: string | null = null;
  if (scale >= 1.75) {
    scaleNote =
      'A dobrar a receita: frite ou cozinhe em pequenas levas para não baixar a temperatura do tacho nem perder crocância.';
  } else if (scale <= 0.6) {
    scaleNote =
      'Meia dose: reduza ligeiramente o tempo no lume/forno e vigie o ponto nos últimos minutos para não secar.';
  } else if (scale > 1.05) {
    scaleNote =
      'Dose ampliada: use uma frigideira ou travessa mais larga para distribuir os temperos por igual.';
  }

  const byCategory: Record<
    Recipe['category'],
    Omit<ChefInsights, 'scaleNote'>
  > = {
    doces: {
      techniqueTip:
        'Use ingredientes à temperatura ambiente e passe as peças mornas pelo açúcar aromático para selar a textura.',
      pairing:
        'Brilha à mesa com café expresso bem quente, chá preto com casca de limão ou leite-creme leve.',
      substitutions: [
        { from: 'Leite condensado cozido', to: 'Doce de leite artesanal ou creme de avelã' },
        { from: 'Leite de vaca', to: 'Bebida de amêndoa ou aveia sem açúcar' },
        { from: 'Pão de forma espesso', to: 'Brioche fatiado do dia anterior' },
      ],
    },
    angola: {
      techniqueTip:
        'Seque bem o peixe antes de fritar ou grelhar — garante pele crocante e mantém os aromas do alho e do louro.',
      pairing:
        'Acompanhe com sumo fresco de maracujá, ginguba torrada ou salada cítrica de cebola roxa e coentros.',
      substitutions: [
        { from: 'Dourada fresca', to: 'Robalo, corvina ou carapau grande' },
        { from: 'Banana pão/madura', to: 'Batata-doce fatiada e assada no forno' },
        { from: 'Óleo de palma', to: 'Azeite virgem extra com pimentão-doce' },
      ],
    },
    peixe: {
      techniqueTip:
        'Não cozinhe o marisco nem os filetes em demasia — o calor residual termina o ponto mantendo a suculência.',
      pairing:
        'Combina maravilhosamente com pão alentejano torrado para o molho e vinho branco verde ou alvarinho fresco.',
      substitutions: [
        { from: 'Polvo fresco', to: 'Pota cozida tenra em lume brando' },
        { from: 'Vinho branco', to: 'Caldo aromático de legumes com gotas de limão' },
        { from: 'Salsa fresca', to: 'Coentros frescos picados na hora' },
      ],
    },
    carnes: {
      techniqueTip:
        'Deixe a carne repousar 5 minutos fora do lume antes de servir — os sucos redistribuem-se e ficam mais macios.',
      pairing:
        'Ideal com batata rústica crocante, arroz branco solto ou salada verde avinagrada para equilibrar a riqueza.',
      substitutions: [
        { from: 'Amido de milho (Maizena)', to: 'Fécula de batata para igual crocância' },
        { from: 'Carne de vitela', to: 'Lombo de porco ou peito de frango em cubos' },
        { from: 'Molho picante forte', to: 'Pimentão-doce fumado com pimenta-preta' },
      ],
    },
    petiscos: {
      techniqueTip:
        'Sirva contrastes de temperatura na mesma mesa: molhos e frutas bem frescos ao lado de tostas e queijos mornos.',
      pairing:
        'Perfeito para abrir encontros ao fim da tarde com limonada de hortelã, espumante bruto ou chá gelado.',
      substitutions: [
        { from: 'Queijo camembert', to: 'Brie cremoso ou queijo de ovelha amanteigado' },
        { from: 'Compota de pimentos', to: 'Geleia de figo, frutos vermelhos ou mel com nozes' },
        { from: 'Maionese tradicional', to: 'Iogurte grego natural com fio de azeite e limão' },
      ],
    },
  };

  return {
    scaleNote,
    ...byCategory[recipe.category],
  };
}

export function getRelatedRecipes(
  recipe: Recipe,
  allRecipes: Recipe[],
  limit = 3
): Recipe[] {
  const candidates = allRecipes.filter((r) => r.id !== recipe.id);
  const scored = candidates.map((r) => {
    let score = 0;
    if (r.category === recipe.category) score += 4;
    const rSec = r.secondaryCategories || [];
    const curSec = recipe.secondaryCategories || [];
    if (rSec.includes(recipe.category)) score += 3;
    if (curSec.includes(r.category)) score += 3;
    if (r.format === 'escrita') score += 1;
    return { r, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((item) => item.r);
}

export function buildShoppingListText(
  recipe: Recipe,
  scale: number,
  customServings: number,
  checkedMap: Record<string, boolean>,
  onlyMissing: boolean
): string {
  const lines: string[] = [
    `Lista de Compras — ${recipe.title}`,
    `Rendimento ajustado: ${customServings} ${recipe.servingsLabel} (${String(
      Math.round(scale * 100) / 100
    ).replace('.', ',')}×)`,
    '',
  ];

  let added = 0;
  recipe.ingredientGroups.forEach((group, gIdx) => {
    const groupLines: string[] = [];
    group.items.forEach((ing, iIdx) => {
      const key = `${gIdx}-${iIdx}`;
      const isChecked = !!checkedMap[key];
      if (onlyMissing && isChecked) return;
      const box = isChecked ? '[x]' : '[ ]';
      if (ing.amount !== undefined) {
        const { qtyText, unitText } = formatSmartQuantity(ing.amount, ing.unit, scale);
        groupLines.push(`${box} ${qtyText}${unitText ? ` ${unitText}` : ''} ${ing.item}`);
      } else {
        groupLines.push(`${box} ${ing.item}`);
      }
      added += 1;
    });

    if (groupLines.length > 0) {
      lines.push(`• ${group.title}`);
      lines.push(...groupLines);
      lines.push('');
    }
  });

  if (added === 0) {
    lines.push('Todos os ingredientes já estão separados! Bom apetite.');
  }

  lines.push(`Receita original: ${recipe.facebookUrl}`);
  return lines.join('\n');
}

export function playTimerChime(): void {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [659.25, 880]; // E5 -> A5 gentle kitchen chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.22);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + idx * 0.22 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.22 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.22);
      osc.stop(ctx.currentTime + idx * 0.22 + 0.6);
    });
  } catch {
    // ignore Web Audio restrictions
  }
}

export function loadAllProgress(): Record<string, RecipeProgressState> {
  try {
    const raw = localStorage.getItem(KITCHEN_PROGRESS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, RecipeProgressState>;
  } catch {
    return {};
  }
}

export function loadRecipeProgress(recipeId: string): RecipeProgressState {
  const all = loadAllProgress();
  return (
    all[recipeId] ?? {
      checkedMap: {},
      doneSteps: {},
    }
  );
}

export function saveRecipeProgress(recipeId: string, state: RecipeProgressState): void {
  try {
    const all = loadAllProgress();
    const hasData =
      Object.values(state.checkedMap).some(Boolean) ||
      Object.values(state.doneSteps).some(Boolean) ||
      state.customServings !== undefined;

    if (hasData) {
      all[recipeId] = state;
    } else {
      delete all[recipeId];
    }
    localStorage.setItem(KITCHEN_PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // ignore quota errors
  }
}

export function getRecipeCompletionInfo(recipe: Recipe, state?: RecipeProgressState) {
  const totalIngredients = recipe.ingredientGroups.reduce((acc, g) => acc + g.items.length, 0);
  const totalSteps = recipe.stepGroups.reduce((acc, g) => acc + g.steps.length, 0);
  const checkedCount = state
    ? Object.values(state.checkedMap).filter(Boolean).length
    : 0;
  const doneStepsCount = state
    ? Object.values(state.doneSteps).filter(Boolean).length
    : 0;
  const totalUnits = totalIngredients + totalSteps;
  const pct = totalUnits > 0 ? Math.round(((checkedCount + doneStepsCount) / totalUnits) * 100) : 0;

  return {
    pct: Math.min(100, Math.max(0, pct)),
    checkedCount,
    totalIngredients,
    doneStepsCount,
    totalSteps,
  };
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
