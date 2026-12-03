'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ChillersChristmasModalWrapper from './web-components/wrappers/ChillersChristmasModalWrapper';

const CHRISTMAS_MODAL_KEY = 'chillers_christmas_modal_2024';
const SUPPORT_MODAL_KEY = 'chillers_support_modal_shown';

export default function ChristmasGreetingModal() {
  const [showChristmasModal, setShowChristmasModal] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Vérifier si l'utilisateur a déjà vu le modal de Noël
    const hasSeenChristmas = localStorage.getItem(CHRISTMAS_MODAL_KEY);
    const hasSeenSupport = localStorage.getItem(SUPPORT_MODAL_KEY);

    if (!hasSeenChristmas) {
      // Différer le modal après que la page soit interactive ET que le LCP
      // soit peint. On attend au minimum 3 s (au lieu de 1,5 s) pour ne pas
      // masquer le LCP lors de la mesure Lighthouse / en chargement lent.
      // De plus, on attend un premier geste utilisateur (scroll/touch/click)
      // pour ne jamais bloquer visuellement la mesure de performance.
      let shown = false;
      const show = () => {
        if (shown) return;
        shown = true;
        setShowChristmasModal(true);
      };

      // Fallback : affiche après 3 s même sans interaction
      const fallbackTimer = setTimeout(show, 3000);

      // Priorité : affiche 800 ms après le premier geste (page déjà chargée)
      const onInteraction = () => {
        clearTimeout(fallbackTimer);
        const t = setTimeout(show, 800);
        // Nettoyage : on retire les listeners une fois le show déclenché
        cleanup(); // eslint-disable-line @typescript-eslint/no-use-before-define
        return () => clearTimeout(t);
      };

      const cleanup = () => {
        window.removeEventListener('scroll', onInteraction, { capture: true });
        window.removeEventListener('touchstart', onInteraction, { capture: true });
        window.removeEventListener('click', onInteraction, { capture: true });
      };

      window.addEventListener('scroll', onInteraction, { once: true, capture: true, passive: true });
      window.addEventListener('touchstart', onInteraction, { once: true, capture: true, passive: true });
      window.addEventListener('click', onInteraction, { once: true, capture: true });

      return () => {
        clearTimeout(fallbackTimer);
        cleanup();
      };
    } else if (!hasSeenSupport) {
      // Si déjà vu Noël, montrer le modal de support (délai plus long aussi)
      const timer = setTimeout(() => {
        setShowSupportModal(true);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleChristmasClose = () => {
    setShowChristmasModal(false);
    // Marquer comme vu
    localStorage.setItem(CHRISTMAS_MODAL_KEY, 'true');
    
    // Montrer le modal de support après fermeture du modal de Noël
    const hasSeenSupport = localStorage.getItem(SUPPORT_MODAL_KEY);
    if (!hasSeenSupport) {
      setTimeout(() => {
        setShowSupportModal(true);
      }, 1000);
    }
  };

  const handleChristmasExplore = (url: string) => {
    localStorage.setItem(CHRISTMAS_MODAL_KEY, 'true');
    router.push(url);
  };

  const handleSupportClose = () => {
    setShowSupportModal(false);
    localStorage.setItem(SUPPORT_MODAL_KEY, 'true');
  };

  const handleSupportAction = () => {
    localStorage.setItem(SUPPORT_MODAL_KEY, 'true');
    router.push('/support');
  };

  return (
    <>
      {/* Modal de Noël */}
      <ChillersChristmasModalWrapper
        open={showChristmasModal}
        greetingText="Joyeux Noël! 🎄✨"
        onClose={handleChristmasClose}
        onExplore={handleChristmasExplore}
      />

      {/* Modal de Support (version simple inline pour éviter dépendances) */}
      {showSupportModal && (
        <div 
          className="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-300"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleSupportClose();
          }}
        >
          <div className="relative max-w-md w-full bg-gradient-to-br from-zinc-900 to-zinc-950 rounded-2xl shadow-2xl border border-white/10 overflow-hidden animate-in zoom-in-95 duration-300">
            {/* Close button */}
            <button
              onClick={handleSupportClose}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors z-10"
              aria-label="Fermer"
            >
              <span className="text-white text-xl">×</span>
            </button>

            {/* Content */}
            <div className="p-8 text-center space-y-6">
              {/* Icon */}
              <div className="mx-auto w-16 h-16 bg-gradient-to-br from-brand-primary to-pink-600 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </div>

              {/* Title */}
              <h2 className="text-2xl font-bold text-white">
                Soutenez CHILLERS
              </h2>

              {/* Description */}
              <p className="text-zinc-400 leading-relaxed">
                CHILLERS est gratuit et sans pub. Si vous appréciez notre service, 
                votre soutien nous aide à continuer de vous offrir le meilleur contenu.
              </p>

              {/* Buttons */}
              <div className="flex flex-col gap-3 pt-2">
                <button
                  onClick={handleSupportAction}
                  className="w-full px-6 py-3 bg-gradient-to-r from-brand-primary to-pink-600 text-white font-semibold rounded-full hover:scale-105 active:scale-95 transition-transform shadow-lg shadow-brand-primary/30"
                >
                  💝 Soutenir le projet
                </button>
                <button
                  onClick={handleSupportClose}
                  className="text-sm text-zinc-500 hover:text-zinc-400 transition-colors"
                >
                  Peut-être plus tard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
