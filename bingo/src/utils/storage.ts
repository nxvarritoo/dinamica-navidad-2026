import { DEFAULT_SONGS, MAX_LIBRARY_SONGS } from '../data/defaultSongs';
import type {
  ActiveGame,
  BingoCard,
  BingoPlacement,
  ClipDurationSeconds,
  GameSettings,
  LastSignatures,
  Song,
} from '../types/bingo';
import { buildCanonicalYouTubeUrl, extractYouTubeVideoId } from './youtube';

const STORAGE_KEYS = {
  library: 'bingo_navideno_library_v2',
  settings: 'bingo_navideno_settings_v3',
  activeGame: 'bingo_navideno_active_game_v3',
  cards: 'bingo_navideno_cards_v2',
  lastSignatures: 'bingo_navideno_last_sig_v2',
  finishOrder: 'bingo_navideno_finish_order_v2',
  legacyFinishOrder: 'bingo_navideno_finish_order_v1',
} as const;

export const DEFAULT_SETTINGS: GameSettings = {
  teamCount: 4,
  gridSize: 4,
  showArtist: true,
  soundEnabled: true,
  clipDurationSeconds: 15,
  volume: 80,
};

const EMPTY_SIGNATURES: LastSignatures = {
  lastPlaylistSortedKey: '',
  lastPlaylistOrderedKey: '',
  lastCardSortedKeys: [],
  lastCardOrderedKeys: [],
};

const VALID_CLIP_DURATIONS: readonly ClipDurationSeconds[] = [0, 5, 10, 15, 20, 30];

function normalizePlayableSong(raw: Partial<Song>): Song | null {
  if (
    !raw ||
    typeof raw.id !== 'string' ||
    typeof raw.title !== 'string' ||
    typeof raw.artist !== 'string'
  ) {
    return null;
  }

  const videoId =
    (raw.youtubeVideoId ? extractYouTubeVideoId(raw.youtubeVideoId) : null) ||
    (raw.youtubeUrl ? extractYouTubeVideoId(raw.youtubeUrl) : null);

  if (!videoId) {
    return null;
  }

  return {
    id: raw.id,
    title: raw.title,
    artist: raw.artist,
    youtubeUrl: buildCanonicalYouTubeUrl(videoId),
    youtubeVideoId: videoId,
    playable: true,
    spotifyUrl:
      typeof raw.spotifyUrl === 'string' && raw.spotifyUrl.trim()
        ? raw.spotifyUrl.trim()
        : undefined,
    startSeconds:
      typeof raw.startSeconds === 'number' && raw.startSeconds >= 0
        ? Math.floor(raw.startSeconds)
        : 0,
    coverUrl:
      typeof raw.coverUrl === 'string' && raw.coverUrl.trim()
        ? raw.coverUrl.trim()
        : undefined,
  };
}

function safeReadJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeWriteJson<T>(key: string, value: T | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadLibrary(): Song[] {
  const parsed = safeReadJson<Partial<Song>[]>(STORAGE_KEYS.library);
  if (Array.isArray(parsed)) {
    const valid = parsed
      .map(normalizePlayableSong)
      .filter((s): s is Song => s !== null)
      .slice(0, MAX_LIBRARY_SONGS);
    if (valid.length > 0) {
      return valid;
    }
  }
  return [...DEFAULT_SONGS];
}

export function saveLibrary(songs: Song[]): void {
  const validOnly = songs
    .map(normalizePlayableSong)
    .filter((s): s is Song => s !== null)
    .slice(0, MAX_LIBRARY_SONGS);
  safeWriteJson(STORAGE_KEYS.library, validOnly);
}

export function loadSettings(): GameSettings {
  const parsed = safeReadJson<Partial<GameSettings>>(STORAGE_KEYS.settings);
  if (!parsed || typeof parsed !== 'object') {
    return { ...DEFAULT_SETTINGS };
  }

  const clipDuration =
    typeof parsed.clipDurationSeconds === 'number' &&
    VALID_CLIP_DURATIONS.includes(parsed.clipDurationSeconds as ClipDurationSeconds)
      ? (parsed.clipDurationSeconds as ClipDurationSeconds)
      : DEFAULT_SETTINGS.clipDurationSeconds;

  return {
    teamCount:
      typeof parsed.teamCount === 'number' &&
      parsed.teamCount >= 1 &&
      parsed.teamCount <= 30
        ? Math.floor(parsed.teamCount)
        : DEFAULT_SETTINGS.teamCount,
    gridSize:
      parsed.gridSize === 3 || parsed.gridSize === 4 || parsed.gridSize === 5
        ? parsed.gridSize
        : DEFAULT_SETTINGS.gridSize,
    showArtist:
      typeof parsed.showArtist === 'boolean'
        ? parsed.showArtist
        : DEFAULT_SETTINGS.showArtist,
    soundEnabled:
      typeof parsed.soundEnabled === 'boolean'
        ? parsed.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
    clipDurationSeconds: clipDuration,
    volume:
      typeof parsed.volume === 'number' && parsed.volume >= 0 && parsed.volume <= 100
        ? Math.round(parsed.volume)
        : DEFAULT_SETTINGS.volume,
  };
}

export function saveSettings(settings: GameSettings): void {
  safeWriteJson(STORAGE_KEYS.settings, settings);
}

export function loadActiveGame(): ActiveGame | null {
  const parsed = safeReadJson<ActiveGame>(STORAGE_KEYS.activeGame);
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !Array.isArray(parsed.playlist) ||
    typeof parsed.currentIndex !== 'number'
  ) {
    return null;
  }

  const validPlaylist = parsed.playlist
    .map(normalizePlayableSong)
    .filter((s): s is Song => s !== null);

  if (validPlaylist.length === 0 || validPlaylist.length !== parsed.playlist.length) {
    return null;
  }

  return {
    id: parsed.id,
    createdAt: parsed.createdAt,
    playlist: validPlaylist,
    currentIndex: parsed.currentIndex,
    status: parsed.status,
  };
}

export function saveActiveGame(game: ActiveGame | null): void {
  safeWriteJson(STORAGE_KEYS.activeGame, game);
}

export function loadCards(validSongIds?: ReadonlySet<string>): BingoCard[] {
  const parsed = safeReadJson<BingoCard[]>(STORAGE_KEYS.cards);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((c) => {
    if (
      typeof c?.id !== 'string' ||
      typeof c?.teamName !== 'string' ||
      !Array.isArray(c?.cells)
    ) {
      return false;
    }
    if (validSongIds) {
      return c.cells.every((cell) => validSongIds.has(cell.songId));
    }
    return true;
  });
}

export function saveCards(cards: BingoCard[]): void {
  safeWriteJson(STORAGE_KEYS.cards, cards);
}

export function loadFinishOrder(gameId?: string): BingoPlacement[] {
  const parsed = safeReadJson<{ gameId: string; placements: BingoPlacement[] }>(STORAGE_KEYS.finishOrder);
  if (parsed && parsed.gameId === gameId && Array.isArray(parsed.placements)) {
    return parsed.placements
      .map((placement) => ({
        teamName: String(placement?.teamName || '').trim(),
        position: Math.max(1, Math.floor(Number(placement?.position) || 1)),
      }))
      .filter((placement) => placement.teamName);
  }

  const legacy = safeReadJson<{ gameId: string; teams: string[] }>(STORAGE_KEYS.legacyFinishOrder);
  if (!legacy || legacy.gameId !== gameId || !Array.isArray(legacy.teams)) return [];
  return legacy.teams
    .map(String)
    .map((name) => name.trim())
    .filter(Boolean)
    .map((teamName, index) => ({ teamName, position: index + 1 }));
}

export function saveFinishOrder(gameId: string | undefined, placements: BingoPlacement[]): void {
  if (!gameId) {
    safeWriteJson(STORAGE_KEYS.finishOrder, null);
    return;
  }
  safeWriteJson(STORAGE_KEYS.finishOrder, { gameId, placements });
}

export function loadLastSignatures(): LastSignatures {
  const parsed = safeReadJson<Partial<LastSignatures>>(
    STORAGE_KEYS.lastSignatures
  );
  if (!parsed || typeof parsed !== 'object') return { ...EMPTY_SIGNATURES };
  return {
    lastPlaylistSortedKey:
      typeof parsed.lastPlaylistSortedKey === 'string'
        ? parsed.lastPlaylistSortedKey
        : '',
    lastPlaylistOrderedKey:
      typeof parsed.lastPlaylistOrderedKey === 'string'
        ? parsed.lastPlaylistOrderedKey
        : '',
    lastCardSortedKeys: Array.isArray(parsed.lastCardSortedKeys)
      ? parsed.lastCardSortedKeys
      : [],
    lastCardOrderedKeys: Array.isArray(parsed.lastCardOrderedKeys)
      ? parsed.lastCardOrderedKeys
      : [],
  };
}

export function saveLastSignatures(sig: LastSignatures): void {
  safeWriteJson(STORAGE_KEYS.lastSignatures, sig);
}
