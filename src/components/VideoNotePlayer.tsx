import { Play, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';

interface VideoNotePlayerProps {
  src: string;
  durationSec?: number;
  label?: string;
}

function formatSec(sec: number): string {
  const safe = Math.max(0, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function VideoNotePlayer({ src, durationSec, label }: VideoNotePlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(durationSec && durationSec > 0 ? durationSec : 0);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    setPlaying(false);
    setProgress(0);
    setCurrentTime(0);
    if (durationSec && durationSec > 0) {
      setDuration(durationSec);
    }
  }, [src, durationSec]);

  function handleTogglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (playing) {
      video.pause();
      setPlaying(false);
      return;
    }
    video.muted = muted;
    void video
      .play()
      .then(() => {
        setPlaying(true);
      })
      .catch(() => {
        // Fallback to muted playback if browser blocks unmuted play
        video.muted = true;
        setMuted(true);
        void video
          .play()
          .then(() => setPlaying(true))
          .catch(() => setPlaying(false));
      });
  }

  function handleToggleMute(e: MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  }

  const size = 212;
  const strokeWidth = 3.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.min(1, Math.max(0, progress)));

  const displaySeconds = playing
    ? Math.max(0, Math.ceil((duration || 0) - currentTime))
    : duration || 0;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleTogglePlay}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleTogglePlay();
        }
      }}
      aria-label={label || 'Video message'}
      className="relative w-[196px] h-[196px] sm:w-[212px] sm:h-[212px] rounded-full select-none cursor-pointer group/vnote focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tc-accent-cyan)]"
    >
      {/* Circular frame */}
      <div className="w-full h-full rounded-full overflow-hidden bg-slate-900 border-2 border-[var(--tc-border-strong)] shadow-lg relative">
        <video
          ref={videoRef}
          src={src}
          playsInline
          preload="metadata"
          muted={muted}
          onLoadedMetadata={() => {
            const vid = videoRef.current;
            if (!vid) return;
            if (Number.isFinite(vid.duration) && vid.duration > 0) {
              setDuration(vid.duration);
            }
          }}
          onTimeUpdate={() => {
            const vid = videoRef.current;
            if (!vid) return;
            const total =
              Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : duration || 1;
            setCurrentTime(vid.currentTime);
            setProgress(vid.currentTime / total);
          }}
          onEnded={() => {
            const vid = videoRef.current;
            if (vid) {
              vid.currentTime = 0;
            }
            setPlaying(false);
            setProgress(0);
            setCurrentTime(0);
          }}
          className="w-full h-full object-cover rounded-full"
        />

        {/* Subtle Play Indicator When Paused */}
        {!playing && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors group-hover/vnote:bg-black/30">
            <div className="w-12 h-12 rounded-full bg-black/55 backdrop-blur-xs text-white flex items-center justify-center shadow-md">
              <Play className="w-5 h-5 fill-current ml-0.5" />
            </div>
          </div>
        )}

        {/* Bottom Scrim Timer */}
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-xs text-white text-[11px] font-mono-tabular font-semibold pointer-events-none">
          {formatSec(displaySeconds)}
        </div>

        {/* Audio Mute Toggle */}
        <button
          type="button"
          onClick={handleToggleMute}
          aria-label={muted ? 'Unmute' : 'Mute'}
          className="absolute bottom-2 right-4 w-7 h-7 rounded-full bg-black/55 backdrop-blur-xs text-white flex items-center justify-center hover:bg-black/75 transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Progress Ring SVG */}
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="pointer-events-none absolute inset-0 w-full h-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#vnote-ring-gradient)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={playing ? dashOffset : circumference}
          className="transition-[stroke-dashoffset] duration-150"
        />
        <defs>
          <linearGradient id="vnote-ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
