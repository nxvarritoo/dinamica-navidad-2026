import { useEffect, useMemo, useState } from 'react';
import { BingoCelebrationOverlay } from './components/BingoCelebrationOverlay';
import { CardsView } from './components/CardsView';
import { ConfirmNewGameModal } from './components/ConfirmNewGameModal';
import { Header } from './components/Header';
import { LibraryView } from './components/LibraryView';
import { PresenterView } from './components/PresenterView';
import { PrintCardsView } from './components/PrintCardsView';
import { ReviewCardsModal } from './components/ReviewCardsModal';
import { SettingsView } from './components/SettingsView';
import { DEFAULT_SONGS, MAX_LIBRARY_SONGS } from './data/defaultSongs';
import type {
  ActiveGame,
  AppSection,
  BingoCard,
  GameSettings,
  GridSize,
  LastSignatures,
  Song,
} from './types/bingo';
import {
  createUniqueId,
  evaluateCardBingo,
  generateBalancedTeamCards,
  generateFullShuffledPlaylist,
} from './utils/random';
import {
  playBingoFanfare,
  playCardTapSound,
  playCelebrationFanfare,
  playUndoTone,
} from './utils/sound';
import {
  loadActiveGame,
  loadCards,
  loadFinishOrder,
  loadLastSignatures,
  loadLibrary,
  loadSettings,
  saveActiveGame,
  saveCards,
  saveFinishOrder,
  saveLastSignatures,
  saveLibrary,
  saveSettings,
} from './utils/storage';
import { isSongPlayable } from './utils/youtube';
import {
  isFirebaseConfigured,
  saveRemoteBingoSettings,
  saveRemoteBingoSongs,
  subscribeBingoConfig,
} from '../../shared/firebase-client.js';

const PORTAL_CONTROL_KEY = 'navidad-2026-control-v2';
const PORTAL_CHANNEL_NAME = 'navidad-2026-live';
const BINGO_POINTS = [10, 8, 5, 3] as const;

function comparableName(value: unknown): string {
  return String(value || '').trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function publishBingoScores(finishOrder: string[]): void {
  try {
    const state = JSON.parse(localStorage.getItem(PORTAL_CONTROL_KEY) || 'null');
    if (!state || !Array.isArray(state.teams)) return;
    state.scores ||= {};
    state.scores.bingo ||= {};
    for (const team of state.teams) state.scores.bingo[team.id] = 0;
    finishOrder.forEach((teamName, index) => {
      const team = state.teams.find((candidate: { name?: unknown }) => comparableName(candidate.name) === comparableName(teamName));
      if (team) state.scores.bingo[team.id] = BINGO_POINTS[index] ?? 0;
    });
    state.updatedAt = Date.now();
    localStorage.setItem(PORTAL_CONTROL_KEY, JSON.stringify(state));
    if ('BroadcastChannel' in window) {
      const channel = new BroadcastChannel(PORTAL_CHANNEL_NAME);
      channel.postMessage(state);
      channel.close();
    }
  } catch {
    // El panel mantiene la edición manual como alternativa si el estado estuviera dañado.
  }
}

function loadPortalTeamNames(): string[] {
  try {
    const state = JSON.parse(localStorage.getItem(PORTAL_CONTROL_KEY) || 'null');
    return Array.isArray(state?.teams)
      ? state.teams.map((team: { name?: unknown }) => String(team.name || '').trim()).filter(Boolean)
      : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [portalTeamNames] = useState<string[]>(() => loadPortalTeamNames());
  const [library, setLibrary] = useState<Song[]>(() => loadLibrary());
  const [settings, setSettings] = useState<GameSettings>(() => {
    const stored = loadSettings();
    return portalTeamNames.length ? { ...stored, teamCount: portalTeamNames.length } : stored;
  });
  const [activeGame, setActiveGame] = useState<ActiveGame | null>(() =>
    loadActiveGame()
  );
  const [cards, setCards] = useState<BingoCard[]>(() => {
    const validIds = new Set(loadLibrary().map((s) => s.id));
    return loadCards(validIds).map((card, index) => ({
      ...card,
      teamName: portalTeamNames[index] || card.teamName,
    }));
  });
  const [bingoFinishOrder, setBingoFinishOrder] = useState<string[]>(() =>
    loadFinishOrder(loadActiveGame()?.id)
  );
  const [lastSignatures, setLastSignatures] = useState<LastSignatures>(() =>
    loadLastSignatures()
  );

  const requestedSection = new URLSearchParams(window.location.search).get('section');
  const initialSection: AppSection = ['game', 'cards', 'library', 'settings'].includes(requestedSection || '')
    ? requestedSection as AppSection
    : 'game';
  const [activeSection, setActiveSection] = useState<AppSection>(initialSection);
  const [confirmNewGameOpen, setConfirmNewGameOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [celebrationWinnerTeam, setCelebrationWinnerTeam] = useState<string | null>(
    null
  );
  const [cloudStatus, setCloudStatus] = useState(
    isFirebaseConfigured ? 'Conectando con Firebase…' : 'Biblioteca guardada solo en este navegador'
  );

  const playableSongs = useMemo(
    () => library.filter((s) => isSongPlayable(s)),
    [library]
  );
  const canFinishBingo = cards.length > 0 && bingoFinishOrder.length >= cards.length;

  // Persist independent stores to localStorage whenever they change
  useEffect(() => {
    saveLibrary(library);
  }, [library]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    const handleExternalSettings = (event: StorageEvent) => {
      if (event.key === 'bingo_navideno_settings_v3') {
        setSettings(loadSettings());
      }
    };
    window.addEventListener('storage', handleExternalSettings);
    return () => window.removeEventListener('storage', handleExternalSettings);
  }, []);

  useEffect(() => {
    saveActiveGame(activeGame);
  }, [activeGame]);

  useEffect(() => {
    saveCards(cards);
  }, [cards]);

  useEffect(() => {
    saveFinishOrder(activeGame?.id, bingoFinishOrder);
  }, [activeGame?.id, bingoFinishOrder]);

  useEffect(() => {
    saveLastSignatures(lastSignatures);
  }, [lastSignatures]);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    return subscribeBingoConfig(
      (data: { songs?: Song[]; settings?: Partial<GameSettings> } | null) => {
        if (Array.isArray(data?.songs)) {
          localStorage.setItem('bingo_navideno_library_v2', JSON.stringify(data.songs));
          setLibrary(loadLibrary());
        }
        if (data?.settings) {
          localStorage.setItem('bingo_navideno_settings_v3', JSON.stringify(data.settings));
          setSettings(loadSettings());
        }
        setCloudStatus('Sincronizado con Firebase');
      },
      (error: Error) => setCloudStatus(`Error de Firebase: ${error.message}`)
    );
  }, []);

  const syncSongsToFirebase = (songs: Song[]) => {
    if (!isFirebaseConfigured) return;
    setCloudStatus('Guardando canciones en Firebase…');
    void saveRemoteBingoSongs(songs)
      .then(() => setCloudStatus('Canciones sincronizadas con Firebase'))
      .catch((error: Error) => setCloudStatus(`Solo guardado localmente: ${error.message}`));
  };

  const handleUpdateSettings = (partial: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      if (isFirebaseConfigured) {
        void saveRemoteBingoSettings(next).catch((error: Error) =>
          setCloudStatus(`Configuración solo local: ${error.message}`)
        );
      }
      return next;
    });
  };

  /**
   * Generates balanced cards against the current active playlist (if a game exists)
   * or against a freshly shuffled full playable playlist (when no active game exists).
   * Does NOT modify or restart the active game.
   */
  const generateFreshCards = (
    targetTeamCount: number,
    targetGridSize: GridSize,
    teamNamesOverride?: string[],
    playlistOverride?: readonly Song[]
  ) => {
    const referencePlaylist =
      playlistOverride ??
      (activeGame && activeGame.playlist.length > 0
        ? activeGame.playlist
        : generateFullShuffledPlaylist(playableSongs).playlist);

    const requiredCells = targetGridSize * targetGridSize;
    if (referencePlaylist.length < requiredCells) {
      return;
    }

    const existingNames =
      teamNamesOverride ?? (portalTeamNames.length ? portalTeamNames : cards.map((c) => c.teamName));

    const { cards: newCards, cardSortedKeys, cardOrderedKeys } =
      generateBalancedTeamCards(
        referencePlaylist,
        targetTeamCount,
        targetGridSize,
        existingNames,
        {
          lastCardSortedKeys: lastSignatures.lastCardSortedKeys,
          lastCardOrderedKeys: lastSignatures.lastCardOrderedKeys,
        }
      );

    setCards(newCards);
    setBingoFinishOrder([]);
    setLastSignatures((prev) => ({
      ...prev,
      lastCardSortedKeys: cardSortedKeys,
      lastCardOrderedKeys: cardOrderedKeys,
    }));
  };

  /**
   * Generates a brand-new game:
   * 1. Copies ALL playable songs and shuffles them completely (0 repeats, all appear once).
   * 2. Immediately generates balanced team cards based on that playlist order so
   *    at least one card completes bingo between 70% and 90% of the playlist.
   */
  const createBrandNewGame = () => {
    if (playableSongs.length === 0) {
      setActiveGame(null);
      setActiveSection('game');
      return;
    }

    const { playlist, sortedKey, orderedKey } = generateFullShuffledPlaylist(
      playableSongs,
      lastSignatures.lastPlaylistOrderedKey
    );

    const nextGame: ActiveGame = {
      id: createUniqueId('game'),
      createdAt: Date.now(),
      playlist,
      currentIndex: -1,
      status: 'READY',
    };

    const existingNames = portalTeamNames.length ? portalTeamNames : cards.map((c) => c.teamName);
    const requiredCells = settings.gridSize * settings.gridSize;

    if (playlist.length >= requiredCells) {
      const {
        cards: newCards,
        cardSortedKeys,
        cardOrderedKeys,
      } = generateBalancedTeamCards(
        playlist,
        settings.teamCount,
        settings.gridSize,
        existingNames,
        {
          lastCardSortedKeys: lastSignatures.lastCardSortedKeys,
          lastCardOrderedKeys: lastSignatures.lastCardOrderedKeys,
        }
      );
      setCards(newCards);
      setLastSignatures({
        lastPlaylistSortedKey: sortedKey,
        lastPlaylistOrderedKey: orderedKey,
        lastCardSortedKeys: cardSortedKeys,
        lastCardOrderedKeys: cardOrderedKeys,
      });
    } else {
      setLastSignatures((prev) => ({
        ...prev,
        lastPlaylistSortedKey: sortedKey,
        lastPlaylistOrderedKey: orderedKey,
      }));
    }

    setActiveGame(nextGame);
    setBingoFinishOrder([]);
    setActiveSection('game');
  };

  const handleRequestNewGame = () => {
    if (activeGame) {
      setConfirmNewGameOpen(true);
    } else {
      createBrandNewGame();
    }
  };

  const handleConfirmNewGame = () => {
    setConfirmNewGameOpen(false);
    setActiveGame(null);
    createBrandNewGame();
  };

  const handleStartGame = () => {
    if (!activeGame || activeGame.playlist.length === 0) return;
    setActiveGame({
      ...activeGame,
      status: 'PLAYING',
      currentIndex: 0,
    });
  };

  const handleNextSong = () => {
    if (!activeGame || activeGame.status === 'FINISHED') return;

    if (activeGame.status === 'READY') {
      handleStartGame();
      return;
    }

    if (canFinishBingo) {
      publishBingoScores(bingoFinishOrder);
      playBingoFanfare(settings.soundEnabled);
      setActiveGame({ ...activeGame, status: 'FINISHED' });
      return;
    }

    const nextIdx = activeGame.currentIndex + 1;
    if (nextIdx >= activeGame.playlist.length) {
      if (!canFinishBingo) {
        setReviewModalOpen(true);
        return;
      }
      publishBingoScores(bingoFinishOrder);
      playBingoFanfare(settings.soundEnabled);
      setActiveGame({
        ...activeGame,
        status: 'FINISHED',
      });
      return;
    }

    setActiveGame({
      ...activeGame,
      status: 'PLAYING',
      currentIndex: nextIdx,
    });
  };

  const handlePrevSong = () => {
    if (!activeGame) return;

    if (activeGame.status === 'FINISHED') {
      playUndoTone(settings.soundEnabled);
      setActiveGame({
        ...activeGame,
        status: 'PLAYING',
        currentIndex: Math.max(0, activeGame.currentIndex),
      });
      return;
    }

    if (activeGame.status === 'PLAYING' && activeGame.currentIndex > 0) {
      playUndoTone(settings.soundEnabled);
      setActiveGame({
        ...activeGame,
        currentIndex: activeGame.currentIndex - 1,
      });
    }
  };

  const handleFixSongYouTube = (
    songId: string,
    youtubeUrl: string,
    youtubeVideoId: string
  ) => {
    setLibrary((prev) =>
      prev.map((s) =>
        s.id === songId
          ? { ...s, youtubeUrl, youtubeVideoId, playable: true }
          : s
      )
    );
    setActiveGame((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        playlist: prev.playlist.map((s) =>
          s.id === songId
            ? { ...s, youtubeUrl, youtubeVideoId, playable: true }
            : s
        ),
      };
    });
  };

  // Card Handlers
  const handleChangeTeamCount = (count: number) => {
    const clamped = Math.max(1, Math.min(30, count));
    handleUpdateSettings({ teamCount: clamped });
    generateFreshCards(clamped, settings.gridSize);
  };

  const handleChangeGridSize = (size: GridSize) => {
    if (size * size > playableSongs.length) return;
    handleUpdateSettings({ gridSize: size });
    generateFreshCards(settings.teamCount, size);
  };

  const handleToggleCell = (cardId: string, cellIndex: number) => {
    setCards((prev) =>
      prev.map((card) => {
        if (card.id !== cardId) return card;
        const prevEval = evaluateCardBingo(card);
        const updatedCells = card.cells.map((cell, idx) =>
          idx === cellIndex ? { ...cell, marked: !cell.marked } : cell
        );
        const nextCard: BingoCard = { ...card, cells: updatedCells };
        const nextEval = evaluateCardBingo(nextCard);

        const toggledOn = updatedCells[cellIndex]?.marked ?? false;
        if (
          (nextEval.hasBingo && !prevEval.hasBingo) ||
          (nextEval.linesCount > prevEval.linesCount && nextEval.linesCount <= 2)
        ) {
          playBingoFanfare(settings.soundEnabled);
        } else {
          playCardTapSound(settings.soundEnabled, toggledOn);
        }

        return nextCard;
      })
    );
  };

  const handleRenameTeam = (cardId: string, newName: string) => {
    setCards((prev) =>
      prev.map((card) =>
        card.id === cardId ? { ...card, teamName: newName } : card
      )
    );
  };

  const handleClearAllMarks = () => {
    setBingoFinishOrder([]);
    setCards((prev) =>
      prev.map((card) => ({
        ...card,
        cells: card.cells.map((cell) => ({ ...cell, marked: false })),
      }))
    );
  };

  const handleSyncWithPlayedSongs = () => {
    if (!activeGame) return;
    const playedIds = new Set<string>();
    if (activeGame.status === 'FINISHED') {
      activeGame.playlist.forEach((s) => playedIds.add(s.id));
    } else if (activeGame.status === 'PLAYING' && activeGame.currentIndex >= 0) {
      for (let i = 0; i <= activeGame.currentIndex; i++) {
        if (activeGame.playlist[i]) {
          playedIds.add(activeGame.playlist[i].id);
        }
      }
    }

    setCards((prev) =>
      prev.map((card) => ({
        ...card,
        cells: card.cells.map((cell) => ({
          ...cell,
          marked: playedIds.has(cell.songId),
        })),
      }))
    );
  };

  // Library Handlers (strictly playable songs, capped at 28)
  const handleAddSong = (songData: Omit<Song, 'id'>) => {
    setLibrary((prev) => {
      if (prev.length >= MAX_LIBRARY_SONGS) return prev;
      const newSong: Song = {
        id: createUniqueId('song'),
        ...songData,
      };
      const next = [newSong, ...prev];
      syncSongsToFirebase(next);
      return next;
    });
  };

  const handleUpdateSong = (updated: Song) => {
    setLibrary((prev) => {
      const next = prev.map((s) => (s.id === updated.id ? updated : s));
      syncSongsToFirebase(next);
      return next;
    });
  };

  const handleDeleteSong = (id: string) => {
    setLibrary((prev) => {
      const next = prev.filter((s) => s.id !== id);
      syncSongsToFirebase(next);
      return next;
    });
  };

  const handleResetDefaultLibrary = () => {
    const next = [...DEFAULT_SONGS];
    setLibrary(next);
    syncSongsToFirebase(next);
  };

  const reviewPlayedSongIds = useMemo(() => {
    if (!activeGame) return [];
    if (activeGame.status === 'FINISHED') {
      return activeGame.playlist
        .slice(0, Math.max(0, activeGame.currentIndex + 1))
        .map((song) => song.id);
    }
    if (activeGame.status === 'PLAYING' && activeGame.currentIndex >= 0) {
      return activeGame.playlist
        .slice(0, activeGame.currentIndex + 1)
        .map((song) => song.id);
    }
    return [];
  }, [activeGame]);

  const handleConfirmBingoWinner = (teamName: string) => {
    if (bingoFinishOrder.some(name => name.localeCompare(teamName, undefined, { sensitivity: 'base' }) === 0)) return;
    setBingoFinishOrder(prev => [...prev, teamName]);
    playCelebrationFanfare(settings.soundEnabled);
    setCelebrationWinnerTeam(teamName);
  };

  const reviewCounterLabel = useMemo(() => {
    if (!activeGame) {
      return `Sin partida iniciada (${playableSongs.length} canciones)`;
    }
    if (activeGame.status === 'READY') {
      return `Partida lista · 0 de ${activeGame.playlist.length}`;
    }
    if (activeGame.status === 'FINISHED') {
      return `Bingo finalizado · ${Math.max(0, activeGame.currentIndex + 1)} de ${activeGame.playlist.length}`;
    }
    return `Canción ${activeGame.currentIndex + 1} de ${activeGame.playlist.length}`;
  }, [activeGame, playableSongs.length]);

  return (
    <>
      <div className="no-print min-h-screen flex flex-col bg-[#FAF8F4] text-[#16231E]">
        <Header
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          onRequestNewGame={handleRequestNewGame}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {activeSection === 'game' && (
            <PresenterView
              activeGame={activeGame}
              settings={settings}
              playableCount={playableSongs.length}
              canFinishBingo={canFinishBingo}
              onUpdateSettings={handleUpdateSettings}
              onGenerateGame={createBrandNewGame}
              onStartGame={handleStartGame}
              onNextSong={handleNextSong}
              onPrevSong={handlePrevSong}
              onFixSongYouTube={handleFixSongYouTube}
              onRequestNewGame={handleRequestNewGame}
              onOpenReviewCards={() => setReviewModalOpen(true)}
              onGoToCards={() => setActiveSection('cards')}
              onGoToLibrary={() => setActiveSection('library')}
            />
          )}

          {activeSection === 'cards' && (
            <CardsView
              cards={cards}
              teamCount={settings.teamCount}
              gridSize={settings.gridSize}
              showArtist={settings.showArtist}
              playableCount={playableSongs.length}
              activeGame={activeGame}
              onChangeTeamCount={handleChangeTeamCount}
              onChangeGridSize={handleChangeGridSize}
              onGenerateNewCards={() =>
                generateFreshCards(settings.teamCount, settings.gridSize)
              }
              onToggleCell={handleToggleCell}
              onRenameTeam={handleRenameTeam}
              onClearAllMarks={handleClearAllMarks}
              onSyncWithPlayedSongs={handleSyncWithPlayedSongs}
            />
          )}

          {activeSection === 'library' && (
            <LibraryView
              songs={library}
              volume={settings.volume}
              cloudStatus={cloudStatus}
              onAddSong={handleAddSong}
              onUpdateSong={handleUpdateSong}
              onDeleteSong={handleDeleteSong}
              onResetDefaultLibrary={handleResetDefaultLibrary}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              settings={settings}
              playableCount={playableSongs.length}
              onUpdateSettings={handleUpdateSettings}
              onOpenLibrary={() => setActiveSection('library')}
            />
          )}
        </main>

        <ConfirmNewGameModal
          isOpen={confirmNewGameOpen}
          onCancel={() => setConfirmNewGameOpen(false)}
          onConfirm={handleConfirmNewGame}
        />

        <ReviewCardsModal
          isOpen={reviewModalOpen}
          cards={cards}
          playedSongIds={reviewPlayedSongIds}
          showArtist={settings.showArtist}
          gameCounterLabel={reviewCounterLabel}
          confirmedTeams={bingoFinishOrder}
          onConfirmWinner={handleConfirmBingoWinner}
          onClose={() => setReviewModalOpen(false)}
        />

        <BingoCelebrationOverlay
          winnerTeamName={celebrationWinnerTeam}
          onClose={() => setCelebrationWinnerTeam(null)}
        />
      </div>

      <PrintCardsView cards={cards} showArtist={settings.showArtist} />
    </>
  );
}
