import type { Song } from '../types/bingo';

const RAW_VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts a valid 11-character YouTube Video ID from standard direct YouTube URLs
 * (youtube.com/watch?v=..., youtu.be/..., /embed/..., /shorts/..., music.youtube.com/...)
 * or from a raw Video ID. Rejects search URLs such as /results?search_query=...
 */
export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (RAW_VIDEO_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  let candidateUrl = trimmed;
  if (!/^https?:\/\//i.test(candidateUrl)) {
    candidateUrl = `https://${candidateUrl}`;
  }

  try {
    const parsed = new URL(candidateUrl);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();

    if (host === 'youtu.be') {
      const segment = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
      return RAW_VIDEO_ID_REGEX.test(segment) ? segment : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      // Explicitly reject search URLs
      if (parsed.pathname.startsWith('/results') || parsed.searchParams.has('search_query')) {
        return null;
      }

      const vParam = parsed.searchParams.get('v');
      if (vParam && RAW_VIDEO_ID_REGEX.test(vParam)) {
        return vParam;
      }

      const parts = parsed.pathname.split('/').filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live')
      ) {
        return RAW_VIDEO_ID_REGEX.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function buildCanonicalYouTubeUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function getSongYouTubeVideoId(
  song: Partial<Pick<Song, 'youtubeVideoId' | 'youtubeUrl'>>
): string | null {
  if (song.youtubeVideoId && RAW_VIDEO_ID_REGEX.test(song.youtubeVideoId)) {
    return song.youtubeVideoId;
  }
  if (song.youtubeUrl) {
    return extractYouTubeVideoId(song.youtubeUrl);
  }
  return null;
}

export function isSongPlayable(
  song: Partial<Pick<Song, 'youtubeVideoId' | 'youtubeUrl'>> & { playable?: boolean }
): boolean {
  if (song.playable !== true) return false;
  return getSongYouTubeVideoId(song) !== null;
}
