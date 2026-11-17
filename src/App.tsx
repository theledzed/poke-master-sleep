import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Pokemon, SnorlaxConfig, OptimizedTeamResult, MidWeekProgress, PushNotificationConfig } from './types/pokemon';
import { optimizeTeam } from './services/optimizer';
import { Navbar, ActiveTab } from './components/Navbar';
import { SnorlaxSetup } from './components/SnorlaxSetup';
import { TeamOptimizerView } from './components/TeamOptimizerView';
import { TeamSimulatorView } from './components/TeamSimulatorView';
import { PokedexView } from './components/PokedexView';
import { RecipesView } from './components/RecipesView';
import { ExcelManager } from './components/ExcelManager';
import { PokemonModal } from './components/PokemonModal';
import { PushNotificationModal } from './components/PushNotificationModal';
import { PushNotificationBanner } from './components/PushNotificationBanner';
import { mergeWithDefaultPushConfig } from './services/pushNotificationService';
import { WeatherBackground, WeatherMode, getAutoWeather } from './components/WeatherBackground';
import {
  ProfileId,
  SyncStatus,
  loadProfileData,
  saveProfileData,
  getProfileFromLocal,
  saveProfileToLocal,
  queueProfileSave,
  cancelPendingSave,
  isSupabaseConfigured,
  STORAGE_KEY_ACTIVE_PROFILE
} from './services/supabase';
import { PwaUpdatePrompt } from './components/PwaUpdatePrompt';
import { PwaInstallPrompt } from './components/PwaInstallPrompt';
import { SpriteStyle } from './services/pokeApiService';
import { CardViewMode } from './components/ViewSettingsDropdown';
import { PreFilledPokemonData } from './services/ocrService';

const STORAGE_KEY_WEATHER = 'sleep_master_weather_v1';

export const App: React.FC = () => {
  // Active Profile ('cris' | 'ady')
  const [activeProfile, setActiveProfile] = useState<ProfileId>(() => {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem(STORAGE_KEY_ACTIVE_PROFILE);
        if (saved === 'cris' || saved === 'ady') {
          return saved as ProfileId;
        }
      }
    } catch (e) {
      // ignore
    }
    return 'cris';
  });

  // Cloud Sync Status ('local' | 'syncing' | 'synced' | 'error')
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => {
    return isSupabaseConfigured ? 'synced' : 'local';
  });

  // Load initial Pokemons from profile-specific LocalStorage (with legacy migration for Cris)
  const [pokemons, setPokemons] = useState<Pokemon[]>(() => {
    return getProfileFromLocal(activeProfile).pokemons;
  });

  // Load initial Snorlax Config from profile-specific LocalStorage
  const [config, setConfig] = useState<SnorlaxConfig>(() => {
    return getProfileFromLocal(activeProfile).config;
  });

  // Weather state (Morning, Afternoon, Night, Rain)
  const [weather, setWeather] = useState<WeatherMode>(() => {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem(STORAGE_KEY_WEATHER);
        if (saved && ['morning', 'afternoon', 'night', 'rain'].includes(saved)) {
          return saved as WeatherMode;
        }
      }
    } catch (e) {
      // ignore
    }
    return getAutoWeather();
  });

  // Keep root HTML element synchronized with atmospheric weather theme
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme-weather', weather);
    }
  }, [weather]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('optimizer');
  const [optimizedResults, setOptimizedResults] = useState<OptimizedTeamResult[]>([]);
  const [isCalculating, setIsCalculating] = useState(false);
  const [spriteStyle, setSpriteStyle] = useState<SpriteStyle>(() => {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('pokesleep_sprite_style');
        if (saved === 'showdown' || saved === 'sleep' || saved === 'sleep_full' || saved === 'artwork') {
          return saved as SpriteStyle;
        }
      }
    } catch (e) {}
    return 'sleep';
  });

  const handleSpriteStyleChange = useCallback((newStyle: SpriteStyle) => {
    setSpriteStyle(newStyle);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('pokesleep_sprite_style', newStyle);
      }
    } catch (e) {}
  }, []);

  const [cardViewMode, setCardViewMode] = useState<CardViewMode>(() => {
    try {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem('pokesleep_card_view_mode');
        if (saved === 'compact' || saved === 'detailed') {
          return saved as CardViewMode;
        }
      }
    } catch (e) {}
    return 'compact';
  });

  const handleCardViewModeChange = useCallback((mode: CardViewMode) => {
    setCardViewMode(mode);
    try {
      localStorage.setItem('pokesleep_card_view_mode', mode);
    } catch (e) {}
  }, []);

  const [pokedexViewMode, setPokedexViewMode] = useState<'cards' | 'audit'>('cards');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pokemonToEdit, setPokemonToEdit] = useState<Pokemon | null>(null);
  const [preFillPokemonData, setPreFillPokemonData] = useState<PreFilledPokemonData | null>(null);
  const [isPushModalOpen, setIsPushModalOpen] = useState(false);
  const [pushToastMsg, setPushToastMsg] = useState<string | null>(null);

  // Background cloud fetch on initial mount
  useEffect(() => {
    if (isSupabaseConfigured) {
      setSyncStatus('syncing');
      loadProfileData(activeProfile)
        .then((profileData) => {
          if (profileData && Array.isArray(profileData.pokemons)) {
            setPokemons(profileData.pokemons);
            setConfig(profileData.config);
            setSyncStatus(profileData.isCloud ? 'synced' : 'local');
          }
        })
        .catch((err) => {
          console.warn('Initial cloud sync error:', err);
          setSyncStatus('error');
        });
    }
  }, []);

  // Auto-sync whenever pokemons or config change
  const isInitialMount = useRef(true);
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    queueProfileSave(activeProfile, pokemons, config, setSyncStatus);
  }, [pokemons, config, activeProfile]);

  // Profile switch handler
  const handleSelectProfile = useCallback(async (newProfile: ProfileId) => {
    if (newProfile === activeProfile) return;

    // 1. Cancel pending cloud sync timer & persist current profile to local
    cancelPendingSave();
    saveProfileToLocal(activeProfile, pokemons, config);

    // 2. Load target profile immediately from LocalStorage (0ms UI lag)
    const targetLocal = getProfileFromLocal(newProfile);

    // 3. Update active profile state & localStorage key
    try {
      localStorage.setItem(STORAGE_KEY_ACTIVE_PROFILE, newProfile);
    } catch (e) {
      // ignore
    }
    setActiveProfile(newProfile);
    setPokemons(targetLocal.pokemons);
    setConfig(targetLocal.config);

    // 4. Asynchronously fetch latest data from Supabase Cloud if configured
    if (isSupabaseConfigured) {
      setSyncStatus('syncing');
      try {
        const cloudData = await loadProfileData(newProfile);
        if (cloudData && Array.isArray(cloudData.pokemons)) {
          setPokemons(cloudData.pokemons);
          setConfig(cloudData.config);
          setSyncStatus(cloudData.isCloud ? 'synced' : 'local');
        }
      } catch (err) {
        console.warn('Error fetching cloud profile on switch:', err);
        setSyncStatus('error');
      }
    } else {
      setSyncStatus('local');
    }
  }, [activeProfile, pokemons, config]);

  // Run optimizer
  const handleRunOptimizer = useCallback(() => {
    setIsCalculating(true);
    // Slight timeout so UI shows spinner immediately
    setTimeout(() => {
      try {
        const topTeams = optimizeTeam(pokemons, config, 3);
        setOptimizedResults(topTeams);
      } catch (err) {
        console.error('Error running optimizer', err);
      } finally {
        setIsCalculating(false);
      }
    }, 50);
  }, [pokemons, config]);

  // Run on mount or when pokemons or config change
  useEffect(() => {
    handleRunOptimizer();
  }, [handleRunOptimizer]);

  // Handle save Pokemon (add or edit)
  const handleSavePokemon = (pokemonData: Pokemon) => {
    setPokemons(prev => {
      const existingIndex = prev.findIndex(p => p.id === pokemonData.id);
      let updated: Pokemon[];
      if (existingIndex >= 0) {
        updated = [...prev];
        updated[existingIndex] = pokemonData;
      } else {
        updated = [pokemonData, ...prev];
      }
      // Save immediately to local storage and sync to cloud without delay
      saveProfileData(activeProfile, updated, config).then(res => {
        if (res.cloudSynced) setSyncStatus('synced');
      });
      return updated;
    });
  };

  const handleEditPokemon = (pokemon: Pokemon) => {
    setPokemonToEdit(pokemon);
    setPreFillPokemonData(null);
    setIsModalOpen(true);
  };

  const handleAddNewPokemon = () => {
    setPokemonToEdit(null);
    setPreFillPokemonData(null);
    setIsModalOpen(true);
  };

  const handleScanPokemonSuccess = useCallback((prefill: PreFilledPokemonData) => {
    setPokemonToEdit(null);
    setPreFillPokemonData(prefill);
    setIsModalOpen(true);
  }, []);

  // Update recipe level handler
  const handleUpdateRecipeLevel = useCallback((recipeName: string, level: number) => {
    setConfig(prev => ({
      ...prev,
      recipeLevels: {
        ...(prev.recipeLevels || {}),
        [recipeName]: level
      }
    }));
  }, []);

  // Update batch recipe levels handler
  const handleUpdateAllRecipeLevels = useCallback((newLevels: Record<string, number>) => {
    setConfig(prev => ({
      ...prev,
      recipeLevels: {
        ...(prev.recipeLevels || {}),
        ...newLevels
      }
    }));
  }, []);

  // Update area bonus handler
  const handleUpdateAreaBonus = useCallback((bonus: number) => {
    setConfig(prev => ({
      ...prev,
      areaBonus: bonus
    }));
  }, []);

  // Toggle Good Camp Ticket handler
  const handleToggleGoodCampTicket = useCallback(() => {
    setConfig(prev => ({
      ...prev,
      goodCampTicket: !prev.goodCampTicket
    }));
  }, []);

  // Set active in-game team handler
  const handleSetCurrentTeam = useCallback((pokemonIds: string[], teamName?: string) => {
    setConfig(prev => ({
      ...prev,
      currentTeam: {
        pokemonIds,
        teamName: teamName || 'Mi Equipo Actual',
        updatedAt: new Date().toISOString()
      }
    }));
  }, []);

  // Push Notification Configuration & Bag Timer Reset handlers
  const handleUpdatePushConfig = useCallback(
    (nextPushConfig: PushNotificationConfig) => {
      setConfig((prev) => {
        const updatedConfig: SnorlaxConfig = {
          ...prev,
          pushConfig: nextPushConfig
        };
        saveProfileData(activeProfile, pokemons, updatedConfig).then((res) => {
          if (res.cloudSynced) setSyncStatus('synced');
        });
        return updatedConfig;
      });
    },
    [activeProfile, pokemons]
  );

  const handleBagCollectedReset = useCallback(
    (showToast = false) => {
      setConfig((prev) => {
        const mergedPush = mergeWithDefaultPushConfig(prev.pushConfig);
        const nextPush: PushNotificationConfig = {
          ...mergedPush,
          lastBagCollectedAt: new Date().toISOString()
        };
        delete nextPush.snoozedUntil;
        const updatedConfig: SnorlaxConfig = {
          ...prev,
          pushConfig: nextPush
        };
        saveProfileData(activeProfile, pokemons, updatedConfig).then((res) => {
          if (res.cloudSynced) setSyncStatus('synced');
        });
        return updatedConfig;
      });
      if (showToast) {
        setPushToastMsg('✅ ¡Reloj de bolsa reiniciado! Te avisaremos cuando vuelva a llenarse.');
        setTimeout(() => setPushToastMsg(null), 4500);
      }
    },
    [activeProfile, pokemons]
  );

  // Handle deep-links from Web Push notifications (?tab=recipes | ?tab=optimizer | ?push_action=bag-collected)
  // and live postMessage events from Service Worker
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const applyUrlParams = (urlStr: string) => {
      try {
        const parsed = new URL(urlStr, window.location.origin);
        const tabParam = parsed.searchParams.get('tab');
        const pushAction = parsed.searchParams.get('push_action');

        if (tabParam === 'recipes' || tabParam === 'optimizer' || tabParam === 'pokedex' || tabParam === 'simulator') {
          setActiveTab(tabParam as ActiveTab);
        }
        if (pushAction === 'bag-collected') {
          handleBagCollectedReset(true);
        }
        if (tabParam || pushAction) {
          window.history.replaceState({}, '', window.location.pathname);
        }
      } catch {
        // ignore URL parse issues
      }
    };

    applyUrlParams(window.location.href);

    const onSwMessage = (event: MessageEvent) => {
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'PUSH_BAG_COLLECTED') {
        handleBagCollectedReset(true);
      } else if (msg.type === 'PUSH_NAVIGATE' && msg.url) {
        applyUrlParams(msg.url);
      }
    };

    navigator.serviceWorker?.addEventListener('message', onSwMessage);
    return () => {
      navigator.serviceWorker?.removeEventListener('message', onSwMessage);
    };
  }, [handleBagCollectedReset]);

  // Mid-week progress calibration handler
  const handleUpdateMidWeekProgress = useCallback((progress: MidWeekProgress) => {
    setConfig(prev => {
      const updatedConfig: SnorlaxConfig = {
        ...prev,
        midWeekProgress: {
          ...progress,
          updatedAt: progress.updatedAt || new Date().toISOString(),
          isCalibrated: progress.isCalibrated ?? true
        }
      };
      saveProfileData(activeProfile, pokemons, updatedConfig).then(res => {
        if (res.cloudSynced) setSyncStatus('synced');
      });
      return updatedConfig;
    });
  }, [activeProfile, pokemons]);

  // Reset mid-week calibration to theoretical
  const handleResetMidWeekProgress = useCallback(() => {
    setConfig(prev => {
      const copy = { ...prev };
      delete copy.midWeekProgress;
      saveProfileData(activeProfile, pokemons, copy).then(res => {
        if (res.cloudSynced) setSyncStatus('synced');
      });
      return copy;
    });
  }, [activeProfile, pokemons]);

  // Delete / Transfer Pokemon handler
  const handleDeletePokemon = useCallback((id: string) => {
    setPokemons(prev => {
      const updated = prev.filter(p => p.id !== id);
      saveProfileData(activeProfile, updated, config).then(res => {
        if (res.cloudSynced) setSyncStatus('synced');
      });
      return updated;
    });
    setIsModalOpen(false);
    setPokemonToEdit(null);
  }, [activeProfile, config]);

  return (
    <div data-theme-weather={weather} className="min-h-screen text-slate-100 flex flex-col pb-24 md:pb-10 relative">
      {/* Dynamic Ambient Sky / Weather Background */}
      <WeatherBackground currentWeather={weather} onWeatherChange={setWeather} />

      {/* PWA Update Banner (Triggered when new version is deployed) */}
      <PwaUpdatePrompt />

      {/* PWA Install Banner & Guide (Android / iOS) */}
      <PwaInstallPrompt />

      {/* Push Action Confirmation Toast */}
      {pushToastMsg && (
        <div className="fixed top-16 sm:top-20 inset-x-4 z-50 flex justify-center pointer-events-none animate-fade-in">
          <div className="bg-emerald-950/90 backdrop-blur-xl border border-emerald-400/50 text-emerald-100 px-4 py-2.5 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 pointer-events-auto">
            <span>{pushToastMsg}</span>
          </div>
        </div>
      )}

      {/* Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pokemonCount={pokemons.length}
        currentWeather={weather}
        onWeatherChange={setWeather}
        activeProfile={activeProfile}
        onSelectProfile={handleSelectProfile}
        syncStatus={syncStatus}
        spriteStyle={spriteStyle}
        onSpriteStyleChange={handleSpriteStyleChange}
        cardViewMode={cardViewMode}
        onCardViewModeChange={handleCardViewModeChange}
        pokedexViewMode={pokedexViewMode}
        onPokedexViewModeChange={setPokedexViewMode}
        isPushEnabled={Boolean(config.pushConfig?.enabled && (config.pushConfig?.subscriptions?.length || 0) > 0)}
        onOpenPushModal={() => setIsPushModalOpen(true)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 pb-32 sm:pb-36 lg:pb-12">
        {/* TAB 1: OPTIMIZADOR */}
        {activeTab === 'optimizer' && (
          <div key="optimizer" className="animate-dreamy-tab-enter space-y-6">
            {/* Proactive Smart Push Notification Opt-in Banner */}
            <PushNotificationBanner
              activeProfile={activeProfile}
              pokemons={pokemons}
              config={config}
              onUpdatePushConfig={handleUpdatePushConfig}
              onOpenPushModal={() => setIsPushModalOpen(true)}
              onShowToast={(msg) => {
                setPushToastMsg(msg);
                setTimeout(() => setPushToastMsg(null), 5000);
              }}
            />

            <SnorlaxSetup
              config={config}
              onChangeConfig={setConfig}
              onRunOptimizer={handleRunOptimizer}
              isCalculating={isCalculating}
            />

            <TeamOptimizerView
              results={optimizedResults}
              config={config}
              allPokemons={pokemons}
              onSetCurrentTeam={handleSetCurrentTeam}
              onUpdateMidWeekProgress={handleUpdateMidWeekProgress}
              onResetMidWeekProgress={handleResetMidWeekProgress}
              onEditPokemon={handleEditPokemon}
              onOpenSimulator={() => setActiveTab('simulator')}
              spriteStyle={spriteStyle}
              cardViewMode={cardViewMode}
              onCardViewModeChange={handleCardViewModeChange}
              onChangeConfig={setConfig}
            />
          </div>
        )}

        {/* TAB 2: SIMULADOR DE EQUIPOS */}
        {activeTab === 'simulator' && (
          <div key="simulator" className="animate-dreamy-tab-enter">
            <TeamSimulatorView
              pokemons={pokemons}
              config={config}
              recommendedResult={optimizedResults[0]}
              spriteStyle={spriteStyle}
              onEditPokemon={handleEditPokemon}
              onUpdateRecipeLevel={handleUpdateRecipeLevel}
              onUpdateAreaBonus={handleUpdateAreaBonus}
              onToggleGoodCampTicket={handleToggleGoodCampTicket}
              onSetCurrentTeam={handleSetCurrentTeam}
              onUpdateMidWeekProgress={handleUpdateMidWeekProgress}
              onResetMidWeekProgress={handleResetMidWeekProgress}
            />
          </div>
        )}

        {/* TAB 3: MI POKEDEX */}
        {activeTab === 'pokedex' && (
          <div key="pokedex" className="animate-dreamy-tab-enter">
            <PokedexView
              pokemons={pokemons}
              favoriteBerries={config.favoriteBerries}
              onEditPokemon={handleEditPokemon}
              onDeletePokemon={handleDeletePokemon}
              onAddNew={handleAddNewPokemon}
              onScanSuccess={handleScanPokemonSuccess}
              onEvolvePokemon={handleSavePokemon}
              spriteStyle={spriteStyle}
              onSpriteStyleChange={handleSpriteStyleChange}
              activeProfile={activeProfile}
              onGoToDatabase={() => setActiveTab('excel')}
              cardViewMode={cardViewMode}
              onCardViewModeChange={handleCardViewModeChange}
              viewMode={pokedexViewMode}
              onViewModeChange={setPokedexViewMode}
            />
          </div>
        )}

        {/* TAB 3: RECETARIO */}
        {activeTab === 'recipes' && (
          <div key="recipes" className="animate-dreamy-tab-enter">
            <RecipesView
              config={config}
              onUpdateRecipeLevel={handleUpdateRecipeLevel}
              onUpdateAllRecipeLevels={handleUpdateAllRecipeLevels}
              onPotScannedResetBag={() => handleBagCollectedReset(false)}
            />
          </div>
        )}

        {/* TAB 4: BASE DE DATOS EXCEL */}
        {activeTab === 'excel' && (
          <div key="excel" className="animate-dreamy-tab-enter">
            <ExcelManager
              pokemons={pokemons}
              onUpdatePokemons={(newPokemons) => {
                setPokemons(newPokemons);
                handleRunOptimizer();
              }}
            />
          </div>
        )}
      </main>

      {/* Atmospheric Bottom Gradient Curtain (Prevents text clipping under mobile floating dock) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 h-28 bg-gradient-to-t from-[var(--bg-app-bottom)] via-[var(--bg-app-bottom)]/80 to-transparent pointer-events-none z-40" />

      {/* Add / Edit Pokemon Modal */}
      <PokemonModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setPreFillPokemonData(null);
        }}
        onSave={handleSavePokemon}
        onDelete={handleDeletePokemon}
        pokemonToEdit={pokemonToEdit}
        spriteStyle={spriteStyle}
        preFillData={preFillPokemonData}
        existingPokemons={pokemons}
      />

      {/* Smart Push Notifications Modal */}
      <PushNotificationModal
        isOpen={isPushModalOpen}
        onClose={() => setIsPushModalOpen(false)}
        activeProfile={activeProfile}
        pokemons={pokemons}
        config={config}
        onUpdatePushConfig={handleUpdatePushConfig}
      />
    </div>
  );
};
