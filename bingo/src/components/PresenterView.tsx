import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  Grid2x2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Trophy,
  Volume2,
} from 'lucide-react';
import vinylEmblemImg from '../assets/images/christmas_music_emblem_1794560888113.jpg';
import { useYouTubePlayer } from '../hooks/useYouTubePlayer';
import type { ActiveGame, GameSettings, GridSize } from '../types/bingo';
import {
  buildCanonicalYouTubeUrl,
  extractYouTubeVideoId,
  getSongYouTubeVideoId,
} from '../utils/youtube';

interface PresenterViewProps {
  activeGame: ActiveGame | null;
  settings: GameSettings;
  playableCount: number;
  canFinishBingo: boolean;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onGenerateGame: () => void;
  onStartGame: () => void;
  onNextSong: () => void;
  onPrevSong: () => void;
  onFixSongYouTube: (songId: string, youtubeUrl: string, youtubeVideoId: string) => void;
  onRequestNewGame: () => void;
  onOpenReviewCards: () => void;
  onGoToCards: () => void;
  onGoToLibrary: () => void;
}

const GRID_OPTIONS: GridSize[] = [3, 4, 5];

function formatSeconds(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function PresenterView({
  activeGame,
  settings,
  playableCount,
  canFinishBingo,
  onUpdateSettings,
  onGenerateGame,
  onStartGame,
  onNextSong,
  onPrevSong,
  onFixSongYouTube,
  onRequestNewGame,
  onOpenReviewCards,
  onGoToCards,
  onGoToLibrary,
}: PresenterViewProps) {
  const [coverErrorSongId, setCoverErrorSongId] = useState<string | null>(null);
  const [fixUrlOpen, setFixUrlOpen] = useState(false);
  const [fixUrlValue, setFixUrlValue] = useState('');
  const [fixUrlError, setFixUrlError] = useState<string | null>(null);
  const [revealedSongIds, setRevealedSongIds] = useState<Set<string>>(() => new Set());
  const currentHistoryItemRef = useRef<HTMLLIElement | null>(null);

  const currentSong =
    activeGame &&
    activeGame.status !== 'READY' &&
    activeGame.currentIndex >= 0 &&
    activeGame.currentIndex < activeGame.playlist.length
      ? activeGame.playlist[activeGame.currentIndex]
      : null;

  const isPlayingState = activeGame?.status === 'PLAYING';
  const isFinished = activeGame?.status === 'FINISHED';
  const isReady = activeGame?.status === 'READY';
  const playbackSong = isReady ? activeGame?.playlist[0] ?? null : currentSong;

  const currentVideoId =
    (isPlayingState || isReady) && playbackSong ? getSongYouTubeVideoId(playbackSong) : null;
  const currentStartSeconds = playbackSong?.startSeconds ?? 0;

  const ytPlayer = useYouTubePlayer({
    videoId: currentVideoId,
    startSeconds: currentStartSeconds,
    autoPlay: isPlayingState,
    clipDurationSeconds: settings.clipDurationSeconds,
    volume: settings.volume,
  });

  useEffect(() => {
    setFixUrlOpen(false);
    setFixUrlValue('');
    setFixUrlError(null);
  }, [currentSong?.id, activeGame?.currentIndex]);

  useEffect(() => {
    if (currentHistoryItemRef.current) {
      currentHistoryItemRef.current.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [activeGame?.currentIndex, activeGame?.status]);

  const playedSongs = activeGame
    ? isFinished
      ? activeGame.playlist.slice(0, Math.max(0, activeGame.currentIndex + 1))
      : activeGame.currentIndex >= 0
        ? activeGame.playlist.slice(0, activeGame.currentIndex + 1)
        : []
    : [];

  const activeCoverSrc =
    currentSong?.coverUrl && coverErrorSongId !== currentSong.id
      ? currentSong.coverUrl
      : vinylEmblemImg;
  const isCurrentSongRevealed = currentSong
    ? revealedSongIds.has(currentSong.id)
    : false;

  useEffect(() => {
    setRevealedSongIds(new Set());
  }, [activeGame?.id]);

  const revealCurrentSong = () => {
    if (!currentSong) return;
    setRevealedSongIds((previous) => {
      const next = new Set(previous);
      next.add(currentSong.id);
      return next;
    });
  };

  const handleNextWithStop = () => {
    ytPlayer.stop();
    onNextSong();
  };

  const handleStartWithPlayback = () => {
    ytPlayer.play();
    onStartGame();
  };

  const handlePrevWithStop = () => {
    ytPlayer.stop();
    onPrevSong();
  };

  const handleNewGameWithStop = () => {
    ytPlayer.stop();
    onRequestNewGame();
  };

  const handleSaveFixedUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSong) return;
    const videoId = extractYouTubeVideoId(fixUrlValue);
    if (!videoId) {
      setFixUrlError('Introduce una URL válida de YouTube (youtube.com/watch?v=... o youtu.be/...).');
      return;
    }
    onFixSongYouTube(currentSong.id, buildCanonicalYouTubeUrl(videoId), videoId);
    setFixUrlOpen(false);
    setFixUrlValue('');
    setFixUrlError(null);
  };

  return (
    <section className="space-y-8">
      {/* Off-screen Official YouTube IFrame Player */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] top-0 h-[200px] w-[200px] opacity-0 overflow-hidden"
      >
        <div ref={ytPlayer.containerRef} />
      </div>

      {/* Hero Title Block */}
      <div className="relative overflow-hidden rounded-2xl border border-[#0E3A2D]/12 bg-white px-6 py-7 shadow-xs sm:px-10 sm:py-8">
        <svg
          aria-hidden="true"
          viewBox="0 0 180 180"
          className="pointer-events-none absolute -right-8 -top-8 h-44 w-44 text-[#C59B38]/15"
          fill="none"
        >
          <path
            d="M90 12V168M12 90H168M35 35L145 145M145 35L35 145"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="90" cy="90" r="24" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="90" cy="12" r="5" fill="currentColor" />
          <circle cx="90" cy="168" r="5" fill="currentColor" />
          <circle cx="12" cy="90" r="5" fill="currentColor" />
          <circle cx="168" cy="90" r="5" fill="currentColor" />
        </svg>

        <div className="relative flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold tracking-[0.16em] uppercase text-[#B91C1C]">
              Olimpiadas Navideñas
            </p>
            <h1 className="font-display mt-1 text-4xl font-bold tracking-tight text-[#0E3A2D] sm:text-5xl text-balance">
              BINGO NAVIDEÑO
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#4A5A53]">
            <span className="tabular-nums">
              {playableCount} canciones de {playableCount}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{settings.teamCount} equipos</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">
              Cartón {settings.gridSize}x{settings.gridSize}
            </span>
          </div>
        </div>
      </div>

      {/* STATE 1: NO ACTIVE GAME -> INITIAL SETUP */}
      {!activeGame && (
        <div className="mx-auto max-w-3xl rounded-2xl border border-[#0E3A2D]/12 bg-white p-6 shadow-xs sm:p-10">
          <div className="border-b border-[#0E3A2D]/10 pb-5">
            <h2 className="font-display text-2xl font-bold text-[#16231E]">
              Preparar nueva partida
            </h2>
            <p className="mt-1.5 text-sm text-[#4A5A53]">
              Cada partida mezcla automáticamente todas las canciones reproducibles de la biblioteca sin repeticiones y genera cartones equilibrados para los equipos.
            </p>
          </div>

          {playableCount === 0 ? (
            <div className="mt-6 rounded-xl border border-[#B91C1C]/25 bg-[#B91C1C]/5 p-6 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#B91C1C]/10 text-[#B91C1C]">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <p className="text-base font-semibold text-[#16231E]">
                No hay canciones reproducibles en la biblioteca
              </p>
              <button
                type="button"
                onClick={onGoToLibrary}
                className="mt-2 min-h-[44px] rounded-lg bg-[#0E3A2D] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0B2D23] transition-colors"
              >
                Ir a la biblioteca
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {/* Automatic full-library info */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="text-sm font-semibold text-[#16231E]">
                    Canciones en la partida
                  </span>
                  <p className="text-xs text-[#4A5A53]">
                    Se utilizarán todas las canciones reproducibles disponibles en orden aleatorio.
                  </p>
                </div>
                <div className="rounded-lg border border-[#0E3A2D]/15 bg-[#FAF8F4] px-4 py-2 font-mono text-sm font-bold text-[#0E3A2D] tabular-nums">
                  {playableCount} canciones de {playableCount}
                </div>
              </div>

              {/* Teams */}
              <div className="flex flex-col gap-3 border-t border-[#0E3A2D]/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="text-sm font-semibold text-[#16231E]">
                    Número de equipos
                  </span>
                  <p className="text-xs text-[#4A5A53]">
                    Por defecto 4 equipos con cartones equilibrados y diferentes.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        teamCount: Math.max(1, settings.teamCount - 1),
                      })
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#0E3A2D]/20 bg-[#FAF8F4] text-lg font-semibold text-[#16231E] hover:bg-[#0E3A2D]/10"
                    aria-label="Reducir equipos"
                  >
                    -
                  </button>
                  <span className="min-w-[3rem] text-center font-mono text-base font-bold tabular-nums text-[#16231E]">
                    {settings.teamCount}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        teamCount: Math.min(30, settings.teamCount + 1),
                      })
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#0E3A2D]/20 bg-[#FAF8F4] text-lg font-semibold text-[#16231E] hover:bg-[#0E3A2D]/10"
                    aria-label="Aumentar equipos"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Grid size */}
              <div className="flex flex-col gap-3 border-t border-[#0E3A2D]/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="text-sm font-semibold text-[#16231E]">
                    Tamaño del cartón
                  </span>
                  <p className="text-xs text-[#4A5A53]">
                    Cuadrícula de canciones reproducibles para cada equipo (recomendado 4x4).
                  </p>
                </div>
                <div className="flex items-center gap-1 rounded-lg border border-[#0E3A2D]/10 bg-[#FAF8F4] p-1">
                  {GRID_OPTIONS.map((size) => {
                    const disabled = size * size > playableCount;
                    const active = settings.gridSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={disabled}
                        onClick={() => onUpdateSettings({ gridSize: size })}
                        className={`min-h-[40px] rounded-md px-4 py-1.5 font-mono text-sm font-semibold transition-colors ${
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

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#0E3A2D]/10 pt-6">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenReviewCards}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#0E3A2D]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#0E3A2D] transition-colors hover:bg-[#FAF8F4] whitespace-nowrap shrink-0"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    Revisar cartones
                  </button>
                  <button
                    type="button"
                    onClick={onGoToCards}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#0E3A2D]/15 bg-[#FAF8F4] px-4 py-2.5 text-sm font-semibold text-[#364740] transition-colors hover:text-[#0E3A2D] whitespace-nowrap shrink-0"
                  >
                    <Grid2x2 className="h-4 w-4" />
                    Cartones
                  </button>
                  <button
                    type="button"
                    onClick={onGoToLibrary}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#0E3A2D]/15 bg-[#FAF8F4] px-4 py-2.5 text-sm font-semibold text-[#364740] transition-colors hover:text-[#0E3A2D] whitespace-nowrap shrink-0"
                  >
                    Biblioteca ({playableCount})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onGenerateGame}
                  className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-[#0E3A2D] px-8 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-[#0B2D23] whitespace-nowrap shrink-0"
                >
                  <Sparkles className="h-5 w-5 text-[#E5C16C]" />
                  Generar partida ({playableCount} canciones)
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STATE 2: READY TO START */}
      {isReady && activeGame && (
        <div className="mx-auto max-w-3xl rounded-2xl border border-[#C59B38]/40 bg-[#0E3A2D] p-8 text-center text-[#FAF8F4] shadow-md sm:p-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E5C16C]">
            Sorteo completado · {activeGame.playlist.length} canciones de {activeGame.playlist.length}
          </p>
          <h2 className="font-display mt-3 text-3xl font-bold text-white sm:text-4xl text-balance">
            Partida lista con todas las canciones ({activeGame.playlist.length})
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#D7E3DD]">
            La partida empezará desde la canción 1. Los cartones existentes se mantienen exactamente con las mismas canciones.
          </p>

          <div className="mt-8 flex items-center justify-center">
            <button
              type="button"
              onClick={handleStartWithPlayback}
              className="inline-flex min-h-[52px] items-center gap-3 rounded-xl bg-[#B91C1C] px-8 py-3.5 text-lg font-semibold text-white shadow-md transition-colors hover:bg-[#991B1B] whitespace-nowrap shrink-0"
            >
              <Play className="h-5 w-5 fill-current" />
              Iniciar juego
            </button>
          </div>
        </div>
      )}

      {/* STATE 3 & 4: PLAYING OR FINISHED */}
      {(isPlayingState || isFinished) && activeGame && (
        <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr] lg:items-start">
          {/* LEFT: PROJECTOR STAGE */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#C59B38]/30 bg-[#0E3A2D] p-6 text-[#FAF8F4] shadow-md sm:p-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
                <div className="font-mono text-base font-bold tracking-wide text-[#E5C16C] tabular-nums sm:text-lg">
                  {isFinished
                    ? `¡Bingo finalizado! · ${activeGame.playlist.length} de ${activeGame.playlist.length}`
                    : `Canción ${activeGame.currentIndex + 1} de ${activeGame.playlist.length}`}
                </div>

                <button
                  type="button"
                  onClick={onOpenReviewCards}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#E5C16C]/50 bg-[#C59B38]/15 px-4 py-2 text-xs font-bold text-[#E5C16C] transition-colors hover:bg-[#C59B38] hover:text-[#0E241C] whitespace-nowrap shrink-0"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Revisar cartones
                </button>
              </div>

              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-[#C59B38] transition-all duration-300"
                  style={{
                    width: `${
                      isFinished
                        ? 100
                        : ((activeGame.currentIndex + 1) /
                            Math.max(1, activeGame.playlist.length)) *
                          100
                    }%`,
                  }}
                />
              </div>
            </div>

            {/* Active Song Spotlight (Always Visible) */}
            <div className="my-7 flex flex-col items-center text-center sm:my-8">
              {isFinished ? (
                <div className="space-y-4 py-4">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#E5C16C]/40 bg-[#C59B38]/15 text-[#E5C16C]">
                    <Trophy className="h-10 w-10" />
                  </div>
                  <h2 className="font-display text-4xl font-bold text-white sm:text-5xl text-balance">
                    ¡Bingo finalizado!
                  </h2>
                  <p className="mx-auto max-w-md text-base text-[#D7E3DD]">
                    Se han reproducido todas las {activeGame.playlist.length} canciones de esta partida sin repeticiones.
                  </p>
                </div>
              ) : currentSong ? (
                <div className="w-full space-y-5">
                  <div className="mx-auto h-32 w-32 overflow-hidden rounded-2xl border border-[#C59B38]/40 bg-[#09281F] shadow-lg sm:h-40 sm:w-40">
                    <img
                      src={isCurrentSongRevealed ? activeCoverSrc : vinylEmblemImg}
                      alt={isCurrentSongRevealed ? `Portada de ${currentSong.title}` : 'Canción oculta'}
                      referrerPolicy="no-referrer"
                      onError={() => setCoverErrorSongId(currentSong.id)}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div
                    className={`space-y-2 transition-all duration-500 ${
                      isCurrentSongRevealed
                        ? 'blur-0 opacity-100'
                        : 'pointer-events-none select-none blur-[10px] opacity-65'
                    }`}
                    aria-hidden={!isCurrentSongRevealed}
                  >
                    <h2 className="font-display mx-auto max-w-2xl text-3xl font-bold leading-tight text-white sm:text-5xl text-balance">
                      {currentSong.title}
                    </h2>
                    {settings.showArtist && (
                      <p className="text-xl font-medium text-[#E5C16C] sm:text-2xl">
                        {currentSong.artist}
                      </p>
                    )}
                  </div>

                  {!isCurrentSongRevealed && (
                    <button
                      type="button"
                      onClick={revealCurrentSong}
                      className="mx-auto inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E5C16C]/55 bg-[#C59B38]/15 px-6 py-3 text-sm font-bold text-[#E5C16C] shadow-sm transition hover:bg-[#C59B38] hover:text-[#0E241C]"
                    >
                      <Eye className="h-5 w-5" />
                      Revelar nombre de la canción
                    </button>
                  )}

                  {/* Integrated Audio Control Panel */}
                  <div className="mx-auto mt-4 w-full max-w-xl rounded-xl border border-white/15 bg-[#09281F]/80 p-4 text-left">
                    {ytPlayer.errorMessage ? (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-[#FECACA]">
                          <span className="inline-flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 shrink-0" />
                            {ytPlayer.errorMessage}
                          </span>
                          <button
                            type="button"
                            onClick={() => setFixUrlOpen((v) => !v)}
                            className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
                          >
                            Cambiar enlace
                          </button>
                        </div>

                        {fixUrlOpen && (
                          <form onSubmit={handleSaveFixedUrl} className="space-y-2 pt-1">
                            <div className="flex flex-wrap gap-2">
                              <input
                                type="text"
                                placeholder="Pegar nueva URL de YouTube..."
                                value={fixUrlValue}
                                onChange={(e) => setFixUrlValue(e.target.value)}
                                className="h-10 min-w-[200px] flex-1 rounded-lg border border-white/20 bg-[#0E3A2D] px-3 text-xs text-white placeholder:text-white/50 focus:border-[#E5C16C] focus:outline-none"
                              />
                              <button
                                type="submit"
                                className="h-10 rounded-lg bg-[#C59B38] px-4 text-xs font-bold text-[#0E241C] hover:bg-[#D4AE52]"
                              >
                                Guardar y cargar
                              </button>
                            </div>
                            {fixUrlError && (
                              <p className="text-xs text-[#FECACA]">{fixUrlError}</p>
                            )}
                          </form>
                        )}
                      </div>
                    ) : !currentVideoId ? (
                      <p className="text-center text-xs text-[#D7E3DD]">
                        Esta canción no tiene enlace de YouTube configurado.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            {ytPlayer.status === 'PLAYING' ? (
                              <button
                                type="button"
                                onClick={ytPlayer.pause}
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C59B38] px-5 py-2 text-sm font-bold text-[#0E241C] transition-colors hover:bg-[#D4AE52]"
                              >
                                <Pause className="h-4 w-4 fill-current" />
                                Pausar
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={ytPlayer.play}
                                disabled={!ytPlayer.isReady}
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#C59B38] px-5 py-2 text-sm font-bold text-[#0E241C] transition-colors hover:bg-[#D4AE52] disabled:opacity-50"
                              >
                                <Play className="h-4 w-4 fill-current" />
                                {ytPlayer.isReady
                                  ? 'Reproducir canción'
                                  : 'Cargando reproductor...'}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={ytPlayer.stop}
                              disabled={!ytPlayer.isReady}
                              aria-label="Detener reproducción"
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20 disabled:opacity-40"
                            >
                              <Square className="h-3.5 w-3.5 fill-current" />
                              Detener
                            </button>
                          </div>

                          <div className="font-mono text-xs font-semibold text-[#D7E3DD] tabular-nums">
                            {settings.clipDurationSeconds > 0 ? (
                              <span>
                                {ytPlayer.status === 'CLIP_FINISHED'
                                  ? 'Fragmento finalizado · '
                                  : ''}
                                {formatSeconds(ytPlayer.elapsedSeconds)} /{' '}
                                {formatSeconds(settings.clipDurationSeconds)}
                              </span>
                            ) : (
                              <span>
                                {formatSeconds(ytPlayer.elapsedSeconds)} · Manual
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 border-t border-white/10 pt-2.5">
                          <Volume2 className="h-4 w-4 text-[#E5C16C] shrink-0" />
                          <span className="text-xs font-medium text-[#D7E3DD]">
                            Volumen
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={settings.volume}
                            onChange={(e) =>
                              onUpdateSettings({ volume: Number(e.target.value) })
                            }
                            aria-label="Volumen de la canción"
                            className="h-1.5 flex-1 accent-[#C59B38] cursor-pointer"
                          />
                          <span className="w-9 text-right font-mono text-xs font-semibold text-[#E5C16C] tabular-nums">
                            {settings.volume}%
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Primary Presenter Controls */}
            <div className="space-y-4 border-t border-white/15 pt-5">
              <div className="grid gap-3 sm:grid-cols-[auto_1fr]">
                <button
                  type="button"
                  onClick={handlePrevWithStop}
                  disabled={!isFinished && activeGame.currentIndex <= 0}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                >
                  <ChevronLeft className="h-5 w-5" />
                  Volver a la canción anterior
                </button>

                <button
                  type="button"
                  onClick={handleNextWithStop}
                  disabled={isFinished}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#B91C1C] px-6 py-3 text-base font-bold tracking-wide text-white shadow-md transition-colors hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:bg-[#5E2828] disabled:opacity-50 whitespace-nowrap"
                >
                  <span>
                    {canFinishBingo || (isPlayingState &&
                    activeGame.currentIndex === activeGame.playlist.length - 1)
                      ? 'Finalizar bingo'
                      : 'Siguiente canción'}
                  </span>
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenReviewCards}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-sm font-semibold text-white hover:bg-white/20 transition-colors whitespace-nowrap"
                  >
                    <ClipboardCheck className="h-4 w-4 text-[#E5C16C]" />
                    Revisar cartones
                  </button>
                  <button
                    type="button"
                    onClick={onGoToCards}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#D7E3DD] hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap"
                  >
                    <Grid2x2 className="h-4 w-4" />
                    Ir a cartones
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleNewGameWithStop}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#E5C16C] hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" />
                  Nueva partida
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: HISTORY PANEL */}
          <aside className="rounded-2xl border border-[#0E3A2D]/12 bg-white p-6 shadow-xs">
            <div className="flex items-baseline justify-between gap-3 border-b border-[#0E3A2D]/10 pb-4">
              <h3 className="font-display text-xl font-bold text-[#0E3A2D]">
                Canciones ya reproducidas
              </h3>
              <span className="font-mono text-xs font-semibold text-[#4A5A53] tabular-nums">
                {playedSongs.length} / {activeGame.playlist.length}
              </span>
            </div>

            {playedSongs.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#4A5A53]">
                Todavía no ha sonado ninguna canción.
              </p>
            ) : (
              <ol className="mt-4 max-h-[540px] space-y-2 overflow-y-auto pr-1">
                {playedSongs.map((song, idx) => {
                  const isCurrent =
                    isPlayingState && idx === activeGame.currentIndex;
                  const isSongRevealed = revealedSongIds.has(song.id);

                  return (
                    <li
                      key={`${song.id}-${idx}`}
                      ref={isCurrent ? currentHistoryItemRef : null}
                      className={`flex items-start justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors ${
                        isCurrent
                          ? 'bg-[#0E3A2D] text-white shadow-xs'
                          : 'bg-[#FAF8F4] text-[#16231E]'
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          className={`mt-0.5 font-mono text-xs font-bold tabular-nums shrink-0 ${
                            isCurrent ? 'text-[#E5C16C]' : 'text-[#4A5A53]'
                          }`}
                        >
                          {idx + 1}.
                        </span>
                        <div
                          className={`min-w-0 transition-all duration-300 ${
                            isSongRevealed
                              ? 'blur-0 opacity-100'
                              : 'pointer-events-none select-none blur-[5px] opacity-55'
                          }`}
                          aria-hidden={!isSongRevealed}
                        >
                          <p className="font-semibold leading-snug">
                            {song.title}
                          </p>
                          {settings.showArtist && (
                            <p
                              className={`text-xs mt-0.5 ${
                                isCurrent ? 'text-[#D7E3DD]' : 'text-[#4A5A53]'
                              }`}
                            >
                              {song.artist}
                            </p>
                          )}
                        </div>
                      </div>
                      {isCurrent && (
                        <span className="shrink-0 font-mono text-[11px] font-bold uppercase tracking-wider text-[#E5C16C]">
                          Actual
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
