import { useCallback, useEffect, useRef, useState } from 'react';
import { CreatePalaceView } from './components/CreatePalaceView';
import { LibraryView } from './components/LibraryView';
import { PalaceDock } from './components/PalaceDock';
import { type AppView, TopBar } from './components/TopBar';
import { DEFAULT_PALACE } from './data/presets';
import { palaceAudio } from './three/audio';
import { type CameraTargetCommand, PalaceScene } from './three/PalaceScene';
import type {
  CameraMode,
  LightingPreset,
  MasteryLevel,
  MemoryLocus,
  MemoryPalace,
} from './types/palace';

const STORAGE_KEY = 'mnemos_palaces_v1';

function loadSavedPalaces(): MemoryPalace[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [DEFAULT_PALACE];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as MemoryPalace[];
    }
  } catch {
    // ignore storage read error
  }
  return [DEFAULT_PALACE];
}

export default function App() {
  const [palaces, setPalaces] = useState<MemoryPalace[]>(() => loadSavedPalaces());
  const [activePalaceId, setActivePalaceId] = useState<string>(
    () => loadSavedPalaces()[0]?.id ?? DEFAULT_PALACE.id
  );
  const [activeView, setActiveView] = useState<AppView>('palace');
  const [selectedLocusId, setSelectedLocusId] = useState<string | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit');
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('golden');
  const [tourActive, setTourActive] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [cameraCommand, setCameraCommand] = useState<CameraTargetCommand | null>(null);
  const [remixingLocusId, setRemixingLocusId] = useState<string | null>(null);
  const [remixError, setRemixError] = useState<string | null>(null);

  const cmdCounterRef = useRef(1);
  const issueCameraCommand = useCallback(
    (type: CameraTargetCommand['type'], targetId?: string) => {
      cmdCounterRef.current += 1;
      setCameraCommand({ id: cmdCounterRef.current, type, targetId });
    },
    []
  );

  // Persist palaces to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(palaces));
    } catch {
      // ignore quota errors
    }
  }, [palaces]);

  const activePalace =
    palaces.find((p) => p.id === activePalaceId) ?? palaces[0] ?? DEFAULT_PALACE;

  const recallMode = activeView === 'recall';
  const is3DVisible = activeView === 'palace' || activeView === 'recall';

  const selectedLocus =
    activePalace.loci.find((l) => l.id === selectedLocusId) ?? null;

  const handleSelectLocus = useCallback(
    (locusId: string) => {
      const locus = activePalace.loci.find((l) => l.id === locusId);
      if (!locus) return;
      setSelectedLocusId(locusId);
      setRemixError(null);
      issueCameraCommand('locus', locusId);
      palaceAudio.playLocusChime(locus.index);
    },
    [activePalace.loci, issueCameraCommand]
  );

  const handleSelectLocusIndex = useCallback(
    (idx: number) => {
      const locus = activePalace.loci[idx];
      if (locus) {
        handleSelectLocus(locus.id);
      }
    },
    [activePalace.loci, handleSelectLocus]
  );

  // Guided Tour automatic stepping every 6.5 seconds
  useEffect(() => {
    if (!tourActive || !is3DVisible || activePalace.loci.length === 0) return;

    const currentIdx = selectedLocusId
      ? activePalace.loci.findIndex((l) => l.id === selectedLocusId)
      : -1;

    if (currentIdx < 0) {
      handleSelectLocusIndex(0);
    }

    const timer = window.setInterval(() => {
      setSelectedLocusId((prevId) => {
        const idx = prevId
          ? activePalace.loci.findIndex((l) => l.id === prevId)
          : -1;
        const nextIdx = (idx + 1) % activePalace.loci.length;
        const nextLocus = activePalace.loci[nextIdx];
        if (nextLocus) {
          issueCameraCommand('locus', nextLocus.id);
          palaceAudio.playLocusChime(nextLocus.index);
          return nextLocus.id;
        }
        return prevId;
      });
    }, 6500);

    return () => window.clearInterval(timer);
  }, [
    tourActive,
    is3DVisible,
    activePalace.loci,
    selectedLocusId,
    handleSelectLocusIndex,
    issueCameraCommand,
  ]);

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    setRemixError(null);

    if (view === 'create' || view === 'library') {
      setTourActive(false);
    } else if (view === 'recall') {
      setTourActive(false);
      // Focus the first unmastered locus (or station 1) for active recall
      const firstTarget =
        activePalace.loci.find((l) => l.mastery !== 'mastered') ??
        activePalace.loci[0];
      if (firstTarget) {
        setSelectedLocusId(firstTarget.id);
        issueCameraCommand('locus', firstTarget.id);
        palaceAudio.playLocusChime(firstTarget.index);
      }
    }
  };

  const handleChangeCameraMode = (mode: CameraMode) => {
    setCameraMode(mode);
    setTourActive(false);
    if (mode === 'orbit') {
      issueCameraCommand('overview');
    } else if (mode === 'aerial') {
      issueCameraCommand('aerial');
    } else {
      issueCameraCommand('walk_reset');
    }
  };

  const handleToggleAudio = () => {
    setAudioEnabled((prev) => {
      const next = !prev;
      palaceAudio.setAmbient(next);
      return next;
    });
  };

  const handleRateMastery = (locusId: string, level: MasteryLevel) => {
    setPalaces((prev) =>
      prev.map((p) =>
        p.id === activePalace.id
          ? {
              ...p,
              loci: p.loci.map((l) =>
                l.id === locusId ? { ...l, mastery: level } : l
              ),
            }
          : p
      )
    );
  };

  const handleRemixLocus = async (locus: MemoryLocus) => {
    setRemixingLocusId(locus.id);
    setRemixError(null);
    try {
      const res = await fetch('/api/palace/remix-locus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          palaceTitle: activePalace.title,
          subject: activePalace.subject,
          theme: activePalace.theme,
          mnemonicStyle: activePalace.mnemonicStyle,
          personalHooks: activePalace.personalHooks,
          locus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not re-imagine this station.');
      }

      setPalaces((prev) =>
        prev.map((p) =>
          p.id === activePalace.id
            ? {
                ...p,
                loci: p.loci.map((l) =>
                  l.id === locus.id ? { ...l, ...data.updated } : l
                ),
              }
            : p
        )
      );
      palaceAudio.playLocusChime(locus.index);
    } catch (err) {
      setRemixError(
        err instanceof Error ? err.message : 'Unable to re-imagine sculpture.'
      );
    } finally {
      setRemixingLocusId(null);
    }
  };

  const handlePalaceCreated = (newPalace: MemoryPalace) => {
    setPalaces((prev) => [newPalace, ...prev]);
    setActivePalaceId(newPalace.id);
    setSelectedLocusId(null);
    setCameraMode('orbit');
    setTourActive(false);
    setActiveView('palace');
  };

  const handleOpenPalace = (palaceId: string, startRecall: boolean) => {
    const target = palaces.find((p) => p.id === palaceId);
    if (!target) return;
    setActivePalaceId(palaceId);
    setTourActive(false);
    setCameraMode('orbit');
    if (startRecall) {
      const first =
        target.loci.find((l) => l.mastery !== 'mastered') ?? target.loci[0];
      setSelectedLocusId(first?.id ?? null);
      setActiveView('recall');
      if (first) {
        setTimeout(() => issueCameraCommand('locus', first.id), 120);
      }
    } else {
      setSelectedLocusId(null);
      setActiveView('palace');
    }
  };

  const handleDeletePalace = (palaceId: string) => {
    setPalaces((prev) => {
      const next = prev.filter((p) => p.id !== palaceId);
      if (next.length === 0) return [DEFAULT_PALACE];
      if (activePalaceId === palaceId) {
        setActivePalaceId(next[0].id);
        setSelectedLocusId(null);
      }
      return next;
    });
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#0D1017] text-[#F5F2EB]">
      <TopBar activeView={activeView} onNavigate={handleNavigate} />

      <main className="relative flex-1 min-h-0 overflow-hidden">
        {/* Persistent 3D Memory Palace WebGL Viewport (zero unmount flicker) */}
        <div
          className={`absolute inset-0 ${
            is3DVisible ? 'visible opacity-100' : 'invisible opacity-0 pointer-events-none'
          }`}
        >
          <PalaceScene
            palace={activePalace}
            selectedLocusId={selectedLocusId}
            cameraMode={cameraMode}
            lightingPreset={lightingPreset}
            recallMode={recallMode}
            cameraCommand={cameraCommand}
            onSelectLocus={handleSelectLocus}
          />

          {is3DVisible && (
            <PalaceDock
              palace={activePalace}
              selectedLocus={selectedLocus}
              cameraMode={cameraMode}
              lightingPreset={lightingPreset}
              recallMode={recallMode}
              tourActive={tourActive}
              audioEnabled={audioEnabled}
              remixingLocusId={remixingLocusId}
              remixError={remixError}
              onSelectLocusIndex={handleSelectLocusIndex}
              onCloseLocus={() => {
                setSelectedLocusId(null);
                setTourActive(false);
              }}
              onSelectRoom={(roomId) => {
                setTourActive(false);
                issueCameraCommand('room', roomId);
              }}
              onResetOverview={() => {
                setTourActive(false);
                setSelectedLocusId(null);
                issueCameraCommand('overview');
              }}
              onChangeCameraMode={handleChangeCameraMode}
              onChangeLighting={setLightingPreset}
              onToggleTour={() => setTourActive((v) => !v)}
              onToggleAudio={handleToggleAudio}
              onToggleRecallMode={() =>
                handleNavigate(recallMode ? 'palace' : 'recall')
              }
              onRateMastery={handleRateMastery}
              onRemixLocus={handleRemixLocus}
            />
          )}
        </div>

        {/* Create Palace Studio Overlay */}
        {activeView === 'create' && (
          <div className="relative z-10 h-full flex flex-col">
            <CreatePalaceView
              onPalaceCreated={handlePalaceCreated}
              onCancel={() => setActiveView('palace')}
            />
          </div>
        )}

        {/* Palace Library Overlay */}
        {activeView === 'library' && (
          <div className="relative z-10 h-full flex flex-col">
            <LibraryView
              palaces={palaces}
              activePalaceId={activePalace.id}
              onOpenPalace={handleOpenPalace}
              onDeletePalace={handleDeletePalace}
              onCreateNew={() => setActiveView('create')}
            />
          </div>
        )}
      </main>
    </div>
  );
}
