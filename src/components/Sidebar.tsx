import { useRef, useState } from 'react';
import { ArrowRightLeft, Disc3, Heart, Home, Library, Plus, Search, Settings, Upload } from 'lucide-react';
import { ActiveView, Playlist } from '../types/music';
import { pluralizeTracks } from '../utils/format';
import { CoverArt } from './CoverArt';

interface SidebarProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  playlists: Playlist[];
  likedCount: number;
  onCreatePlaylist: (name: string) => void;
  onUploadFiles: (files: FileList) => void;
  onOpenImportModal: () => void;
}

export function Sidebar({
  activeView,
  onNavigate,
  playlists,
  likedCount,
  onCreatePlaylist,
  onUploadFiles,
  onOpenImportModal,
}: SidebarProps) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed);
    setNewName('');
    setCreating(false);
  };

  const navItemClass = (isActive: boolean) =>
    `flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
      isActive
        ? 'bg-white/[0.09] text-white'
        : 'text-[#9CA3AF] hover:bg-white/[0.04] hover:text-white'
    }`;

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-white/[0.07] bg-[#111319] select-none">
      {/* Brand Wordmark */}
      <div className="flex h-16 items-center gap-2.5 px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFCC00] text-[#0B0C10]">
          <Disc3 size={18} strokeWidth={2.4} />
        </div>
        <span className="text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
          N1XMUS1C
        </span>
      </div>

      {/* Primary Nav */}
      <nav className="space-y-1 px-3" aria-label="Основная навигация">
        <button
          type="button"
          onClick={() => onNavigate({ type: 'home' })}
          className={navItemClass(activeView.type === 'home')}
        >
          <Home size={18} className={activeView.type === 'home' ? 'text-[#FFCC00]' : ''} />
          <span>Главная</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ type: 'search' })}
          className={navItemClass(activeView.type === 'search')}
        >
          <Search size={18} className={activeView.type === 'search' ? 'text-[#FFCC00]' : ''} />
          <span>Поиск</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ type: 'collection' })}
          className={navItemClass(activeView.type === 'collection')}
        >
          <Library size={18} className={activeView.type === 'collection' ? 'text-[#FFCC00]' : ''} />
          <span>Коллекция</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ type: 'settings' })}
          className={navItemClass(activeView.type === 'settings')}
        >
          <Settings size={18} className={activeView.type === 'settings' ? 'text-[#FFCC00]' : ''} />
          <span>Настройки</span>
        </button>
      </nav>

      {/* Playlists Section */}
      <div className="mt-5 flex min-h-0 flex-1 flex-col border-t border-white/[0.07] pt-4">
        <div className="flex items-center justify-between px-5 pb-2">
          <span className="text-xs font-semibold text-[#8E94A4]">Плейлисты</span>
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            title="Создать плейлист"
            aria-label="Создать плейлист"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[#8E94A4] transition-colors hover:bg-white/[0.07] hover:text-white"
          >
            <Plus size={16} />
          </button>
        </div>

        {creating && (
          <form onSubmit={handleCreateSubmit} className="mx-3 mb-2 rounded-lg bg-[#181B24] p-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Название плейлиста..."
              autoFocus
              className="w-full rounded-md border border-white/[0.1] bg-[#0B0C10] px-2.5 py-1.5 text-xs text-white placeholder-[#6B7280] focus:border-[#FFCC00] focus:outline-none"
            />
            <div className="mt-2 flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="rounded-md px-2.5 py-1 text-xs text-[#8E94A4] hover:text-white"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="rounded-md bg-[#FFCC00] px-2.5 py-1 text-xs font-semibold text-[#0B0C10] hover:bg-[#FFD633]"
              >
                Создать
              </button>
            </div>
          </form>
        )}

        <div className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
          {/* Liked Tracks shortcut */}
          <button
            type="button"
            onClick={() => onNavigate({ type: 'collection' })}
            className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors ${
              activeView.type === 'collection'
                ? 'bg-white/[0.08]'
                : 'hover:bg-white/[0.04]'
            }`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#FFCC00] to-[#F59E0B] text-[#0B0C10]">
              <Heart size={18} className="fill-current" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-white">Мне нравится</div>
              <div className="truncate text-xs text-[#8E94A4]">
                {pluralizeTracks(likedCount)}
              </div>
            </div>
          </button>

          {playlists.map((pl) => {
            const isSelected =
              activeView.type === 'playlist' && activeView.playlistId === pl.id;
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => onNavigate({ type: 'playlist', playlistId: pl.id })}
                className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors ${
                  isSelected ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'
                }`}
              >
                <CoverArt
                  src={pl.coverUrl}
                  alt={pl.title}
                  accentColor={pl.accentColor}
                  className="h-10 w-10 shrink-0 rounded-md"
                  iconSize={16}
                />
                <div className="min-w-0">
                  <div
                    className={`truncate text-sm font-medium ${
                      isSelected ? 'text-[#FFCC00]' : 'text-[#E5E7EB]'
                    }`}
                  >
                    {pl.title}
                  </div>
                  <div className="truncate text-xs text-[#8E94A4]">
                    {pl.isCustom ? 'Ваш плейлист' : pl.curator} · {pluralizeTracks(pl.trackIds.length)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Utility Actions */}
      <div className="space-y-2 border-t border-white/[0.07] p-3">
        <button
          type="button"
          onClick={onOpenImportModal}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.1] bg-[#161922] px-3 py-2 text-xs font-medium text-[#E5E7EB] transition-colors hover:border-[#FFCC00]/50 hover:bg-[#1D212D] hover:text-white whitespace-nowrap shrink-0"
        >
          <ArrowRightLeft size={14} className="text-[#FFCC00]" />
          <span>Перенести плейлист</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onUploadFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.1] bg-[#161922] px-3 py-2 text-xs font-medium text-[#E5E7EB] transition-colors hover:border-white/[0.2] hover:bg-[#1D212D] hover:text-white whitespace-nowrap shrink-0"
        >
          <Upload size={14} className="text-[#FFCC00]" />
          <span>Загрузить свой MP3</span>
        </button>
      </div>
    </aside>
  );
}
