import type { AppSection } from '../types/bingo';

interface HeaderProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  onRequestNewGame: () => void;
}

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'intro', label: 'Cómo jugar' },
  { id: 'game', label: 'Partida' },
  { id: 'cards', label: 'Cartones' },
  { id: 'library', label: 'Biblioteca' },
  { id: 'settings', label: 'Ajustes' },
];

export function Header({
  activeSection,
  onSelectSection,
  onRequestNewGame,
}: HeaderProps) {
  return (
    <header className="print:hidden border-b border-[#0E3A2D]/10 bg-[#FAF8F4]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:gap-8 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onSelectSection('intro')}
          className="font-display text-lg font-bold tracking-tight text-[#0E3A2D] whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B91C1C]"
        >
          Bingo Navideño
        </button>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B91C1C] ${
                  isActive
                    ? 'text-[#0E3A2D] font-semibold'
                    : 'text-[#4A5A53] hover:text-[#0E3A2D]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-[#B91C1C]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onRequestNewGame}
            className="min-h-[40px] rounded-lg bg-[#B91C1C] px-4 py-2 text-xs font-semibold tracking-wide text-white shadow-sm transition-colors duration-150 hover:bg-[#991B1B] active:scale-[0.99] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E3A2D]"
          >
            Nueva partida
          </button>
        </div>
      </div>

      {/* Mobile navigation bar */}
      <nav
        aria-label="Navegación móvil"
        className="flex md:hidden items-center justify-around border-t border-[#0E3A2D]/10 px-2 py-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`min-h-[40px] px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 rounded-md transition-colors ${
                isActive
                  ? 'bg-[#0E3A2D]/10 text-[#0E3A2D] font-semibold'
                  : 'text-[#4A5A53] hover:text-[#0E3A2D]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
