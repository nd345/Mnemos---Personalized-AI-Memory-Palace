import { Download, Trash2 } from 'lucide-react';
import type { MemoryPalace } from '../types/palace';

interface LibraryViewProps {
  palaces: MemoryPalace[];
  activePalaceId: string;
  onOpenPalace: (palaceId: string, startRecall: boolean) => void;
  onDeletePalace: (palaceId: string) => void;
  onCreateNew: () => void;
}

const THEME_NAMES: Record<MemoryPalace['theme'], string> = {
  observatory: 'Classical Observatory',
  conservatory: 'Botanical Conservatory',
  library: 'Sunken Library',
  courtyard: 'Zen Courtyard',
};

const LAYOUT_NAMES: Record<MemoryPalace['layout'], string> = {
  rotunda: 'Rotunda Cloister',
  gallery: 'Grand Gallery',
  sanctum: 'Winged Sanctum',
};

function exportPalaceMarkdown(palace: MemoryPalace) {
  const lines: string[] = [
    `# ${palace.title}`,
    `**Subject:** ${palace.subject}`,
    `**Architecture:** ${THEME_NAMES[palace.theme]} (${LAYOUT_NAMES[palace.layout]})`,
    '',
    palace.architecturalNarrative,
    '',
  ];

  palace.rooms.forEach((room, rIdx) => {
    lines.push(`## Chamber ${rIdx + 1}: ${room.name}`);
    lines.push(`*${room.atmosphereNote}*`);
    lines.push('');
    palace.loci
      .filter((l) => l.roomId === room.id)
      .forEach((l) => {
        lines.push(`### ${String(l.index).padStart(2, '0')}. ${l.term}`);
        lines.push(`- **Fact:** ${l.definition}`);
        lines.push(`- **Sculpture:** ${l.mnemonicTitle} (${l.spatialAnchor})`);
        lines.push(`- **Visual Mnemonic:** ${l.visualScene}`);
        lines.push(`- **Sensory Cue:** ${l.sensoryCue}`);
        lines.push(`- **Recall Prompt:** ${l.recallQuestion}`);
        lines.push('');
      });
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${palace.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function LibraryView({
  palaces,
  activePalaceId,
  onOpenPalace,
  onDeletePalace,
  onCreateNew,
}: LibraryViewProps) {
  return (
    <div className="flex-1 overflow-y-auto bg-[#0D1017]">
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[#F5F2EB]/10">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F2EB]">
              Palace Library
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#A9B1C0]">
              Revisit your 3D architectural palaces, track recall mastery across chambers, or export printable study routes.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateNew}
            className="px-4 py-2 text-xs font-semibold text-[#0D1017] bg-[#D4A359] hover:bg-[#E0B36B] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            Build New Palace
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {palaces.map((palace) => {
            const isActive = palace.id === activePalaceId;
            const total = palace.loci.length;
            const mastered = palace.loci.filter((l) => l.mastery === 'mastered').length;
            const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;

            return (
              <article
                key={palace.id}
                className={`p-6 rounded-xl border transition-colors flex flex-col justify-between ${
                  isActive
                    ? 'bg-[#161B26] border-[#D4A359]/60'
                    : 'bg-[#121620] border-[#F5F2EB]/10 hover:border-[#F5F2EB]/22'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs text-[#9BA4B5] tabular-nums">
                    <div className="flex flex-wrap items-center gap-2">
                      <span>{THEME_NAMES[palace.theme]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{LAYOUT_NAMES[palace.layout]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{total} Stations</span>
                    </div>
                    {isActive && (
                      <span className="text-[#D4A359] font-medium whitespace-nowrap">
                        Active
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2.5 font-display text-2xl font-semibold text-[#F5F2EB] leading-snug">
                    {palace.title}
                  </h2>
                  <p className="mt-1 text-sm text-[#D4A359]">{palace.subject}</p>
                  <p className="mt-3 text-sm text-[#A9B1C0] leading-relaxed">
                    {palace.architecturalNarrative}
                  </p>

                  {/* Chamber & Mastery Progress Bar */}
                  <div className="mt-5 pt-4 border-t border-[#F5F2EB]/10">
                    <div className="flex items-center justify-between text-xs text-[#C6CCD6] tabular-nums">
                      <span>
                        {palace.rooms.map((r) => r.name).join(' · ')}
                      </span>
                      <span className="font-mono text-[#D4A359] shrink-0 ml-3">
                        {pct}% mastered
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full bg-[#0D1017] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#D4A359] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenPalace(palace.id, false)}
                      className="px-4 py-2 text-xs font-semibold text-[#0D1017] bg-[#F5F2EB] hover:bg-white rounded-md transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Enter 3D Palace
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPalace(palace.id, true)}
                      className="px-4 py-2 text-xs font-medium text-[#F5F2EB] bg-[#1F2636] hover:bg-[#2A3347] border border-[#F5F2EB]/12 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Recall Quiz
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => exportPalaceMarkdown(palace)}
                      title="Export Markdown study guide"
                      className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs text-[#9BA4B5] hover:text-[#F5F2EB] rounded-md transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export
                    </button>
                    {palaces.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeletePalace(palace.id)}
                        title="Delete palace"
                        aria-label={`Delete ${palace.title}`}
                        className="p-2 text-[#9BA4B5] hover:text-[#E57373] rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
