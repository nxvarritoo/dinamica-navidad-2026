import { AlertTriangle, X } from 'lucide-react';

interface ConfirmNewGameModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmNewGameModal({
  isOpen,
  onCancel,
  onConfirm,
}: ConfirmNewGameModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091C16]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-new-game-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[#0E3A2D]/15 bg-[#FAF8F4] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#B91C1C]/10 text-[#B91C1C]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2
              id="confirm-new-game-title"
              className="font-display text-xl font-bold text-[#16231E]"
            >
              Nueva partida
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#4A5A53] hover:bg-[#0E3A2D]/10 hover:text-[#16231E] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#364740]">
          ¿Seguro que quieres comenzar una nueva partida? Se perderá el progreso actual.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-lg border border-[#0E3A2D]/20 bg-white px-5 py-2.5 text-sm font-semibold text-[#16231E] transition-colors hover:bg-[#F0ECE3] whitespace-nowrap shrink-0"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[44px] rounded-lg bg-[#B91C1C] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#991B1B] whitespace-nowrap shrink-0"
          >
            Nueva partida
          </button>
        </div>
      </div>
    </div>
  );
}
