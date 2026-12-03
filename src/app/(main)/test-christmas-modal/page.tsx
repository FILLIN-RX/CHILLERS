'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ChillersChristmasModalWrapper from '@/components/web-components/wrappers/ChillersChristmasModalWrapper';

export default function TestChristmasModalPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const router = useRouter();

  const handleExplore = (url: string) => {
    router.push(url);
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6">
      <div className="text-center space-y-6">
        <h1 className="text-4xl font-bold text-white mb-4">
          Test Christmas Modal 🎄
        </h1>
        
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-8 py-4 bg-gradient-to-r from-red-600 to-green-600 text-white font-bold rounded-full text-lg hover:scale-105 transition-transform shadow-2xl"
        >
          🎅 Ouvrir le Modal de Noël
        </button>

        <p className="text-zinc-400 text-sm">
          Cliquez pour voir le modal de Noël avec Santa!
        </p>
      </div>

      <ChillersChristmasModalWrapper
        open={isModalOpen}
        greetingText="Joyeux Noël! 🎄✨"
        onClose={() => setIsModalOpen(false)}
        onExplore={handleExplore}
      />
    </div>
  );
}
