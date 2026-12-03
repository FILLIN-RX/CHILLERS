'use client';

import { useEffect, useState } from 'react';

export default function SimpleTestPage() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Test if window and customElements are available
    console.log('Window available:', typeof window !== 'undefined');
    console.log('CustomElements available:', typeof customElements !== 'undefined');
    
    // Try to register a simple component manually
    async function loadComponents() {
      try {
        console.log('Starting to load Web Components...');
        
        // Import Lit first
        const lit = await import('lit');
        console.log('Lit loaded:', lit);
        
        // Import the movie card
        const { ChillersMovieCard } = await import('@/components/web-components/chillers-movie-card');
        console.log('ChillersMovieCard loaded:', ChillersMovieCard);
        
        // Check if already registered
        if (!customElements.get('chillers-movie-card')) {
          customElements.define('chillers-movie-card', ChillersMovieCard);
          console.log('✅ chillers-movie-card registered');
        } else {
          console.log('⚠️ chillers-movie-card already registered');
        }
        
        setIsLoaded(true);
      } catch (err) {
        console.error('❌ Error loading components:', err);
        setError(err instanceof Error ? err.message : String(err));
      }
    }
    
    loadComponents();
  }, []);

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <h1 className="text-4xl font-bold mb-8">Simple Web Component Test</h1>
      
      <div className="mb-8 p-4 bg-zinc-900 rounded-lg">
        <h2 className="text-xl font-bold mb-4">Debug Info</h2>
        <p className="mb-2">Is Loaded: {isLoaded ? '✅ Yes' : '⏳ Loading...'}</p>
        {error && <p className="text-red-500">Error: {error}</p>}
      </div>

      <div className="mb-8">
        <h2 className="text-2xl font-bold mb-4">Test 1: Direct Web Component</h2>
        <p className="text-zinc-400 mb-4">Using the web component directly in JSX</p>
        {isLoaded ? (
          <div className="max-w-xs">
            <chillers-movie-card
              movie-id="569094"
              title="Spider-Man: Across the Spider-Verse"
              poster-url="https://image.tmdb.org/t/p/w342/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg"
              rating="8.4"
              year="2023"
              type="FILM"
              badge="VF"
              variant="poster"
            />
          </div>
        ) : (
          <p className="text-zinc-500">Waiting for components to load...</p>
        )}
      </div>

      <div className="mb-8">
        <h2 className="text-2xl font-bold mb-4">Test 2: Check Registration</h2>
        <button
          onClick={() => {
            const isDefined = customElements.get('chillers-movie-card');
            alert(isDefined ? '✅ Component is registered!' : '❌ Component NOT registered');
          }}
          className="px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-700"
        >
          Check if chillers-movie-card is registered
        </button>
      </div>

      <div className="mb-8">
        <h2 className="text-2xl font-bold mb-4">Test 3: Console Instructions</h2>
        <div className="p-4 bg-zinc-900 rounded-lg">
          <p className="mb-2">Open the browser console (F12) and check for:</p>
          <ul className="list-disc list-inside text-zinc-400 space-y-1">
            <li>Lit loaded messages</li>
            <li>Component registration messages</li>
            <li>Any error messages</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
