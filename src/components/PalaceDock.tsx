import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Eye,
  Footprints,
  Pause,
  Play,
  RefreshCw,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  CameraMode,
  LightingPreset,
  MasteryLevel,
  MemoryLocus,
  MemoryPalace,
} from '../types/palace';

interface PalaceDockProps {
  palace: MemoryPalace;
  selectedLocus: MemoryLocus | null;
  cameraMode: CameraMode;
  lightingPreset: LightingPreset;
  recallMode: boolean;
  tourActive: boolean;
  audioEnabled: boolean;
  remixingLocusId: string | null;
  remixError: string | null;
  onSelectLocusIndex: (index: number) => void;
  onCloseLocus: () => void;
  onSelectRoom: (roomId: string) => void;
  onResetOverview: () => void;
  onChangeCameraMode: (mode: CameraMode) => void;
  onChangeLighting: (preset: LightingPreset) => void;
  onToggleTour: () => void;
  onToggleAudio: () => void;
  onToggleRecallMode: () => void;
  onRateMastery: (locusId: string, level: MasteryLevel) => void;
  onRemixLocus: (locus: MemoryLocus) => void;
}

const MASTERY_LABELS: Record<MasteryLevel, string> = {
  unseen: 'Unvisited',
  review: 'Needs Review',
  familiar: 'Familiar',
  mastered: 'Mastered',
};

export function PalaceDock({
  palace,
  selectedLocus,
  cameraMode,
  lightingPreset,
  recallMode,
  tourActive,
  audioEnabled,
  remixingLocusId,
  remixError,
  onSelectLocusIndex,
  onCloseLocus,
  onSelectRoom,
  onResetOverview,
  onChangeCameraMode,
  onChangeLighting,
  onToggleTour,
  onToggleAudio,
  onToggleRecallMode,
  onRateMastery,
  onRemixLocus,
}: PalaceDockProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [recallDraft, setRecallDraft] = useState('');

  // Reset recall reveal state whenever selected locus or mode changes
  useEffect(() => {
    setAnswerRevealed(false);
    setRecallDraft('');
  }, [selectedLocus?.id, recallMode]);

  // Keyboard shortcut 'H' to toggle Zen/Cinema HUD collapse
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const currentIdx = selectedLocus
    ? palace.loci.findIndex((l) => l.id === selectedLocus.id)
    : -1;
  const totalLoci = palace.loci.length;
  const currentRoom = selectedLocus
    ? palace.rooms.find((r) => r.id === selectedLocus.roomId)
    : null;

  const masteredCount = palace.loci.filter((l) => l.mastery === 'mastered').length;

  const stepPrev = () => {
    if (totalLoci === 0) return;
    const prev = currentIdx <= 0 ? totalLoci - 1 : currentIdx - 1;
    onSelectLocusIndex(prev);
  };

  const stepNext = () => {
    if (totalLoci === 0) return;
    const next = currentIdx < 0 || currentIdx >= totalLoci - 1 ? 0 : currentIdx + 1;
    onSelectLocusIndex(next);
  };

  const handleGrade = (level: MasteryLevel) => {
    if (!selectedLocus) return;
    onRateMastery(selectedLocus.id, level);
    setAnswerRevealed(false);
    setRecallDraft('');
    if (currentIdx >= 0 && currentIdx < totalLoci - 1) {
      onSelectLocusIndex(currentIdx + 1);
    }
  };

  return (
    <>
      {/* Minimal Top-Left Architectural Title Caption (zero occlusion, zero pill boxes) */}
      <div className="pointer-events-none fixed top-18 left-6 z-20 max-w-md select-none">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F5F2EB] drop-shadow-sm text-balance">
          {palace.title}
        </h1>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#C6CCD6] tabular-nums">
          <span>{palace.subject}</span>
          <span aria-hidden="true">·</span>
          <span>{palace.rooms.length} Chambers</span>
          <span aria-hidden="true">·</span>
          <span>
            {masteredCount}/{totalLoci} Mastered
          </span>
          {cameraMode === 'walk' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#D4A359]">WASD to walk · Drag to look</span>
            </>
          )}
        </div>
      </div>

      {/* Unified Collapsible Bottom Control Dock (Zero Side-Panel Occlusion) */}
      <div
        className={`fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(960px,95vw)] transition-transform duration-200 ease-out ${
          dockCollapsed ? 'translate-y-[calc(100%-26px)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse / Expand Handle */}
        <div className="flex justify-center mb-1">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-[#C6CCD6] hover:text-[#F5F2EB] bg-[#121620]/95 border border-[#F5F2EB]/12 rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                Show Controls
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                Hide Controls
              </>
            )}
          </button>
        </div>

        {/* Main Dock Surface (Solid/Semi-opaque without backdrop-blur for fast WebGL) */}
        <div className="bg-[#121620]/95 border border-[#F5F2EB]/14 rounded-xl shadow-2xl overflow-hidden max-h-[calc(100vh-110px)] flex flex-col">
          {/* Expandable Locus Memory Card (integrated cleanly inside the bottom dock) */}
          {selectedLocus && (
            <div className="px-5 py-3.5 border-b border-[#F5F2EB]/10 overflow-y-auto">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#9BA4B5] tabular-nums">
                    <span className="font-mono font-medium text-[#D4A359]">
                      Station {String(selectedLocus.index).padStart(2, '0')}
                    </span>
                    {currentRoom && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{currentRoom.name}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{selectedLocus.spatialAnchor}</span>
                    <span aria-hidden="true">·</span>
                    <span>{MASTERY_LABELS[selectedLocus.mastery]}</span>
                  </div>

                  {!recallMode || answerRevealed ? (
                    <div className="mt-2 grid grid-cols-1 md:grid-cols-12 gap-4">
                      <div className="md:col-span-5">
                        <h2 className="font-display text-lg font-semibold text-[#F5F2EB] leading-snug">
                          {selectedLocus.term}
                        </h2>
                        <p className="mt-1 text-sm text-[#C6CCD6] leading-relaxed">
                          {selectedLocus.definition}
                        </p>
                      </div>

                      <div className="md:col-span-7 md:pl-4 md:border-l md:border-[#F5F2EB]/10">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-[#D4A359]">
                            Mnemonic Sculpture — {selectedLocus.mnemonicTitle}
                          </span>
                          <button
                            type="button"
                            disabled={remixingLocusId === selectedLocus.id}
                            onClick={() => onRemixLocus(selectedLocus)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C6CCD6] hover:text-[#F5F2EB] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${
                                remixingLocusId === selectedLocus.id ? 'animate-spin' : ''
                              }`}
                            />
                            {remixingLocusId === selectedLocus.id
                              ? 'Re-imagining...'
                              : 'Re-imagine'}
                          </button>
                        </div>
                        <p className="mt-1 text-sm text-[#F5F2EB] leading-relaxed">
                          {selectedLocus.visualScene}
                        </p>
                        {selectedLocus.personalConnection && (
                          <p className="mt-1.5 text-xs text-[#E5C07B] leading-relaxed">
                            Memory bridge: {selectedLocus.personalConnection}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-[#9BA4B5]">
                          Sensory cue: {selectedLocus.sensoryCue}
                        </p>
                        {remixError && (
                          <p className="mt-1.5 text-xs text-[#E57373]">{remixError}</p>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* Active Recall Challenge Prompt */
                    <div className="mt-2.5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                      <div className="md:col-span-7">
                        <h2 className="font-display text-lg font-semibold text-[#F5F2EB]">
                          {selectedLocus.recallQuestion}
                        </h2>
                        <p className="mt-1 text-xs text-[#D4A359]">
                          Sculpture hint: {selectedLocus.mnemonicTitle} · {selectedLocus.sensoryCue}
                        </p>
                      </div>
                      <div className="md:col-span-5 flex items-center gap-2">
                        <input
                          type="text"
                          value={recallDraft}
                          onChange={(e) => setRecallDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') setAnswerRevealed(true);
                          }}
                          placeholder="Type what you remember..."
                          className="flex-1 min-w-0 px-3 py-2 text-sm bg-[#0D1017] border border-[#F5F2EB]/16 rounded-md text-[#F5F2EB] placeholder:text-[#6B7485] focus:outline-none focus:border-[#D4A359]"
                        />
                        <button
                          type="button"
                          onClick={() => setAnswerRevealed(true)}
                          className="px-4 py-2 text-xs font-semibold text-[#0D1017] bg-[#D4A359] hover:bg-[#E0B36B] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Reveal
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Self-Grading Row in Recall Mode once revealed */}
                  {recallMode && answerRevealed && (
                    <div className="mt-3 pt-3 border-t border-[#F5F2EB]/10 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-[#9BA4B5]">
                        How clearly did this spatial anchor trigger recall?
                        {recallDraft.trim() ? ` Your note: "${recallDraft.trim()}"` : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleGrade('review')}
                          className="px-3 py-1.5 text-xs font-medium text-[#F5B097] bg-[#2A1C19] hover:bg-[#3A2520] border border-[#D97757]/35 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Needs Review
                        </button>
                        <button
                          type="button"
                          onClick={() => handleGrade('familiar')}
                          className="px-3 py-1.5 text-xs font-medium text-[#9BD0F0] bg-[#162433] hover:bg-[#1E3247] border border-[#5FA8D3]/35 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Familiar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleGrade('mastered')}
                          className="px-3 py-1.5 text-xs font-medium text-[#8DE0BC] bg-[#142922] hover:bg-[#1B382F] border border-[#4FB38A]/35 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Mastered
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onCloseLocus}
                  aria-label="Close station card"
                  className="p-1.5 text-[#9BA4B5] hover:text-[#F5F2EB] rounded-md transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Compact Horizontal Control Strip */}
          <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            {/* Trail Navigation */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={stepPrev}
                aria-label="Previous locus"
                className="p-2 text-[#C6CCD6] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/8 rounded-md transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (currentIdx < 0 && totalLoci > 0) onSelectLocusIndex(0);
                  else onResetOverview();
                }}
                className="px-2.5 py-1.5 text-xs font-mono text-[#F5F2EB] hover:bg-[#F5F2EB]/8 rounded-md transition-colors tabular-nums whitespace-nowrap cursor-pointer"
                title="Jump to first locus or overview"
              >
                {currentIdx >= 0
                  ? `${String(currentIdx + 1).padStart(2, '0')} / ${String(totalLoci).padStart(2, '0')}`
                  : `00 / ${String(totalLoci).padStart(2, '0')}`}
              </button>

              <button
                type="button"
                onClick={stepNext}
                aria-label="Next locus"
                className="p-2 text-[#C6CCD6] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/8 rounded-md transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onToggleTour}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tourActive
                    ? 'bg-[#D4A359] text-[#0D1017]'
                    : 'text-[#C6CCD6] hover:text-[#F5F2EB] bg-[#F5F2EB]/6 hover:bg-[#F5F2EB]/12'
                }`}
              >
                {tourActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {tourActive ? 'Pause Tour' : 'Guided Tour'}
              </button>
            </div>

            {/* Chamber Quick Jump */}
            <div className="flex items-center gap-2">
              <label htmlFor="room-jump" className="sr-only">
                Jump to Chamber
              </label>
              <select
                id="room-jump"
                value={currentRoom?.id ?? '__overview__'}
                onChange={(e) => {
                  if (e.target.value === '__overview__') onResetOverview();
                  else onSelectRoom(e.target.value);
                }}
                className="px-2.5 py-1.5 text-xs text-[#F5F2EB] bg-[#0D1017] border border-[#F5F2EB]/14 rounded-md focus:outline-none focus:border-[#D4A359] max-w-[175px] truncate cursor-pointer"
              >
                <option value="__overview__">Full Palace Overview</option>
                {palace.rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Camera Mode Segmented Control */}
            <div className="flex items-center p-0.5 bg-[#0D1017] border border-[#F5F2EB]/12 rounded-md">
              {(
                [
                  { id: 'orbit', label: 'Orbit', Icon: Compass },
                  { id: 'walk', label: 'Walk', Icon: Footprints },
                  { id: 'aerial', label: 'Aerial', Icon: Eye },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeCameraMode(id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    cameraMode === id
                      ? 'bg-[#252B39] text-[#F5F2EB]'
                      : 'text-[#9BA4B5] hover:text-[#F5F2EB]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {/* Lighting Atmosphere Switcher */}
            <div className="flex items-center p-0.5 bg-[#0D1017] border border-[#F5F2EB]/12 rounded-md">
              {(
                [
                  { id: 'golden', label: 'Golden' },
                  { id: 'moonlit', label: 'Moonlit' },
                  { id: 'atrium', label: 'Atrium' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeLighting(preset.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lightingPreset === preset.id
                      ? 'bg-[#252B39] text-[#D4A359]'
                      : 'text-[#9BA4B5] hover:text-[#F5F2EB]'
                  }`}
                >
                  {preset.id === 'golden' && <Sun className="w-3 h-3" />}
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Recall Toggle & Sound */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleRecallMode}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  recallMode
                    ? 'bg-[#D4A359]/18 border-[#D4A359]/60 text-[#F5F2EB]'
                    : 'bg-transparent border-[#F5F2EB]/14 text-[#C6CCD6] hover:text-[#F5F2EB]'
                }`}
              >
                {recallMode ? 'Exit Recall' : 'Test Memory'}
              </button>

              <button
                type="button"
                onClick={onToggleAudio}
                aria-label={audioEnabled ? 'Mute soundscape' : 'Enable soundscape'}
                title={audioEnabled ? 'Mute ambient soundscape' : 'Enable ambient chimes'}
                className={`p-2 rounded-md border transition-colors cursor-pointer ${
                  audioEnabled
                    ? 'border-[#D4A359]/50 text-[#D4A359] bg-[#D4A359]/10'
                    : 'border-[#F5F2EB]/12 text-[#9BA4B5] hover:text-[#F5F2EB]'
                }`}
              >
                {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
