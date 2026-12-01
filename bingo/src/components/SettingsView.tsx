import { BookOpen, Volume2, VolumeX } from 'lucide-react';
import type { ClipDurationSeconds, GameSettings, GridSize } from '../types/bingo';

interface SettingsViewProps {
  settings: GameSettings;
  playableCount: number;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onOpenLibrary: () => void;
}

const GRID_OPTIONS: GridSize[] = [3, 4, 5];
const CLIP_OPTIONS: { value: ClipDurationSeconds; label: string }[] = [
  { value: 5, label: '5 s' },
  { value: 10, label: '10 s' },
  { value: 15, label: '15 s' },
  { value: 20, label: '20 s' },
  { value: 30, label: '30 s' },
  { value: 0, label: 'Manual' },
];

export function SettingsView({
  settings,
  playableCount,
  onUpdateSettings,
  onOpenLibrary,
}: SettingsViewProps) {
  return (
    <section className="mx-auto max-w-4xl space-y-8">
      <div className="border-b border-[#0E3A2D]/10 pb-5">
        <h2 className="font-display text-3xl font-bold text-[#0E3A2D]">
          Configuración de la actividad
        </h2>
        <p className="mt-1.5 text-sm text-[#4A5A53]">
          Define los parámetros por defecto para la partida, la reproducción de audio y los cartones.
        </p>
      </div>

      <div className="space-y-6 rounded-xl border border-[#0E3A2D]/12 bg-white p-6 shadow-xs sm:p-8">
        {/* Número de canciones por partida (automático con toda la biblioteca) */}
        <div className="grid gap-4 border-b border-[#0E3A2D]/10 pb-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <span className="text-base font-semibold text-[#16231E]">
              Canciones por partida
            </span>
            <p className="mt-1 text-sm text-[#4A5A53]">
              Cada partida utiliza automáticamente todas las canciones reproducibles disponibles en la biblioteca, mezcladas al azar y sin repeticiones.
            </p>
          </div>
          <div className="rounded-lg border border-[#0E3A2D]/15 bg-[#FAF8F4] px-4 py-2 font-mono text-sm font-bold text-[#0E3A2D] tabular-nums whitespace-nowrap">
            {playableCount} de {playableCount} canciones
          </div>
        </div>

        {/* Duración del fragmento */}
        <div className="grid gap-4 border-b border-[#0E3A2D]/10 pb-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <span className="text-base font-semibold text-[#16231E]">
              Duración del fragmento
            </span>
            <p className="mt-1 text-sm text-[#4A5A53]">
              Tiempo máximo de reproducción automática por canción antes de pausar.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#0E3A2D]/10 bg-[#FAF8F4] p-1">
            {CLIP_OPTIONS.map((opt) => {
              const active = settings.clipDurationSeconds === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateSettings({ clipDurationSeconds: opt.value })}
                  className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0E3A2D] text-white'
                      : 'text-[#364740] hover:text-[#0E3A2D]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Volumen general */}
        <div className="grid gap-4 border-b border-[#0E3A2D]/10 pb-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <label
              htmlFor="settings-volume"
              className="text-base font-semibold text-[#16231E]"
            >
              Volumen de reproducción
            </label>
            <p className="mt-1 text-sm text-[#4A5A53]">
              Nivel de volumen general del reproductor integrado durante toda la partida.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Volume2 className="h-4 w-4 text-[#0E3A2D] shrink-0" />
            <input
              id="settings-volume"
              type="range"
              min={0}
              max={100}
              value={settings.volume}
              onChange={(e) =>
                onUpdateSettings({ volume: Number(e.target.value) })
              }
              className="h-2 w-40 accent-[#0E3A2D] cursor-pointer"
            />
            <span className="w-11 text-right font-mono text-sm font-semibold tabular-nums text-[#16231E]">
              {settings.volume}%
            </span>
          </div>
        </div>

        {/* Número de equipos */}
        <div className="grid gap-4 border-b border-[#0E3A2D]/10 pb-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <label
              htmlFor="settings-team-count"
              className="text-base font-semibold text-[#16231E]"
            >
              Número de equipos
            </label>
            <p className="mt-1 text-sm text-[#4A5A53]">
              Cada equipo recibirá un cartón equilibrado e independiente generado al azar.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ teamCount: Math.max(1, settings.teamCount - 1) })
              }
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#0E3A2D]/20 bg-[#FAF8F4] text-lg font-semibold text-[#16231E] hover:bg-[#0E3A2D]/10"
              aria-label="Reducir número de equipos"
            >
              -
            </button>
            <input
              id="settings-team-count"
              type="number"
              min={1}
              max={30}
              value={settings.teamCount}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (!Number.isNaN(val)) {
                  onUpdateSettings({
                    teamCount: Math.max(1, Math.min(30, Math.floor(val))),
                  });
                }
              }}
              className="h-10 w-20 rounded-lg border border-[#0E3A2D]/20 bg-white px-3 text-center font-mono text-sm font-semibold tabular-nums text-[#16231E] focus:border-[#0E3A2D] focus:outline-none"
            />
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  teamCount: Math.min(30, settings.teamCount + 1),
                })
              }
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#0E3A2D]/20 bg-[#FAF8F4] text-lg font-semibold text-[#16231E] hover:bg-[#0E3A2D]/10"
              aria-label="Aumentar número de equipos"
            >
              +
            </button>
          </div>
        </div>

        {/* Tamaño del cartón */}
        <div className="grid gap-4 border-b border-[#0E3A2D]/10 pb-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <span className="text-base font-semibold text-[#16231E]">
              Tamaño del cartón
            </span>
            <p className="mt-1 text-sm text-[#4A5A53]">
              Cuadrícula de 9, 16 o 25 canciones reproducibles por cartón.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-[#FAF8F4] p-1 border border-[#0E3A2D]/10">
            {GRID_OPTIONS.map((size) => {
              const active = settings.gridSize === size;
              const disabled = size * size > playableCount;
              return (
                <button
                  key={size}
                  type="button"
                  disabled={disabled}
                  onClick={() => onUpdateSettings({ gridSize: size })}
                  className={`min-h-[40px] rounded-md px-4 py-1.5 font-mono text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[#0E3A2D] text-white shadow-xs'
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

        {/* Mostrar artista */}
        <div className="grid gap-4 border-b border-[#0E3A2D]/10 pb-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <span className="text-base font-semibold text-[#16231E]">
              Mostrar artista de la canción
            </span>
            <p className="mt-1 text-sm text-[#4A5A53]">
              Muestra el nombre del artista junto al título en el escenario principal, los cartones y el historial.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-[#FAF8F4] p-1 border border-[#0E3A2D]/10">
            <button
              type="button"
              onClick={() => onUpdateSettings({ showArtist: true })}
              className={`min-h-[40px] rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
                settings.showArtist
                  ? 'bg-[#0E3A2D] text-white'
                  : 'text-[#4A5A53] hover:text-[#16231E]'
              }`}
            >
              Sí
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ showArtist: false })}
              className={`min-h-[40px] rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
                !settings.showArtist
                  ? 'bg-[#0E3A2D] text-white'
                  : 'text-[#4A5A53] hover:text-[#16231E]'
              }`}
            >
              No
            </button>
          </div>
        </div>

        {/* Activar sonido de efectos */}
        <div className="grid gap-4 border-b border-[#0E3A2D]/10 pb-6 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <span className="text-base font-semibold text-[#16231E]">
              Efectos de sonido del juego
            </span>
            <p className="mt-1 text-sm text-[#4A5A53]">
              Avisos musicales breves al marcar casillas o completar línea y bingo.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-[#FAF8F4] p-1 border border-[#0E3A2D]/10">
            <button
              type="button"
              onClick={() => onUpdateSettings({ soundEnabled: true })}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
                settings.soundEnabled
                  ? 'bg-[#0E3A2D] text-white'
                  : 'text-[#4A5A53] hover:text-[#16231E]'
              }`}
            >
              <Volume2 className="h-4 w-4" />
              Sí
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ soundEnabled: false })}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
                !settings.soundEnabled
                  ? 'bg-[#0E3A2D] text-white'
                  : 'text-[#4A5A53] hover:text-[#16231E]'
              }`}
            >
              <VolumeX className="h-4 w-4" />
              No
            </button>
          </div>
        </div>

        {/* Acceso a biblioteca */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div>
            <p className="text-base font-semibold text-[#16231E]">
              Biblioteca de canciones
            </p>
            <p className="mt-1 text-sm text-[#4A5A53]">
              Todas las canciones de la biblioteca tienen enlace directo de YouTube para reproducirse en el bingo.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#0E3A2D]/20 bg-[#FAF8F4] px-5 py-2.5 text-sm font-semibold text-[#0E3A2D] transition-colors hover:bg-[#0E3A2D] hover:text-white whitespace-nowrap shrink-0"
          >
            <BookOpen className="h-4 w-4" />
            Ver biblioteca ({playableCount})
          </button>
        </div>
      </div>
    </section>
  );
}
