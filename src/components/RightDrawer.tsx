import { useEffect, useRef } from 'react';
import { Disc3, Heart, ListMusic, Mic2, Sliders, Trash2, X } from 'lucide-react';
import { audioEngine, EQ_PRESETS } from '../audio/AudioEngine';
import { EqualizerBand, RightDrawerTab, Track } from '../types/music';
import { formatTime } from '../utils/format';
import { CoverArt } from './CoverArt';

interface RightDrawerProps {
  isOpen: boolean;
  activeTab: RightDrawerTab;
  onChangeTab: (tab: RightDrawerTab) => void;
  onClose: () => void;
  currentTrack: Track | null;
  currentTime: number;
  isPlaying: boolean;
  likedIds: Set<string>;
  queue: Track[];
  eqBands: EqualizerBand[];
  onToggleLike: (trackId: string) => void;
  onPlayFromQueue: (track: Track) => void;
  onRemoveFromQueue: (trackId: string) => void;
  onSeek: (seconds: number) => void;
  onUpdateEqBand: (index: number, gain: number) => void;
  onApplyEqPreset: (gains: number[]) => void;
}

export function RightDrawer({
  isOpen,
  activeTab,
  onChangeTab,
  onClose,
  currentTrack,
  currentTime,
  isPlaying,
  likedIds,
  queue,
  eqBands,
  onToggleLike,
  onPlayFromQueue,
  onRemoveFromQueue,
  onSeek,
  onUpdateEqBand,
  onApplyEqPreset,
}: RightDrawerProps) {
  const miniCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen || activeTab !== 'playing') return;
    const canvas = miniCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const freqData = new Uint8Array(128);
    let rafId = 0;

    const renderBars = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const hasAudio = audioEngine.getFrequencyData(freqData);
      const count = 28;
      const gap = 3;
      const barW = (w - gap * (count - 1)) / count;
      const color = currentTrack?.accentColor || '#FFCC00';

      for (let i = 0; i < count; i++) {
        const val = hasAudio ? freqData[i + 2] / 255 : isPlaying ? 0.25 : 0.08;
        const bh = Math.max(3, val * (h - 4));
        ctx.fillStyle = val > 0.55 ? color : 'rgba(255,255,255,0.22)';
        ctx.fillRect(i * (barW + gap), h - bh, barW, bh);
      }

      rafId = requestAnimationFrame(renderBars);
    };

    renderBars();
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, activeTab, isPlaying, currentTrack]);

  if (!isOpen) return null;

  const activeLyricIdx =
    currentTrack && currentTrack.lyrics.length > 0
      ? currentTrack.lyrics.reduce(
          (best, line, idx) => (currentTime >= line.time ? idx : best),
          0
        )
      : -1;

  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-l border-white/[0.07] bg-[#111319] select-none">
      {/* Header Tabs */}
      <div className="flex h-14 items-center justify-between border-b border-white/[0.07] px-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeTab('playing')}
            title="Сейчас играет"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'playing'
                ? 'bg-white/[0.1] text-white'
                : 'text-[#8E94A4] hover:text-white'
            }`}
          >
            <Disc3 size={14} />
            <span>Трек</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('queue')}
            title="Очередь"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'queue'
                ? 'bg-white/[0.1] text-white'
                : 'text-[#8E94A4] hover:text-white'
            }`}
          >
            <ListMusic size={14} />
            <span>Очередь</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('lyrics')}
            title="Текст песни"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'lyrics'
                ? 'bg-white/[0.1] text-white'
                : 'text-[#8E94A4] hover:text-white'
            }`}
          >
            <Mic2 size={14} />
            <span>Текст</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('eq')}
            title="Эквалайзер"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'eq'
                ? 'bg-white/[0.1] text-white'
                : 'text-[#8E94A4] hover:text-white'
            }`}
          >
            <Sliders size={14} />
            <span>EQ</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть панель"
          className="flex h-7 w-7 items-center justify-center rounded-md text-[#8E94A4] hover:bg-white/[0.06] hover:text-white"
        >
          <X size={15} />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'playing' && (
          <div className="space-y-5">
            {currentTrack ? (
              <>
                <div className="overflow-hidden rounded-xl border border-white/[0.08]">
                  <CoverArt
                    src={currentTrack.coverUrl}
                    alt={currentTrack.title}
                    accentColor={currentTrack.accentColor}
                    className="aspect-square w-full"
                    iconSize={48}
                  />
                </div>

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-white">
                      {currentTrack.title}
                    </h3>
                    <p className="truncate text-sm text-[#9CA3AF]">{currentTrack.artist}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleLike(currentTrack.id)}
                    aria-label="Нравится"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      likedIds.has(currentTrack.id)
                        ? 'text-[#FFCC00]'
                        : 'text-[#8E94A4] hover:text-white'
                    }`}
                  >
                    <Heart
                      size={18}
                      className={likedIds.has(currentTrack.id) ? 'fill-current' : ''}
                    />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#8E94A4]">
                  <span>{currentTrack.genre}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{currentTrack.year}</span>
                  {!currentTrack.isLocal && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {currentTrack.synthRecipe.bpm} BPM
                      </span>
                    </>
                  )}
                </div>

                {/* Real-time Audio Spectrum */}
                <div className="rounded-xl border border-white/[0.07] bg-[#0C0D12] p-3">
                  <div className="mb-2 flex items-center justify-between text-[11px] text-[#8E94A4]">
                    <span>Спектр сигнала</span>
                    <span className="font-mono-tabular">
                      {formatTime(currentTime)} / {formatTime(currentTrack.duration)}
                    </span>
                  </div>
                  <canvas ref={miniCanvasRef} width={260} height={46} className="w-full" />
                </div>

                {queue.length > 0 && (
                  <div className="space-y-2 border-t border-white/[0.07] pt-4">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#8E94A4]">
                      <span>Далее в очереди</span>
                      <button
                        type="button"
                        onClick={() => onChangeTab('queue')}
                        className="text-[#FFCC00] hover:underline"
                      >
                        Вся очередь
                      </button>
                    </div>
                    {queue.slice(0, 3).map((nextTr) => (
                      <button
                        key={nextTr.id}
                        type="button"
                        onClick={() => onPlayFromQueue(nextTr)}
                        className="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-white/[0.05]"
                      >
                        <CoverArt
                          src={nextTr.coverUrl}
                          alt={nextTr.title}
                          accentColor={nextTr.accentColor}
                          className="h-9 w-9 shrink-0 rounded-md"
                          iconSize={14}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-white">
                            {nextTr.title}
                          </div>
                          <div className="truncate text-[11px] text-[#8E94A4]">
                            {nextTr.artist}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="py-12 text-center text-xs text-[#8E94A4]">
                Выберите любой трек или запустите «Мою волну».
              </div>
            )}
          </div>
        )}

        {activeTab === 'queue' && (
          <div className="space-y-3">
            {currentTrack && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#8E94A4]">Сейчас играет</div>
                <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#171A23] p-2.5">
                  <CoverArt
                    src={currentTrack.coverUrl}
                    alt={currentTrack.title}
                    accentColor={currentTrack.accentColor}
                    className="h-10 w-10 shrink-0 rounded-md"
                    iconSize={16}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-[#FFCC00]">
                      {currentTrack.title}
                    </div>
                    <div className="truncate text-[11px] text-[#9CA3AF]">
                      {currentTrack.artist}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-1.5 pt-2">
              <div className="text-xs font-semibold text-[#8E94A4]">
                Следующие треки ({queue.length})
              </div>

              {queue.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#6B7280]">
                  Очередь пуста — добавьте треки кнопкой «+».
                </p>
              ) : (
                queue.map((tr, i) => (
                  <div
                    key={`${tr.id}-${i}`}
                    className="group flex items-center justify-between gap-2 rounded-lg p-2 transition-colors hover:bg-white/[0.05]"
                  >
                    <button
                      type="button"
                      onClick={() => onPlayFromQueue(tr)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <CoverArt
                        src={tr.coverUrl}
                        alt={tr.title}
                        accentColor={tr.accentColor}
                        className="h-9 w-9 shrink-0 rounded-md"
                        iconSize={14}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-white">
                          {tr.title}
                        </div>
                        <div className="truncate text-[11px] text-[#8E94A4]">
                          {tr.artist}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFromQueue(tr.id)}
                      aria-label="Убрать из очереди"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#6B7280] opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'lyrics' && (
          <div className="space-y-4">
            {currentTrack ? (
              <>
                <div>
                  <div className="text-sm font-bold text-white">{currentTrack.title}</div>
                  <div className="text-xs text-[#8E94A4]">{currentTrack.artist}</div>
                </div>

                {currentTrack.lyrics.length === 0 ? (
                  <p className="py-8 text-xs text-[#8E94A4]">
                    Текст для этого трека пока не добавлен.
                  </p>
                ) : (
                  <div className="space-y-3 border-t border-white/[0.07] pt-4">
                    {currentTrack.lyrics.map((line, idx) => {
                      const isActive = idx === activeLyricIdx;
                      const isPast = idx < activeLyricIdx;
                      return (
                        <button
                          key={line.time}
                          type="button"
                          onClick={() => onSeek(line.time)}
                          className={`block w-full rounded-lg px-2 py-1 text-left text-sm leading-relaxed transition-colors ${
                            isActive
                              ? 'bg-white/[0.07] font-semibold text-[#FFCC00]'
                              : isPast
                                ? 'text-[#6B7280] hover:text-[#D1D5DB]'
                                : 'text-[#D1D5DB] hover:bg-white/[0.04] hover:text-white'
                          }`}
                        >
                          {line.text}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <p className="py-12 text-center text-xs text-[#8E94A4]">
                Включите трек, чтобы увидеть текст.
              </p>
            )}
          </div>
        )}

        {activeTab === 'eq' && (
          <div className="space-y-5">
            <div>
              <h3 className="text-sm font-bold text-white">5-полосный эквалайзер</h3>
              <p className="mt-0.5 text-xs text-[#8E94A4]">
                Регулирует частотный баланс в реальном времени.
              </p>
            </div>

            {/* Presets */}
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(EQ_PRESETS).map(([name, gains]) => {
                const isMatch = eqBands.every((b, idx) => b.gain === gains[idx]);
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => onApplyEqPreset(gains)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      isMatch
                        ? 'bg-[#FFCC00] font-semibold text-[#0B0C10]'
                        : 'border border-white/[0.08] bg-[#161922] text-[#D1D5DB] hover:text-white'
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>

            {/* Sliders */}
            <div className="space-y-4 rounded-xl border border-white/[0.07] bg-[#0D0F14] p-4">
              {eqBands.map((band, idx) => (
                <div key={band.frequency} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#D1D5DB]">{band.label}</span>
                    <span className="font-mono-tabular text-[#FFCC00]">
                      {band.gain > 0 ? `+${band.gain}` : band.gain} дБ
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={1}
                    value={band.gain}
                    onChange={(e) => onUpdateEqBand(idx, Number(e.target.value))}
                    className="studio-range h-1.5 w-full rounded-full bg-white/[0.12]"
                    style={{
                      background: `linear-gradient(to right, #FFCC00 0%, #FFCC00 ${
                        ((band.gain + 12) / 24) * 100
                      }%, rgba(255,255,255,0.12) ${((band.gain + 12) / 24) * 100}%)`,
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
