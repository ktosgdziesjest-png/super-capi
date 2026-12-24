import { Download, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="btn-ink rounded-xl bg-[#8AC7E5] hover:bg-[#9FD4EE] px-4 py-2 font-display text-sm font-bold text-[#2C1A12] cursor-pointer whitespace-nowrap flex items-center gap-1.5"
      >
        <Download size={16} />
        <span>Zainstaluj</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="btn-ink rounded-xl bg-[#8AC7E5] hover:bg-[#9FD4EE] px-4 py-2 font-display text-sm font-bold text-[#2C1A12] cursor-pointer whitespace-nowrap flex items-center gap-1.5"
      >
        <Smartphone size={16} />
        <span>{isIOS ? 'Na iPhone' : 'Android'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#2C1A12]/50 pointer-events-auto"
          onClick={() => setShowGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Instalacja gry na telefonie"
            className="card-ink rounded-3xl w-full max-w-[380px] p-5 flex flex-col gap-3 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone size={20} className="text-[#2C1A12]" />
                <h3 className="font-display text-lg font-bold text-[#2C1A12]">
                  {isIOS ? 'Zainstaluj na iPhone / iPad' : 'Zainstaluj na Androidzie'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Zamknij"
                className="w-8 h-8 rounded-lg bg-[#F2E4B3] border-2 border-[#2C1A12] flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-sm font-semibold text-[#2C1A12] space-y-1.5 list-decimal list-inside">
                <li>Stuknij przycisk <strong>Udostępnij</strong> w pasku Safari.</li>
                <li>Wybierz opcję <strong>Do ekranu początkowego</strong>.</li>
                <li>Uruchom grę ikonką <strong>Capibara</strong> na pełnym ekranie!</li>
              </ol>
            ) : (
              <ol className="text-sm font-semibold text-[#2C1A12] space-y-1.5 list-decimal list-inside">
                <li>Otwórz menu przeglądarki Chrome (<strong>⋮</strong> w prawym górnym rogu).</li>
                <li>Wybierz <strong>Zainstaluj aplikację</strong> lub <strong>Dodaj do ekranu głównego</strong>.</li>
                <li>
                  {isAndroid
                    ? 'Obróć telefon poziomo — gra uruchomi się na pełnym ekranie i działa też offline!'
                    : 'Po instalacji na Androidzie gra działa na pełnym ekranie z przyciskami dotykowymi i offline!'}
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="btn-ink w-full rounded-xl bg-[#F48C25] hover:bg-[#FF9C38] py-2 font-display text-base font-bold text-[#2C1A12] cursor-pointer"
            >
              Rozumiem
            </button>
          </div>
        </div>
      )}
    </>
  );
}
