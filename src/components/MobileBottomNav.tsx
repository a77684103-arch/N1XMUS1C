import { Home, Library, Search, Settings } from 'lucide-react';
import { ActiveView } from '../types/music';

interface MobileBottomNavProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
}

export function MobileBottomNav({ activeView, onNavigate }: MobileBottomNavProps) {
  const items: {
    id: 'home' | 'search' | 'collection' | 'settings';
    label: string;
    icon: typeof Home;
    view: ActiveView;
  }[] = [
    { id: 'home', label: 'Главная', icon: Home, view: { type: 'home' } },
    { id: 'search', label: 'Поиск', icon: Search, view: { type: 'search' } },
    { id: 'collection', label: 'Коллекция', icon: Library, view: { type: 'collection' } },
    { id: 'settings', label: 'Настройки', icon: Settings, view: { type: 'settings' } },
  ];

  return (
    <nav
      aria-label="Нижняя навигация"
      className="shrink-0 border-t border-white/[0.08] bg-[#0B0C10]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden select-none"
    >
      <div className="grid h-14 grid-cols-4 items-center">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeView.type === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.view)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
                isActive ? 'text-[#FFCC00]' : 'text-[#8E94A4] hover:text-white'
              }`}
            >
              <Icon size={20} strokeWidth={isActive ? 2.4 : 1.9} />
              <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
