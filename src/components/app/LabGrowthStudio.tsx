import React, { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  Download,
  ExternalLink,
  ImagePlus,
  MessageCircle,
  RotateCcw,
  Rocket,
  Search,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import {
  compressFileToLabWebp,
  DEFAULT_SITE_SETTINGS,
  PendingLabImage,
  PublishOutcome,
  SiteSettingsPayload,
} from '../../utils/catalogStore';
import {
  getCurrentAttribution,
  isAdsIdValid,
  trackLeadConversion,
  useMeasuredResults,
} from '../../utils/analyticsEngine';
import { toThumb } from '../../utils/media';
import { buildWhatsAppUrl } from '../../utils/whatsappHelper';

interface LabGrowthStudioProps {
  siteSettings: SiteSettingsPayload;
  onPublishSiteSettings: (
    nextSettings: SiteSettingsPayload,
    pendingImages?: PendingLabImage[],
    onProgress?: (msg: string) => void
  ) => Promise<PublishOutcome>;
}

const PALETTE_PRESETS = [
  {
    name: 'Atelier Rosa',
    primaryColor: '#c83e6b',
    secondaryColor: '#215558',
    warmColor: '#d8973c',
    canvasColor: '#fbf6ef',
  },
  {
    name: 'Coral & Menta',
    primaryColor: '#f06449',
    secondaryColor: '#3e9e78',
    warmColor: '#e8a258',
    canvasColor: '#faf3ea',
  },
  {
    name: 'Terracota Angola',
    primaryColor: '#c95b3c',
    secondaryColor: '#486a4c',
    warmColor: '#d8973c',
    canvasColor: '#f8f0e6',
  },
  {
    name: 'Cerâmica Ourém',
    primaryColor: '#215558',
    secondaryColor: '#c83e6b',
    warmColor: '#c9933c',
    canvasColor: '#f5f7f6',
  },
];

const LOGO_PRESETS = [
  'images/benelga/tempero-caseiro.webp',
  'images/benelga/claudia-natal.webp',
  'images/benelga/rabanadas-1.webp',
  'images/benelga/dourada-banana-2.webp',
];

export const LabGrowthStudio: React.FC<LabGrowthStudioProps> = ({
  siteSettings,
  onPublishSiteSettings,
}) => {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [draft, setDraft] = useState<SiteSettingsPayload>(() => structuredClone(siteSettings));
  const [pendingImages, setPendingImages] = useState<PendingLabImage[]>([]);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<PublishOutcome | null>(null);
  const [chartWindow, setChartWindow] = useState<'days' | 'weeks'>('days');

  const results = useMeasuredResults(true);
  const attribution = useMemo(() => getCurrentAttribution(), [results.totalContacts, results.totalRecipeViews]);

  const metaActive = isAdsIdValid('meta', draft.ads.metaPixelId);
  const ga4Active = isAdsIdValid('ga4', draft.ads.ga4Id);
  const gadsActive = isAdsIdValid('gads', draft.ads.googleAdsId);
  const gtagActive = ga4Active || gadsActive;

  const activeBars = chartWindow === 'days' ? results.dailyBars : results.weeklyBars;
  const maxBar = Math.max(1, ...activeBars.map((b) => b.contacts));

  const updateBrand = <K extends keyof SiteSettingsPayload['brand']>(
    key: K,
    value: SiteSettingsPayload['brand'][K]
  ) => {
    setDraft((prev) => ({ ...prev, brand: { ...prev.brand, [key]: value } }));
  };

  const updateWhatsApp = <K extends keyof SiteSettingsPayload['whatsapp']>(
    key: K,
    value: SiteSettingsPayload['whatsapp'][K]
  ) => {
    setDraft((prev) => ({ ...prev, whatsapp: { ...prev.whatsapp, [key]: value } }));
  };

  const updateAds = <K extends keyof SiteSettingsPayload['ads']>(
    key: K,
    value: SiteSettingsPayload['ads'][K]
  ) => {
    setDraft((prev) => ({ ...prev, ads: { ...prev.ads, [key]: value } }));
  };

  const updateSeo = <K extends keyof SiteSettingsPayload['seo']>(
    key: K,
    value: SiteSettingsPayload['seo'][K]
  ) => {
    setDraft((prev) => ({ ...prev, seo: { ...prev.seo, [key]: value } }));
  };

  const handleUploadLogo = async (files: FileList | null) => {
    if (!files || !files[0]) return;
    try {
      const compressed = await compressFileToLabWebp(files[0], 'marca-logo', Date.now() % 99);
      setPendingImages((prev) => [...prev, compressed]);
      setLogoPreview(compressed.previewDataUrl);
      updateBrand('logoImage', compressed.relPath);
      setToast({
        ok: true,
        mode: 'browser-local',
        message: 'Logótipo convertido em WebP. Clique em Guardar & Publicar para aplicar no site.',
      });
    } catch (err) {
      setToast({
        ok: false,
        mode: 'error',
        message: err instanceof Error ? err.message : 'Não foi possível ler a imagem.',
      });
    }
  };

  const handlePublish = async () => {
    setSaving(true);
    setToast(null);
    const cleaned: SiteSettingsPayload = {
      ...draft,
      whatsapp: {
        ...draft.whatsapp,
        phoneDigits: draft.whatsapp.phoneDigits.replace(/\D+/g, '') || '351910994908',
      },
      ads: {
        metaPixelId: draft.ads.metaPixelId.trim(),
        ga4Id: draft.ads.ga4Id.trim().toUpperCase(),
        googleAdsId: draft.ads.googleAdsId.trim().toUpperCase(),
        googleAdsConversionLabel: draft.ads.googleAdsConversionLabel.trim(),
      },
    };
    const res = await onPublishSiteSettings(cleaned, pendingImages, (msg) => {
      setToast({ ok: true, mode: 'browser-local', message: msg });
    });
    setSaving(false);
    setToast(res);
    if (res.ok) setPendingImages([]);
  };

  const handleResetBrand = () => {
    setDraft((prev) => ({ ...prev, brand: structuredClone(DEFAULT_SITE_SETTINGS.brand) }));
    setLogoPreview(null);
  };

  const handleSimulateLead = () => {
    trackLeadConversion({
      channel: 'whatsapp',
      intent: 'teste_laboratorio',
      isTest: true,
    });
    setToast({
      ok: true,
      mode: 'browser-local',
      message: 'Contacto de teste registado! O gráfico de Resultados medidos atualizou em tempo real.',
    });
  };

  const testWhatsAppUrl = buildWhatsAppUrl(draft.whatsapp, 'general');

  return (
    <section className="growth-studio" aria-label="Marca, WhatsApp, Anúncios, Google e Resultados">
      {/* Studio Action Header */}
      <div className="growth-topbar">
        <div>
          <span className="growth-eyebrow">
            <span className="growth-eyebrow-dot" style={{ background: draft.brand.primaryColor }} />
            O que inclui no seu site
          </span>
          <h2 className="growth-title">
            Tudo ligado e medido em tempo real<span style={{ color: draft.brand.primaryColor }}>.</span>
          </h2>
        </div>

        <div className="growth-topbar-actions">
          <button
            type="button"
            className="kapp-btn-coral"
            onClick={handlePublish}
            disabled={saving}
          >
            <Rocket size={15} />
            <span>{saving ? 'A publicar…' : 'Guardar & Publicar no Site Agora'}</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className={`lab-toast ${toast.ok ? '' : 'is-err'}`} style={{ marginBottom: '1rem' }}>
          <span>{toast.message}</span>
        </div>
      )}

      {/* 5-Card Bento Grid (mirrors the requested visual structure) */}
      <div className="growth-bento">
        {/* CARD 1 — Com a cara da sua marca (span 7) */}
        <article className="growth-card growth-span-7">
          <div className="growth-card-head">
            <div>
              <h3>Com a cara da sua marca</h3>
              <p>Cores, logótipo, fotografias e textos do seu negócio. Tudo ao estilo da casa.</p>
            </div>
            <button type="button" className="kapp-chip" onClick={handleResetBrand} title="Repor identidade original">
              <RotateCcw size={13} />
              <span>Repor</span>
            </button>
          </div>

          <div className="growth-brand-showcase">
            <div className="growth-aa-block" aria-hidden="true">
              <span className="growth-aa-main">A</span>
              <span className="growth-aa-accent" style={{ color: draft.brand.primaryColor }}>
                a
              </span>
            </div>

            <div className="growth-swatches-col">
              <div className="growth-swatches-row">
                <label className="growth-swatch-tile" title="Cor principal da marca">
                  <span style={{ background: draft.brand.primaryColor }} />
                  <input
                    type="color"
                    value={draft.brand.primaryColor}
                    onChange={(e) => updateBrand('primaryColor', e.target.value)}
                    aria-label="Cor principal da marca"
                  />
                </label>
                <span className="growth-swatch-tile is-static" title="Tinta escura">
                  <span style={{ background: '#1e1513' }} />
                </span>
                <label className="growth-swatch-tile" title="Cor secundária">
                  <span style={{ background: draft.brand.secondaryColor }} />
                  <input
                    type="color"
                    value={draft.brand.secondaryColor}
                    onChange={(e) => updateBrand('secondaryColor', e.target.value)}
                    aria-label="Cor secundária"
                  />
                </label>
                <label className="growth-swatch-tile" title="Fundo creme / porcelana">
                  <span style={{ background: draft.brand.canvasColor }} />
                  <input
                    type="color"
                    value={draft.brand.canvasColor}
                    onChange={(e) => updateBrand('canvasColor', e.target.value)}
                    aria-label="Cor de fundo do site"
                  />
                </label>
              </div>
              <div className="growth-font-spec">
                <span>DISPLAY · SF PRO DISPLAY / NEW YORK</span>
                <span>TEXTO · SF PRO TEXT 400 / 1.6</span>
              </div>
            </div>
          </div>

          <div className="growth-preset-row">
            {PALETTE_PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                className="growth-palette-chip"
                onClick={() => {
                  updateBrand('primaryColor', p.primaryColor);
                  updateBrand('secondaryColor', p.secondaryColor);
                  updateBrand('warmColor', p.warmColor);
                  updateBrand('canvasColor', p.canvasColor);
                }}
              >
                <i style={{ background: p.primaryColor }} />
                <span>{p.name}</span>
              </button>
            ))}
          </div>

          <div className="lab-grid-2" style={{ marginTop: '0.85rem' }}>
            <label className="kapp-field">
              <span>Nome da Marca</span>
              <input
                type="text"
                value={draft.brand.siteName}
                onChange={(e) => updateBrand('siteName', e.target.value)}
              />
            </label>
            <label className="kapp-field">
              <span>Criadora / Autora</span>
              <input
                type="text"
                value={draft.brand.creatorName}
                onChange={(e) => updateBrand('creatorName', e.target.value)}
              />
            </label>
          </div>

          <label className="kapp-field" style={{ marginTop: '0.65rem' }}>
            <span>Frase de Capa</span>
            <input
              type="text"
              value={draft.brand.coverQuote}
              onChange={(e) => updateBrand('coverQuote', e.target.value)}
            />
          </label>

          <div className="growth-logo-row">
            <img
              src={logoPreview ?? toThumb(draft.brand.logoImage)}
              alt={draft.brand.siteName}
              className="growth-logo-preview"
            />
            <div className="growth-logo-controls">
              <div className="lab-preset-picker" style={{ marginTop: 0 }}>
                {LOGO_PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setLogoPreview(null);
                      updateBrand('logoImage', p);
                    }}
                    title="Usar fotografia original"
                  >
                    <img src={toThumb(p)} alt="" />
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="kapp-chip"
                onClick={() => logoInputRef.current?.click()}
              >
                <ImagePlus size={13} />
                <span>Enviar logótipo / foto WebP</span>
              </button>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => void handleUploadLogo(e.target.files)}
              />
            </div>
          </div>
        </article>

        {/* CARD 2 — WhatsApp integrado (span 5) */}
        <article className="growth-card growth-span-5">
          <div className="growth-card-head">
            <div>
              <h3>WhatsApp integrado</h3>
              <p>Cada botão abre uma conversa já com a mensagem escrita.</p>
            </div>
            <label className="growth-toggle">
              <input
                type="checkbox"
                checked={draft.whatsapp.enabledFloating}
                onChange={(e) => updateWhatsApp('enabledFloating', e.target.checked)}
              />
              <span>Botão flutuante</span>
            </label>
          </div>

          <div className="growth-wa-preview">
            <div className="growth-wa-msg-in">
              <p>{draft.whatsapp.welcomeGreeting}</p>
              <small>10:42</small>
            </div>
            <div className="growth-wa-msg-out">
              <p>{draft.whatsapp.agentReplyPreview}</p>
              <small>10:43 ✓✓</small>
            </div>
            <span className="growth-wa-typing" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </div>

          <div className="lab-grid-2" style={{ marginTop: '0.75rem' }}>
            <label className="kapp-field">
              <span>WhatsApp (Só dígitos)</span>
              <input
                type="text"
                inputMode="numeric"
                value={draft.whatsapp.phoneDigits}
                onChange={(e) => updateWhatsApp('phoneDigits', e.target.value)}
                placeholder="351910994908"
              />
            </label>
            <label className="kapp-field">
              <span>Número visível</span>
              <input
                type="text"
                value={draft.whatsapp.phoneDisplay}
                onChange={(e) => updateWhatsApp('phoneDisplay', e.target.value)}
                placeholder="+351 910 994 908"
              />
            </label>
          </div>

          <label className="kapp-field" style={{ marginTop: '0.6rem' }}>
            <span>Mensagem de boas-vindas</span>
            <input
              type="text"
              value={draft.whatsapp.welcomeGreeting}
              onChange={(e) => updateWhatsApp('welcomeGreeting', e.target.value)}
            />
          </label>

          <label className="kapp-field" style={{ marginTop: '0.6rem' }}>
            <span>Dúvida de receita (use {'{receita}'})</span>
            <input
              type="text"
              value={draft.whatsapp.recipeQuestionTemplate}
              onChange={(e) => updateWhatsApp('recipeQuestionTemplate', e.target.value)}
            />
          </label>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem', gap: '0.5rem', flexWrap: 'wrap' }}>
            <a
              href={testWhatsAppUrl}
              target="_blank"
              rel="noreferrer"
              className="kapp-btn-mint"
              style={{ padding: '0.52rem 1rem', fontSize: '0.82rem' }}
            >
              <MessageCircle size={14} />
              <span>Testar Conversa Agora</span>
              <ExternalLink size={13} />
            </a>
          </div>
        </article>

        {/* CARD 3 — Pronta para anúncios (span 4) */}
        <article className="growth-card growth-span-4">
          <div className="growth-card-head">
            <div>
              <h3>Pronta para anúncios</h3>
              <p>Pixel da Meta, Google Ads e Analytics configurados.</p>
            </div>
            <Target size={18} style={{ color: draft.brand.primaryColor, flexShrink: 0 }} />
          </div>

          <div className="growth-tag-cloud">
            <span className={`growth-tag ${metaActive ? 'is-on' : ''}`}>
              meta_pixel {metaActive ? <Check size={11} /> : null}
            </span>
            <span className={`growth-tag ${gtagActive ? 'is-on' : ''}`}>
              gtag.js {gtagActive ? <Check size={11} /> : null}
            </span>
            <span className="growth-tag is-on">
              conversão <Check size={11} />
            </span>
            <span className="growth-tag is-on">
              utm_source <Check size={11} />
            </span>
            <span className={`growth-tag ${ga4Active ? 'is-on' : ''}`}>
              GA4 {ga4Active ? <Check size={11} /> : null}
            </span>
            <span className="growth-tag is-on">
              lead <Check size={11} />
            </span>
          </div>

          <div className="growth-fields-stack">
            <label className="kapp-field">
              <span>Meta Pixel ID (números)</span>
              <input
                type="text"
                placeholder="Ex: 123456789012345"
                value={draft.ads.metaPixelId}
                onChange={(e) => updateAds('metaPixelId', e.target.value)}
              />
            </label>
            <label className="kapp-field">
              <span>Google Analytics 4 (G-...)</span>
              <input
                type="text"
                placeholder="Ex: G-XXXXXXXXXX"
                value={draft.ads.ga4Id}
                onChange={(e) => updateAds('ga4Id', e.target.value)}
              />
            </label>
            <div className="lab-grid-2">
              <label className="kapp-field">
                <span>Google Ads (AW-...)</span>
                <input
                  type="text"
                  placeholder="AW-123456789"
                  value={draft.ads.googleAdsId}
                  onChange={(e) => updateAds('googleAdsId', e.target.value)}
                />
              </label>
              <label className="kapp-field">
                <span>Label Conversão</span>
                <input
                  type="text"
                  placeholder="AbC123..."
                  value={draft.ads.googleAdsConversionLabel}
                  onChange={(e) => updateAds('googleAdsConversionLabel', e.target.value)}
                />
              </label>
            </div>
          </div>

          <div className="growth-mini-foot">
            <span className="growth-utm-badge">
              Origem atual: <strong>{attribution?.lastTouch?.utm_source || 'direto'}</strong>
            </span>
            <button type="button" className="kapp-chip" onClick={handleSimulateLead}>
              <Sparkles size={12} />
              <span>Simular Lead de Teste</span>
            </button>
          </div>
        </article>

        {/* CARD 4 — Encontrada no Google (span 4) */}
        <article className="growth-card growth-span-4">
          <div className="growth-card-head">
            <div>
              <h3>Encontrada no Google</h3>
              <p>SEO técnico de base em todas as páginas.</p>
            </div>
            <Search size={18} style={{ color: '#215558', flexShrink: 0 }} />
          </div>

          <div className="growth-serp-card">
            <span className="growth-serp-url">receitasdabenelga.com</span>
            <strong className="growth-serp-title">
              {draft.seo.metaTitle || DEFAULT_SITE_SETTINGS.seo.metaTitle}
            </strong>
            <p className="growth-serp-desc">
              {draft.seo.metaDescription || DEFAULT_SITE_SETTINGS.seo.metaDescription}
            </p>
          </div>

          <div className="growth-tag-cloud" style={{ marginTop: '0.65rem' }}>
            <span className="growth-tag is-mint">Schema.org Recipe ✓</span>
            <span className="growth-tag is-mint">Sitemap XML ✓</span>
            <span className="growth-tag is-mint">Open Graph ✓</span>
          </div>

          <div className="growth-fields-stack">
            <label className="kapp-field">
              <span>Título Google (SEO)</span>
              <input
                type="text"
                maxLength={85}
                value={draft.seo.metaTitle}
                onChange={(e) => updateSeo('metaTitle', e.target.value)}
              />
            </label>
            <label className="kapp-field">
              <span>Descrição Google (Meta Description)</span>
              <textarea
                rows={4}
                maxLength={220}
                style={{ fontSize: '0.84rem', lineHeight: 1.42 }}
                value={draft.seo.metaDescription}
                onChange={(e) => updateSeo('metaDescription', e.target.value)}
              />
            </label>
          </div>
        </article>

        {/* CARD 5 — Resultados medidos (span 4) */}
        <article className="growth-card growth-span-4">
          <div className="growth-card-head">
            <div>
              <h3>Resultados medidos</h3>
              <p>Sabe quantos contactos a página gera por semana.</p>
            </div>
            <BarChart3 size={18} style={{ color: draft.brand.primaryColor, flexShrink: 0 }} />
          </div>

          <div className="growth-kpi-row">
            <div className="growth-kpi-num">
              <strong>{results.thisWeekContacts}</strong>
              {results.wowDeltaPct !== null ? (
                <span className={`growth-kpi-delta ${results.wowDeltaPct >= 0 ? 'is-up' : 'is-down'}`}>
                  {results.wowDeltaPct >= 0 ? '+' : ''}
                  {results.wowDeltaPct}% ▲ contactos
                </span>
              ) : (
                <span className="growth-kpi-delta is-neutral">
                  {results.thisWeekContacts === 1 ? 'contacto' : 'contactos'} esta semana
                </span>
              )}
            </div>

            <div className="growth-window-switch">
              <button
                type="button"
                className={chartWindow === 'days' ? 'is-active' : ''}
                onClick={() => setChartWindow('days')}
              >
                7 dias
              </button>
              <button
                type="button"
                className={chartWindow === 'weeks' ? 'is-active' : ''}
                onClick={() => setChartWindow('weeks')}
              >
                7 sem.
              </button>
            </div>
          </div>

          {/* 7-bar Gradient Bar Chart matching screenshot */}
          <div className="growth-barchart" role="img" aria-label="Gráfico de contactos gerados">
            {activeBars.map((bar) => {
              const pct = bar.contacts === 0 ? 10 : Math.max(18, Math.round((bar.contacts / maxBar) * 100));
              return (
                <div key={bar.key} className="growth-bar-col" title={`${bar.label}: ${bar.contacts} contacto(s), ${bar.views} visualiz.`}>
                  <span className="growth-bar-count">{bar.contacts > 0 ? bar.contacts : ''}</span>
                  <div className="growth-bar-track">
                    <div
                      className={`growth-bar-fill ${bar.contacts > 0 ? 'has-val' : ''}`}
                      style={{
                        height: `${pct}%`,
                        background:
                          bar.contacts > 0
                            ? `linear-gradient(180deg, ${draft.brand.primaryColor} 0%, color-mix(in srgb, ${draft.brand.primaryColor} 22%, #fff) 100%)`
                            : undefined,
                      }}
                    />
                  </div>
                  <small>{bar.label}</small>
                </div>
              );
            })}
          </div>

          <div className="growth-channel-pills">
            <span>WhatsApp: <strong>{results.byChannel.whatsapp}</strong></span>
            <span>Form.: <strong>{results.byChannel.form}</strong></span>
            <span>Redes: <strong>{results.byChannel.facebook + results.byChannel.youtube + results.byChannel.email}</strong></span>
          </div>

          <div className="growth-mini-foot">
            <button type="button" className="kapp-chip" onClick={results.exportCsv}>
              <Download size={12} />
              <span>Exportar CSV</span>
            </button>
            {results.testEventsCount > 0 && (
              <button
                type="button"
                className="kapp-chip"
                onClick={results.clearTestEvents}
                style={{ color: '#c9432a' }}
              >
                <Trash2 size={12} />
                <span>Limpar testes ({results.testEventsCount})</span>
              </button>
            )}
          </div>
        </article>
      </div>

      <p className="growth-footnote">
        Os números em <strong>Resultados medidos</strong> são 100% reais deste navegador (iniciam em 0 sem dados inventados).
        Use <em>Simular Lead de Teste</em> para testar o gráfico e <em>Limpar testes</em> antes de entregar.
      </p>
    </section>
  );
};
