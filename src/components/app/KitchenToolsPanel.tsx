import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Check,
  Copy,
  Flame,
  MessageCircle,
  Pause,
  Play,
  Plus,
  Scale,
  ShoppingBasket,
  Timer,
  Trash2,
} from 'lucide-react';
import { Recipe } from '../../data/benelgaData';
import { trackRecipeShare } from '../../utils/analyticsEngine';
import {
  formatCountdown,
  formatSmartQuantity,
} from '../../utils/smartKitchen';

export interface ActiveLabTimer {
  id: string;
  label: string;
  totalSec: number;
  remainingSec: number;
  running: boolean;
}

interface KitchenToolsPanelProps {
  recipes: Recipe[];
  timers: ActiveLabTimer[];
  onAddTimer: (label: string, seconds: number) => void;
  onToggleTimer: (id: string) => void;
  onAdjustTimer: (id: string, deltaSec: number) => void;
  onRemoveTimer: (id: string) => void;
}

interface DensitySpec {
  id: string;
  label: string;
  gramsPerMl: number;
}

const INGREDIENTS_DENSITY: DensitySpec[] = [
  { id: 'agua', label: 'Água / Caldo', gramsPerMl: 1.0 },
  { id: 'leite', label: 'Leite', gramsPerMl: 1.03 },
  { id: 'farinha', label: 'Farinha de trigo', gramsPerMl: 0.53 },
  { id: 'acucar', label: 'Açúcar', gramsPerMl: 0.85 },
  { id: 'amido', label: 'Amido de milho (Maizena)', gramsPerMl: 0.54 },
  { id: 'azeite', label: 'Azeite / Óleo', gramsPerMl: 0.91 },
  { id: 'manteiga', label: 'Manteiga derretida', gramsPerMl: 0.96 },
  { id: 'arroz', label: 'Arroz cru', gramsPerMl: 0.84 },
];

type ConvUnit = 'g' | 'kg' | 'ml' | 'l' | 'chavena' | 'sopa' | 'cha';

const UNIT_META: Record<ConvUnit, { label: string; kind: 'mass' | 'vol'; factor: number }> = {
  g: { label: 'Gramas (g)', kind: 'mass', factor: 1 },
  kg: { label: 'Quilos (kg)', kind: 'mass', factor: 1000 },
  ml: { label: 'Mililitros (ml)', kind: 'vol', factor: 1 },
  l: { label: 'Litros (L)', kind: 'vol', factor: 1000 },
  chavena: { label: 'Chávenas (240 ml)', kind: 'vol', factor: 240 },
  sopa: { label: 'Colheres de sopa (15 ml)', kind: 'vol', factor: 15 },
  cha: { label: 'Colheres de chá (5 ml)', kind: 'vol', factor: 5 },
};

const TIMER_PRESETS = [3, 5, 10, 15, 20, 30];

interface ShoppingItem {
  id: string;
  text: string;
  checked: boolean;
}

const SHOP_KEY = 'benelga_app_shopping_v1';

export const KitchenToolsPanel: React.FC<KitchenToolsPanelProps> = ({
  recipes,
  timers,
  onAddTimer,
  onToggleTimer,
  onAdjustTimer,
  onRemoveTimer,
}) => {
  // Multi-timer form
  const [timerName, setTimerName] = useState('Lume / Forno');
  const [timerMins, setTimerMins] = useState('10');

  // Converter state
  const [amountRaw, setAmountRaw] = useState('1');
  const [ingredientId, setIngredientId] = useState('farinha');
  const [fromUnit, setFromUnit] = useState<ConvUnit>('chavena');
  const [toUnit, setToUnit] = useState<ConvUnit>('g');

  // Oven converter state
  const [ovenC, setOvenC] = useState(180);

  // Recipe scaler state
  const writtenRecipes = useMemo(
    () => recipes.filter((r) => r.ingredientGroups.length > 0),
    [recipes]
  );
  const [calcRecipeId, setCalcRecipeId] = useState<string>(writtenRecipes[0]?.id ?? '');
  const selectedRecipe = useMemo(
    () => writtenRecipes.find((r) => r.id === calcRecipeId) ?? writtenRecipes[0],
    [writtenRecipes, calcRecipeId]
  );
  const [calcMultiplier, setCalcMultiplier] = useState(1);

  // Shopping list state
  const [shopItems, setShopItems] = useState<ShoppingItem[]>(() => {
    try {
      const raw = localStorage.getItem(SHOP_KEY);
      return raw ? (JSON.parse(raw) as ShoppingItem[]) : [];
    } catch {
      return [];
    }
  });
  const [newShopText, setNewShopText] = useState('');
  const [copied, setCopied] = useState(false);

  const persistShop = (next: ShoppingItem[]) => {
    setShopItems(next);
    try {
      localStorage.setItem(SHOP_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  // Compute converted value
  const convertedText = useMemo(() => {
    const val = Number(amountRaw.replace(',', '.'));
    if (!Number.isFinite(val) || val < 0) return '—';
    const density =
      INGREDIENTS_DENSITY.find((i) => i.id === ingredientId)?.gramsPerMl ?? 1;
    const f = UNIT_META[fromUnit];
    const t = UNIT_META[toUnit];

    const ml = f.kind === 'vol' ? val * f.factor : (val * f.factor) / density;
    const out = t.kind === 'vol' ? ml / t.factor : (ml * density) / t.factor;
    return out >= 100
      ? Math.round(out).toString()
      : (Math.round(out * 100) / 100).toString().replace('.', ',');
  }, [amountRaw, ingredientId, fromUnit, toUnit]);

  const ovenF = Math.round((ovenC * 9) / 5 + 32);
  const ovenLabel =
    ovenC < 150
      ? 'Forno muito brando'
      : ovenC < 175
        ? 'Forno brando'
        : ovenC < 195
          ? 'Forno médio'
          : ovenC < 220
            ? 'Forno médio-quente'
            : 'Forno bem quente';

  const handleAddRecipeToShop = () => {
    if (!selectedRecipe) return;
    const additions: ShoppingItem[] = [];
    selectedRecipe.ingredientGroups.forEach((g) => {
      g.items.forEach((ing) => {
        const label =
          ing.amount !== undefined
            ? (() => {
                const q = formatSmartQuantity(ing.amount, ing.unit, calcMultiplier);
                return `${q.qtyText}${q.unitText ? ` ${q.unitText}` : ''} ${ing.item}`;
              })()
            : ing.item;
        additions.push({
          id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          text: label,
          checked: false,
        });
      });
    });
    persistShop([...additions, ...shopItems]);
  };

  const shoppingShareText = shopItems
    .map((it) => `${it.checked ? '[x]' : '[ ]'} ${it.text}`)
    .join('\n');

  const handleCopyShop = async () => {
    if (!shoppingShareText) return;
    try {
      await navigator.clipboard?.writeText(shoppingShareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="kapp-tools-grid">
      {/* 1. Multi-Timers */}
      <section className="kapp-tool-card is-coral">
        <div className="kapp-tool-head">
          <div>
            <h3>Temporizadores de Cozinha</h3>
            <small style={{ color: 'var(--kapp-ink-muted)', fontSize: '0.8rem' }}>
              Vários cronómetros em simultâneo com aviso sonoro
            </small>
          </div>
          <span className="kapp-tool-icon is-coral">
            <Timer size={20} />
          </span>
        </div>

        <div className="kapp-chip-row" style={{ marginTop: 0 }}>
          {TIMER_PRESETS.map((m) => (
            <button
              key={m}
              type="button"
              className="kapp-chip"
              onClick={() => onAddTimer(`Timer ${m} min`, m * 60)}
            >
              +{m}m
            </button>
          ))}
        </div>

        <div className="kapp-conv-row">
          <div className="kapp-field">
            <label htmlFor="kt-tname">Nome</label>
            <input
              id="kt-tname"
              value={timerName}
              onChange={(e) => setTimerName(e.target.value)}
              placeholder="Ex: Rabanadas"
            />
          </div>
          <div className="kapp-field">
            <label htmlFor="kt-tmin">Minutos</label>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <input
                id="kt-tmin"
                type="number"
                min={1}
                max={240}
                value={timerMins}
                onChange={(e) => setTimerMins(e.target.value)}
                style={{ width: '100%' }}
              />
              <button
                type="button"
                className="kapp-btn-coral"
                style={{ padding: '0.55rem 0.9rem' }}
                onClick={() => {
                  const mins = Math.max(1, Math.min(240, Number(timerMins) || 5));
                  onAddTimer(timerName.trim() || `Timer ${mins}m`, mins * 60);
                }}
                aria-label="Criar temporizador"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        </div>

        {timers.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--kapp-ink-muted)' }}>
            Toque num atalho acima (ex: +10m) para iniciar o seu primeiro temporizador.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {timers.map((t) => {
              const pct =
                t.totalSec > 0
                  ? Math.round(((t.totalSec - t.remainingSec) / t.totalSec) * 100)
                  : 0;
              return (
                <div
                  key={t.id}
                  className={`kapp-timer-item ${t.remainingSec === 0 ? 'is-done' : ''}`}
                >
                  <div className="kapp-timer-top">
                    <div>
                      <strong style={{ fontSize: '0.84rem', display: 'block' }}>
                        {t.remainingSec === 0 ? `${t.label} — Pronto!` : t.label}
                      </strong>
                      <span className="kapp-timer-digits">
                        {formatCountdown(t.remainingSec)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.32rem' }}>
                      <button
                        type="button"
                        className="kapp-chip"
                        style={{ padding: '0.3rem 0.55rem' }}
                        onClick={() => onAdjustTimer(t.id, 60)}
                      >
                        +1m
                      </button>
                      <button
                        type="button"
                        className="kapp-circle-btn"
                        style={{ width: 34, height: 34 }}
                        onClick={() => onToggleTimer(t.id)}
                        aria-label={t.running ? 'Pausar' : 'Retomar'}
                      >
                        {t.running ? <Pause size={14} /> : <Play size={14} />}
                      </button>
                      <button
                        type="button"
                        className="kapp-circle-btn"
                        style={{ width: 34, height: 34 }}
                        onClick={() => onRemoveTimer(t.id)}
                        aria-label="Apagar temporizador"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="kapp-coral-progress" style={{ margin: 0, height: 4 }}>
                    <div
                      className="kapp-coral-progress-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Culinary Unit & Oven Converter */}
      <section className="kapp-tool-card is-mint">
        <div className="kapp-tool-head">
          <div>
            <h3>Conversor de Medidas &amp; Forno</h3>
            <small style={{ color: 'var(--kapp-ink-muted)', fontSize: '0.8rem' }}>
              Gramas, chávenas, colheres e temperatura °C / °F
            </small>
          </div>
          <span className="kapp-tool-icon">
            <Scale size={20} />
          </span>
        </div>

        <div className="kapp-conv-row">
          <div className="kapp-field">
            <label htmlFor="kt-amt">Quantidade</label>
            <input
              id="kt-amt"
              type="text"
              inputMode="decimal"
              value={amountRaw}
              onChange={(e) => setAmountRaw(e.target.value)}
            />
          </div>
          <div className="kapp-field">
            <label htmlFor="kt-ing">Ingrediente</label>
            <select
              id="kt-ing"
              value={ingredientId}
              onChange={(e) => setIngredientId(e.target.value)}
            >
              {INGREDIENTS_DENSITY.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="kapp-conv-row">
          <div className="kapp-field">
            <label htmlFor="kt-from">De</label>
            <select
              id="kt-from"
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value as ConvUnit)}
            >
              {(Object.keys(UNIT_META) as ConvUnit[]).map((k) => (
                <option key={k} value={k}>
                  {UNIT_META[k].label}
                </option>
              ))}
            </select>
          </div>
          <div className="kapp-field">
            <label htmlFor="kt-to">Para</label>
            <select
              id="kt-to"
              value={toUnit}
              onChange={(e) => setToUnit(e.target.value as ConvUnit)}
            >
              {(Object.keys(UNIT_META) as ConvUnit[]).map((k) => (
                <option key={k} value={k}>
                  {UNIT_META[k].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="kapp-result-box">
          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#1f6d4f' }}>
            Resultado aproximado
          </span>
          <strong>
            {convertedText} {UNIT_META[toUnit].label.split(' ')[0]}
          </strong>
        </div>

        <div
          style={{
            borderTop: '1px dashed rgba(22,21,20,0.1)',
            paddingTop: '0.75rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.45rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontFamily: 'var(--font-compact)',
                fontSize: '0.74rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                color: 'var(--kapp-ink-soft)',
              }}
            >
              <Flame size={14} color="#f06449" /> Temperatura do Forno
            </span>
            <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '0.92rem' }}>
              {ovenC} °C = {ovenF} °F
            </strong>
          </div>
          <input
            type="range"
            min={100}
            max={250}
            step={10}
            value={ovenC}
            onChange={(e) => setOvenC(Number(e.target.value))}
            style={{ width: '100%', accentColor: '#f06449' }}
            aria-label="Temperatura do forno em graus Celsius"
          />
          <small style={{ color: 'var(--kapp-ink-muted)', fontSize: '0.78rem' }}>
            {ovenLabel}
          </small>
        </div>
      </section>

      {/* 3. Recipe Portion Scaler Calculator */}
      <section className="kapp-tool-card">
        <div className="kapp-tool-head">
          <div>
            <h3>Calculadora de Doses</h3>
            <small style={{ color: 'var(--kapp-ink-muted)', fontSize: '0.8rem' }}>
              Escale qualquer receita escrita para mais ou menos pessoas
            </small>
          </div>
          <span className="kapp-tool-icon">
            <Calculator size={20} />
          </span>
        </div>

        {selectedRecipe ? (
          <>
            <div className="kapp-field">
              <label htmlFor="kt-recipe">Receita Escrita</label>
              <select
                id="kt-recipe"
                value={selectedRecipe.id}
                onChange={(e) => {
                  setCalcRecipeId(e.target.value);
                  setCalcMultiplier(1);
                }}
              >
                {writtenRecipes.map((r) => (
                  <option key={r.id} value={r.id}>
                    Nº {r.number} · {r.shortTitle}
                  </option>
                ))}
              </select>
            </div>

            <div className="kapp-scale-row" style={{ width: 'fit-content' }}>
              {[0.5, 1, 1.5, 2, 3].map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`kapp-scale-btn ${calcMultiplier === m ? 'is-active' : ''}`}
                  onClick={() => setCalcMultiplier(m)}
                >
                  {m === 0.5 ? '½×' : `${String(m).replace('.', ',')}×`}
                </button>
              ))}
            </div>

            <ul className="kapp-shop-list">
              {selectedRecipe.ingredientGroups.flatMap((g, gi) =>
                g.items.map((ing, ii) => {
                  const q =
                    ing.amount !== undefined
                      ? formatSmartQuantity(ing.amount, ing.unit, calcMultiplier)
                      : null;
                  return (
                    <li key={`${gi}-${ii}`} className="kapp-shop-item">
                      {q && (
                        <strong
                          style={{
                            fontFamily: 'var(--font-mono)',
                            color: 'var(--kapp-coral-deep)',
                          }}
                        >
                          {q.qtyText}
                          {q.unitText ? ` ${q.unitText}` : ''}
                        </strong>
                      )}
                      <span>{ing.item}</span>
                    </li>
                  );
                })
              )}
            </ul>

            <button
              type="button"
              className="kapp-btn-mint"
              onClick={handleAddRecipeToShop}
            >
              <Plus size={15} />
              <span>Enviar para Lista de Compras</span>
            </button>
          </>
        ) : (
          <p style={{ margin: 0, color: 'var(--kapp-ink-muted)', fontSize: '0.88rem' }}>
            Ainda não existem receitas escritas com quantidades.
          </p>
        )}
      </section>

      {/* 4. Smart Kitchen Shopping List */}
      <section className="kapp-tool-card">
        <div className="kapp-tool-head">
          <div>
            <h3>Lista de Compras</h3>
            <small style={{ color: 'var(--kapp-ink-muted)', fontSize: '0.8rem' }}>
              Guarde o que falta comprar e envie por WhatsApp
            </small>
          </div>
          <span className="kapp-tool-icon is-coral">
            <ShoppingBasket size={20} />
          </span>
        </div>

        <form
          style={{ display: 'flex', gap: '0.45rem' }}
          onSubmit={(e) => {
            e.preventDefault();
            if (!newShopText.trim()) return;
            persistShop([
              { id: Date.now().toString(36), text: newShopText.trim(), checked: false },
              ...shopItems,
            ]);
            setNewShopText('');
          }}
        >
          <input
            type="text"
            value={newShopText}
            onChange={(e) => setNewShopText(e.target.value)}
            placeholder="Adicionar ingrediente (ex: 4 bananas)..."
            style={{
              flex: 1,
              border: '1px solid rgba(22,21,20,0.14)',
              borderRadius: '999px',
              padding: '0.56rem 0.95rem',
              fontSize: '16px',
              outline: 'none',
            }}
          />
          <button type="submit" className="kapp-btn-coral" style={{ padding: '0.55rem 0.95rem' }}>
            <Plus size={16} />
          </button>
        </form>

        {shopItems.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--kapp-ink-muted)' }}>
            A lista está vazia. Adicione itens acima ou envie direto da Calculadora de Doses.
          </p>
        ) : (
          <>
            <ul className="kapp-shop-list">
              {shopItems.map((it) => (
                <li
                  key={it.id}
                  className={`kapp-shop-item ${it.checked ? 'is-checked' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      persistShop(
                        shopItems.map((s) =>
                          s.id === it.id ? { ...s, checked: !s.checked } : s
                        )
                      )
                    }
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      border: `1.5px solid ${it.checked ? '#3e9e78' : 'rgba(22,21,20,0.25)'}`,
                      background: it.checked ? '#3e9e78' : '#fff',
                      color: '#fff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                    aria-label={it.checked ? 'Desmarcar' : 'Marcar'}
                  >
                    {it.checked && <Check size={12} />}
                  </button>
                  <span style={{ flex: 1 }}>{it.text}</span>
                  <button
                    type="button"
                    onClick={() => persistShop(shopItems.filter((s) => s.id !== it.id))}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--kapp-ink-muted)',
                      cursor: 'pointer',
                      padding: 2,
                    }}
                    aria-label="Remover item"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <button type="button" className="kapp-btn-ghost" onClick={handleCopyShop}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                <span>{copied ? 'Copiada!' : 'Copiar lista'}</span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Lista de Compras — Receitas da Benelga\n\n${shoppingShareText}`)}`}
                target="_blank"
                rel="noreferrer"
                className="kapp-btn-mint"
                onClick={() =>
                  trackRecipeShare(
                    {
                      id: 'lista-compras-app',
                      title: 'Lista de Compras da App',
                      category: 'utensilios',
                    },
                    'tools_shopping_whatsapp'
                  )
                }
              >
                <MessageCircle size={14} />
                <span>WhatsApp</span>
              </a>
              <button
                type="button"
                className="kapp-btn-ghost"
                onClick={() => persistShop([])}
                style={{ marginLeft: 'auto' }}
              >
                Limpar
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
};
