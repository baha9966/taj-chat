import { Pause, Play } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';

interface VoiceMessagePlayerProps {
  src: string;
  durationSec?: number;
  isOwn: boolean;
}

const WAVE_BARS = [35, 65, 45, 85, 60, 95, 50, 75, 40, 88, 65, 55, 80, 45, 70, 50, 82, 42, 60, 38];
const VOICE_PLAY_EVENT = 'tajchat:voice-play';

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function VoiceMessagePlayer({ src, durationSec = 0, isOwn }: VoiceMessagePlayerProps) {
  const playerId = useId();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const webAudioCtxRef = useRef<AudioContext | null>(null);
  const webAudioBufRef = useRef<AudioBuffer | null>(null);
  const webAudioSrcRef = useRef<AudioBufferSourceNode | null>(null);
  const webAudioStartAtRef = useRef(0);
  const webAudioOffsetRef = useRef(0);
  const webAudioTimerRef = useRef<number | null>(null);
  const usingWebAudioRef = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(durationSec);

  const stopWebAudioPlayback = useCallback((resetOffset: boolean) => {
    if (webAudioTimerRef.current !== null) {
      window.clearInterval(webAudioTimerRef.current);
      webAudioTimerRef.current = null;
    }
    if (webAudioSrcRef.current) {
      try {
        webAudioSrcRef.current.onended = null;
        webAudioSrcRef.current.stop();
        webAudioSrcRef.current.disconnect();
      } catch {
        // Ignore stop errors
      }
      webAudioSrcRef.current = null;
    }
    if (resetOffset) {
      webAudioOffsetRef.current = 0;
    } else if (usingWebAudioRef.current && webAudioCtxRef.current) {
      const elapsed = webAudioCtxRef.current.currentTime - webAudioStartAtRef.current;
      webAudioOffsetRef.current = Math.max(0, webAudioOffsetRef.current + elapsed);
    }
  }, []);

  // Reset state cleanly whenever src changes
  useEffect(() => {
    stopWebAudioPlayback(true);
    usingWebAudioRef.current = false;
    webAudioBufRef.current = null;
    setPlaying(false);
    setCurrentTime(0);
    setTotalDuration(durationSec);

    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.load();
    }
  }, [src, durationSec, stopWebAudioPlayback]);

  // Listen to native <audio> events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      if (!usingWebAudioRef.current) {
        setCurrentTime(audio.currentTime || 0);
      }
    };
    const onLoaded = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setTotalDuration(audio.duration);
      }
    };
    const onEnded = () => {
      if (!usingWebAudioRef.current) {
        setPlaying(false);
        setCurrentTime(0);
      }
    };
    const onPause = () => {
      if (!usingWebAudioRef.current) {
        setPlaying(false);
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('durationchange', onLoaded);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('pause', onPause);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('durationchange', onLoaded);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('pause', onPause);
    };
  }, []);

  // Pause automatically if another voice message starts playing
  useEffect(() => {
    const onOtherPlay = (ev: Event) => {
      const detail = (ev as CustomEvent<{ id: string }>).detail;
      if (detail?.id === playerId) return;
      if (usingWebAudioRef.current) {
        stopWebAudioPlayback(false);
        setPlaying(false);
      } else if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setPlaying(false);
      }
    };
    window.addEventListener(VOICE_PLAY_EVENT, onOtherPlay);
    return () => {
      window.removeEventListener(VOICE_PLAY_EVENT, onOtherPlay);
    };
  }, [playerId, stopWebAudioPlayback]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopWebAudioPlayback(true);
      if (webAudioCtxRef.current && webAudioCtxRef.current.state !== 'closed') {
        webAudioCtxRef.current.close().catch(() => {});
        webAudioCtxRef.current = null;
      }
    };
  }, [stopWebAudioPlayback]);

  async function playWithWebAudio(startOffsetSec = webAudioOffsetRef.current) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      throw new Error('AudioContext unsupported');
    }

    if (!webAudioCtxRef.current || webAudioCtxRef.current.state === 'closed') {
      webAudioCtxRef.current = new AudioCtx();
    }
    const ctx = webAudioCtxRef.current;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    if (!webAudioBufRef.current) {
      const res = await fetch(src);
      if (!res.ok) throw new Error('Audio fetch failed');
      const arr = await res.arrayBuffer();
      webAudioBufRef.current = await ctx.decodeAudioData(arr);
    }

    const buf = webAudioBufRef.current;
    if (buf.duration > 0) {
      setTotalDuration(buf.duration);
    }

    stopWebAudioPlayback(true);
    usingWebAudioRef.current = true;

    const clampedOffset =
      startOffsetSec >= buf.duration ? 0 : Math.max(0, startOffsetSec);
    webAudioOffsetRef.current = clampedOffset;

    const source = ctx.createBufferSource();
    source.buffer = buf;
    source.connect(ctx.destination);
    webAudioSrcRef.current = source;
    webAudioStartAtRef.current = ctx.currentTime;

    source.onended = () => {
      if (webAudioSrcRef.current !== source) return;
      if (webAudioTimerRef.current !== null) {
        window.clearInterval(webAudioTimerRef.current);
        webAudioTimerRef.current = null;
      }
      webAudioSrcRef.current = null;
      webAudioOffsetRef.current = 0;
      setPlaying(false);
      setCurrentTime(0);
    };

    source.start(0, clampedOffset);
    setPlaying(true);

    webAudioTimerRef.current = window.setInterval(() => {
      if (!webAudioCtxRef.current || !webAudioBufRef.current) return;
      const elapsed =
        webAudioOffsetRef.current +
        (webAudioCtxRef.current.currentTime - webAudioStartAtRef.current);
      setCurrentTime(Math.min(webAudioBufRef.current.duration, Math.max(0, elapsed)));
    }, 80);
  }

  async function togglePlay() {
    if (playing) {
      if (usingWebAudioRef.current) {
        stopWebAudioPlayback(false);
        setPlaying(false);
      } else if (audioRef.current) {
        audioRef.current.pause();
        setPlaying(false);
      }
      return;
    }

    window.dispatchEvent(new CustomEvent(VOICE_PLAY_EVENT, { detail: { id: playerId } }));

    if (usingWebAudioRef.current) {
      try {
        await playWithWebAudio(webAudioOffsetRef.current);
      } catch {
        setPlaying(false);
      }
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;

    try {
      audio.volume = 1;
      audio.muted = false;
      if (audio.ended) {
        audio.currentTime = 0;
      }
      if (audio.error) {
        audio.load();
      }
      await audio.play();
      setPlaying(true);
    } catch {
      // Fallback to Web Audio API fetch+decode if <audio> playback fails on this browser/codec
      try {
        await playWithWebAudio(currentTime);
      } catch {
        setPlaying(false);
      }
    }
  }

  const effectiveTotal = totalDuration > 0 ? totalDuration : durationSec || 1;
  const progressRatio = Math.min(1, Math.max(0, currentTime / effectiveTotal));
  const activeBars = Math.round(progressRatio * WAVE_BARS.length);

  return (
    <div className="flex items-center gap-3 min-w-[210px] sm:min-w-[240px] py-0.5">
      <audio ref={audioRef} src={src} preload="auto" />

      <button
        type="button"
        onClick={() => void togglePlay()}
        className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 tc-press cursor-pointer ${
          isOwn
            ? 'bg-white text-teal-800 hover:bg-teal-50 shadow-sm'
            : 'tc-gradient-bg text-white tc-shadow-glow'
        }`}
        aria-label={playing ? 'Pause voice message' : 'Play voice message'}
      >
        {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
      </button>

      <div className="flex-1 flex flex-col gap-1.5">
        <div
          className="flex items-center gap-[3px] h-7 cursor-pointer"
          onClick={(e) => {
            if (!effectiveTotal) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
            const targetSec = ratio * effectiveTotal;
            if (usingWebAudioRef.current) {
              webAudioOffsetRef.current = targetSec;
              setCurrentTime(targetSec);
              if (playing) {
                void playWithWebAudio(targetSec);
              }
            } else if (audioRef.current) {
              audioRef.current.currentTime = targetSec;
              setCurrentTime(targetSec);
            }
          }}
        >
          {WAVE_BARS.map((heightPct, idx) => {
            const isPlayed = idx < activeBars;
            return (
              <span
                key={idx}
                className={`w-1 rounded-full transition-colors ${
                  isOwn
                    ? isPlayed
                      ? 'bg-white'
                      : 'bg-white/40'
                    : isPlayed
                      ? 'bg-[var(--tc-accent-cyan)]'
                      : 'bg-[var(--tc-text-subtle)]/35'
                }`}
                style={{ height: `${heightPct}%` }}
              />
            );
          })}
        </div>

        <div
          className={`text-[11px] font-mono-tabular ${
            isOwn ? 'text-white/90' : 'text-[var(--tc-text-muted)]'
          }`}
        >
          {playing ? formatDuration(currentTime) : formatDuration(totalDuration || durationSec)}
        </div>
      </div>
    </div>
  );
}
