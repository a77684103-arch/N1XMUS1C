import { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#161922] px-3 py-2 text-xs font-medium text-[#E5E7EB] transition-colors hover:border-white/[0.25] hover:text-white whitespace-nowrap shrink-0"
      >
        <Download size={14} className="text-[#FFCC00]" />
        <span className="hidden sm:inline">Установить</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#161922] px-3 py-2 text-xs font-medium text-[#E5E7EB] hover:text-white whitespace-nowrap shrink-0"
        >
          <Download size={14} className="text-[#FFCC00]" />
          <span className="hidden sm:inline">На экран</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-white/[0.1] bg-[#14161E] p-6 shadow-2xl">
              <h3 className="text-base font-bold text-white">Установить «Волну» на iPhone</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#D1D5DB]">
                1. Нажмите кнопку <strong>Поделиться</strong> в панели Safari.
                <br />
                2. Выберите <strong>На экран «Домой»</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-lg bg-[#FFCC00] py-2 text-xs font-bold text-[#0B0C10]"
              >
                Закрыть
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
