import { useState, type FormEvent } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import { STUDY_TEMPLATES } from '../data/presets';
import type {
  GeneratePalaceRequest,
  MemoryPalace,
  MnemonicStyle,
  PalaceLayout,
  PalaceTheme,
} from '../types/palace';

interface CreatePalaceViewProps {
  onPalaceCreated: (palace: MemoryPalace) => void;
  onCancel: () => void;
}

const THEME_OPTIONS: {
  id: PalaceTheme;
  name: string;
  description: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'observatory',
    name: 'Classical Observatory',
    description: 'Travertine marble colonnades, brass meridian dome, sunlit floor compass.',
    swatches: ['#D8CFC0', '#D4A359', '#1E2738'],
  },
  {
    id: 'conservatory',
    name: 'Botanical Conservatory',
    description: 'Vaulted ironwork skylight, sage stone paving, terraced greenhouse bays.',
    swatches: ['#C9C4B5', '#6EC5A0', '#1B302B'],
  },
  {
    id: 'library',
    name: 'Sunken Library',
    description: 'Smoked parquet floors, carved timber arches, warm brass lantern sconces.',
    swatches: ['#47362A', '#E0A85B', '#181520'],
  },
  {
    id: 'courtyard',
    name: 'Zen Courtyard',
    description: 'Cedar pavilions, raked granite gravel gardens, serene twilight horizon.',
    swatches: ['#8E6D53', '#E2B872', '#252B36'],
  },
];

const LAYOUT_OPTIONS: { id: PalaceLayout; name: string; detail: string }[] = [
  {
    id: 'rotunda',
    name: 'Rotunda Cloister',
    detail: 'Circular ceremonial walk around a central astrolabe.',
  },
  {
    id: 'gallery',
    name: 'Grand Gallery',
    detail: 'Linear colonnade ideal for timelines and sequences.',
  },
  {
    id: 'sanctum',
    name: 'Winged Sanctum',
    detail: 'Linked octagonal chambers separating distinct themes.',
  },
];

const STYLE_OPTIONS: { id: MnemonicStyle; name: string; detail: string }[] = [
  {
    id: 'surreal',
    name: 'Surreal & Absurd',
    detail: 'Exaggerated impossible visuals for high retention.',
  },
  {
    id: 'narrative',
    name: 'Narrative Journey',
    detail: 'Links stations into one unfolding continuous story.',
  },
  {
    id: 'sensory',
    name: 'Sensory & Tactile',
    detail: 'Vivid sound, temperature, texture, and scent anchors.',
  },
  {
    id: 'wordplay',
    name: 'Visual Wordplay',
    detail: 'Phonetic puns sculpted into concrete 3D symbols.',
  },
];

const PERSONAL_HOOK_PRESETS = [
  'Pokémon (Pikachu, Pokéball)',
  'Transformers (Bumblebee, Optimus Prime)',
  'Iron Man & Marvel',
  'Star Wars',
  'Anime & Manga',
  'Sports Legends',
  'Music & Celebrities',
];

export function CreatePalaceView({
  onPalaceCreated,
  onCancel,
}: CreatePalaceViewProps) {
  const [subject, setSubject] = useState('');
  const [studyMaterial, setStudyMaterial] = useState('');
  const [personalHooks, setPersonalHooks] = useState('');
  const [theme, setTheme] = useState<PalaceTheme>('observatory');
  const [layout, setLayout] = useState<PalaceLayout>('rotunda');
  const [mnemonicStyle, setMnemonicStyle] = useState<MnemonicStyle>('surreal');
  const [targetLociCount, setTargetLociCount] = useState<number>(8);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleHookPreset = (preset: string) => {
    setPersonalHooks((prev) => {
      const items = prev
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const exists = items.some((i) => i.toLowerCase() === preset.toLowerCase());
      if (exists) {
        return items.filter((i) => i.toLowerCase() !== preset.toLowerCase()).join(', ');
      }
      return [...items, preset].join(', ');
    });
  };

  const applyTemplate = (templateId: string) => {
    const tpl = STUDY_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setSubject(tpl.subject);
    setStudyMaterial(tpl.studyMaterial);
    setTheme(tpl.recommendedTheme);
    setLayout(tpl.recommendedLayout);
    setMnemonicStyle(tpl.recommendedStyle);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (studyMaterial.trim().length < 15) {
      setError('Paste at least a few concepts, definitions, or bullet points to build your palace.');
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const payload: GeneratePalaceRequest = {
        subject: subject.trim() || 'Untitled Study Session',
        studyMaterial: studyMaterial.trim(),
        theme,
        layout,
        mnemonicStyle,
        personalHooks: personalHooks.trim() || undefined,
        targetLociCount,
      };

      const res = await fetch('/api/palace/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate memory palace.');
      }

      onPalaceCreated(data.palace as MemoryPalace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while building your palace.');
    } finally {
      setIsGenerating(false);
    }
  };

  const lineEstimate = studyMaterial
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean).length;

  return (
    <div className="flex-1 overflow-y-auto bg-[#0D1017]">
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[#F5F2EB]/10">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F2EB] text-balance">
              Architect a 3D Memory Palace
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#A9B1C0] leading-relaxed">
              Provide your lecture notes, vocabulary, timelines, or exam concepts. Mnemos transforms every fact into a sculpted 3D landmark along a memorable architectural path.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-sm font-medium text-[#9BA4B5] hover:text-[#F5F2EB] transition-colors cursor-pointer whitespace-nowrap"
          >
            Return to Palace
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Column: Student Study Data Input */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-xs font-medium text-[#9BA4B5]">
                  Load sample student notes
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {STUDY_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl.id)}
                      className="px-2.5 py-1 text-xs font-medium text-[#C6CCD6] hover:text-[#F5F2EB] bg-[#161B26] hover:bg-[#1E2534] border border-[#F5F2EB]/10 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <label
                htmlFor="palace-subject"
                className="block text-sm font-medium text-[#F5F2EB] mb-1.5"
              >
                Subject or Exam Topic
              </label>
              <input
                id="palace-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Organic Chemistry Functional Groups, Roman Emperors, French Verbs"
                className="w-full px-4 py-2.5 text-sm bg-[#131822] border border-[#F5F2EB]/14 rounded-lg text-[#F5F2EB] placeholder:text-[#667082] focus:outline-none focus:border-[#D4A359]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="study-material"
                  className="text-sm font-medium text-[#F5F2EB]"
                >
                  Study Notes, Concepts, or Facts to Memorize
                </label>
                <span className="text-xs text-[#9BA4B5] tabular-nums">
                  {lineEstimate} {lineEstimate === 1 ? 'line' : 'lines'} · {studyMaterial.length} chars
                </span>
              </div>
              <textarea
                id="study-material"
                rows={9}
                value={studyMaterial}
                onChange={(e) => setStudyMaterial(e.target.value)}
                placeholder="Paste bullet points, textbook paragraphs, term: definition pairs, or sequential steps..."
                className="w-full px-4 py-3 text-sm leading-relaxed bg-[#131822] border border-[#F5F2EB]/14 rounded-lg text-[#F5F2EB] placeholder:text-[#667082] focus:outline-none focus:border-[#D4A359] resize-y"
              />
            </div>

            {/* Personal Hooks & Fandoms */}
            <div className="p-4 rounded-xl bg-[#121620] border border-[#F5F2EB]/10 space-y-3">
              <div>
                <label
                  htmlFor="personal-hooks"
                  className="block text-sm font-medium text-[#F5F2EB]"
                >
                  Personalize with Favorites (Movies, Characters, Celebrities)
                </label>
                <p className="mt-1 text-xs text-[#9BA4B5] leading-relaxed">
                  Optional — weave in franchises or heroes you love (e.g. connecting &ldquo;ABVON&rdquo; to Bumblebee after he WON / &ldquo;VON&rdquo; a fight).
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PERSONAL_HOOK_PRESETS.map((preset) => {
                  const selected = personalHooks
                    .toLowerCase()
                    .includes(preset.toLowerCase());
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => toggleHookPreset(preset)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        selected
                          ? 'bg-[#D4A359]/20 border-[#D4A359] text-[#F5F2EB]'
                          : 'bg-[#0D1017] border-[#F5F2EB]/12 text-[#A9B1C0] hover:text-[#F5F2EB]'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>

              <input
                id="personal-hooks"
                type="text"
                value={personalHooks}
                onChange={(e) => setPersonalHooks(e.target.value)}
                placeholder="Type any favorites: e.g., Iron Man, Pikachu, Bumblebee, Taylor Swift, Messi..."
                className="w-full px-3.5 py-2 text-sm bg-[#0D1017] border border-[#F5F2EB]/14 rounded-lg text-[#F5F2EB] placeholder:text-[#667082] focus:outline-none focus:border-[#D4A359]"
              />
            </div>

            {/* Station Count Slider */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="loci-count"
                  className="text-sm font-medium text-[#F5F2EB]"
                >
                  Target Memory Stations
                </label>
                <span className="font-mono text-sm text-[#D4A359] tabular-nums">
                  {targetLociCount} sculptures
                </span>
              </div>
              <input
                id="loci-count"
                type="range"
                min={4}
                max={12}
                step={1}
                value={targetLociCount}
                onChange={(e) => setTargetLociCount(Number(e.target.value))}
                className="w-full accent-[#D4A359] cursor-pointer"
              />
              <div className="flex justify-between text-xs text-[#7D8698] tabular-nums mt-1">
                <span>4 (Quick Focus)</span>
                <span>8 (Balanced Walk)</span>
                <span>12 (Deep Exam Set)</span>
              </div>
            </div>
          </div>

          {/* Right Column: Creative Architectural Choices */}
          <div className="lg:col-span-5 space-y-7">
            {/* Architectural Theme */}
            <div>
              <h2 className="text-sm font-medium text-[#F5F2EB] mb-2.5">
                Architectural Environment
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {THEME_OPTIONS.map((opt) => {
                  const active = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTheme(opt.id)}
                      className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1A202E] border-[#D4A359]'
                          : 'bg-[#131822] border-[#F5F2EB]/10 hover:border-[#F5F2EB]/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#F5F2EB]">
                          {opt.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {opt.swatches.map((hex) => (
                            <span
                              key={hex}
                              className="w-2.5 h-2.5 rounded-sm border border-white/15"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs text-[#9BA4B5] leading-relaxed">
                        {opt.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Spatial Layout Topology */}
            <div>
              <h2 className="text-sm font-medium text-[#F5F2EB] mb-2.5">
                Spatial Floor Plan
              </h2>
              <div className="grid grid-cols-3 gap-2">
                {LAYOUT_OPTIONS.map((opt) => {
                  const active = layout === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLayout(opt.id)}
                      className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1A202E] border-[#D4A359]'
                          : 'bg-[#131822] border-[#F5F2EB]/10 hover:border-[#F5F2EB]/25'
                      }`}
                    >
                      <div className="text-xs font-semibold text-[#F5F2EB]">
                        {opt.name}
                      </div>
                      <p className="mt-1 text-[11px] text-[#9BA4B5] leading-snug">
                        {opt.detail}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mnemonic Creativity Style */}
            <div>
              <h2 className="text-sm font-medium text-[#F5F2EB] mb-2.5">
                Mnemonic Strategy
              </h2>
              <div className="grid grid-cols-2 gap-2">
                {STYLE_OPTIONS.map((opt) => {
                  const active = mnemonicStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMnemonicStyle(opt.id)}
                      className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1A202E] border-[#D4A359]'
                          : 'bg-[#131822] border-[#F5F2EB]/10 hover:border-[#F5F2EB]/25'
                      }`}
                    >
                      <div className="text-xs font-semibold text-[#F5F2EB]">
                        {opt.name}
                      </div>
                      <p className="mt-1 text-[11px] text-[#9BA4B5] leading-snug">
                        {opt.detail}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-[#2A1919] border border-[#D96B6B]/40 text-xs text-[#F5B5B5] leading-relaxed"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isGenerating}
              className="w-full flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#0D1017] bg-[#D4A359] hover:bg-[#E0B36B] disabled:opacity-65 rounded-lg transition-colors cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Designing Chambers & Sculpting Loci...
                </>
              ) : (
                <>
                  Generate 3D Memory Palace
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
