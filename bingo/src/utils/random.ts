import type {
  BingoCard,
  CardAchievement,
  GridSize,
  LastSignatures,
  Song,
} from '../types/bingo';

export const MIN_WINNING_PROGRESS = 0.7;
export const MAX_WINNING_PROGRESS = 0.9;

/**
 * Cryptographically unbiased random integer in [0, maxExclusive).
 * Uses rejection sampling over window.crypto.getRandomValues when available.
 */
export function secureRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;

  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const range = maxExclusive;
    const maxUnbiased = Math.floor(0x100000000 / range) * range;
    const buf = new Uint32Array(1);
    while (true) {
      window.crypto.getRandomValues(buf);
      if (buf[0] < maxUnbiased) {
        return buf[0] % range;
      }
    }
  }

  return Math.floor(Math.random() * maxExclusive);
}

/**
 * Pure Fisher-Yates shuffle returning a brand-new array without mutating input.
 */
export function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function createUniqueId(prefix = 'id'): string {
  if (typeof window !== 'undefined' && window.crypto?.randomUUID) {
    return `${prefix}-${window.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${secureRandomInt(1_000_000_000)}`;
}

export function getSortedIdsKey(songs: readonly Song[]): string {
  return [...songs]
    .map((s) => s.id)
    .sort()
    .join('|');
}

export function getOrderedIdsKey(songs: readonly Song[]): string {
  return songs.map((s) => s.id).join('|');
}

/**
 * Generates a full-library playlist using EVERY playable song once.
 * Never drops songs, never repeats songs, and guarantees a different order
 * from the previous game when more than 1 song is available.
 */
export function generateFullShuffledPlaylist(
  playableLibrary: readonly Song[],
  previousOrderedKey?: string
): {
  playlist: Song[];
  sortedKey: string;
  orderedKey: string;
} {
  if (playableLibrary.length === 0) {
    return { playlist: [], sortedKey: '', orderedKey: '' };
  }

  let candidate = fisherYatesShuffle(playableLibrary);
  let orderedKey = getOrderedIdsKey(candidate);

  if (playableLibrary.length > 1 && previousOrderedKey) {
    for (let attempt = 0; attempt < 25 && orderedKey === previousOrderedKey; attempt++) {
      candidate = fisherYatesShuffle(playableLibrary);
      orderedKey = getOrderedIdsKey(candidate);
    }

    if (orderedKey === previousOrderedKey && candidate.length >= 2) {
      const idxA = secureRandomInt(candidate.length);
      let idxB = secureRandomInt(candidate.length - 1);
      if (idxB >= idxA) idxB += 1;
      const tmp = candidate[idxA];
      candidate[idxA] = candidate[idxB];
      candidate[idxB] = tmp;
      orderedKey = getOrderedIdsKey(candidate);
    }
  }

  return {
    playlist: candidate,
    sortedKey: getSortedIdsKey(candidate),
    orderedKey,
  };
}

function countOverlap(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  let overlap = 0;
  for (const id of a) {
    if (b.has(id)) overlap += 1;
  }
  return overlap;
}

/**
 * Simulates the game playlist sequentially and returns the 0-based song index
 * at which each card completes full bingo (all cells matched).
 */
export function simulateCardsCompletionIndices(
  playlist: readonly Song[],
  cards: readonly BingoCard[]
): number[] {
  const indexById = new Map<string, number>();
  playlist.forEach((song, idx) => indexById.set(song.id, idx));

  return cards.map((card) => {
    let maxIdx = -1;
    for (const cell of card.cells) {
      const idx = indexById.get(cell.songId);
      if (idx === undefined) return Number.POSITIVE_INFINITY;
      if (idx > maxIdx) maxIdx = idx;
    }
    return maxIdx;
  });
}

function sampleBalancedFromBuckets(
  pool: readonly Song[],
  count: number
): Song[] {
  if (count <= 0) return [];
  if (count >= pool.length) return fisherYatesShuffle(pool);

  const n = pool.length;
  const third1End = Math.max(1, Math.floor(n / 3));
  const third2End = Math.max(third1End + 1, Math.floor((2 * n) / 3));

  const earlyPool = fisherYatesShuffle(pool.slice(0, third1End));
  const midPool = fisherYatesShuffle(pool.slice(third1End, third2End));
  const latePool = fisherYatesShuffle(pool.slice(third2End));

  // Target balanced ~1/3 early, ~1/3 mid, ~1/3 late (with slight random jitter)
  const baseThird = Math.floor(count / 3);
  const remainder = count % 3;

  const takeEarly = Math.min(earlyPool.length, baseThird + (remainder > 0 ? 1 : 0));
  const takeMid = Math.min(midPool.length, baseThird + (remainder > 1 ? 1 : 0));
  const takeLate = Math.min(latePool.length, count - takeEarly - takeMid);

  const chosen: Song[] = [
    ...earlyPool.slice(0, takeEarly),
    ...midPool.slice(0, takeMid),
    ...latePool.slice(0, takeLate),
  ];

  if (chosen.length < count) {
    const usedIds = new Set(chosen.map((s) => s.id));
    const leftover = fisherYatesShuffle(pool.filter((s) => !usedIds.has(s.id)));
    chosen.push(...leftover.slice(0, count - chosen.length));
  }

  return chosen;
}

/**
 * Generates balanced, distinct bingo cards AFTER the full game playlist order is set.
 * - Guarantees at least one card completes full bingo between minWinningProgress (0.70)
 *   and maxWinningProgress (0.90) of the playlist.
 * - Prevents any card from winning before minWinningProgress.
 * - Avoids exact completion-step ties among teams whenever mathematically possible.
 * - Mixes early, mid, and late songs on every card so all teams look competitive and natural.
 * - Simulates the generated cards against the playlist to verify the winning window.
 */
export function generateBalancedTeamCards(
  playlist: readonly Song[],
  teamCount: number,
  gridSize: GridSize,
  existingTeamNames: readonly string[] = [],
  previous?: Pick<LastSignatures, 'lastCardSortedKeys' | 'lastCardOrderedKeys'>
): {
  cards: BingoCard[];
  cardSortedKeys: string[];
  cardOrderedKeys: string[];
} {
  const n = playlist.length;
  const cellCount = gridSize * gridSize;

  if (n === 0 || cellCount > n) {
    return { cards: [], cardSortedKeys: [], cardOrderedKeys: [] };
  }

  // 0-based index bounds for the [70%, 90%] winning window
  const rawMinWinIdx = Math.ceil(MIN_WINNING_PROGRESS * n) - 1;
  const rawMaxWinIdx = Math.floor(MAX_WINNING_PROGRESS * n) - 1;

  // A card with `cellCount` songs cannot finish before index `cellCount - 1`
  const minWinIdx = Math.min(n - 1, Math.max(cellCount - 1, rawMinWinIdx));
  const maxWinIdx = Math.min(n - 1, Math.max(minWinIdx, rawMaxWinIdx));

  const prevSortedSet = new Set(previous?.lastCardSortedKeys ?? []);
  const prevOrderedSet = new Set(previous?.lastCardOrderedKeys ?? []);

  let bestCards: BingoCard[] = [];
  let bestSortedKeys: string[] = [];
  let bestOrderedKeys: string[] = [];

  const MAX_SIM_ATTEMPTS = 20;

  for (let simAttempt = 0; simAttempt < MAX_SIM_ATTEMPTS; simAttempt++) {
    // Pick designated winner team silently (never exposed in UI)
    const designatedWinnerTeam = secureRandomInt(teamCount);

    // Choose target winning index inside [minWinIdx, maxWinIdx]
    const winSpan = maxWinIdx - minWinIdx + 1;
    const winnerLastIdx = minWinIdx + secureRandomInt(winSpan);

    // Build distinct completion indices for the other teams >= winnerLastIdx + 1
    // (or >= minWinIdx when few trailing songs remain) so no card wins prematurely
    // and exact ties are avoided whenever possible.
    const afterWinnerSlots = fisherYatesShuffle(
      Array.from(
        { length: Math.max(0, n - 1 - winnerLastIdx) },
        (_, i) => winnerLastIdx + 1 + i
      )
    );
    const windowFallbackSlots = fisherYatesShuffle(
      Array.from(
        { length: Math.max(0, n - minWinIdx) },
        (_, i) => minWinIdx + i
      ).filter((idx) => idx !== winnerLastIdx)
    );

    const teamTargetLastIdx: number[] = [];
    let afterCursor = 0;
    let fallbackCursor = 0;

    for (let t = 0; t < teamCount; t++) {
      if (t === designatedWinnerTeam) {
        teamTargetLastIdx.push(winnerLastIdx);
      } else if (afterCursor < afterWinnerSlots.length) {
        teamTargetLastIdx.push(afterWinnerSlots[afterCursor++]);
      } else if (fallbackCursor < windowFallbackSlots.length) {
        teamTargetLastIdx.push(windowFallbackSlots[fallbackCursor++]);
      } else {
        // Only if teamCount exceeds all available distinct late slots
        const extra = minWinIdx + secureRandomInt(Math.max(1, n - minWinIdx));
        teamTargetLastIdx.push(extra);
      }
    }

    const cards: BingoCard[] = [];
    const usedSortedKeys = new Set<string>();
    const usedOrderedKeys = new Set<string>();
    const chosenSets: Set<string>[] = [];

    for (let teamIdx = 0; teamIdx < teamCount; teamIdx++) {
      const teamName =
        existingTeamNames[teamIdx]?.trim() || `Equipo ${teamIdx + 1}`;
      const targetLastIdx = teamTargetLastIdx[teamIdx];
      const finalSong = playlist[targetLastIdx];
      const prefixPool = playlist.slice(0, targetLastIdx);

      interface Candidate {
        songs: Song[];
        idSet: Set<string>;
        sortedKey: string;
        orderedKey: string;
        maxOverlap: number;
        totalOverlap: number;
        dupCurrent: boolean;
        dupPrev: boolean;
      }

      const candidates: Candidate[] = [];
      const CANDIDATE_DRAWS = 18;

      for (let d = 0; d < CANDIDATE_DRAWS; d++) {
        const prefixSelected = sampleBalancedFromBuckets(prefixPool, cellCount - 1);
        const cardSongs = fisherYatesShuffle([...prefixSelected, finalSong]);
        const idSet = new Set(cardSongs.map((s) => s.id));
        const sortedKey = getSortedIdsKey(cardSongs);
        const orderedKey = getOrderedIdsKey(cardSongs);

        let maxOverlap = 0;
        let totalOverlap = 0;
        for (const existingSet of chosenSets) {
          const ov = countOverlap(idSet, existingSet);
          if (ov > maxOverlap) maxOverlap = ov;
          totalOverlap += ov;
        }

        candidates.push({
          songs: cardSongs,
          idSet,
          sortedKey,
          orderedKey,
          maxOverlap,
          totalOverlap,
          dupCurrent:
            usedSortedKeys.has(sortedKey) || usedOrderedKeys.has(orderedKey),
          dupPrev:
            prevSortedSet.has(sortedKey) || prevOrderedSet.has(orderedKey),
        });
      }

      let pool = candidates;
      if (n > cellCount) {
        const nonDupCurrent = pool.filter((c) => !c.dupCurrent);
        if (nonDupCurrent.length > 0) pool = nonDupCurrent;

        const nonDupPrev = pool.filter((c) => !c.dupPrev);
        if (nonDupPrev.length > 0) pool = nonDupPrev;
      }

      pool.sort((a, b) => {
        if (a.maxOverlap !== b.maxOverlap) return a.maxOverlap - b.maxOverlap;
        return a.totalOverlap - b.totalOverlap;
      });

      const bestOverlap = pool[0].maxOverlap;
      const topTier = pool.filter((c) => c.maxOverlap <= bestOverlap + 1);
      const picked = topTier[secureRandomInt(topTier.length)];

      usedSortedKeys.add(picked.sortedKey);
      usedOrderedKeys.add(picked.orderedKey);
      chosenSets.push(picked.idSet);

      cards.push({
        id: createUniqueId('card'),
        teamName,
        gridSize,
        cells: picked.songs.map((song) => ({
          songId: song.id,
          title: song.title,
          artist: song.artist,
          marked: false,
        })),
      });
    }

    // Internal simulation check (#21)
    const completionIndices = simulateCardsCompletionIndices(playlist, cards);
    const firstWinIdx = Math.min(...completionIndices);
    const winInTargetWindow =
      firstWinIdx >= minWinIdx && firstWinIdx <= maxWinIdx;
    const winnersAtFirstIdx = completionIndices.filter(
      (idx) => idx === firstWinIdx
    ).length;
    const allDistinctCards = usedSortedKeys.size === teamCount || n <= cellCount;

    bestCards = cards;
    bestSortedKeys = Array.from(usedSortedKeys);
    bestOrderedKeys = Array.from(usedOrderedKeys);

    if (winInTargetWindow && winnersAtFirstIdx === 1 && allDistinctCards) {
      break;
    }
  }

  return {
    cards: bestCards,
    cardSortedKeys: bestSortedKeys,
    cardOrderedKeys: bestOrderedKeys,
  };
}

/**
 * Evaluates manual marked cells on a card (used in Cartones manual view).
 */
export function evaluateCardBingo(card: BingoCard): CardAchievement {
  const size = card.gridSize;
  const completedRowIndices: number[] = [];
  const completedColIndices: number[] = [];

  for (let r = 0; r < size; r++) {
    let rowFull = true;
    for (let c = 0; c < size; c++) {
      const cell = card.cells[r * size + c];
      if (!cell || !cell.marked) {
        rowFull = false;
        break;
      }
    }
    if (rowFull) completedRowIndices.push(r);
  }

  for (let c = 0; c < size; c++) {
    let colFull = true;
    for (let r = 0; r < size; r++) {
      const cell = card.cells[r * size + c];
      if (!cell || !cell.marked) {
        colFull = false;
        break;
      }
    }
    if (colFull) completedColIndices.push(c);
  }

  const markedCount = card.cells.filter((cell) => cell.marked).length;
  const totalCells = size * size;
  const hasBingo = card.cells.length >= totalCells && markedCount === totalCells;

  const linesCount = Math.max(
    completedRowIndices.length,
    completedColIndices.length
  );

  return {
    completedRowIndices,
    completedColIndices,
    linesCount,
    hasOneLine: linesCount >= 1 && !hasBingo,
    hasTwoLines: linesCount >= 2 && !hasBingo,
    hasBingo,
    markedCount,
  };
}

/**
 * Evaluates automatic card completion against played song IDs (used in Revisar Cartones).
 */
export function evaluateCardAgainstPlayedIds(
  card: BingoCard,
  playedSongIds: ReadonlySet<string>
): CardAchievement {
  const autoMarkedCard: BingoCard = {
    ...card,
    cells: card.cells.map((cell) => ({
      ...cell,
      marked: playedSongIds.has(cell.songId),
    })),
  };
  return evaluateCardBingo(autoMarkedCard);
}
