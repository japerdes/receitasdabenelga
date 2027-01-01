import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FlaskConical,
  ImagePlus,
  Lock,
  LogOut,
  Play,
  Plus,
  Rocket,
  Settings2,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  IngredientGroup,
  Recipe,
  RecipeCategory,
  StepGroup,
} from '../../data/benelgaData';
import {
  compressFileToLabWebp,
  parseRawRecipeText,
  PendingLabImage,
  PublishOutcome,
  SiteSettingsPayload,
  slugifyPortuguese,
  SyncStatus,
} from '../../utils/catalogStore';
import { GoogleAuthState } from '../../utils/firebaseCloud';
import { useMeasuredResults } from '../../utils/analyticsEngine';
import { toThumb } from '../../utils/media';
import { extractStepSmartTimer, formatSmartQuantity } from '../../utils/smartKitchen';
import { OwnerAudiencePanel } from './OwnerAudiencePanel';

const ORIGINAL_PHOTO_PRESETS = [
  'images/benelga/rabanadas-1.webp',
  'images/benelga/dourada-banana-2.webp',
  'images/benelga/asas-frango-1.webp',
  'images/benelga/gallery-jun23.webp',
  'images/benelga/polvo-batata.webp',
  'images/benelga/gallery-nov20.webp',
  'images/benelga/gallery-nov24.webp',
  'images/benelga/gallery-feb23.webp',
  'images/benelga/porco-feijao-1.webp',
  'images/benelga/gallery-nov14.webp',
  'images/benelga/tempero-caseiro.webp',
];

const ACCENT_PRESETS = [
  { label: 'Coral App', value: '#f06449' },
  { label: 'Rosa Atelier', value: 'var(--rose)' },
  { label: 'Menta Sálvia', value: '#3e9e78' },
  { label: 'Azul Cerâmica', value: 'var(--ceramic-teal)' },
  { label: 'Açafrão', value: 'var(--saffron)' },
  { label: 'Terracota', value: 'var(--terracotta)' },
];

const MAIN_CATS: Array<{ id: Exclude<RecipeCategory, 'todas' | 'escritas'>; label: string }> = [
  { id: 'angola', label: 'Raízes de Angola' },
  { id: 'peixe', label: 'Peixe & Polvo' },
  { id: 'carnes', label: 'Carnes & Tacho' },
  { id: 'petiscos', label: 'Petiscos & Entradas' },
  { id: 'doces', label: 'Doces & Bebidas' },
];

interface OwnerLabStudioProps {
  allRecipes: Recipe[];
  hiddenIds: string[];
  drafts: Recipe[];
  syncStatus: SyncStatus;
  onPublishRecipe: (
    recipe: Recipe,
    pendingImages: PendingLabImage[],
    onProgress?: (msg: string) => void
  ) => Promise<PublishOutcome>;
  onToggleHideRecipe: (id: string) => Promise<PublishOutcome>;
  onToggleFeaturedRecipe: (recipe: Recipe) => Promise<PublishOutcome>;
  onDeleteCustomRecipe: (id: string) => Promise<PublishOutcome>;
  onSaveDraft: (draft: Recipe) => Promise<void>;
  onDeleteDraft: (id: string) => Promise<void>;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => Promise<PublishOutcome>;
  isBaseRecipe: (id: string) => boolean;
  siteSettings: SiteSettingsPayload;
  onPublishSiteSettings: (
    nextSettings: SiteSettingsPayload,
    pendingImages?: PendingLabImage[],
    onProgress?: (msg: string) => void
  ) => Promise<PublishOutcome>;
  onGoToSite: () => void;
  onGoToApp: () => void;
  auth: GoogleAuthState;
}

function createEmptyRecipe(nextNum: number): Recipe {
  const slug = `lab-${Date.now().toString(36)}`;
  return {
    id: slug,
    number: String(nextNum).padStart(2, '0'),
    title: '',
    shortTitle: '',
    subtitle: '',
    category: 'angola',
    secondaryCategories: [],
    format: 'escrita',
    formatLabel: 'Receita Escrita do Laboratório',
    datePosted: new Date().toLocaleDateString('pt-PT', {
      day: 'numeric',
      month: 'long',
    }),
    servingsBase: 4,
    servingsLabel: 'doses',
    images: ['images/benelga/gallery-nov20.webp'],
    alt: 'Fotografia da receita publicada no Laboratório da Benelga',
    intro: '',
    verbatimQuote: '',
    ingredientGroups: [{ title: 'Ingredientes', items: [{ amount: undefined, unit: '', item: '' }] }],
    stepGroups: [{ title: 'Modo de Preparo', steps: [''] }],
    servingTipTitle: 'Sugestão de Empratamento',
    servingTip: '',
    hashtags: [],
    facebookUrl: 'https://www.facebook.com/receitasdabenelga',
    featuredInShowcase: false,
    accentColor: '#f06449',
  };
}

export const OwnerLabStudio: React.FC<OwnerLabStudioProps> = ({
  allRecipes,
  hiddenIds,
  drafts,
  syncStatus,
  onPublishRecipe,
  onToggleHideRecipe,
  onToggleFeaturedRecipe,
  onDeleteCustomRecipe,
  onSaveDraft,
  onDeleteDraft,
  onExportJson,
  onImportJson,
  isBaseRecipe,
  siteSettings,
  onPublishSiteSettings,
  onGoToSite,
  onGoToApp,
  auth,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const growthMetrics = useMeasuredResults(true);
  const [adsDraft, setAdsDraft] = useState(() => ({ ...siteSettings.ads }));
  const [adsMsg, setAdsMsg] = useState('');
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const lastAutoSyncSignatureRef = useRef('');

  // Studio view switcher (Workbench vs. Owner-only real-time Audience Statistics)
  const [studioView, setStudioView] = useState<'workbench' | 'analytics'>('workbench');
  // Mobile column switcher
  const [mobilePane, setMobilePane] = useState<'list' | 'editor' | 'preview'>('editor');

  // Recipe list filter & editor state
  const [listTab, setListTab] = useState<'all' | 'drafts' | 'hidden'>('all');
  const [listSearch, setListSearch] = useState('');
  const [editing, setEditing] = useState<Recipe>(() =>
    allRecipes[0] ? structuredClone(allRecipes[0]) : createEmptyRecipe(1)
  );
  const [pendingImages, setPendingImages] = useState<PendingLabImage[]>([]);
  const [previewMap, setPreviewMap] = useState<Record<string, string>>({});

  // Smart parser input
  const [rawPaste, setRawPaste] = useState('');

  // Live simulator controls
  const [simMode, setSimMode] = useState<'card' | 'player'>('card');
  const [simScale, setSimScale] = useState(1);

  // Publishing & settings
  const [publishing, setPublishing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<PublishOutcome | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [hashtagsRaw, setHashtagsRaw] = useState(() => editing.hashtags.join(' '));

  const visibleList = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    const source =
      listTab === 'drafts'
        ? drafts
        : listTab === 'hidden'
          ? allRecipes.filter((r) => hiddenIds.includes(r.id))
          : allRecipes;
    if (!q) return source;
    return source.filter((r) => r.title.toLowerCase().includes(q));
  }, [allRecipes, drafts, hiddenIds, listTab, listSearch]);

  // Automatic real-time cloud sync when owner edits any published recipe
  useEffect(() => {
    if (!auth.isOwner || !autoSyncEnabled || !editing.title.trim()) return;
    if (pendingImages.length > 0) return; // wait for manual Publish or immediate photo upload handler
    const alreadyPublished = allRecipes.some((r) => r.id === editing.id);
    if (!alreadyPublished) return;

    const cleanTags = hashtagsRaw
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));

    const payloadSignature = JSON.stringify({ editing, cleanTags });
    if (!lastAutoSyncSignatureRef.current) {
      lastAutoSyncSignatureRef.current = payloadSignature;
      return;
    }
    if (payloadSignature === lastAutoSyncSignatureRef.current) return;

    const timerId = window.setTimeout(async () => {
      const cleanIngGroups: IngredientGroup[] = editing.ingredientGroups
        .map((g) => ({
          title: g.title.trim() || 'Ingredientes',
          items: g.items.filter((it) => it.item.trim().length > 0),
        }))
        .filter((g) => g.items.length > 0);

      const cleanStepGroups: StepGroup[] = editing.stepGroups
        .map((g) => ({
          title: g.title?.trim() || 'Modo de Preparo',
          steps: g.steps.map((s) => s.trim()).filter(Boolean),
        }))
        .filter((g) => g.steps.length > 0);

      const toSync: Recipe = {
        ...editing,
        title: editing.title.trim(),
        shortTitle: editing.shortTitle.trim() || editing.title.trim().slice(0, 28),
        subtitle: editing.subtitle.trim() || editing.title.trim(),
        hashtags: cleanTags,
        ingredientGroups: cleanIngGroups,
        stepGroups: cleanStepGroups,
        images:
          editing.images.length > 0 ? editing.images : ['images/benelga/gallery-nov20.webp'],
        alt: editing.alt.trim() || `Fotografia de ${editing.title.trim()}`,
        verbatimQuote: editing.verbatimQuote?.trim() || undefined,
        servingTip: editing.servingTip?.trim() || undefined,
      };
      lastAutoSyncSignatureRef.current = payloadSignature;
      await onPublishRecipe(toSync, []);
    }, 1400);

    return () => window.clearTimeout(timerId);
  }, [editing, hashtagsRaw, autoSyncEnabled, auth.isOwner, pendingImages.length, allRecipes, onPublishRecipe]);

  if (auth.authLoading) {
    return (
      <div className="lab-wrap">
        <div className="lab-pin-gate">
          <span className="lab-pin-icon">
            <FlaskConical size={28} />
          </span>
          <h2>A verificar sessão…</h2>
          <p>A validar permissões de acesso.</p>
        </div>
      </div>
    );
  }

  if (!auth.user) {
    return (
      <div className="lab-wrap">
        <div className="lab-pin-gate">
          <span className="lab-pin-icon">
            <Lock size={28} />
          </span>
          <h2>Área Reservada</h2>
          <p>Inicie sessão com uma conta autorizada para continuar.</p>
          <button
            type="button"
            className="kapp-btn-ghost"
            onClick={() => void auth.signIn()}
            disabled={!auth.isConfigured}
            style={{
              width: '100%',
              padding: '0.82rem 1.2rem',
              borderColor: 'rgba(22, 21, 20, 0.18)',
              boxShadow: '0 10px 24px -14px rgba(22, 21, 20, 0.25)',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <span>Continuar com o Google</span>
          </button>
          {!auth.isConfigured && (
            <small style={{ color: '#c9432a', fontSize: '0.78rem' }}>
              A configuração Firebase Cloud ainda está a ser concluída.
            </small>
          )}
          {auth.authError && (
            <span style={{ color: '#d94d32', fontSize: '0.82rem', fontWeight: 600 }}>
              {auth.authError}
            </span>
          )}
          <button type="button" className="kapp-chip" onClick={onGoToApp}>
            Voltar à App
          </button>
        </div>
      </div>
    );
  }

  if (!auth.isOwner) {
    return (
      <div className="lab-wrap">
        <div className="lab-pin-gate">
          <span className="lab-pin-icon">
            <Lock size={28} />
          </span>
          <h2>Acesso Restrito</h2>
          <p>A conta selecionada não tem permissão para aceder a esta área reservada.</p>
          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              type="button"
              className="kapp-btn-coral"
              onClick={async () => {
                await auth.signOut();
                await auth.signIn();
              }}
            >
              Trocar de conta
            </button>
            <button type="button" className="kapp-btn-ghost" onClick={onGoToApp}>
              Voltar à App
            </button>
          </div>
        </div>
      </div>
    );
  }

  const selectForEdit = (rec: Recipe) => {
    const clone = structuredClone(rec);
    lastAutoSyncSignatureRef.current = JSON.stringify({
      editing: clone,
      cleanTags: clone.hashtags.map((t) => (t.startsWith('#') ? t : `#${t}`)),
    });
    setEditing(clone);
    setHashtagsRaw(clone.hashtags.join(' '));
    setPendingImages([]);
    setStatusMsg(null);
    setMobilePane('editor');
  };

  const handleNewRecipe = () => {
    const next = createEmptyRecipe(allRecipes.length + 1);
    setEditing(next);
    setHashtagsRaw('');
    setPendingImages([]);
    setStatusMsg(null);
    setMobilePane('editor');
  };

  const handleDuplicate = () => {
    const dup: Recipe = {
      ...structuredClone(editing),
      id: `lab-${slugifyPortuguese(editing.shortTitle || editing.title)}-${Date.now().toString(36).slice(-4)}`,
      number: String(allRecipes.length + 1).padStart(2, '0'),
      title: `${editing.title} (Cópia)`,
      shortTitle: `${editing.shortTitle || 'Receita'} (Cópia)`,
    };
    setEditing(dup);
    setStatusMsg({
      ok: true,
      mode: 'browser-local',
      message: 'Cópia criada no editor. Ajuste e clique em Enviar para o Site.',
    });
  };

  const handleParsePaste = () => {
    if (!rawPaste.trim()) return;
    const parsed = parseRawRecipeText(rawPaste);
    setEditing((prev) => ({
      ...prev,
      title: parsed.title || prev.title,
      shortTitle: prev.shortTitle || (parsed.title ? parsed.title.slice(0, 28) : ''),
      subtitle: parsed.subtitle || prev.subtitle,
      format: parsed.ingredientGroups.length > 0 ? 'escrita' : prev.format,
      formatLabel:
        parsed.ingredientGroups.length > 0 ? 'Receita Escrita Original' : prev.formatLabel,
      ingredientGroups:
        parsed.ingredientGroups.length > 0 ? parsed.ingredientGroups : prev.ingredientGroups,
      stepGroups: parsed.stepGroups.length > 0 ? parsed.stepGroups : prev.stepGroups,
      servingTip: parsed.servingTip || prev.servingTip,
      hashtags: parsed.hashtags.length > 0 ? parsed.hashtags : prev.hashtags,
    }));
    if (parsed.hashtags.length > 0) {
      setHashtagsRaw(parsed.hashtags.join(' '));
    }
    setStatusMsg({
      ok: true,
      mode: 'browser-local',
      message: `Texto convertido: ${parsed.ingredientGroups.reduce((s, g) => s + g.items.length, 0)} ingrediente(s) e ${parsed.stepGroups.reduce((s, g) => s + g.steps.length, 0)} passo(s).`,
    });
  };

  const handleUploadPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const baseSlug = editing.shortTitle || editing.title || editing.id;
    const addedPending: PendingLabImage[] = [];
    const addedPaths: string[] = [];
    const nextPrevMap = { ...previewMap };

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      try {
        const compressed = await compressFileToLabWebp(file, baseSlug, editing.images.length + i);
        addedPending.push(compressed);
        addedPaths.push(compressed.relPath);
        nextPrevMap[compressed.relPath] = compressed.previewDataUrl;
      } catch (err) {
        setStatusMsg({
          ok: false,
          mode: 'error',
          message: err instanceof Error ? err.message : 'Erro ao processar imagem.',
        });
      }
    }

    if (addedPaths.length > 0) {
      setPendingImages((prev) => [...prev, ...addedPending]);
      setPreviewMap(nextPrevMap);
      setEditing((prev) => ({
        ...prev,
        images: [...prev.images.filter(Boolean), ...addedPaths],
      }));
    }
  };

  const resolvePreviewSrc = (src: string) => previewMap[src] ?? src;

  const handlePublishClick = async () => {
    if (!editing.title.trim()) {
      setStatusMsg({
        ok: false,
        mode: 'error',
        message: 'Preencha o título da receita antes de publicar.',
      });
      return;
    }

    const cleanTags = hashtagsRaw
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));

    const cleanIngGroups: IngredientGroup[] = editing.ingredientGroups
      .map((g) => ({
        title: g.title.trim() || 'Ingredientes',
        items: g.items.filter((it) => it.item.trim().length > 0),
      }))
      .filter((g) => g.items.length > 0);

    const cleanStepGroups: StepGroup[] = editing.stepGroups
      .map((g) => ({
        title: g.title?.trim() || 'Modo de Preparo',
        steps: g.steps.map((s) => s.trim()).filter(Boolean),
      }))
      .filter((g) => g.steps.length > 0);

    const toPublish: Recipe = {
      ...editing,
      title: editing.title.trim(),
      shortTitle: editing.shortTitle.trim() || editing.title.trim().slice(0, 28),
      subtitle: editing.subtitle.trim() || editing.title.trim(),
      hashtags: cleanTags,
      ingredientGroups: cleanIngGroups,
      stepGroups: cleanStepGroups,
      images:
        editing.images.length > 0 ? editing.images : ['images/benelga/gallery-nov20.webp'],
      alt: editing.alt.trim() || `Fotografia de ${editing.title.trim()}`,
      verbatimQuote: editing.verbatimQuote?.trim() || undefined,
      servingTip: editing.servingTip?.trim() || undefined,
    };

    setPublishing(true);
    setStatusMsg(null);
    const result = await onPublishRecipe(toPublish, pendingImages, (msg) => {
      setStatusMsg({ ok: true, mode: 'browser-local', message: msg });
    });
    setPublishing(false);
    setStatusMsg(result);
    if (result.ok) {
      setPendingImages([]);
    }
  };

  const handleSaveDraftClick = async () => {
    await onSaveDraft({
      ...editing,
      hashtags: hashtagsRaw
        .split(/\s+/)
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setStatusMsg({
      ok: true,
      mode: 'browser-local',
      message: 'Rascunho guardado na bancada de testes!',
    });
  };

  const totalSimSteps = editing.stepGroups.reduce((s, g) => s + g.steps.filter(Boolean).length, 0);
  const firstStepText =
    editing.stepGroups.flatMap((g) => g.steps).find((s) => s.trim().length > 0) ||
    'Escreva os passos no editor para ver o player ao vivo aqui.';

  return (
    <div className="lab-wrap">
      {/* Laboratory Top Header */}
      <header className="lab-header">
        <div className="lab-header-title">
          <h1>Laboratório Culinário • Receitas da Benelga</h1>
          <p>
            Crie, teste em tempo real e publique diretamente no site{' '}
            <strong>receitasdabenelga.com</strong> e na App pública.
          </p>
        </div>

        <div className="lab-header-actions">
          <div className="lab-view-switch" role="tablist" aria-label="Secção do Estúdio">
            <button
              type="button"
              role="tab"
              aria-selected={studioView === 'workbench'}
              className={`kapp-chip ${studioView === 'workbench' ? 'is-active' : ''}`}
              onClick={() => setStudioView('workbench')}
            >
              <FlaskConical size={13} />
              <span>Bancada de Receitas</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={studioView === 'analytics'}
              className={`kapp-chip ${studioView === 'analytics' ? 'is-active' : ''}`}
              onClick={() => setStudioView('analytics')}
            >
              <BarChart3 size={13} />
              <span>Estatísticas</span>
            </button>
          </div>
          <span
            className={`lab-sync-pill ${
              syncStatus === 'error' ? 'is-err' : syncStatus === 'local-only' ? 'is-local' : ''
            }`}
          >
            {syncStatus === 'synced'
              ? 'Sincronizado na Cloud ✓'
              : syncStatus === 'syncing'
                ? 'A sincronizar…'
                : syncStatus === 'local-only'
                  ? 'Modo Local'
                  : 'Pronto'}
          </span>
          <button
            type="button"
            className={`kapp-chip ${autoSyncEnabled ? 'is-active' : ''}`}
            onClick={() => setAutoSyncEnabled((v) => !v)}
            title="Sincroniza automaticamente cada edição com o site e a APK"
          >
            <Sparkles size={13} />
            <span>{autoSyncEnabled ? 'Auto-Sync: ON' : 'Auto-Sync: OFF'}</span>
          </button>
          <button type="button" className="kapp-btn-ghost" onClick={handleNewRecipe}>
            <Plus size={15} />
            <span>Nova Receita</span>
          </button>
          <button type="button" className="kapp-btn-ghost" onClick={onGoToSite}>
            <ExternalLink size={14} />
            <span>Ver no Site</span>
          </button>
          <button
            type="button"
            className="kapp-btn-ghost"
            onClick={() => setShowSettings((v) => !v)}
          >
            <Settings2 size={15} />
            <span>Definições</span>
          </button>
        </div>
      </header>

      {studioView === 'analytics' ? (
        <OwnerAudiencePanel allRecipes={allRecipes} />
      ) : (
        <>
          {/* Mobile Pane Switcher */}
          <div className="lab-mobile-tabs">
        {(
          [
            ['list', `Catálogo (${allRecipes.length})`],
            ['editor', 'Editor'],
            ['preview', 'Simulador'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`kapp-chip ${mobilePane === id ? 'is-active' : ''}`}
            onClick={() => setMobilePane(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="lab-workbench">
        {/* LEFT COLUMN — Catalog Bench */}
        <aside
          className={`lab-panel lab-panel-sticky ${
            mobilePane !== 'list' ? 'lab-col-hidden-mobile' : ''
          }`}
        >
          <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.7rem' }}>
            {(
              [
                ['all', `Todas (${allRecipes.length})`],
                ['drafts', `Rasc. (${drafts.length})`],
                ['hidden', `Ocultas (${hiddenIds.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`kapp-chip ${listTab === id ? 'is-active' : ''}`}
                style={{ padding: '0.3rem 0.6rem', fontSize: '0.72rem' }}
                onClick={() => setListTab(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Filtrar receitas..."
            value={listSearch}
            onChange={(e) => setListSearch(e.target.value)}
            style={{
              width: '100%',
              border: '1px solid var(--kapp-border)',
              background: 'var(--kapp-cream)',
              borderRadius: '999px',
              padding: '0.48rem 0.85rem',
              fontSize: '0.84rem',
              marginBottom: '0.75rem',
              outline: 'none',
            }}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            {visibleList.map((r) => {
              const isHidden = hiddenIds.includes(r.id);
              const isActive = editing.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  className={`lab-recipe-item ${isActive ? 'is-active' : ''}`}
                  onClick={() => selectForEdit(r)}
                >
                  <img
                    src={toThumb(resolvePreviewSrc(r.images[0]))}
                    alt={r.shortTitle}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <strong>{r.shortTitle || r.title || 'Sem título'}</strong>
                    <small>
                      Nº {r.number} · {isHidden ? 'Oculta' : r.format === 'escrita' ? 'Escrita' : 'Post'}
                      {r.featuredInShowcase ? ' ★' : ''}
                    </small>
                  </div>
                </button>
              );
            })}
            {visibleList.length === 0 && (
              <p style={{ fontSize: '0.82rem', color: 'var(--kapp-ink-muted)', textAlign: 'center' }}>
                Nenhum registo nesta lista.
              </p>
            )}
          </div>
        </aside>

        {/* CENTER COLUMN — Formula, Parser, Media & Steps Editor */}
        <main
          className={`lab-panel ${mobilePane !== 'editor' ? 'lab-col-hidden-mobile' : ''}`}
        >
          {/* Quick Actions for Currently Selected Recipe */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.45rem',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.76rem',
                fontWeight: 700,
                color: 'var(--kapp-ink-muted)',
              }}
            >
              ID: {editing.id} {isBaseRecipe(editing.id) ? '(Original FB)' : '(Lab)'}
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              <button type="button" className="kapp-chip" onClick={handleDuplicate}>
                <Copy size={13} /> Duplicar
              </button>
              <button
                type="button"
                className={`kapp-chip ${editing.featuredInShowcase ? 'is-active' : ''}`}
                onClick={() => {
                  setEditing((p) => ({ ...p, featuredInShowcase: !p.featuredInShowcase }));
                  void onToggleFeaturedRecipe(editing);
                }}
              >
                <Star size={13} fill={editing.featuredInShowcase ? 'currentColor' : 'none'} />
                Destaque
              </button>
              <button
                type="button"
                className="kapp-chip"
                onClick={() => void onToggleHideRecipe(editing.id)}
              >
                {hiddenIds.includes(editing.id) ? <Eye size={13} /> : <EyeOff size={13} />}
                {hiddenIds.includes(editing.id) ? 'Mostrar' : 'Ocultar'}
              </button>
              {!isBaseRecipe(editing.id) && (
                <button
                  type="button"
                  className="kapp-chip"
                  style={{ color: '#d94d32' }}
                  onClick={() => {
                    void onDeleteCustomRecipe(editing.id);
                    void onDeleteDraft(editing.id);
                    handleNewRecipe();
                  }}
                >
                  <Trash2 size={13} /> Apagar
                </button>
              )}
            </div>
          </div>

          {/* 1. Smart Free-Text Importer */}
          <section className="lab-editor-section" style={{ background: '#fff7f4' }}>
            <h3>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <Sparkles size={16} color="#f06449" /> Importador Rápido de Texto
              </span>
            </h3>
            <div className="kapp-field">
              <label htmlFor="lab-paste">
                Cole o texto completo do Facebook ou WhatsApp da Cláudia
              </label>
              <textarea
                id="lab-paste"
                rows={4}
                value={rawPaste}
                onChange={(e) => setRawPaste(e.target.value)}
                placeholder={'TÍTULO DA RECEITA\nINGREDIENTES\n- 250 g farinha\n- 3 ovos\nMODO DE PREPARO\n1. Misture tudo...'}
              />
            </div>
            <button
              type="button"
              className="kapp-btn-coral"
              style={{ marginTop: '0.65rem', padding: '0.52rem 1rem', fontSize: '0.82rem' }}
              onClick={handleParsePaste}
            >
              <Sparkles size={14} />
              <span>Converter Texto em Ingredientes e Passos</span>
            </button>
          </section>

          {/* 2. Metadata */}
          <section className="lab-editor-section">
            <h3>Dados Principais</h3>
            <div className="lab-grid-2">
              <div className="kapp-field">
                <label htmlFor="lab-title">Título Completo</label>
                <input
                  id="lab-title"
                  value={editing.title}
                  onChange={(e) => setEditing((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Ex: Moamba de Galinha da Cláudia"
                />
              </div>
              <div className="kapp-field">
                <label htmlFor="lab-short">Título Curto (Cartões)</label>
                <input
                  id="lab-short"
                  value={editing.shortTitle}
                  onChange={(e) => setEditing((p) => ({ ...p, shortTitle: e.target.value }))}
                  placeholder="Ex: Moamba de Galinha"
                />
              </div>
            </div>

            <div className="kapp-field" style={{ marginTop: '0.7rem' }}>
              <label htmlFor="lab-sub">Subtítulo</label>
              <input
                id="lab-sub"
                value={editing.subtitle}
                onChange={(e) => setEditing((p) => ({ ...p, subtitle: e.target.value }))}
              />
            </div>

            <div className="lab-grid-3" style={{ marginTop: '0.7rem' }}>
              <div className="kapp-field">
                <label htmlFor="lab-cat">Categoria</label>
                <select
                  id="lab-cat"
                  value={editing.category}
                  onChange={(e) =>
                    setEditing((p) => ({
                      ...p,
                      category: e.target.value as Exclude<RecipeCategory, 'todas' | 'escritas'>,
                    }))
                  }
                >
                  {MAIN_CATS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="kapp-field">
                <label htmlFor="lab-fmt">Formato</label>
                <select
                  id="lab-fmt"
                  value={editing.format}
                  onChange={(e) => {
                    const f = e.target.value as Recipe['format'];
                    setEditing((p) => ({
                      ...p,
                      format: f,
                      formatLabel:
                        f === 'escrita'
                          ? 'Receita Escrita Original'
                          : f === 'video-reel'
                            ? 'Reel & Foto Original'
                            : 'Foto do Álbum Original',
                    }));
                  }}
                >
                  <option value="escrita">Receita Escrita</option>
                  <option value="video-reel">Vídeo / Reel</option>
                  <option value="album-foto">Foto de Álbum</option>
                </select>
              </div>
              <div className="kapp-field">
                <label htmlFor="lab-num">Número</label>
                <input
                  id="lab-num"
                  value={editing.number}
                  onChange={(e) => setEditing((p) => ({ ...p, number: e.target.value }))}
                />
              </div>
            </div>

            <div className="lab-grid-3" style={{ marginTop: '0.7rem' }}>
              <div className="kapp-field">
                <label htmlFor="lab-date">Data</label>
                <input
                  id="lab-date"
                  value={editing.datePosted}
                  onChange={(e) => setEditing((p) => ({ ...p, datePosted: e.target.value }))}
                />
              </div>
              <div className="kapp-field">
                <label htmlFor="lab-base">Base (Núm.)</label>
                <input
                  id="lab-base"
                  type="number"
                  min={1}
                  value={editing.servingsBase ?? ''}
                  onChange={(e) =>
                    setEditing((p) => ({
                      ...p,
                      servingsBase: e.target.value ? Number(e.target.value) : undefined,
                    }))
                  }
                />
              </div>
              <div className="kapp-field">
                <label htmlFor="lab-blabel">Unidade Base</label>
                <input
                  id="lab-blabel"
                  value={editing.servingsLabel ?? ''}
                  placeholder="doses / fatias"
                  onChange={(e) => setEditing((p) => ({ ...p, servingsLabel: e.target.value }))}
                />
              </div>
            </div>

            <div style={{ marginTop: '0.7rem' }}>
              <span
                style={{
                  fontFamily: 'var(--font-compact)',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: 'var(--kapp-ink-muted)',
                  display: 'block',
                  marginBottom: '0.35rem',
                }}
              >
                Cor de Destaque
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {ACCENT_PRESETS.map((ac) => (
                  <button
                    key={ac.value}
                    type="button"
                    className={`kapp-chip ${editing.accentColor === ac.value ? 'is-active' : ''}`}
                    style={{ padding: '0.3rem 0.65rem', fontSize: '0.74rem' }}
                    onClick={() => setEditing((p) => ({ ...p, accentColor: ac.value }))}
                  >
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        background: ac.value,
                        display: 'inline-block',
                      }}
                    />
                    {ac.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 3. Photo Studio WebP */}
          <section className="lab-editor-section">
            <h3>
              <span>Estúdio Fotográfico WebP</span>
              <button
                type="button"
                className="kapp-chip"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImagePlus size={14} /> Carregar Foto
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => void handleUploadPhotos(e.target.files)}
              />
            </h3>
            <small style={{ color: 'var(--kapp-ink-muted)', fontSize: '0.78rem' }}>
              Fotos enviadas são comprimidas automaticamente no telemóvel/PC para WebP (≤ 1280px) +
              miniatura de 192px.
            </small>

            <div className="lab-photo-strip">
              {editing.images.map((src, i) => (
                <div key={`${src}-${i}`} className="lab-photo-tile">
                  <img src={resolvePreviewSrc(src)} alt={`Foto ${i + 1}`} />
                  <div className="lab-photo-tile-actions">
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() =>
                        setEditing((p) => {
                          const arr = [...p.images];
                          [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
                          return { ...p, images: arr };
                        })
                      }
                      aria-label="Mover para esquerda"
                    >
                      <ArrowLeft size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing((p) => ({
                          ...p,
                          images: p.images.filter((_, idx) => idx !== i),
                        }))
                      }
                      aria-label="Remover foto"
                    >
                      <Trash2 size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={i === editing.images.length - 1}
                      onClick={() =>
                        setEditing((p) => {
                          const arr = [...p.images];
                          [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
                          return { ...p, images: arr };
                        })
                      }
                      aria-label="Mover para direita"
                    >
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="lab-preset-picker" aria-label="Escolher foto original da página">
              {ORIGINAL_PHOTO_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  title="Adicionar foto original da página"
                  onClick={() =>
                    setEditing((prev) => ({
                      ...prev,
                      images: prev.images.includes(p) ? prev.images : [...prev.images, p],
                    }))
                  }
                >
                  <img src={toThumb(p)} alt="" />
                </button>
              ))}
            </div>
          </section>

          {/* 4. Ingredients Builder */}
          <section className="lab-editor-section">
            <h3>
              <span>Fórmula de Ingredientes</span>
              <button
                type="button"
                className="kapp-chip"
                onClick={() =>
                  setEditing((p) => ({
                    ...p,
                    ingredientGroups: [
                      ...p.ingredientGroups,
                      { title: 'Novo Grupo', items: [{ item: '' }] },
                    ],
                  }))
                }
              >
                <Plus size={13} /> Grupo
              </button>
            </h3>

            {editing.ingredientGroups.map((group, gi) => (
              <div key={gi} style={{ marginBottom: '0.85rem' }}>
                <div style={{ display: 'flex', gap: '0.45rem', marginBottom: '0.45rem' }}>
                  <input
                    value={group.title}
                    onChange={(e) =>
                      setEditing((p) => ({
                        ...p,
                        ingredientGroups: p.ingredientGroups.map((g, idx) =>
                          idx === gi ? { ...g, title: e.target.value } : g
                        ),
                      }))
                    }
                    style={{
                      flex: 1,
                      border: '1px solid var(--kapp-border)',
                      borderRadius: 10,
                      padding: '0.36rem 0.65rem',
                      fontWeight: 700,
                      fontSize: '0.84rem',
                    }}
                  />
                  <button
                    type="button"
                    className="kapp-chip"
                    onClick={() =>
                      setEditing((p) => ({
                        ...p,
                        ingredientGroups: p.ingredientGroups.filter((_, idx) => idx !== gi),
                      }))
                    }
                  >
                    <Trash2 size={12} />
                  </button>
                </div>

                {group.items.map((ing, ii) => (
                  <div key={ii} className="lab-ing-row">
                    <input
                      type="text"
                      placeholder="Qtd"
                      value={ing.amount ?? ''}
                      onChange={(e) => {
                        const raw = e.target.value.replace(',', '.');
                        const num = raw === '' ? undefined : Number(raw);
                        setEditing((p) => ({
                          ...p,
                          ingredientGroups: p.ingredientGroups.map((g, gIdx) =>
                            gIdx === gi
                              ? {
                                  ...g,
                                  items: g.items.map((it, iIdx) =>
                                    iIdx === ii
                                      ? { ...it, amount: Number.isFinite(num) ? num : undefined }
                                      : it
                                  ),
                                }
                              : g
                          ),
                        }));
                      }}
                      style={{
                        border: '1px solid var(--kapp-border)',
                        borderRadius: 10,
                        padding: '0.42rem 0.5rem',
                        fontSize: '0.84rem',
                        fontFamily: 'var(--font-mono)',
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Unidade (g, ml)"
                      value={ing.unit ?? ''}
                      onChange={(e) =>
                        setEditing((p) => ({
                          ...p,
                          ingredientGroups: p.ingredientGroups.map((g, gIdx) =>
                            gIdx === gi
                              ? {
                                  ...g,
                                  items: g.items.map((it, iIdx) =>
                                    iIdx === ii ? { ...it, unit: e.target.value } : it
                                  ),
                                }
                              : g
                          ),
                        }))
                      }
                      style={{
                        border: '1px solid var(--kapp-border)',
                        borderRadius: 10,
                        padding: '0.42rem 0.5rem',
                        fontSize: '0.84rem',
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Ingrediente"
                      value={ing.item}
                      onChange={(e) =>
                        setEditing((p) => ({
                          ...p,
                          ingredientGroups: p.ingredientGroups.map((g, gIdx) =>
                            gIdx === gi
                              ? {
                                  ...g,
                                  items: g.items.map((it, iIdx) =>
                                    iIdx === ii ? { ...it, item: e.target.value } : it
                                  ),
                                }
                              : g
                          ),
                        }))
                      }
                      style={{
                        border: '1px solid var(--kapp-border)',
                        borderRadius: 10,
                        padding: '0.42rem 0.6rem',
                        fontSize: '0.84rem',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditing((p) => ({
                          ...p,
                          ingredientGroups: p.ingredientGroups.map((g, gIdx) =>
                            gIdx === gi
                              ? { ...g, items: g.items.filter((_, iIdx) => iIdx !== ii) }
                              : g
                          ),
                        }))
                      }
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--kapp-ink-muted)',
                        cursor: 'pointer',
                      }}
                      aria-label="Remover ingrediente"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  className="kapp-chip"
                  style={{ padding: '0.28rem 0.65rem', fontSize: '0.74rem' }}
                  onClick={() =>
                    setEditing((p) => ({
                      ...p,
                      ingredientGroups: p.ingredientGroups.map((g, gIdx) =>
                        gIdx === gi ? { ...g, items: [...g.items, { item: '' }] } : g
                      ),
                    }))
                  }
                >
                  <Plus size={12} /> Ingrediente
                </button>
              </div>
            ))}
          </section>

          {/* 5. Steps Builder */}
          <section className="lab-editor-section">
            <h3>
              <span>Modo de Preparo</span>
              <button
                type="button"
                className="kapp-chip"
                onClick={() =>
                  setEditing((p) => ({
                    ...p,
                    stepGroups: [...p.stepGroups, { title: 'Nova Etapa', steps: [''] }],
                  }))
                }
              >
                <Plus size={13} /> Etapa
              </button>
            </h3>

            {editing.stepGroups.map((group, sgIdx) => (
              <div key={sgIdx} style={{ marginBottom: '0.9rem' }}>
                <div style={{ display: 'flex', gap: '0.45rem', marginBottom: '0.45rem' }}>
                  <input
                    value={group.title ?? ''}
                    placeholder="Título da etapa"
                    onChange={(e) =>
                      setEditing((p) => ({
                        ...p,
                        stepGroups: p.stepGroups.map((g, idx) =>
                          idx === sgIdx ? { ...g, title: e.target.value } : g
                        ),
                      }))
                    }
                    style={{
                      flex: 1,
                      border: '1px solid var(--kapp-border)',
                      borderRadius: 10,
                      padding: '0.36rem 0.65rem',
                      fontWeight: 700,
                      fontSize: '0.84rem',
                    }}
                  />
                  <button
                    type="button"
                    className="kapp-chip"
                    onClick={() =>
                      setEditing((p) => ({
                        ...p,
                        stepGroups: p.stepGroups.filter((_, idx) => idx !== sgIdx),
                      }))
                    }
                  >
                    <Trash2 size={12} />
                  </button>
                </div>

                {group.steps.map((step, sIdx) => {
                  const detected = extractStepSmartTimer(step);
                  return (
                    <div key={sIdx} className="lab-step-row">
                      <span
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: '50%',
                          background: 'var(--kapp-coral-pale)',
                          color: 'var(--kapp-coral-deep)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginTop: 4,
                        }}
                      >
                        {sIdx + 1}
                      </span>
                      <div>
                        <textarea
                          rows={2}
                          value={step}
                          onChange={(e) =>
                            setEditing((p) => ({
                              ...p,
                              stepGroups: p.stepGroups.map((g, gi) =>
                                gi === sgIdx
                                  ? {
                                      ...g,
                                      steps: g.steps.map((st, ii) =>
                                        ii === sIdx ? e.target.value : st
                                      ),
                                    }
                                  : g
                              ),
                            }))
                          }
                          style={{
                            width: '100%',
                            border: '1px solid var(--kapp-border)',
                            borderRadius: 12,
                            padding: '0.48rem 0.68rem',
                            fontSize: '0.86rem',
                            fontFamily: 'var(--font-sans)',
                          }}
                        />
                        {detected && (
                          <small
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.68rem',
                              color: '#1f6d4f',
                            }}
                          >
                            Timer detetado: {detected.label}
                          </small>
                        )}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <button
                          type="button"
                          disabled={sIdx === 0}
                          onClick={() =>
                            setEditing((p) => ({
                              ...p,
                              stepGroups: p.stepGroups.map((g, gi) => {
                                if (gi !== sgIdx) return g;
                                const arr = [...g.steps];
                                [arr[sIdx - 1], arr[sIdx]] = [arr[sIdx], arr[sIdx - 1]];
                                return { ...g, steps: arr };
                              }),
                            }))
                          }
                          style={{ border: '1px solid var(--kapp-border)', background: '#fff', borderRadius: 8, cursor: 'pointer' }}
                          aria-label="Subir passo"
                        >
                          <ChevronUp size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={sIdx === group.steps.length - 1}
                          onClick={() =>
                            setEditing((p) => ({
                              ...p,
                              stepGroups: p.stepGroups.map((g, gi) => {
                                if (gi !== sgIdx) return g;
                                const arr = [...g.steps];
                                [arr[sIdx + 1], arr[sIdx]] = [arr[sIdx], arr[sIdx + 1]];
                                return { ...g, steps: arr };
                              }),
                            }))
                          }
                          style={{ border: '1px solid var(--kapp-border)', background: '#fff', borderRadius: 8, cursor: 'pointer' }}
                          aria-label="Descer passo"
                        >
                          <ChevronDown size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditing((p) => ({
                              ...p,
                              stepGroups: p.stepGroups.map((g, gi) =>
                                gi === sgIdx
                                  ? { ...g, steps: g.steps.filter((_, ii) => ii !== sIdx) }
                                  : g
                              ),
                            }))
                          }
                          style={{ border: '1px solid var(--kapp-border)', background: '#fff', borderRadius: 8, cursor: 'pointer', color: '#d94d32' }}
                          aria-label="Remover passo"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  );
                })}

                <button
                  type="button"
                  className="kapp-chip"
                  style={{ padding: '0.28rem 0.65rem', fontSize: '0.74rem' }}
                  onClick={() =>
                    setEditing((p) => ({
                      ...p,
                      stepGroups: p.stepGroups.map((g, gi) =>
                        gi === sgIdx ? { ...g, steps: [...g.steps, ''] } : g
                      ),
                    }))
                  }
                >
                  <Plus size={12} /> Passo
                </button>
              </div>
            ))}
          </section>

          {/* 6. Notes, Links & Hashtags */}
          <section className="lab-editor-section" style={{ marginBottom: 0 }}>
            <h3>Notas, Ligações &amp; Hashtags</h3>
            <div className="kapp-field">
              <label htmlFor="lab-quote">Legenda / Citação Literal</label>
              <textarea
                id="lab-quote"
                rows={2}
                value={editing.verbatimQuote ?? ''}
                onChange={(e) => setEditing((p) => ({ ...p, verbatimQuote: e.target.value }))}
              />
            </div>
            <div className="kapp-field" style={{ marginTop: '0.65rem' }}>
              <label htmlFor="lab-tip">Nota / Empratamento Original</label>
              <textarea
                id="lab-tip"
                rows={2}
                value={editing.servingTip ?? ''}
                onChange={(e) => setEditing((p) => ({ ...p, servingTip: e.target.value }))}
              />
            </div>
            <div className="lab-grid-2" style={{ marginTop: '0.65rem' }}>
              <div className="kapp-field">
                <label htmlFor="lab-fb">URL Facebook</label>
                <input
                  id="lab-fb"
                  value={editing.facebookUrl}
                  onChange={(e) => setEditing((p) => ({ ...p, facebookUrl: e.target.value }))}
                />
              </div>
              <div className="kapp-field">
                <label htmlFor="lab-reel">URL Reel (opcional)</label>
                <input
                  id="lab-reel"
                  value={editing.reelUrl ?? ''}
                  onChange={(e) => setEditing((p) => ({ ...p, reelUrl: e.target.value || undefined }))}
                />
              </div>
            </div>
            <div className="kapp-field" style={{ marginTop: '0.65rem' }}>
              <label htmlFor="lab-tags">Hashtags</label>
              <input
                id="lab-tags"
                value={hashtagsRaw}
                onChange={(e) => setHashtagsRaw(e.target.value)}
                placeholder="#ReceitasDaBenelga #Angola"
              />
            </div>
          </section>
        </main>

        {/* RIGHT COLUMN — Live Dribbble iPhone Simulator & Publish */}
        <aside
          className={`lab-panel lab-panel-sticky ${
            mobilePane !== 'preview' ? 'lab-col-hidden-mobile' : ''
          }`}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.7rem' }}>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.96rem' }}>
              Pré-visualização ao Vivo
            </strong>
            <div className="kapp-scale-row">
              <button
                type="button"
                className={`kapp-scale-btn ${simMode === 'card' ? 'is-active' : ''}`}
                onClick={() => setSimMode('card')}
              >
                Cartão
              </button>
              <button
                type="button"
                className={`kapp-scale-btn ${simMode === 'player' ? 'is-active' : ''}`}
                onClick={() => setSimMode('player')}
              >
                Player
              </button>
            </div>
          </div>

          <div className="lab-iphone-bezel">
            <div className="lab-iphone-notch" />
            <div className="lab-iphone-screen">
              {simMode === 'card' ? (
                <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div className="kapp-pastel-card is-coral" style={{ cursor: 'default' }}>
                    <h4 className="kapp-pastel-title" style={{ fontSize: '1.15rem' }}>
                      {editing.shortTitle || editing.title || 'Título da Receita'}
                    </h4>
                    <span className="kapp-pastel-meta">
                      {editing.servingsBase ? `${Math.max(1, Math.round(editing.servingsBase * simScale))} ${editing.servingsLabel ?? 'doses'}` : editing.datePosted}
                    </span>
                    <div style={{ marginTop: '0.65rem' }}>
                      <img
                        src={resolvePreviewSrc(editing.images[0] || 'images/benelga/gallery-nov20.webp')}
                        alt=""
                        style={{
                          width: '100%',
                          height: 145,
                          objectFit: 'cover',
                          borderRadius: 18,
                          border: '2px solid rgba(255,255,255,0.85)',
                        }}
                      />
                    </div>
                  </div>
                  <div style={{ background: '#fff', borderRadius: 18, padding: '0.75rem 0.9rem' }}>
                    <small style={{ fontFamily: 'var(--font-compact)', fontWeight: 700, color: 'var(--kapp-ink-muted)', textTransform: 'uppercase' }}>
                      Teste de Doses ({simScale}×)
                    </small>
                    <div className="kapp-scale-row" style={{ marginTop: '0.35rem' }}>
                      {[0.5, 1, 2, 3].map((m) => (
                        <button
                          key={m}
                          type="button"
                          className={`kapp-scale-btn ${simScale === m ? 'is-active' : ''}`}
                          onClick={() => setSimScale(m)}
                        >
                          {m === 0.5 ? '½×' : `${m}×`}
                        </button>
                      ))}
                    </div>
                    <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1.1rem', fontSize: '0.76rem', color: 'var(--kapp-ink-soft)' }}>
                      {editing.ingredientGroups
                        .flatMap((g) => g.items)
                        .filter((i) => i.item.trim())
                        .slice(0, 4)
                        .map((ing, idx) => {
                          const q =
                            ing.amount !== undefined
                              ? formatSmartQuantity(ing.amount, ing.unit, simScale)
                              : null;
                          return (
                            <li key={idx}>
                              {q ? <strong>{q.qtyText} {q.unitText} </strong> : null}
                              {ing.item}
                            </li>
                          );
                        })}
                    </ul>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <img
                    src={resolvePreviewSrc(editing.images[0] || 'images/benelga/gallery-nov20.webp')}
                    alt=""
                    style={{ width: '100%', height: 150, objectFit: 'cover' }}
                  />
                  <div style={{ padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <small style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--kapp-ink-muted)' }}>
                          Passo 1 / {Math.max(1, totalSimSteps)}
                        </small>
                        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.05rem' }}>
                          {editing.shortTitle || 'Receita'}
                        </div>
                      </div>
                      <span className="kapp-coral-play-btn" style={{ width: 40, height: 40 }}>
                        <Play size={16} fill="currentColor" />
                      </span>
                    </div>
                    <div className="kapp-coral-progress" style={{ margin: '0.2rem 0' }}>
                      <div
                        className="kapp-coral-progress-fill"
                        style={{ width: `${Math.round(100 / Math.max(1, totalSimSteps))}%` }}
                      />
                    </div>
                    <div style={{ background: '#fff', borderRadius: 14, padding: '0.65rem 0.8rem', fontSize: '0.8rem', lineHeight: 1.45 }}>
                      {firstStepText}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Primary Publish Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginTop: '1rem' }}>
            <button
              type="button"
              className="kapp-btn-coral"
              disabled={publishing}
              onClick={() => void handlePublishClick()}
              style={{ width: '100%' }}
            >
              <Rocket size={16} />
              <span>{publishing ? 'A publicar…' : 'Enviar para o Site & App Agora'}</span>
            </button>

            <button
              type="button"
              className="kapp-btn-ghost"
              onClick={() => void handleSaveDraftClick()}
              style={{ width: '100%' }}
            >
              <Check size={15} />
              <span>Guardar Rascunho</span>
            </button>
          </div>

          {statusMsg && (
            <div className={`lab-toast ${statusMsg.ok ? '' : 'is-err'}`} role="status">
              <span>{statusMsg.message}</span>
              {statusMsg.ok && (
                <div style={{ display: 'flex', gap: '0.45rem' }}>
                  <button
                    type="button"
                    className="kapp-chip"
                    style={{ padding: '0.25rem 0.65rem', fontSize: '0.72rem' }}
                    onClick={onGoToSite}
                  >
                    Ver no Site
                  </button>
                  <button
                    type="button"
                    className="kapp-chip"
                    style={{ padding: '0.25rem 0.65rem', fontSize: '0.72rem' }}
                    onClick={onGoToApp}
                  >
                    Ver na App
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Settings / Connected Account, Analytics & Backup */}
          {showSettings && (
            <div className="lab-settings-drawer">
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.92rem' }}>
                Conta Ligada (Auto-Sync Cloud)
              </strong>
              <small style={{ color: 'var(--kapp-ink-muted)', fontSize: '0.76rem', lineHeight: 1.4 }}>
                Sessão iniciada como <strong>{auth.user.email}</strong>. Todas as alterações
                sincronizam automaticamente com <code>receitasdabenelga.com</code>, App e APK.
              </small>
              <button
                type="button"
                className="kapp-chip"
                onClick={() => void auth.signOut()}
                style={{ alignSelf: 'flex-start' }}
              >
                <LogOut size={13} />
                <span>Terminar sessão Google</span>
              </button>

              <div style={{ borderTop: '1px dashed var(--kapp-border)', paddingTop: '0.65rem' }}>
                <strong style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: '0.86rem', marginBottom: '0.35rem' }}>
                  Anúncios &amp; Analytics (Opcional)
                </strong>
                <div className="kapp-field" style={{ marginBottom: '0.4rem' }}>
                  <label htmlFor="lab-meta-px">Meta Pixel ID</label>
                  <input
                    id="lab-meta-px"
                    type="text"
                    placeholder="Ex: 123456789012345"
                    value={adsDraft.metaPixelId}
                    onChange={(e) => setAdsDraft((p) => ({ ...p, metaPixelId: e.target.value }))}
                  />
                </div>
                <div className="kapp-field" style={{ marginBottom: '0.4rem' }}>
                  <label htmlFor="lab-ga4-id">Google Analytics 4 (G-...)</label>
                  <input
                    id="lab-ga4-id"
                    type="text"
                    placeholder="Ex: G-XXXXXXXXXX"
                    value={adsDraft.ga4Id}
                    onChange={(e) => setAdsDraft((p) => ({ ...p, ga4Id: e.target.value }))}
                  />
                </div>
                <div className="kapp-field" style={{ marginBottom: '0.4rem' }}>
                  <label htmlFor="lab-gads-id">Google Ads (AW-...)</label>
                  <input
                    id="lab-gads-id"
                    type="text"
                    placeholder="AW-123456789"
                    value={adsDraft.googleAdsId}
                    onChange={(e) => setAdsDraft((p) => ({ ...p, googleAdsId: e.target.value }))}
                  />
                </div>
                <div className="kapp-field" style={{ marginBottom: '0.45rem' }}>
                  <label htmlFor="lab-gads-lbl">Label de Conversão</label>
                  <input
                    id="lab-gads-lbl"
                    type="text"
                    placeholder="AbC123..."
                    value={adsDraft.googleAdsConversionLabel}
                    onChange={(e) =>
                      setAdsDraft((p) => ({ ...p, googleAdsConversionLabel: e.target.value }))
                    }
                  />
                </div>
                <div className="kapp-field" style={{ marginBottom: '0.45rem' }}>
                  <label htmlFor="lab-adsense-id">Google AdSense (ca-pub-...)</label>
                  <input
                    id="lab-adsense-id"
                    type="text"
                    placeholder="ca-pub-0000000000000000"
                    value={adsDraft.adsenseClientId ?? ''}
                    onChange={(e) =>
                      setAdsDraft((p) => ({ ...p, adsenseClientId: e.target.value }))
                    }
                  />
                </div>
                <button
                  type="button"
                  className="kapp-chip"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={async () => {
                    const res = await onPublishSiteSettings({
                      ...siteSettings,
                      ads: {
                        metaPixelId: adsDraft.metaPixelId.trim(),
                        ga4Id: adsDraft.ga4Id.trim().toUpperCase(),
                        googleAdsId: adsDraft.googleAdsId.trim().toUpperCase(),
                        googleAdsConversionLabel: adsDraft.googleAdsConversionLabel.trim(),
                        adsenseClientId: (adsDraft.adsenseClientId ?? '').trim(),
                      },
                    });
                    setAdsMsg(res.ok ? 'IDs guardados com sucesso!' : res.message);
                  }}
                >
                  Guardar IDs no Site
                </button>
                {adsMsg && (
                  <small style={{ display: 'block', marginTop: '0.3rem', fontSize: '0.72rem', color: 'var(--kapp-ink-soft)' }}>
                    {adsMsg}
                  </small>
                )}
              </div>

              <div style={{ borderTop: '1px dashed var(--kapp-border)', paddingTop: '0.65rem' }}>
                <strong style={{ display: 'block', fontFamily: 'var(--font-display)', fontSize: '0.86rem', marginBottom: '0.25rem' }}>
                  Contactos Medidos (Esta Semana)
                </strong>
                <small style={{ display: 'block', fontSize: '0.74rem', color: 'var(--kapp-ink-soft)', lineHeight: 1.4, marginBottom: '0.45rem' }}>
                  Esta semana: <strong>{growthMetrics.thisWeekContacts}</strong>{' '}
                  {growthMetrics.thisWeekContacts === 1 ? 'contacto' : 'contactos'} (WhatsApp:{' '}
                  {growthMetrics.byChannel.whatsapp} · Form: {growthMetrics.byChannel.form} ·
                  Outros:{' '}
                  {growthMetrics.byChannel.facebook +
                    growthMetrics.byChannel.youtube +
                    growthMetrics.byChannel.email}
                  )
                </small>
                <button type="button" className="kapp-chip" onClick={growthMetrics.exportCsv}>
                  <Download size={13} /> Exportar CSV
                </button>
              </div>

              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button type="button" className="kapp-chip" onClick={onExportJson}>
                  <Download size={13} /> Exportar JSON
                </button>
                <button
                  type="button"
                  className="kapp-chip"
                  onClick={() => importInputRef.current?.click()}
                >
                  <Upload size={13} /> Importar JSON
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json"
                  style={{ display: 'none' }}
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const txt = await f.text();
                    const res = await onImportJson(txt);
                    setStatusMsg(res);
                  }}
                />
              </div>
            </div>
          )}
        </aside>
      </div>
        </>
      )}
    </div>
  );
};
