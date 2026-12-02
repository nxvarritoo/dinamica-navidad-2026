import { useCallback, useEffect, useRef, useState } from 'react';

interface YTPlayerInstance {
  cueVideoById: (options: { videoId: string; startSeconds?: number }) => void;
  loadVideoById: (options: { videoId: string; startSeconds?: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  getCurrentTime: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      height?: string | number;
      width?: string | number;
      videoId?: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiLoadPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.resolve();
  }
  if (window.YT?.Player) {
    return Promise.resolve();
  }
  if (apiLoadPromise) {
    return apiLoadPromise;
  }

  apiLoadPromise = new Promise<void>((resolve) => {
    const existingCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (existingCallback) existingCallback();
      resolve();
    };

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return apiLoadPromise;
}

export type YouTubePlaybackStatus =
  | 'IDLE'
  | 'CUED'
  | 'BUFFERING'
  | 'PLAYING'
  | 'PAUSED'
  | 'ENDED'
  | 'CLIP_FINISHED'
  | 'ERROR';

interface UseYouTubePlayerOptions {
  videoId: string | null;
  startSeconds: number;
  autoPlay?: boolean;
  clipDurationSeconds: number; // 0 = manual full playback
  volume: number; // 0 - 100
  onError?: () => void;
}

export function useYouTubePlayer({
  videoId,
  startSeconds,
  autoPlay = false,
  clipDurationSeconds,
  volume,
  onError,
}: UseYouTubePlayerOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const isReadyRef = useRef(false);

  const [isReady, setIsReady] = useState(false);
  const [status, setStatus] = useState<YouTubePlaybackStatus>('IDLE');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const latestPropsRef = useRef({
    videoId,
    startSeconds,
    autoPlay,
    clipDurationSeconds,
    volume,
    onError,
  });
  latestPropsRef.current = { videoId, startSeconds, autoPlay, clipDurationSeconds, volume, onError };

  // Initialize YT.Player once container mounts
  useEffect(() => {
    let cancelled = false;

    loadYouTubeIframeApi().then(() => {
      if (cancelled || !containerRef.current || !window.YT?.Player) return;

      const player = new window.YT.Player(containerRef.current, {
        height: '200',
        width: '200',
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (e) => {
            if (cancelled) return;
            isReadyRef.current = true;
            setIsReady(true);
            e.target.setVolume(latestPropsRef.current.volume);
            if (latestPropsRef.current.videoId) {
              const load = latestPropsRef.current.autoPlay
                ? e.target.loadVideoById.bind(e.target)
                : e.target.cueVideoById.bind(e.target);
              load({
                videoId: latestPropsRef.current.videoId,
                startSeconds: latestPropsRef.current.startSeconds,
              });
              setStatus(latestPropsRef.current.autoPlay ? 'BUFFERING' : 'CUED');
            }
          },
          onStateChange: (e) => {
            if (cancelled || !window.YT?.PlayerState) return;
            const PS = window.YT.PlayerState;
            if (e.data === PS.PLAYING) {
              setErrorMessage(null);
              setStatus('PLAYING');
            } else if (e.data === PS.BUFFERING) {
              setStatus('BUFFERING');
            } else if (e.data === PS.PAUSED) {
              setStatus((prev) => (prev === 'CLIP_FINISHED' ? 'CLIP_FINISHED' : 'PAUSED'));
            } else if (e.data === PS.CUED) {
              setStatus('CUED');
            } else if (e.data === PS.ENDED) {
              setStatus('ENDED');
            }
          },
          onError: () => {
            if (cancelled) return;
            setErrorMessage('Esta canción no puede reproducirse desde YouTube.');
            setStatus('ERROR');
            latestPropsRef.current.onError?.();
          },
        },
      });

      playerRef.current = player;
    });

    return () => {
      cancelled = true;
      isReadyRef.current = false;
      setIsReady(false);
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore destroy errors
        }
        playerRef.current = null;
      }
    };
  }, []);

  // Sync volume immediately whenever slider changes
  useEffect(() => {
    if (isReadyRef.current && playerRef.current) {
      try {
        playerRef.current.setVolume(volume);
      } catch {
        // ignore
      }
    }
  }, [volume]);

  // Load/cue new video whenever videoId or startSeconds changes, stopping any previous song
  useEffect(() => {
    setElapsedSeconds(0);
    setErrorMessage(null);

    if (!isReadyRef.current || !playerRef.current) {
      setStatus(videoId ? 'CUED' : 'IDLE');
      return;
    }

    try {
      playerRef.current.pauseVideo();
      if (videoId) {
        if (autoPlay) {
          playerRef.current.loadVideoById({ videoId, startSeconds });
          setStatus('BUFFERING');
        } else {
          playerRef.current.cueVideoById({ videoId, startSeconds });
          setStatus('CUED');
        }
      } else {
        playerRef.current.stopVideo();
        setStatus('IDLE');
      }
    } catch {
      setStatus(videoId ? 'CUED' : 'IDLE');
    }
  }, [videoId, startSeconds, autoPlay]);

  // Monitor snippet duration while PLAYING and auto-pause cleanly
  useEffect(() => {
    if (status !== 'PLAYING') return;

    const timer = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      try {
        const current = player.getCurrentTime();
        const elapsed = Math.max(0, current - latestPropsRef.current.startSeconds);
        setElapsedSeconds(elapsed);

        const limit = latestPropsRef.current.clipDurationSeconds;
        if (limit > 0 && elapsed >= limit) {
          setStatus('CLIP_FINISHED');
          player.pauseVideo();
        }
      } catch {
        // ignore polling error
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [status]);

  const play = useCallback(() => {
    const player = playerRef.current;
    const { videoId: vId, startSeconds: start, volume: vol } = latestPropsRef.current;
    if (!player || !isReadyRef.current || !vId) return;

    setErrorMessage(null);
    try {
      player.setVolume(vol);
      if (status === 'CLIP_FINISHED' || status === 'ENDED') {
        player.seekTo(start, true);
        setElapsedSeconds(0);
      }
      player.playVideo();
    } catch {
      setErrorMessage('Esta canción no puede reproducirse desde YouTube.');
      setStatus('ERROR');
    }
  }, [status]);

  const pause = useCallback(() => {
    const player = playerRef.current;
    if (!player || !isReadyRef.current) return;
    try {
      player.pauseVideo();
      setStatus('PAUSED');
    } catch {
      // ignore
    }
  }, []);

  const stop = useCallback(() => {
    const player = playerRef.current;
    if (!player || !isReadyRef.current) return;
    try {
      player.pauseVideo();
      player.seekTo(latestPropsRef.current.startSeconds, true);
      setElapsedSeconds(0);
      setStatus(latestPropsRef.current.videoId ? 'CUED' : 'IDLE');
    } catch {
      // ignore
    }
  }, []);

  return {
    containerRef,
    isReady,
    status,
    errorMessage,
    elapsedSeconds,
    play,
    pause,
    stop,
  };
}
