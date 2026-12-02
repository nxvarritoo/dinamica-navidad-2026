import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { MAX_LIBRARY_SONGS } from '../data/defaultSongs';
import { useYouTubePlayer } from '../hooks/useYouTubePlayer';
import type { Song } from '../types/bingo';
import {
  buildCanonicalYouTubeUrl,
  extractYouTubeVideoId,
  getSongYouTubeVideoId,
} from '../utils/youtube';

interface LibraryViewProps {
  songs: Song[];
  volume: number;
  cloudStatus: string;
  onAddSong: (song: Omit<Song, 'id'>) => void;
  onUpdateSong: (song: Song) => void;
  onDeleteSong: (id: string) => void;
  onResetDefaultLibrary: () => void;
}

interface SongFormState {
  title: string;
  artist: string;
  youtubeUrl: string;
  startSeconds: string;
  spotifyUrl: string;
  coverUrl: string;
}

const EMPTY_FORM: SongFormState = {
  title: '',
  artist: '',
  youtubeUrl: '',
  startSeconds: '0',
  spotifyUrl: '',
  coverUrl: '',
};

export function LibraryView({
  songs,
  volume,
  cloudStatus,
  onAddSong,
  onUpdateSong,
  onDeleteSong,
  onResetDefaultLibrary,
}: LibraryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [form, setForm] = useState<SongFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const [testingSong, setTestingSong] = useState<Song | null>(null);
  const testingVideoId = testingSong ? getSongYouTubeVideoId(testingSong) : null;

  const ytTestPlayer = useYouTubePlayer({
    videoId: testingVideoId,
    startSeconds: testingSong?.startSeconds ?? 0,
    clipDurationSeconds: 0,
    volume,
  });

  useEffect(() => {
    if (!testingSong || !testingVideoId || !ytTestPlayer.isReady) return;
    const timer = window.setTimeout(() => ytTestPlayer.play(), 60);
    return () => window.clearTimeout(timer);
  }, [testingSong?.id, testingVideoId, ytTestPlayer.isReady]);

  const filteredSongs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return songs;
    return songs.filter(
      (s) =>
        s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q)
    );
  }, [songs, searchQuery]);

  const extractedFormVideoId = extractYouTubeVideoId(form.youtubeUrl);
  const isAtMaxLimit = !editingId && songs.length >= MAX_LIBRARY_SONGS;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = form.title.trim();
    const artist = form.artist.trim();

    if (!editingId && songs.length >= MAX_LIBRARY_SONGS) {
      setFormError(
        `La biblioteca ha alcanzado el máximo permitido de ${MAX_LIBRARY_SONGS} canciones reproducibles.`
      );
      return;
    }

    if (!title || !artist) {
      setFormError('El título y el artista son obligatorios.');
      return;
    }

    const videoId = extractYouTubeVideoId(form.youtubeUrl);
    if (!videoId) {
      setFormError(
        'Debes introducir un enlace directo válido de YouTube (por ejemplo: https://www.youtube.com/watch?v=VIDEO_ID). No se admiten enlaces de búsqueda.'
      );
      return;
    }

    const parsedStart = Math.max(0, Math.floor(Number(form.startSeconds) || 0));

    const payload: Omit<Song, 'id'> = {
      title,
      artist,
      youtubeUrl: buildCanonicalYouTubeUrl(videoId),
      youtubeVideoId: videoId,
      playable: true,
      startSeconds: parsedStart,
      spotifyUrl: form.spotifyUrl.trim() || undefined,
      coverUrl: form.coverUrl.trim() || undefined,
    };

    if (editingId) {
      onUpdateSong({ id: editingId, ...payload });
      setEditingId(null);
    } else {
      onAddSong(payload);
    }

    setForm(EMPTY_FORM);
    setFormError(null);
  };

  const handleStartEdit = (song: Song) => {
    setEditingId(song.id);
    setForm({
      title: song.title,
      artist: song.artist,
      youtubeUrl: song.youtubeUrl,
      startSeconds: String(song.startSeconds ?? 0),
      spotifyUrl: song.spotifyUrl ?? '',
      coverUrl: song.coverUrl ?? '',
    });
    setFormError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
  };

  const handleTestSong = (song: Song) => {
    if (testingSong?.id === song.id) {
      if (ytTestPlayer.status === 'PLAYING' || ytTestPlayer.status === 'BUFFERING') {
        ytTestPlayer.pause();
      } else {
        ytTestPlayer.play();
      }
      return;
    }
    setTestingSong(song);
  };

  return (
    <section className="space-y-8">
      {/* Hidden official YT Player container for Library Testing */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] top-0 h-[200px] w-[200px] opacity-0 overflow-hidden"
      >
        <div ref={ytTestPlayer.containerRef} />
      </div>

      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#0E3A2D]/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#0E3A2D]">
            Biblioteca de canciones
          </h2>
          <p className="mt-1 text-sm text-[#4A5A53]">
            <span className="tabular-nums font-semibold text-[#0E3A2D]">
              {songs.length} de {MAX_LIBRARY_SONGS} máximo
            </span>{' '}
            · Todas las canciones están verificadas con enlace directo de YouTube y listas para sonar.
          </p>
          <p
            className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
              cloudStatus.includes('Firebase') &&
              !cloudStatus.includes('Error') &&
              !cloudStatus.includes('Solo')
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-amber-50 text-amber-800'
            }`}
          >
            {cloudStatus}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {confirmResetOpen ? (
            <div className="flex items-center gap-2 rounded-lg border border-[#B91C1C]/25 bg-[#B91C1C]/5 px-3 py-1.5">
              <span className="text-xs font-semibold text-[#991B1B]">
                ¿Restaurar las 26 canciones iniciales?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetDefaultLibrary();
                  setConfirmResetOpen(false);
                }}
                className="rounded bg-[#B91C1C] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#991B1B]"
              >
                Sí, restaurar
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded px-2 py-1 text-xs font-semibold text-[#4A5A53] hover:text-[#16231E]"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#0E3A2D]/20 bg-white px-4 py-2 text-xs font-semibold text-[#364740] hover:bg-[#FAF8F4] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar biblioteca inicial
            </button>
          )}
        </div>
      </div>

      {/* Inline Playback Test Bar */}
      {testingSong && (
        <div className="rounded-2xl border border-[#0E3A2D]/25 bg-[#0E3A2D] p-5 text-white shadow-md">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#E5C16C]">
                Prueba de audio · Inicio en {testingSong.startSeconds ?? 0}s
              </p>
              <p className="font-display text-xl font-bold">
                {testingSong.title} — {testingSong.artist}
              </p>
              {ytTestPlayer.errorMessage && (
                <p className="mt-2 text-sm font-semibold text-[#FECACA]">
                  {ytTestPlayer.errorMessage}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {ytTestPlayer.status === 'PLAYING' ? (
                <button
                  type="button"
                  onClick={ytTestPlayer.pause}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#C59B38] px-4 py-2 text-xs font-bold text-[#0E241C]"
                >
                  <Pause className="h-4 w-4" />
                  Pausar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={ytTestPlayer.play}
                  disabled={!ytTestPlayer.isReady}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#C59B38] px-4 py-2 text-xs font-bold text-[#0E241C] disabled:opacity-50"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {ytTestPlayer.isReady ? 'Reproducir prueba' : 'Cargando...'}
                </button>
              )}
              <button
                type="button"
                onClick={ytTestPlayer.stop}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                <Square className="h-3.5 w-3.5" />
                Detener
              </button>
              <button
                type="button"
                onClick={() => {
                  ytTestPlayer.stop();
                  setTestingSong(null);
                }}
                aria-label="Cerrar prueba"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Song Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#0E3A2D]/12 bg-white p-6 shadow-xs"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#0E3A2D]/10 pb-4">
          <div>
            <h3 className="font-display text-xl font-bold text-[#16231E]">
              {editingId ? 'Editar canción' : 'Añadir canción reproducible'}
            </h3>
            {isAtMaxLimit && (
              <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                Has alcanzado el límite máximo de {MAX_LIBRARY_SONGS} canciones en la biblioteca.
              </p>
            )}
          </div>
          {editingId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A5A53] hover:text-[#16231E]"
            >
              <X className="h-4 w-4" />
              Cancelar edición
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="song-title"
              className="block text-xs font-semibold text-[#16231E]"
            >
              Título de la canción *
            </label>
            <input
              id="song-title"
              type="text"
              required
              disabled={isAtMaxLimit}
              placeholder="Ej. Last Christmas"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1.5 h-11 w-full rounded-lg border border-[#0E3A2D]/20 bg-[#FAF8F4] px-3.5 text-sm text-[#16231E] placeholder:text-[#7E8C85] focus:border-[#0E3A2D] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="song-artist"
              className="block text-xs font-semibold text-[#16231E]"
            >
              Artista *
            </label>
            <input
              id="song-artist"
              type="text"
              required
              disabled={isAtMaxLimit}
              placeholder="Ej. Wham!"
              value={form.artist}
              onChange={(e) => setForm({ ...form, artist: e.target.value })}
              className="mt-1.5 h-11 w-full rounded-lg border border-[#0E3A2D]/20 bg-[#FAF8F4] px-3.5 text-sm text-[#16231E] placeholder:text-[#7E8C85] focus:border-[#0E3A2D] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="song-youtube"
                className="block text-xs font-semibold text-[#16231E]"
              >
                URL directa de YouTube (watch?v=...) *
              </label>
              {extractedFormVideoId && (
                <span className="font-mono text-xs font-semibold text-[#0E3A2D]">
                  Video ID: {extractedFormVideoId}
                </span>
              )}
            </div>
            <input
              id="song-youtube"
              type="text"
              required
              disabled={isAtMaxLimit}
              placeholder="https://www.youtube.com/watch?v=VIDEO_ID"
              value={form.youtubeUrl}
              onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
              className="mt-1.5 h-11 w-full rounded-lg border border-[#0E3A2D]/20 bg-[#FAF8F4] px-3.5 text-sm text-[#16231E] placeholder:text-[#7E8C85] focus:border-[#0E3A2D] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="song-start"
              className="block text-xs font-semibold text-[#4A5A53]"
            >
              Segundo de inicio (opcional, por defecto 0)
            </label>
            <input
              id="song-start"
              type="number"
              min={0}
              max={3600}
              disabled={isAtMaxLimit}
              value={form.startSeconds}
              onChange={(e) => setForm({ ...form, startSeconds: e.target.value })}
              className="mt-1.5 h-11 w-full rounded-lg border border-[#0E3A2D]/15 bg-[#FAF8F4] px-3.5 font-mono text-sm text-[#16231E] focus:border-[#0E3A2D] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="song-spotify"
              className="block text-xs font-semibold text-[#4A5A53]"
            >
              URL de Spotify (opcional)
            </label>
            <input
              id="song-spotify"
              type="url"
              disabled={isAtMaxLimit}
              placeholder="https://open.spotify.com/track/..."
              value={form.spotifyUrl}
              onChange={(e) => setForm({ ...form, spotifyUrl: e.target.value })}
              className="mt-1.5 h-11 w-full rounded-lg border border-[#0E3A2D]/15 bg-[#FAF8F4] px-3.5 text-sm text-[#16231E] placeholder:text-[#7E8C85] focus:border-[#0E3A2D] focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>
        </div>

        {formError && (
          <p className="mt-3 text-xs font-semibold text-[#B91C1C]">
            {formError}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-3">
          {editingId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="min-h-[44px] rounded-lg border border-[#0E3A2D]/20 bg-white px-5 py-2 text-sm font-semibold text-[#16231E] hover:bg-[#FAF8F4]"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            disabled={isAtMaxLimit}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0E3A2D] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B2D23] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            {editingId ? 'Guardar cambios' : 'Añadir a la biblioteca'}
          </button>
        </div>
      </form>

      {/* Search & Songs List */}
      <div className="rounded-2xl border border-[#0E3A2D]/12 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 border-b border-[#0E3A2D]/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-display text-xl font-bold text-[#16231E]">
            Canciones disponibles ({songs.length})
          </h3>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7E8C85]" />
            <input
              type="search"
              placeholder="Buscar título o artista..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#0E3A2D]/15 bg-[#FAF8F4] pl-9 pr-3 text-sm text-[#16231E] placeholder:text-[#7E8C85] focus:border-[#0E3A2D] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {filteredSongs.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#4A5A53]">
            {songs.length === 0
              ? 'No hay canciones en la biblioteca todavía.'
              : 'No se encontraron canciones que coincidan con tu búsqueda.'}
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#0E3A2D]/10">
            {filteredSongs.map((song, idx) => {
              const isTestingThis = testingSong?.id === song.id;
              const isPlayingThis =
                isTestingThis &&
                (ytTestPlayer.status === 'PLAYING' || ytTestPlayer.status === 'BUFFERING');

              return (
                <div
                  key={song.id}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 w-6 shrink-0 font-mono text-xs font-semibold text-[#7E8C85] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>

                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#16231E]">
                        {song.title} —{' '}
                        <span className="font-normal text-[#4A5A53]">
                          {song.artist}
                        </span>
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                        <span className="inline-flex items-center gap-1 font-medium text-[#0E3A2D]">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#0E3A2D]" />
                          Reproducible
                        </span>
                        <span aria-hidden="true" className="text-[#9AA59F]">
                          ·
                        </span>
                        <span className="font-mono text-[#4A5A53]">
                          ID: {song.youtubeVideoId}
                        </span>

                        {(song.startSeconds ?? 0) > 0 && (
                          <>
                            <span aria-hidden="true" className="text-[#9AA59F]">
                              ·
                            </span>
                            <span className="font-mono text-[#4A5A53]">
                              Inicio: {song.startSeconds}s
                            </span>
                          </>
                        )}

                        {isTestingThis && (
                          <>
                            <span aria-hidden="true" className="text-[#9AA59F]">·</span>
                            <span className={`font-semibold ${ytTestPlayer.status === 'ERROR' ? 'text-[#B91C1C]' : 'text-[#0E3A2D]'}`}>
                              {ytTestPlayer.status === 'PLAYING'
                                ? 'Reproduciendo ahora'
                                : ytTestPlayer.status === 'BUFFERING'
                                  ? 'Cargando audio…'
                                  : ytTestPlayer.status === 'PAUSED'
                                    ? 'En pausa'
                                    : ytTestPlayer.status === 'ERROR'
                                      ? ytTestPlayer.errorMessage
                                      : ytTestPlayer.isReady
                                        ? 'Preparando canción…'
                                        : 'Cargando reproductor…'}
                            </span>
                          </>
                        )}

                        {song.spotifyUrl && (
                          <>
                            <span aria-hidden="true" className="text-[#9AA59F]">
                              ·
                            </span>
                            <a
                              href={song.spotifyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-[#4A5A53] hover:text-[#0E3A2D] hover:underline"
                            >
                              Spotify
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-end sm:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => handleTestSong(song)}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isTestingThis
                          ? 'bg-[#0E3A2D] text-white'
                          : 'border border-[#0E3A2D]/20 bg-[#0E3A2D]/8 text-[#0E3A2D] hover:bg-[#0E3A2D] hover:text-white'
                      }`}
                    >
                      {isPlayingThis ? (
                        <Pause className="h-3.5 w-3.5 fill-current" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current" />
                      )}
                      {isPlayingThis ? 'Pausar' : isTestingThis ? 'Reanudar' : 'Probar'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStartEdit(song)}
                      aria-label={`Editar ${song.title}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#0E3A2D]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#16231E] hover:bg-[#FAF8F4] transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteSong(song.id)}
                      aria-label={`Eliminar ${song.title}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#B91C1C]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#B91C1C]/10 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
