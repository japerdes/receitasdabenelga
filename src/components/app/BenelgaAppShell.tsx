import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CookingPot,
  Download,
  FlaskConical,
  Home,
  LogOut,
  Search,
  Smartphone,
  Timer,
} from 'lucide-react';
import { PAGE_INFO, Recipe } from '../../data/benelgaData';
import {
  PendingLabImage,
  PublishOutcome,
  SiteSettingsPayload,
  SyncStatus,
} from '../../utils/catalogStore';
import { GoogleAuthState } from '../../utils/firebaseCloud';
import { toThumb } from '../../utils/media';
import { formatCountdown, playTimerChime } from '../../utils/smartKitchen';
import { KitchenPublicApp, PublicAppTab } from './KitchenPublicApp';
import { ActiveLabTimer } from './KitchenToolsPanel';
import { OwnerLabStudio } from './OwnerLabStudio';
import '../../styles/kitchenApp.css';

interface BenelgaAppShellProps {
  mode: 'app' | 'lab';
  onModeChange: (mode: 'site' | 'app' | 'lab') => void;
  recipes: Recipe[];
  allRecipes: Recipe[];
  hiddenIds: string[];
  drafts: Recipe[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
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
  auth: GoogleAuthState;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

export const BenelgaAppShell: React.FC<BenelgaAppShellProps> = ({
  mode,
  onModeChange,
  recipes,
  allRecipes,
  hiddenIds,
  drafts,
  savedIds,
  onToggleSave,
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
  auth,
}) => {
  const [appTab, setAppTab] = useState<PublicAppTab>('discover');
  const [playerResetKey, setPlayerResetKey] = useState(0);
  const [timers, setTimers] = useState<ActiveLabTimer[]>([]);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const navigateAppTab = (tab: PublicAppTab) => {
    onModeChange('app');
    setAppTab(tab);
    setPlayerResetKey((k) => k + 1);
  };

  // Listen for PWA install prompt
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  // Global concurrent countdown loop (persists while switching App tabs or Lab!)
  const hasRunning = timers.some((t) => t.running);
  useEffect(() => {
    if (!hasRunning) return;
    const id = window.setInterval(() => {
      setTimers((prev) =>
        prev.map((t) => {
          if (!t.running) return t;
          if (t.remainingSec <= 1) {
            playTimerChime();
            return { ...t, remainingSec: 0, running: false };
          }
          return { ...t, remainingSec: t.remainingSec - 1 };
        })
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [hasRunning]);

  const handleAddTimer = (label: string, seconds: number) => {
    setTimers((prev) => [
      {
        id: `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        label,
        totalSec: seconds,
        remainingSec: seconds,
        running: true,
      },
      ...prev,
    ]);
  };

  const nextTimer = timers.find((t) => t.running) ?? timers[0];

  return (
    <div className={`kapp-shell ${mode === 'lab' ? 'is-lab-mode' : ''}`}>
      <header className="kapp-topbar">
        <div className="kapp-topbar-left">
          <button
            type="button"
            className="kapp-back-btn"
            onClick={() => onModeChange('site')}
          >
            <ArrowLeft size={15} />
            <span>Blogue</span>
          </button>

          <div className="kapp-brand-mini">
            <img src={toThumb(PAGE_INFO.avatar)} alt={PAGE_INFO.creator} />
            <div>
              <strong>Receitas da Benelga</strong>
              <span>{mode === 'lab' && auth.isOwner ? 'Laboratório' : 'App da Cozinha'}</span>
            </div>
          </div>
        </div>

        {auth.isOwner && (
          <div className="kapp-mode-segment" role="tablist" aria-label="Alternar entre App e Laboratório">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'app'}
              className={`kapp-mode-pill ${mode === 'app' ? 'is-active' : ''}`}
              onClick={() => onModeChange('app')}
            >
              <CookingPot size={15} />
              <span>App da Cozinha</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'lab'}
              className={`kapp-mode-pill is-lab ${mode === 'lab' ? 'is-active' : ''}`}
              onClick={() => onModeChange('lab')}
            >
              <FlaskConical size={15} />
              <span>Laboratório</span>
            </button>
          </div>
        )}

        <div className="kapp-topbar-right">
          {nextTimer && (
            <button
              type="button"
              className="kapp-timer-chip"
              onClick={() => navigateAppTab('tools')}
              title="Abrir temporizadores"
            >
              <Timer size={13} />
              <span>{formatCountdown(nextTimer.remainingSec)}</span>
            </button>
          )}

          {!auth.isNativeApk && (
            <a
              href="./downloads/Receitas-da-Benelga.apk"
              download="Receitas-da-Benelga.apk"
              className="kapp-install-btn"
              title="Descarregar aplicação Android (.apk)"
            >
              <Smartphone size={13} />
              <span>APK</span>
            </a>
          )}

          {auth.user ? (
            <button
              type="button"
              className="kapp-back-btn"
              onClick={() => void auth.signOut()}
              title="Terminar sessão"
              style={{ padding: '0.32rem 0.72rem 0.32rem 0.38rem' }}
            >
              {auth.user.photoURL && (
                <img
                  src={auth.user.photoURL}
                  alt={auth.user.displayName || 'Google'}
                  style={{ width: 22, height: 22, borderRadius: '50%', objectFit: 'cover' }}
                />
              )}
              <span>{auth.user.displayName?.split(' ')[0] || 'Conta'}</span>
              <LogOut size={12} />
            </button>
          ) : (
            auth.isConfigured && (
              <button
                type="button"
                className="kapp-back-btn"
                onClick={() => void auth.signIn()}
                title="Iniciar sessão para sincronizar favoritos"
              >
                <span>Entrar</span>
              </button>
            )
          )}

          {installPrompt && !auth.isNativeApk && (
            <button
              type="button"
              className="kapp-install-btn"
              onClick={async () => {
                await installPrompt.prompt();
                setInstallPrompt(null);
              }}
            >
              <Download size={13} />
              <span>Instalar</span>
            </button>
          )}
        </div>
      </header>

      {mode === 'app' ? (
        <KitchenPublicApp
          recipes={recipes}
          activeTab={appTab}
          onTabChange={setAppTab}
          resetPlayerKey={playerResetKey}
          savedIds={savedIds}
          onToggleSave={onToggleSave}
          timers={timers}
          onAddTimer={handleAddTimer}
          onToggleTimer={(id) =>
            setTimers((prev) =>
              prev.map((t) => (t.id === id ? { ...t, running: !t.running } : t))
            )
          }
          onAdjustTimer={(id, delta) =>
            setTimers((prev) =>
              prev.map((t) =>
                t.id === id
                  ? {
                      ...t,
                      remainingSec: Math.max(0, t.remainingSec + delta),
                      totalSec: Math.max(t.totalSec, t.remainingSec + delta),
                    }
                  : t
              )
            )
          }
          onRemoveTimer={(id) => setTimers((prev) => prev.filter((t) => t.id !== id))}
          onOpenLab={() => onModeChange('lab')}
          whatsapp={siteSettings.whatsapp}
          isOwner={auth.isOwner}
        />
      ) : (
        <OwnerLabStudio
          allRecipes={allRecipes}
          hiddenIds={hiddenIds}
          drafts={drafts}
          syncStatus={syncStatus}
          onPublishRecipe={onPublishRecipe}
          onToggleHideRecipe={onToggleHideRecipe}
          onToggleFeaturedRecipe={onToggleFeaturedRecipe}
          onDeleteCustomRecipe={onDeleteCustomRecipe}
          onSaveDraft={onSaveDraft}
          onDeleteDraft={onDeleteDraft}
          onExportJson={onExportJson}
          onImportJson={onImportJson}
          isBaseRecipe={isBaseRecipe}
          siteSettings={siteSettings}
          onPublishSiteSettings={onPublishSiteSettings}
          onGoToSite={() => onModeChange('site')}
          onGoToApp={() => {
            setAppTab('discover');
            onModeChange('app');
          }}
          auth={auth}
        />
      )}

      {/* Dribbble Floating Frosted-Glass 5-Icon Bottom Dock */}
      <nav className="kapp-bottom-dock" aria-label="Navegação da App">
        <button
          type="button"
          className={`kapp-dock-btn ${mode === 'app' && appTab === 'discover' ? 'is-active' : ''}`}
          aria-label="Descobrir"
          title="Descobrir"
          onClick={() => navigateAppTab('discover')}
        >
          <Home size={20} />
        </button>

        <button
          type="button"
          className={`kapp-dock-btn ${mode === 'app' && appTab === 'search' ? 'is-active' : ''}`}
          aria-label="Procurar"
          title="Procurar"
          onClick={() => navigateAppTab('search')}
        >
          <Search size={20} />
        </button>

        <button
          type="button"
          className={`kapp-dock-btn ${mode === 'app' && appTab === 'tools' ? 'is-active' : ''}`}
          aria-label="Utensílios de Cozinha"
          title="Utensílios de Cozinha"
          onClick={() => navigateAppTab('tools')}
        >
          <CookingPot size={20} />
          {timers.length > 0 && <span className="kapp-dock-badge">{timers.length}</span>}
        </button>

        <button
          type="button"
          className={`kapp-dock-btn ${mode === 'app' && appTab === 'saved' ? 'is-active' : ''}`}
          aria-label="Guardadas"
          title="Guardadas"
          onClick={() => navigateAppTab('saved')}
        >
          <Bookmark size={20} />
          {savedIds.length > 0 && <span className="kapp-dock-badge">{savedIds.length}</span>}
        </button>

        {auth.isOwner && (
          <button
            type="button"
            className={`kapp-dock-btn ${mode === 'lab' ? 'is-active' : ''}`}
            aria-label="Laboratório"
            title="Laboratório"
            onClick={() => onModeChange('lab')}
          >
            <FlaskConical size={20} />
          </button>
        )}
      </nav>
    </div>
  );
};
