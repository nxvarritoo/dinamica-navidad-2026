import type { BingoCard } from '../types/bingo';

interface PrintCardsViewProps {
  cards: BingoCard[];
  showArtist: boolean;
}

export function PrintCardsView({ cards, showArtist }: PrintCardsViewProps) {
  if (cards.length === 0) return null;

  return (
    <div className="print-only-cards bg-white text-[#111827]">
      {cards.map((card) => {
        const gridColsClass =
          card.gridSize === 3
            ? 'grid-cols-3'
            : card.gridSize === 4
              ? 'grid-cols-4'
              : 'grid-cols-5';

        const cellHeightClass =
          card.gridSize === 5
            ? 'h-[36mm] p-2'
            : card.gridSize === 4
              ? 'h-[45mm] p-3'
              : 'h-[60mm] p-4';

        return (
          <section
            key={card.id}
            className="print-card-page flex flex-col justify-between rounded-xl border border-[#0E3A2D]/40 bg-white p-6"
          >
            <div>
              {/* Header */}
              <div className="flex items-end justify-between border-b-2 border-[#0E3A2D] pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#B91C1C]">
                    Olimpiadas Navideñas
                  </p>
                  <h1 className="font-display mt-1 text-3xl font-bold text-[#0E3A2D]">
                    BINGO NAVIDEÑO
                  </h1>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                    Cartón oficial
                  </p>
                  <p className="font-display text-2xl font-bold text-[#111827]">
                    {card.teamName}
                  </p>
                </div>
              </div>

              {/* Grid */}
              <div
                className={`mt-5 grid ${gridColsClass} gap-2.5 rounded-lg border-2 border-[#0E3A2D] bg-white p-2.5`}
              >
                {card.cells.map((cell, idx) => (
                  <div
                    key={`${card.id}-print-${cell.songId}-${idx}`}
                    className={`flex flex-col items-center justify-center rounded border border-[#0E3A2D]/40 bg-white text-center ${cellHeightClass}`}
                  >
                    <span className="mb-1 font-mono text-[9px] font-semibold text-gray-400">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`font-semibold leading-snug text-[#111827] ${
                        card.gridSize === 5 ? 'text-[11px]' : 'text-[13px]'
                      }`}
                    >
                      {cell.title}
                    </span>
                    {showArtist && (
                      <span
                        className={`mt-1 leading-tight text-gray-600 ${
                          card.gridSize === 5 ? 'text-[9.5px]' : 'text-[11px]'
                        }`}
                      >
                        {cell.artist}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <footer className="mt-5 flex items-center justify-between border-t border-gray-200 pt-3 text-[11px] text-gray-600">
              <span className="font-semibold text-[#0E3A2D]">{card.teamName}</span>
              <span>
                Formato {card.gridSize}x{card.gridSize} · {card.cells.length} canciones
              </span>
            </footer>
          </section>
        );
      })}
    </div>
  );
}
