import { ChevronDown, Heart, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { Track } from '../types/music';
import { formatTime } from '../utils/format';
import { CoverArt } from './CoverArt';
import { WaveCanvas } from './WaveCanvas';

interface FullscreenPlayerProps {
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isLiked: boolean;
  onClose: () => void;
  onTogglePlayPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onToggleLike: () => void;
}

export function FullscreenPlayer({
  track,
  isPlaying,
  currentTime,
  duration,
  isLiked,
  onClose,
  onTogglePlayPause,
  onPrev,
  onNext,
  onSeek,
  onToggleLike,
}: FullscreenPlayerProps) {
  if (!track) return null;

  const safeDuration = duration || track.duration || 1;
  const progressPct = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));
  const activeLyricIdx =
    track.lyrics.length > 0
      ? track.lyrics.reduce(
          (best, line, idx) => (currentTime >= line.time ? idx : best),
          0
        )
      : -1;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0B0C10]">
      {/* Reactive Wave Backdrop */}
      <div className="pointer-events-none absolute inset-0 opacity-75">
        <WaveCanvas
          isPlaying={isPlaying}
          accentColor={track.accentColor}
          intensity="fullscreen"
        />
      </div>

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between px-6 py-5 md:px-10">
        <div className="text-xs font-medium text-[#9CA3AF]">
          {track.album} · {track.genre}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Свернуть плеер"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.12] bg-black/40 text-white transition-colors hover:bg-white/[0.1]"
        >
          <ChevronDown size={20} />
        </button>
      </div>

      {/* Main Content */}
      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col items-center justify-center gap-10 px-6 py-4 md:flex-row md:gap-14">
        <div className="w-full max-w-[340px] space-y-5">
          <div className="overflow-hidden rounded-2xl border border-white/[0.1] shadow-2xl">
            <CoverArt
              src={track.coverUrl}
              alt={track.title}
              accentColor={track.accentColor}
              className="aspect-square w-full"
              iconSize={64}
            />
          </div>

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate text-2xl font-extrabold text-white">{track.title}</h2>
              <p className="truncate text-sm text-[#9CA3AF]">{track.artist}</p>
            </div>
            <button
              type="button"
              onClick={onToggleLike}
              aria-label="Нравится"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                isLiked ? 'text-[#FFCC00]' : 'text-[#8E94A4] hover:text-white'
              }`}
            >
              <Heart size={20} className={isLiked ? 'fill-current' : ''} />
            </button>
          </div>
        </div>

        {/* Synced Lyrics Column */}
        <div className="hidden max-h-[380px] flex-1 space-y-3 overflow-y-auto pr-4 md:block">
          {track.lyrics.length > 0 ? (
            track.lyrics.map((line, idx) => (
              <button
                key={line.time}
                type="button"
                onClick={() => onSeek(line.time)}
                className={`block w-full text-left text-xl leading-snug transition-colors ${
                  idx === activeLyricIdx
                    ? 'font-bold text-white'
                    : idx < activeLyricIdx
                      ? 'font-medium text-white/35 hover:text-white/70'
                      : 'font-medium text-white/55 hover:text-white'
                }`}
              >
                {line.text}
              </button>
            ))
          ) : (
            <p className="text-base text-[#8E94A4]">Инструментальная композиция</p>
          )}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="relative z-10 mx-auto w-full max-w-2xl space-y-4 px-6 pb-8">
        <div className="flex items-center gap-3">
          <span className="font-mono-tabular w-10 text-right text-xs text-[#9CA3AF]">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={safeDuration}
            step={0.5}
            value={Math.min(currentTime, safeDuration)}
            onChange={(e) => onSeek(Number(e.target.value))}
            className="studio-range h-1.5 flex-1 rounded-full"
            style={{
              background: `linear-gradient(to right, #FFCC00 0%, #FFCC00 ${progressPct}%, rgba(255,255,255,0.18) ${progressPct}%)`,
            }}
          />
          <span className="font-mono-tabular w-10 text-xs text-[#9CA3AF]">
            {formatTime(safeDuration)}
          </span>
        </div>

        <div className="flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Предыдущий трек"
            className="flex h-11 w-11 items-center justify-center rounded-full text-white/80 hover:bg-white/[0.08] hover:text-white"
          >
            <SkipBack size={22} className="fill-current" />
          </button>

          <button
            type="button"
            onClick={onTogglePlayPause}
            aria-label={isPlaying ? 'Пауза' : 'Играть'}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FFCC00] text-[#0B0C10] shadow-xl transition-transform hover:scale-105"
          >
            {isPlaying ? (
              <Pause size={24} className="fill-current" />
            ) : (
              <Play size={24} className="ml-0.5 fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Следующий трек"
            className="flex h-11 w-11 items-center justify-center rounded-full text-white/80 hover:bg-white/[0.08] hover:text-white"
          >
            <SkipForward size={22} className="fill-current" />
          </button>
        </div>
      </div>
    </div>
  );
}
