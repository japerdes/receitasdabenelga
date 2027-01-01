import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  ExternalLink,
  Eye,
  Heart,
  Search,
  Share2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { Recipe } from '../../data/benelgaData';
import {
  DailySiteStats,
  EMPTY_SITE_COUNTERS,
  RecipeCloudStats,
  SiteStatsCounters,
  subscribeOwnerAudienceStats,
} from '../../utils/firebaseCloud';
import { toThumb } from '../../utils/media';

type PeriodFilter = 'today' | '7d' | '30d' | 'total';
type ChartMetric = 'visits' | 'postViews' | 'likes' | 'shares';
type RankSort = 'views' | 'likes' | 'shares';

interface OwnerAudiencePanelProps {
  allRecipes: Recipe[];
}

const CAT_LABELS: Record<string, string> = {
  doces: 'Doces & Bebidas',
  petiscos: 'Petiscos',
  peixe: 'Peixe & Polvo',
  carnes: 'Carnes & Tacho',
  angola: 'Raízes de Angola',
  album: 'Álbum de Fotos',
  video: 'Vídeo / Reel',
  utensilios: 'Utensílios',
};

function toDayId(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDayShort(dayId: string): string {
  const parts = dayId.split('-');
  if (parts.length !== 3) return dayId;
  return `${parts[2]}/${parts[1]}`;
}

function sumCounters(items: DailySiteStats[]): SiteStatsCounters {
  return items.reduce<SiteStatsCounters>(
    (acc, cur) => ({
      visits: acc.visits + cur.visits,
      pageViews: acc.pageViews + cur.pageViews,
      siteVisits: acc.siteVisits + cur.siteVisits,
      appVisits: acc.appVisits + cur.appVisits,
      postViews: acc.postViews + cur.postViews,
      likes: acc.likes + cur.likes,
      shares: acc.shares + cur.shares,
      contacts: acc.contacts + cur.contacts,
      updatedAt:
        !acc.updatedAt || (cur.updatedAt && cur.updatedAt > acc.updatedAt)
          ? cur.updatedAt
          : acc.updatedAt,
    }),
    { ...EMPTY_SITE_COUNTERS }
  );
}

function maxCounters(a: SiteStatsCounters, b: SiteStatsCounters): SiteStatsCounters {
  return {
    visits: Math.max(a.visits, b.visits),
    pageViews: Math.max(a.pageViews, b.pageViews),
    siteVisits: Math.max(a.siteVisits, b.siteVisits),
    appVisits: Math.max(a.appVisits, b.appVisits),
    postViews: Math.max(a.postViews, b.postViews),
    likes: Math.max(a.likes, b.likes),
    shares: Math.max(a.shares, b.shares),
    contacts: Math.max(a.contacts, b.contacts),
    updatedAt: a.updatedAt || b.updatedAt,
  };
}

export const OwnerAudiencePanel: React.FC<OwnerAudiencePanelProps> = ({ allRecipes }) => {
  const [period, setPeriod] = useState<PeriodFilter>('total');
  const [chartMetric, setChartMetric] = useState<ChartMetric>('visits');
  const [rankSort, setRankSort] = useState<RankSort>('views');
  const [query, setQuery] = useState('');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [totals, setTotals] = useState<SiteStatsCounters>({ ...EMPTY_SITE_COUNTERS });
  const [daily, setDaily] = useState<DailySiteStats[]>([]);
  const [recipeStats, setRecipeStats] = useState<Record<string, RecipeCloudStats>>({});

  useEffect(() => {
    setLoading(true);
    setErrorMsg('');
    const unsub = subscribeOwnerAudienceStats(
      (data) => {
        setTotals(data.totals);
        setDaily(data.daily);
        setRecipeStats(data.recipes);
        setLoading(false);
      },
      (err) => {
        setErrorMsg(
          err?.message || 'Não foi possível ler as estatísticas em tempo real agora.'
        );
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const periodStats = useMemo<SiteStatsCounters>(() => {
    const now = new Date();
    const todayKey = toDayId(now);

    if (period === 'total') {
      return maxCounters(totals, sumCounters(daily));
    }

    if (period === 'today') {
      return sumCounters(daily.filter((d) => d.dayId === todayKey));
    }

    const daysBack = period === '7d' ? 6 : 29;
    const cutoffDate = new Date(now);
    cutoffDate.setDate(now.getDate() - daysBack);
    const cutoffKey = toDayId(cutoffDate);
    return sumCounters(daily.filter((d) => d.dayId >= cutoffKey));
  }, [period, totals, daily]);

  const chartSeries = useMemo(() => {
    const map = new Map<string, DailySiteStats>();
    daily.forEach((d) => map.set(d.dayId, d));

    const now = new Date();
    const points: Array<{ dayId: string; label: string; value: number }> = [];
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dayId = toDayId(d);
      const row = map.get(dayId);
      points.push({
        dayId,
        label: formatDayShort(dayId),
        value: row ? row[chartMetric] : 0,
      });
    }
    const maxVal = Math.max(1, ...points.map((p) => p.value));
    return { points, maxVal };
  }, [daily, chartMetric]);

  const rankedItems = useMemo(() => {
    const mergedMap = new Map<
      string,
      {
        id: string;
        title: string;
        category: string;
        thumb?: string;
        views: number;
        likes: number;
        shares: number;
      }
    >();

    // Include all catalog recipes so Cláudia can always monitor every dish
    allRecipes.forEach((rec) => {
      const safeId = rec.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
      const cloud = recipeStats[safeId];
      mergedMap.set(safeId, {
        id: rec.id,
        title: rec.title,
        category: CAT_LABELS[rec.category] || rec.category,
        thumb: rec.images[0],
        views: cloud?.views ?? 0,
        likes: cloud?.likes ?? 0,
        shares: cloud?.shares ?? 0,
      });
    });

    // Include album photos, reels/videos, and shared shopping lists from Firestore
    Object.values(recipeStats).forEach((stat) => {
      if (mergedMap.has(stat.recipeId)) return;
      mergedMap.set(stat.recipeId, {
        id: stat.recipeId,
        title: stat.title || stat.recipeId,
        category: stat.category ? CAT_LABELS[stat.category] || stat.category : 'Publicação',
        thumb: undefined,
        views: stat.views,
        likes: stat.likes,
        shares: stat.shares,
      });
    });

    const q = query.trim().toLowerCase();
    const list = Array.from(mergedMap.values()).filter((item) => {
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      const diff = b[rankSort] - a[rankSort];
      if (diff !== 0) return diff;
      return b.views - a.views || a.title.localeCompare(b.title);
    });
    return list;
  }, [allRecipes, recipeStats, rankSort, query]);

  const handleExportCsv = () => {
    const lines: string[] = [];
    lines.push('SECÇÃO: HISTÓRICO DIÁRIO');
    lines.push('Data,Visitas,Páginas Abertas,Blogue,App/APK,Publicações Vistas,Gostos,Partilhas,Contactos');
    daily.forEach((d) => {
      lines.push(
        [
          d.dayId,
          d.visits,
          d.pageViews,
          d.siteVisits,
          d.appVisits,
          d.postViews,
          d.likes,
          d.shares,
          d.contacts,
        ].join(',')
      );
    });
    lines.push('');
    lines.push('SECÇÃO: RECEITAS E PUBLICAÇÕES');
    lines.push('Título,Categoria,Vistas,Gostos,Partilhas');
    rankedItems.forEach((item) => {
      lines.push(
        [
          `"${item.title.replace(/"/g, '""')}"`,
          `"${item.category.replace(/"/g, '""')}"`,
          item.views,
          item.likes,
          item.shares,
        ].join(',')
      );
    });

    const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `benelga-estatisticas-${toDayId(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const metricLabel: Record<ChartMetric, string> = {
    visits: 'Visitas',
    postViews: 'Publicações Vistas',
    likes: 'Gostos',
    shares: 'Partilhas',
  };

  return (
    <section className="lab-stats-wrap" aria-label="Estatísticas de Audiência da Proprietária">
      {/* Top Toolbar */}
      <div className="lab-stats-toolbar">
        <div className="lab-stats-period" role="tablist" aria-label="Período das estatísticas">
          {(
            [
              ['today', 'Hoje'],
              ['7d', '7 dias'],
              ['30d', '30 dias'],
              ['total', 'Total'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={period === id}
              className={`kapp-chip ${period === id ? 'is-active' : ''}`}
              onClick={() => setPeriod(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="lab-stats-badge">
          <ShieldCheck size={14} />
          <span>Em tempo real • Visível apenas para a proprietária</span>
        </div>
      </div>

      {errorMsg && (
        <div className="lab-stats-error" role="alert">
          {errorMsg}
        </div>
      )}

      {/* 4 Primary KPI Cards */}
      <div className="lab-stats-kpis">
        <article className="lab-stats-kpi is-visits">
          <div className="lab-stats-kpi-top">
            <span>Visitas ao Site &amp; App</span>
            <span className="lab-stats-kpi-icon">
              <Users size={18} />
            </span>
          </div>
          <strong className="lab-stats-kpi-val">
            {loading ? '—' : periodStats.visits.toLocaleString('pt-PT')}
          </strong>
          <small>
            {periodStats.pageViews.toLocaleString('pt-PT')} páginas abertas ·{' '}
            {periodStats.siteVisits.toLocaleString('pt-PT')} Blogue ·{' '}
            {periodStats.appVisits.toLocaleString('pt-PT')} App/APK
          </small>
        </article>

        <article className="lab-stats-kpi is-views">
          <div className="lab-stats-kpi-top">
            <span>Publicações Vistas</span>
            <span className="lab-stats-kpi-icon">
              <Eye size={18} />
            </span>
          </div>
          <strong className="lab-stats-kpi-val">
            {loading ? '—' : periodStats.postViews.toLocaleString('pt-PT')}
          </strong>
          <small>Receitas, álbuns de fotos e vídeos abertos</small>
        </article>

        <article className="lab-stats-kpi is-likes">
          <div className="lab-stats-kpi-top">
            <span>Gostos no Caderno</span>
            <span className="lab-stats-kpi-icon">
              <Heart size={18} />
            </span>
          </div>
          <strong className="lab-stats-kpi-val">
            {loading ? '—' : periodStats.likes.toLocaleString('pt-PT')}
          </strong>
          <small>Receitas guardadas pelos leitores</small>
        </article>

        <article className="lab-stats-kpi is-shares">
          <div className="lab-stats-kpi-top">
            <span>Partilhas de Receitas</span>
            <span className="lab-stats-kpi-icon">
              <Share2 size={18} />
            </span>
          </div>
          <strong className="lab-stats-kpi-val">
            {loading ? '—' : periodStats.shares.toLocaleString('pt-PT')}
          </strong>
          <small>Receitas e listas partilhadas</small>
        </article>
      </div>

      {/* 14-Day Activity Chart */}
      <article className="lab-panel lab-stats-card">
        <div className="lab-stats-card-head">
          <div>
            <h2>
              <BarChart3 size={18} /> Atividade dos últimos 14 dias
            </h2>
            <p>Acompanhamento diário de {metricLabel[chartMetric].toLowerCase()} em todos os dispositivos.</p>
          </div>
          <div className="lab-stats-pills">
            {(
              [
                ['visits', 'Visitas'],
                ['postViews', 'Vistas'],
                ['likes', 'Gostos'],
                ['shares', 'Partilhas'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`kapp-chip ${chartMetric === id ? 'is-active' : ''}`}
                onClick={() => setChartMetric(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="lab-stats-chart" role="img" aria-label={`Gráfico de ${metricLabel[chartMetric]} nos últimos 14 dias`}>
          {chartSeries.points.map((pt) => {
            const pct = pt.value > 0 ? Math.max(8, Math.round((pt.value / chartSeries.maxVal) * 100)) : 2;
            return (
              <div key={pt.dayId} className="lab-stats-bar-col">
                <span className={`lab-stats-bar-num ${pt.value > 0 ? 'has-val' : ''}`}>
                  {pt.value > 0 ? pt.value : ''}
                </span>
                <div className="lab-stats-bar-track">
                  <div
                    className={`lab-stats-bar-fill is-${chartMetric} ${pt.value === 0 ? 'is-zero' : ''}`}
                    style={{ height: `${pct}%` }}
                    title={`${pt.label}: ${pt.value}`}
                  />
                </div>
                <span className="lab-stats-bar-lbl">{pt.label}</span>
              </div>
            );
          })}
        </div>
      </article>

      {/* Per-Recipe & Publication Ranking */}
      <article className="lab-panel lab-stats-card">
        <div className="lab-stats-card-head">
          <div>
            <h2>Ranking de Receitas &amp; Publicações</h2>
            <p>{rankedItems.length} itens monitorizados em tempo real.</p>
          </div>
          <div className="lab-stats-pills">
            {(
              [
                ['views', 'Mais Vistas'],
                ['likes', 'Mais Gostadas'],
                ['shares', 'Mais Partilhadas'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`kapp-chip ${rankSort === id ? 'is-active' : ''}`}
                onClick={() => setRankSort(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="lab-stats-search">
          <Search size={15} />
          <input
            type="text"
            placeholder="Filtrar receita, álbum ou vídeo..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="lab-stats-table-wrap">
          <table className="lab-stats-table">
            <thead>
              <tr>
                <th>Receita / Publicação</th>
                <th>Vistas</th>
                <th>Gostos</th>
                <th>Partilhas</th>
              </tr>
            </thead>
            <tbody>
              {rankedItems.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="lab-stats-item-cell">
                      {item.thumb ? (
                        <img src={toThumb(item.thumb)} alt={item.title} loading="lazy" />
                      ) : (
                        <span className="lab-stats-item-ph">
                          <Eye size={14} />
                        </span>
                      )}
                      <div>
                        <strong>{item.title}</strong>
                        <small>{item.category}</small>
                      </div>
                    </div>
                  </td>
                  <td className="lab-stats-num-cell">{item.views.toLocaleString('pt-PT')}</td>
                  <td className="lab-stats-num-cell is-like">
                    {item.likes.toLocaleString('pt-PT')}
                  </td>
                  <td className="lab-stats-num-cell is-share">
                    {item.shares.toLocaleString('pt-PT')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      {/* Owner Actions Footer */}
      <div className="lab-stats-footer">
        <button type="button" className="kapp-btn-coral" onClick={handleExportCsv}>
          <Download size={15} />
          <span>Exportar Relatório CSV</span>
        </button>
        <a
          href="https://analytics.google.com/"
          target="_blank"
          rel="noreferrer"
          className="kapp-btn-ghost"
        >
          <ExternalLink size={15} />
          <span>Abrir Google Analytics</span>
        </a>
        {periodStats.contacts > 0 && (
          <span className="lab-stats-contact-note">
            Contactos registados: <strong>{periodStats.contacts}</strong>
          </span>
        )}
      </div>
    </section>
  );
};
