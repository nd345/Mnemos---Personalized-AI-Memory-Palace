export type AppView = 'palace' | 'create' | 'recall' | 'library';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'palace', label: 'Palace' },
  { id: 'create', label: 'Create' },
  { id: 'recall', label: 'Recall' },
  { id: 'library', label: 'Library' },
];

export function TopBar({ activeView, onNavigate }: TopBarProps) {
  return (
    <header className="relative z-30 flex items-center justify-between gap-8 px-6 h-14 bg-[#0D1017]/95 border-b border-[#F5F2EB]/10 shrink-0">
      {/* Zone 1: Single-element display wordmark */}
      <button
        type="button"
        onClick={() => onNavigate('palace')}
        className="font-display text-xl font-semibold tracking-tight text-[#F5F2EB] hover:text-[#D4A359] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A359] rounded-sm"
      >
        Mnemos
      </button>

      {/* Zone 2: Four concise single-line text navigation links */}
      <nav aria-label="Primary" className="flex items-center gap-7">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A359] rounded-sm ${
                isActive
                  ? 'text-[#F5F2EB]'
                  : 'text-[#9BA4B5] hover:text-[#F5F2EB]'
              }`}
            >
              {item.label}
              {isActive && (
                <span className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-[#D4A359]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('create')}
          className="px-4 py-2 text-xs font-semibold text-[#0D1017] bg-[#D4A359] hover:bg-[#E0B36B] transition-colors rounded-md whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F2EB]"
        >
          New Palace
        </button>
      </div>
    </header>
  );
}
