import { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Download,
  Eraser,
  Pencil,
  Printer,
  RefreshCw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { ActiveGame, BingoCard, GridSize } from '../types/bingo';
import { downloadCardsPdf } from '../utils/pdf';
import { evaluateCardBingo } from '../utils/random';

interface CardsViewProps {
  cards: BingoCard[];
  teamCount: number;
  gridSize: GridSize;
  showArtist: boolean;
  playableCount: number;
  activeGame: ActiveGame | null;
  onChangeTeamCount: (count: number) => void;
  onChangeGridSize: (size: GridSize) => void;
  onGenerateNewCards: () => void;
  onToggleCell: (cardId: string, cellIndex: number) => void;
  onRenameTeam: (cardId: string, newName: string) => void;
  onClearAllMarks: () => void;
  onSyncWithPlayedSongs: () => void;
}

const GRID_SIZES: GridSize[] = [3, 4, 5];

export function CardsView({
  cards,
  teamCount,
  gridSize,
  showArtist,
  playableCount,
  activeGame,
  onChangeTeamCount,
  onChangeGridSize,
  onGenerateNewCards,
  onToggleCell,
  onRenameTeam,
  onClearAllMarks,
  onSyncWithPlayedSongs,
}: CardsViewProps) {
  const [selectedCardId, setSelectedCardId] = useState<string>('all');
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string>('');
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const cardsWithEval = useMemo(
    () =>
      cards.map((card) => ({
        card,
        achievement: evaluateCardBingo(card),
      })),
    [cards]
  );

  const visibleCards = useMemo(() => {
    if (selectedCardId === 'all') return cardsWithEval;
    const filtered = cardsWithEval.filter((c) => c.card.id === selectedCardId);
    return filtered.length > 0 ? filtered : cardsWithEval;
  }, [cardsWithEval, selectedCardId]);

  const hasRevealedPlayedSongs = Boolean(
    activeGame &&
      (activeGame.status === 'FINISHED' ||
        (activeGame.status === 'PLAYING' && activeGame.currentIndex >= 0))
  );

  const requiredForGrid = gridSize * gridSize;
  const insufficientForGrid = playableCount < requiredForGrid;

  const startRename = (card: BingoCard) => {
    setEditingTeamId(card.id);
    setEditingName(card.teamName);
  };

  const commitRename = (cardId: string) => {
    const trimmed = editingName.trim();
    if (trimmed) {
      onRenameTeam(cardId, trimmed);
    }
    setEditingTeamId(null);
  };

  const handlePrintCards = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    if (cards.length === 0) return;
    setIsExportingPdf(true);
    try {
      downloadCardsPdf(cards, showArtist);
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <section className="space-y-6">
      {/* Header & Toolbar */}
      <div className="rounded-2xl border border-[#0E3A2D]/12 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-3xl font-bold text-[#0E3A2D]">
              Cartones por equipos
            </h2>
            <p className="mt-1 text-sm text-[#4A5A53]">
              Cada equipo recibe una combinación única de canciones reproducibles. Pulsa cualquier casilla para marcarla manualmente.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onGenerateNewCards}
              disabled={insufficientForGrid}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0E3A2D] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B2D23] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-4 w-4" />
              Generar nuevos cartones
            </button>

            <button
              type="button"
              onClick={handlePrintCards}
              disabled={cards.length === 0}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#0E3A2D]/20 bg-[#FAF8F4] px-4 py-2.5 text-sm font-semibold text-[#0E3A2D] transition-colors hover:bg-[#0E3A2D]/10 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Printer className="h-4 w-4" />
              Imprimir cartones
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={cards.length === 0 || isExportingPdf}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#B91C1C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#991B1B] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              {isExportingPdf ? 'Generando PDF...' : 'Descargar cartones en PDF'}
            </button>
          </div>
        </div>

        {/* Config strip */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#0E3A2D]/10 pt-5">
          <div className="flex flex-wrap items-center gap-6">
            {/* Teams */}
            <div className="flex items-center gap-2.5">
              <span className="text-sm font-semibold text-[#16231E]">
                Equipos:
              </span>
              <button
                type="button"
                onClick={() => onChangeTeamCount(Math.max(1, teamCount - 1))}
                aria-label="Reducir equipos"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#0E3A2D]/20 bg-[#FAF8F4] font-semibold text-[#16231E] hover:bg-[#0E3A2D]/10"
              >
                -
              </button>
              <span className="min-w-[2rem] text-center font-mono text-sm font-bold tabular-nums text-[#16231E]">
                {teamCount}
              </span>
              <button
                type="button"
                onClick={() => onChangeTeamCount(Math.min(30, teamCount + 1))}
                aria-label="Aumentar equipos"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#0E3A2D]/20 bg-[#FAF8F4] font-semibold text-[#16231E] hover:bg-[#0E3A2D]/10"
              >
                +
              </button>
            </div>

            {/* Grid Size */}
            <div className="flex items-center gap-2.5">
              <span className="text-sm font-semibold text-[#16231E]">
                Tamaño:
              </span>
              <div className="flex items-center gap-1 rounded-lg border border-[#0E3A2D]/10 bg-[#FAF8F4] p-1">
                {GRID_SIZES.map((size) => {
                  const active = gridSize === size;
                  const disabled = size * size > playableCount;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={disabled}
                      onClick={() => onChangeGridSize(size)}
                      className={`min-h-[36px] rounded-md px-3 py-1 font-mono text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#0E3A2D] text-white'
                          : disabled
                            ? 'cursor-not-allowed text-[#9AA59F]'
                            : 'text-[#364740] hover:text-[#0E3A2D]'
                      }`}
                    >
                      {size}x{size}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasRevealedPlayedSongs && (
              <button
                type="button"
                onClick={onSyncWithPlayedSongs}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#C59B38]/40 bg-[#C59B38]/10 px-3.5 py-1.5 text-xs font-semibold text-[#6F5211] hover:bg-[#C59B38]/20 transition-colors whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Marcar canciones salidas
              </button>
            )}
            <button
              type="button"
              onClick={onClearAllMarks}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#0E3A2D]/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#4A5A53] hover:bg-[#FAF8F4] hover:text-[#16231E] transition-colors whitespace-nowrap"
            >
              <Eraser className="h-3.5 w-3.5" />
              Limpiar marcas
            </button>
          </div>
        </div>

        {insufficientForGrid && (
          <p className="mt-4 rounded-lg border border-[#B91C1C]/20 bg-[#B91C1C]/5 px-4 py-2.5 text-xs font-medium text-[#991B1B]">
            Solo hay {playableCount} canciones reproducibles disponibles. Un cartón {gridSize}x{gridSize} requiere {requiredForGrid} canciones; elige un tamaño más pequeño o añade más canciones válidas.
          </p>
        )}

        {/* Team filter tabs */}
        {cards.length > 1 && (
          <div className="mt-5 flex flex-wrap items-center gap-1.5 border-t border-[#0E3A2D]/10 pt-4">
            <button
              type="button"
              onClick={() => setSelectedCardId('all')}
              className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedCardId === 'all'
                  ? 'bg-[#0E3A2D] text-white'
                  : 'bg-[#FAF8F4] text-[#4A5A53] hover:text-[#16231E]'
              }`}
            >
              Todos ({cards.length})
            </button>
            {cards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => setSelectedCardId(card.id)}
                className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  selectedCardId === card.id
                    ? 'bg-[#0E3A2D] text-white'
                    : 'bg-[#FAF8F4] text-[#4A5A53] hover:text-[#16231E]'
                }`}
              >
                {card.teamName}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Cards Grid */}
      {cards.length === 0 ? (
        <div className="rounded-2xl border border-[#0E3A2D]/12 bg-white p-10 text-center">
          <p className="text-base font-semibold text-[#16231E]">
            Aún no hay cartones generados
          </p>
          <p className="mt-1 text-sm text-[#4A5A53]">
            Pulsa &quot;Generar nuevos cartones&quot; para crear un cartón único para cada equipo.
          </p>
        </div>
      ) : (
        <div
          className={`grid gap-6 ${
            visibleCards.length === 1
              ? 'mx-auto max-w-2xl grid-cols-1'
              : 'grid-cols-1 xl:grid-cols-2'
          }`}
        >
          {visibleCards.map(({ card, achievement }) => {
            const colsClass =
              card.gridSize === 3
                ? 'grid-cols-3'
                : card.gridSize === 4
                  ? 'grid-cols-4'
                  : 'grid-cols-5';

            const completedRowSet = new Set(achievement.completedRowIndices);
            const completedColSet = new Set(achievement.completedColIndices);

            return (
              <article
                key={card.id}
                className="rounded-2xl border border-[#0E3A2D]/15 bg-white p-5 shadow-xs sm:p-6"
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0E3A2D]/10 pb-4">
                  <div className="flex items-center gap-2">
                    {editingTeamId === card.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          commitRename(card.id);
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onBlur={() => commitRename(card.id)}
                          autoFocus
                          maxLength={40}
                          className="h-9 rounded-lg border border-[#0E3A2D]/30 px-3 text-base font-bold text-[#0E3A2D] focus:border-[#0E3A2D] focus:outline-none"
                        />
                      </form>
                    ) : (
                      <>
                        <h3 className="font-display text-2xl font-bold text-[#0E3A2D]">
                          {card.teamName}
                        </h3>
                        <button
                          type="button"
                          onClick={() => startRename(card)}
                          aria-label={`Editar nombre de ${card.teamName}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#4A5A53] hover:bg-[#FAF8F4] hover:text-[#0E3A2D]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Bingo Detection Status */}
                  <div className="flex items-center gap-3 text-xs font-semibold">
                    {achievement.hasBingo ? (
                      <span className="inline-flex items-center gap-1.5 text-[#B91C1C]">
                        <Trophy className="h-4 w-4 text-[#C59B38]" />
                        ¡Bingo completo!
                      </span>
                    ) : achievement.hasTwoLines ? (
                      <span className="inline-flex items-center gap-1.5 text-[#0E3A2D]">
                        <Award className="h-4 w-4 text-[#C59B38]" />
                        Dos líneas
                      </span>
                    ) : achievement.hasOneLine ? (
                      <span className="inline-flex items-center gap-1.5 text-[#0E3A2D]">
                        <Award className="h-4 w-4 text-[#C59B38]" />
                        Una línea
                      </span>
                    ) : null}

                    <span className="font-mono text-[#4A5A53] tabular-nums">
                      {achievement.markedCount}/{card.cells.length}
                    </span>
                  </div>
                </div>

                {/* Bingo Cells Grid */}
                <div className={`mt-4 grid ${colsClass} gap-2`}>
                  {card.cells.map((cell, idx) => {
                    const row = Math.floor(idx / card.gridSize);
                    const col = idx % card.gridSize;
                    const inCompletedLine =
                      achievement.hasBingo ||
                      completedRowSet.has(row) ||
                      completedColSet.has(col);

                    return (
                      <button
                        key={`${card.id}-${cell.songId}-${idx}`}
                        type="button"
                        onClick={() => onToggleCell(card.id, idx)}
                        aria-pressed={cell.marked}
                        className={`group relative flex min-h-[76px] flex-col items-center justify-center rounded-xl border p-2 text-center transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C] sm:min-h-[92px] sm:p-2.5 ${
                          cell.marked
                            ? inCompletedLine
                              ? 'border-[#C59B38] bg-[#0E3A2D] text-white shadow-xs'
                              : 'border-[#0E3A2D] bg-[#0E3A2D] text-white'
                            : 'border-[#0E3A2D]/15 bg-[#FAF8F4] text-[#16231E] hover:border-[#0E3A2D]/40 hover:bg-[#F2EFE8]'
                        }`}
                      >
                        {cell.marked && (
                          <span
                            aria-hidden="true"
                            className={`absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full ${
                              inCompletedLine
                                ? 'bg-[#C59B38] text-[#0E241C]'
                                : 'bg-[#B91C1C] text-white'
                            }`}
                          >
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </span>
                        )}

                        <span
                          className={`font-semibold leading-tight break-words line-clamp-3 ${
                            card.gridSize === 5
                              ? 'text-[11px] sm:text-xs'
                              : 'text-xs sm:text-[13px]'
                          }`}
                        >
                          {cell.title}
                        </span>

                        {showArtist && (
                          <span
                            className={`mt-1 leading-tight line-clamp-1 ${
                              card.gridSize === 5 ? 'text-[10px]' : 'text-[11px]'
                            } ${cell.marked ? 'text-[#D7E3DD]' : 'text-[#4A5A53]'}`}
                          >
                            {cell.artist}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
