import {
  Heart,
  ListMusic,
  Maximize2,
  Mic2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RepeatMode, RightDrawerTab, Track } from '../types/music';
import { formatTime } from '../utils/format';
import { CoverArt } from './CoverArt';

interface PlayerBarProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  isLiked: boolean;
  drawerOpen: boolean;
  drawerTab: RightDrawerTab;
  onTogglePlayPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleLike: () => void;
  onToggleDrawerTab: (tab: RightDrawerTab) => void;
  onOpenFullscreen: () => void;
}

export function PlayerBar({
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  shuffle,
  repeatMode,
  isLiked,
  drawerOpen,
  drawerTab,
  onTogglePlayPause,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleLike,
  onToggleDrawerTab,
  onOpenFullscreen,
}: PlayerBarProps) {
  const safeDuration = duration || currentTrack?.duration || 1;
  const progressPct = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));
  const volPct = isMuted ? 0 : volume * 100;

  return (
    <footer className="relative flex h-[62px] shrink-0 items-center justify-between gap-3 border-t border-white/[0.08] bg-[#111319] px-3 select-none md:h-[84px] md:gap-4 md:px-6 md:pb-[env(safe-area-inset-bottom)]">
      {/* Mobile top hairline progress bar */}
      <div className="absolute left-0 right-0 top-0 h-[2px] bg-white/[0.08] md:hidden">
        <div
          className="h-full bg-[#FFCC00] transition-[width] duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Left: Track Info */}
      <div className="flex min-w-0 flex-1 items-center gap-2.5 md:max-w-[30%] md:gap-3">
        {currentTrack ? (
          <>
            <button
              type="button"
              onClick={onOpenFullscreen}
              title="Открыть полноэкранный плеер"
              className="group relative h-11 w-11 shrink-0 overflow-hidden rounded-lg md:h-12 md:w-12"
            >
              <CoverArt
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                accentColor={currentTrack.accentColor}
                className="h-11 w-11 md:h-12 md:w-12"
                iconSize={20}
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                <Maximize2 size={14} className="text-white" />
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenFullscreen}
              className="min-w-0 flex-1 text-left"
            >
              <div className="truncate text-sm font-semibold text-white">
                {currentTrack.title}
              </div>
              <div className="truncate text-xs text-[#8E94A4]">{currentTrack.artist}</div>
            </button>

            <button
              type="button"
              onClick={onToggleLike}
              aria-label={isLiked ? 'Убрать из любимых' : 'Нравится'}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md transition-colors ${
                isLiked ? 'text-[#FFCC00]' : 'text-[#8E94A4] hover:text-white'
              }`}
            >
              <Heart size={16} className={isLiked ? 'fill-current' : ''} />
            </button>
          </>
        ) : (
          <div className="text-xs text-[#6B7280]">Выберите трек для прослушивания</div>
        )}
      </div>

      {/* Mobile Compact Transport Controls */}
      <div className="flex shrink-0 items-center gap-1 md:hidden">
        <button
          type="button"
          onClick={onPrev}
          disabled={!currentTrack}
          aria-label="Предыдущий трек"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#D1D5DB] active:bg-white/[0.08] disabled:opacity-40"
        >
          <SkipBack size={18} className="fill-current" />
        </button>

        <button
          type="button"
          onClick={onTogglePlayPause}
          disabled={!currentTrack}
          aria-label={isPlaying ? 'Пауза' : 'Играть'}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0B0C10] shadow-md active:scale-95 disabled:opacity-40"
        >
          {isPlaying ? (
            <Pause size={18} className="fill-current" />
          ) : (
            <Play size={18} className="ml-0.5 fill-current" />
          )}
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={!currentTrack}
          aria-label="Следующий трек"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#D1D5DB] active:bg-white/[0.08] disabled:opacity-40"
        >
          <SkipForward size={18} className="fill-current" />
        </button>
      </div>

      {/* Desktop Center: Transport + Seekbar */}
      <div className="hidden max-w-xl flex-[1.5] flex-col items-center gap-1.5 md:flex">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onToggleShuffle}
            aria-label="Перемешать"
            title="Перемешать"
            className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
              shuffle ? 'text-[#FFCC00]' : 'text-[#8E94A4] hover:text-white'
            }`}
          >
            <Shuffle size={16} />
          </button>

          <button
            type="button"
            onClick={onPrev}
            disabled={!currentTrack}
            aria-label="Предыдущий трек"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#D1D5DB] transition-colors hover:text-white disabled:opacity-40"
          >
            <SkipBack size={18} className="fill-current" />
          </button>

          <button
            type="button"
            onClick={onTogglePlayPause}
            disabled={!currentTrack}
            aria-label={isPlaying ? 'Пауза' : 'Играть'}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0B0C10] shadow-md transition-transform hover:scale-105 active:scale-95 disabled:opacity-40"
          >
            {isPlaying ? (
              <Pause size={18} className="fill-current" />
            ) : (
              <Play size={18} className="ml-0.5 fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!currentTrack}
            aria-label="Следующий трек"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#D1D5DB] transition-colors hover:text-white disabled:opacity-40"
          >
            <SkipForward size={18} className="fill-current" />
          </button>

          <button
            type="button"
            onClick={onCycleRepeat}
            aria-label="Повтор"
            title={
              repeatMode === 'one'
                ? 'Повтор одного трека'
                : repeatMode === 'all'
                  ? 'Повтор плейлиста'
                  : 'Повтор выключен'
            }
            className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
              repeatMode !== 'off' ? 'text-[#FFCC00]' : 'text-[#8E94A4] hover:text-white'
            }`}
          >
            {repeatMode === 'one' ? <Repeat1 size={16} /> : <Repeat size={16} />}
          </button>
        </div>

        {/* Seekbar */}
        <div className="flex w-full items-center gap-2.5">
          <span className="font-mono-tabular w-9 text-right text-[11px] text-[#8E94A4]">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={safeDuration}
            step={0.5}
            value={Math.min(currentTime, safeDuration)}
            disabled={!currentTrack}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="Прогресс трека"
            className="studio-range h-1 flex-1 rounded-full"
            style={{
              background: `linear-gradient(to right, #FFCC00 0%, #FFCC00 ${progressPct}%, rgba(255,255,255,0.14) ${progressPct}%)`,
            }}
          />
          <span className="font-mono-tabular w-9 text-[11px] text-[#8E94A4]">
            {formatTime(safeDuration)}
          </span>
        </div>
      </div>

      {/* Desktop Right: Tools & Volume */}
      <div className="hidden flex-1 items-center justify-end gap-1.5 md:flex md:max-w-[30%]">
        <button
          type="button"
          onClick={() => onToggleDrawerTab('lyrics')}
          title="Текст песни"
          aria-label="Текст песни"
          className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
            drawerOpen && drawerTab === 'lyrics'
              ? 'bg-white/[0.1] text-[#FFCC00]'
              : 'text-[#8E94A4] hover:text-white'
          }`}
        >
          <Mic2 size={16} />
        </button>

        <button
          type="button"
          onClick={() => onToggleDrawerTab('queue')}
          title="Очередь"
          aria-label="Очередь"
          className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
            drawerOpen && drawerTab === 'queue'
              ? 'bg-white/[0.1] text-[#FFCC00]'
              : 'text-[#8E94A4] hover:text-white'
          }`}
        >
          <ListMusic size={16} />
        </button>

        <button
          type="button"
          onClick={() => onToggleDrawerTab('eq')}
          title="Эквалайзер"
          aria-label="Эквалайзер"
          className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
            drawerOpen && drawerTab === 'eq'
              ? 'bg-white/[0.1] text-[#FFCC00]'
              : 'text-[#8E94A4] hover:text-white'
          }`}
        >
          <Sliders size={16} />
        </button>

        <div className="ml-2 flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Включить звук' : 'Выключить звук'}
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#8E94A4] hover:text-white"
          >
            {isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={isMuted ? 0 : volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            aria-label="Громкость"
            className="studio-range h-1 w-20 rounded-full"
            style={{
              background: `linear-gradient(to right, #FFFFFF 0%, #FFFFFF ${volPct}%, rgba(255,255,255,0.16) ${volPct}%)`,
            }}
          />
        </div>

        <button
          type="button"
          onClick={onOpenFullscreen}
          disabled={!currentTrack}
          title="N1XMUS1C на весь экран"
          aria-label="N1XMUS1C на весь экран"
          className="ml-1 flex h-8 w-8 items-center justify-center rounded-md text-[#8E94A4] hover:text-white disabled:opacity-40"
        >
          <Maximize2 size={15} />
        </button>
      </div>
    </footer>
  );
}
