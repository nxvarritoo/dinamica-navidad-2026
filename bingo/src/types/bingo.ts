export type GridSize = 3 | 4 | 5;

export type AppSection = 'intro' | 'game' | 'cards' | 'library' | 'settings';

export type GameStatus = 'IDLE' | 'READY' | 'PLAYING' | 'FINISHED';

export type ClipDurationSeconds = 0 | 5 | 10 | 15 | 20 | 30;

export interface Song {
  id: string;
  title: string;
  artist: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  playable: true;
  spotifyUrl?: string;
  startSeconds?: number;
  coverUrl?: string;
}

export interface GameSettings {
  teamCount: number;
  gridSize: GridSize;
  showArtist: boolean;
  soundEnabled: boolean;
  clipDurationSeconds: ClipDurationSeconds;
  volume: number;
}

export interface ActiveGame {
  id: string;
  createdAt: number;
  playlist: Song[];
  currentIndex: number;
  status: Exclude<GameStatus, 'IDLE'>;
}

export interface CardCell {
  songId: string;
  title: string;
  artist: string;
  marked: boolean;
}

export interface BingoCard {
  id: string;
  teamName: string;
  gridSize: GridSize;
  cells: CardCell[];
}

export interface BingoPlacement {
  teamName: string;
  position: number;
}

export interface CardAchievement {
  completedRowIndices: number[];
  completedColIndices: number[];
  linesCount: number;
  hasOneLine: boolean;
  hasTwoLines: boolean;
  hasBingo: boolean;
  markedCount: number;
}

export interface LastSignatures {
  lastPlaylistSortedKey: string;
  lastPlaylistOrderedKey: string;
  lastCardSortedKeys: string[];
  lastCardOrderedKeys: string[];
}
