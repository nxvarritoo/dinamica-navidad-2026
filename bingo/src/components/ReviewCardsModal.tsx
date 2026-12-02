import { useEffect } from 'react';
import { Award, CheckSquare, Square, Trophy, X } from 'lucide-react';
import type { BingoCard, BingoPlacement } from '../types/bingo';
import { evaluateCardAgainstPlayedIds } from '../utils/random';

interface ReviewCardsModalProps {
  isOpen: boolean;
  cards: BingoCard[];
  /**
   * STRICT PRIVACY: Only IDs of songs that have ALREADY been played.
   * Never pass full playlist or future gameOrder into the review UI.
   */
  playedSongIds: readonly string[];
  showArtist: boolean;
  gameCounterLabel: string;
  placements: readonly BingoPlacement[];
  onConfirmWinner: (teamName: string, position: number) => void;
  onClose: () => void;
}

export function ReviewCardsModal({
  isOpen,
  cards,
  playedSongIds,
  showArtist,
  gameCounterLabel,
  placements,
  onConfirmWinner,
  onClose,
}: ReviewCardsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const playedSet = new Set(playedSongIds);
  const nextPosition = placements.length + 1;
  const tiePosition = placements.length > 0 ? placements[placements.length - 1].position : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091C16]/75 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-cards-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#C59B38]/35 bg-[#FAF8F4] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#0E3A2D]/12 bg-white px-5 py-4 sm:px-7">
          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2
                id="review-cards-title"
                className="font-display text-2xl font-bold text-[#0E3A2D]"
              >
                Revisar cartones
              </h2>
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#B91C1C] tabular-nums">
                {gameCounterLabel}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#4A5A53] sm:text-sm">
              Comprobación exclusiva frente a las{' '}
              <span className="font-mono font-bold text-[#0E3A2D] tabular-nums">
                {playedSongIds.length}
              </span>{' '}
              canciones ya reproducidas. Las demás canciones permanecen pendientes.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0E3A2D] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B2D23] whitespace-nowrap shrink-0"
            >
              Volver al bingo
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar revisión de cartones"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#0E3A2D]/15 bg-[#FAF8F4] text-[#4A5A53] transition-colors hover:bg-[#0E3A2D]/10 hover:text-[#16231E]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Cards Scroll Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {cards.length === 0 ? (
            <div className="rounded-xl border border-[#0E3A2D]/12 bg-white p-10 text-center">
              <p className="text-base font-semibold text-[#16231E]">
                No hay cartones generados todavía
              </p>
              <p className="mt-1 text-sm text-[#4A5A53]">
                Ve a la pestaña Cartones para generar los cartones de los equipos.
              </p>
            </div>
          ) : (
            <div
              className={`grid gap-5 ${
                cards.length === 1
                  ? 'mx-auto max-w-2xl grid-cols-1'
                  : 'grid-cols-1 lg:grid-cols-2'
              }`}
            >
              {cards.map((card) => {
                const confirmedPlacement = placements.find(
                  placement => placement.teamName.localeCompare(card.teamName, undefined, { sensitivity: 'base' }) === 0
                );
                const confirmedPoints = confirmedPlacement
                  ? ([10, 8, 5, 3][confirmedPlacement.position - 1] ?? 0)
                  : 0;
                const achievement = evaluateCardAgainstPlayedIds(card, playedSet);
                const isValidatedBingo =
                  card.cells.length > 0 &&
                  card.cells.every((cell) => playedSet.has(cell.songId)) &&
                  achievement.hasBingo;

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
                    className={`rounded-2xl border bg-white p-4 shadow-xs sm:p-5 ${
                      isValidatedBingo
                        ? 'border-[#C59B38] ring-2 ring-[#C59B38]/40'
                        : 'border-[#0E3A2D]/15'
                    }`}
                  >
                    {/* Card Header & Estado del cartón */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0E3A2D]/10 pb-3">
                      <h3 className="font-display text-xl font-bold text-[#0E3A2D]">
                        {card.teamName}
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                        {isValidatedBingo ? (
                          <span className="inline-flex items-center gap-1.5 font-bold text-[#B91C1C]">
                            <Trophy className="h-4 w-4 text-[#C59B38]" />
                            BINGO COMPLETO
                          </span>
                        ) : achievement.hasTwoLines ? (
                          <span className="inline-flex items-center gap-1 text-[#0E3A2D]">
                            <Award className="h-4 w-4 text-[#C59B38]" />
                            Dos líneas
                          </span>
                        ) : achievement.hasOneLine ? (
                          <span className="inline-flex items-center gap-1 text-[#0E3A2D]">
                            <Award className="h-4 w-4 text-[#C59B38]" />
                            Una línea
                          </span>
                        ) : null}

                        <span className="font-mono text-[#364740] tabular-nums">
                          {achievement.markedCount} / {card.cells.length} canciones completadas
                        </span>
                      </div>
                    </div>

                    {/* Auto-evaluated Grid: strictly YA HA SALIDO vs PENDIENTE */}
                    <div className={`mt-3.5 grid ${colsClass} gap-2`}>
                      {card.cells.map((cell, idx) => {
                        const isPlayed = playedSet.has(cell.songId);
                        const row = Math.floor(idx / card.gridSize);
                        const col = idx % card.gridSize;
                        const inLine =
                          isValidatedBingo ||
                          completedRowSet.has(row) ||
                          completedColSet.has(col);

                        return (
                          <div
                            key={`${card.id}-rev-${cell.songId}-${idx}`}
                            className={`relative flex min-h-[78px] flex-col justify-between rounded-xl border p-2 text-center sm:min-h-[90px] ${
                              isPlayed
                                ? inLine
                                  ? 'border-[#C59B38] bg-[#0E3A2D] text-white'
                                  : 'border-[#0E3A2D] bg-[#0E3A2D] text-white'
                                : 'border-[#0E3A2D]/15 bg-[#FAF8F4] text-[#4A5A53]'
                            }`}
                          >
                            <div className="flex items-center justify-center gap-1 text-[9px] font-bold uppercase tracking-wider">
                              {isPlayed ? (
                                <>
                                  <CheckSquare
                                    className={`h-3 w-3 shrink-0 ${
                                      inLine ? 'text-[#E5C16C]' : 'text-[#86EFAC]'
                                    }`}
                                  />
                                  <span
                                    className={
                                      inLine ? 'text-[#E5C16C]' : 'text-[#86EFAC]'
                                    }
                                  >
                                    Ya ha salido
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Square className="h-3 w-3 shrink-0 text-[#9AA59F]" />
                                  <span className="text-[#6A7872]">Pendiente</span>
                                </>
                              )}
                            </div>

                            <div className="my-auto py-0.5">
                              <span
                                className={`block font-semibold leading-tight break-words line-clamp-3 ${
                                  card.gridSize === 5
                                    ? 'text-[10px] sm:text-[11px]'
                                    : 'text-[11px] sm:text-xs'
                                } ${isPlayed ? 'text-white' : 'text-[#16231E]'}`}
                              >
                                {cell.title}
                              </span>

                              {showArtist && (
                                <span
                                  className={`mt-0.5 block leading-tight line-clamp-1 ${
                                    card.gridSize === 5 ? 'text-[9px]' : 'text-[10px]'
                                  } ${isPlayed ? 'text-[#D7E3DD]' : 'text-[#6A7872]'}`}
                                >
                                  {cell.artist}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Validated Winner Action: ONLY appears when ALL songs of the card have been played */}
                    {isValidatedBingo && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C59B38]/50 bg-[#FFFDF7] px-4 py-3">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#0E3A2D]">
                          <Trophy className="h-5 w-5 text-[#C59B38] shrink-0" />
                          <span>¡Cartón validado al 100%!</span>
                        </div>
                        {confirmedPlacement ? (
                          <span className="inline-flex min-h-[44px] items-center rounded-xl bg-[#0E3A2D] px-6 py-2.5 text-sm font-bold text-white">
                            Puesto {confirmedPlacement.position} · {confirmedPoints} puntos
                          </span>
                        ) : (
                          <div className="flex flex-wrap justify-end gap-2">
                            {tiePosition !== undefined && (
                              <button
                                type="button"
                                onClick={() => onConfirmWinner(card.teamName, tiePosition)}
                                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#0E3A2D]/20 bg-white px-5 py-2.5 text-sm font-bold text-[#0E3A2D] transition-colors hover:bg-[#E9F0ED] whitespace-nowrap"
                              >
                                Empata en puesto {tiePosition}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onConfirmWinner(card.teamName, nextPosition)}
                              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#B91C1C] px-6 py-2.5 text-sm font-bold tracking-wide text-white shadow-sm transition-colors hover:bg-[#991B1B] whitespace-nowrap shrink-0"
                            >
                              <Trophy className="h-4 w-4 text-[#FCD34D]" />
                              Confirmar puesto {nextPosition}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0E3A2D]/10 bg-white px-5 py-3.5 sm:px-7">
          <div className="flex items-center gap-4 text-xs text-[#4A5A53]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0E3A2D]">
              <CheckSquare className="h-3.5 w-3.5 text-[#0E3A2D]" />
              Ya ha salido
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Square className="h-3.5 w-3.5 text-[#9AA59F]" />
              Pendiente
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0E3A2D] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B2D23] whitespace-nowrap shrink-0"
          >
            Volver al bingo
          </button>
        </div>
      </div>
    </div>
  );
}
