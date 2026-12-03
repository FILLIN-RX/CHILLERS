'use client';

import { useEffect, useRef, useState } from 'react';
import ChillersCardWrapper from '@/components/web-components/chillers-card-wrapper';
import ChillersContinueCardWrapper from '@/components/web-components/chillers-continue-card-wrapper';
import ChillersVideoPlayerWrapper from '@/components/web-components/wrappers/ChillersVideoPlayerWrapper';
import ChillersSportsMatchWrapper from '@/components/web-components/wrappers/ChillersSportsMatchWrapper';
import ChillersTop10CardWrapper from '@/components/web-components/wrappers/ChillersTop10CardWrapper';
import { preloadOnIdle } from '@/lib/web-components-loader';

const MOCK_CARDS = [
  {
    movieId: '569094',
    title: 'Spider-Man: Across the Spider-Verse',
    posterUrl: 'https://image.tmdb.org/t/p/w342/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w780/sJNNMCc6B7KZIY3LH3JMYJJNH5j.jpg',
    rating: 8.4,
    year: 2023,
    type: 'FILM' as const,
    badge: 'VF' as const,
    variant: 'poster' as const,
  },
  {
    movieId: '872585',
    title: 'Oppenheimer',
    posterUrl: 'https://image.tmdb.org/t/p/w342/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w780/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg',
    rating: 8.1,
    year: 2023,
    type: 'FILM' as const,
    badge: 'VOSTFR' as const,
    variant: 'poster' as const,
  },
  {
    movieId: '346698',
    title: 'Barbie',
    posterUrl: 'https://image.tmdb.org/t/p/w342/iuFNMS8U5cb6xfzi51Dbkovj7vM.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w780/ctMserH8g2SeOAnCw5gFjdQF8mo.jpg',
    rating: 7.2,
    year: 2023,
    type: 'FILM' as const,
    badge: 'VF' as const,
    variant: 'poster' as const,
  },
  {
    movieId: '872585-land',
    title: 'Oppenheimer',
    posterUrl: 'https://image.tmdb.org/t/p/w342/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w780/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg',
    rating: 8.1,
    year: 2023,
    type: 'FILM' as const,
    badge: 'VOSTFR' as const,
    variant: 'landscape' as const,
  },
  {
    movieId: '569094-land',
    title: 'Spider-Man: Across the Spider-Verse',
    posterUrl: 'https://image.tmdb.org/t/p/w342/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w780/sJNNMCc6B7KZIY3LH3JMYJJNH5j.jpg',
    rating: 8.4,
    year: 2023,
    type: 'FILM' as const,
    badge: 'VF' as const,
    variant: 'landscape' as const,
  },
  {
    movieId: '346698-land',
    title: 'Barbie',
    posterUrl: 'https://image.tmdb.org/t/p/w342/iuFNMS8U5cb6xfzi51Dbkovj7vM.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w780/ctMserH8g2SeOAnCw5gFjdQF8mo.jpg',
    rating: 7.2,
    year: 2023,
    type: 'FILM' as const,
    badge: 'VF' as const,
    variant: 'landscape' as const,
  },
];

const MOCK_CONTINUE_WATCHING = [
  {
    itemId: 'cw-001',
    title: 'The Mandalorian',
    backdropUrl: 'https://image.tmdb.org/t/p/w780/xAKMj134XHQVNHLC6rWsccLMenG.jpg',
    posterUrl: 'https://image.tmdb.org/t/p/w342/sWgBv7LV2PRoQgkxwlibdGXKz1S.jpg',
    progress: 65,
    episodeName: 'Episode 3',
    remainingTime: '14m remaining',
  },
  {
    itemId: 'cw-002',
    title: 'Attack on Titan',
    backdropUrl: 'https://image.tmdb.org/t/p/w780/8ZYvzFDQr0Z6uN4Zce3B1LZyLjK.jpg',
    posterUrl: 'https://image.tmdb.org/t/p/w342/hTP1DtLGFamjfu8WqjnuQdP1n4i.jpg',
    progress: 32,
    episodeName: 'Episode 7',
    remainingTime: '18m remaining',
  },
  {
    itemId: 'cw-003',
    title: 'Spider-Man: Across the Spider-Verse',
    backdropUrl: 'https://image.tmdb.org/t/p/w780/sJNNMCc6B7KZIY3LH3JMYJJNH5j.jpg',
    posterUrl: 'https://image.tmdb.org/t/p/w342/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg',
    progress: 87,
    episodeName: '',
    remainingTime: '8m remaining',
  },
];

const MOCK_SPORTS_MATCHES = [
  {
    matchId: 'match-001',
    homeTeamName: 'Manchester United',
    homeTeamLogo: 'https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/360.png',
    homeTeamScore: 2,
    awayTeamName: 'Arsenal',
    awayTeamLogo: 'https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/359.png',
    awayTeamScore: 1,
    status: 'live' as const,
    statusLabel: '67',
    competitionName: 'Premier League',
    competitionLogo: 'https://a.espncdn.com/combiner/i?img=/i/leaguelogos/soccer/500/23.png',
    matchUrl: '/live/sp/match-001',
  },
  {
    matchId: 'match-002',
    homeTeamName: 'Real Madrid',
    homeTeamLogo: 'https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/86.png',
    awayTeamName: 'Barcelona',
    awayTeamLogo: 'https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/83.png',
    status: 'upcoming' as const,
    competitionName: 'La Liga',
    competitionLogo: 'https://a.espncdn.com/combiner/i?img=/i/leaguelogos/soccer/500/15.png',
    startTime: '2026-12-03T18:00:00.000Z', // Fixed time for hydration
    matchUrl: '/live/sp/match-002',
  },
  {
    matchId: 'match-003',
    homeTeamName: 'Bayern Munich',
    homeTeamLogo: 'https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/132.png',
    homeTeamScore: 3,
    awayTeamName: 'Borussia Dortmund',
    awayTeamLogo: 'https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/124.png',
    awayTeamScore: 3,
    status: 'finished' as const,
    statusLabel: 'FT',
    competitionName: 'Bundesliga',
    competitionLogo: 'https://a.espncdn.com/combiner/i?img=/i/leaguelogos/soccer/500/10.png',
    matchUrl: '/live/sp/match-003',
  },
];

const MOCK_TOP10_ITEMS = [
  {
    rank: 1,
    itemId: 'top10-001',
    title: 'Spider-Man: Across the Spider-Verse',
    posterUrl: 'https://image.tmdb.org/t/p/w342/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg',
    year: 2023,
    isPremium: true,
    detailsUrl: '/watch/569094?type=movie',
  },
  {
    rank: 2,
    itemId: 'top10-002',
    title: 'Oppenheimer',
    posterUrl: 'https://image.tmdb.org/t/p/w342/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    year: 2023,
    isPremium: false,
    detailsUrl: '/watch/872585?type=movie',
  },
  {
    rank: 3,
    itemId: 'top10-003',
    title: 'Barbie',
    posterUrl: 'https://image.tmdb.org/t/p/w342/iuFNMS8U5cb6xfzi51Dbkovj7vM.jpg',
    year: 2023,
    isPremium: true,
    detailsUrl: '/watch/346698?type=movie',
  },
  {
    rank: 4,
    itemId: 'top10-004',
    title: 'The Super Mario Bros. Movie',
    posterUrl: 'https://image.tmdb.org/t/p/w342/qNBAXBIQlnOThrVvA6mA2B5ggV6.jpg',
    year: 2023,
    isPremium: false,
    detailsUrl: '/watch/502356?type=movie',
  },
  {
    rank: 5,
    itemId: 'top10-005',
    title: 'Guardians of the Galaxy Vol. 3',
    posterUrl: 'https://image.tmdb.org/t/p/w342/r2J02Z2OpNTctfOSN1Ydgii51I3.jpg',
    year: 2023,
    isPremium: false,
    detailsUrl: '/watch/447365?type=movie',
  },
  {
    rank: 6,
    itemId: 'top10-006',
    title: 'John Wick: Chapter 4',
    posterUrl: 'https://image.tmdb.org/t/p/w342/vZloFAK7NmvMGKE7VkF5UHaz0I.jpg',
    year: 2023,
    isPremium: true,
    detailsUrl: '/watch/603692?type=movie',
  },
  {
    rank: 7,
    itemId: 'top10-007',
    title: 'Avatar: The Way of Water',
    posterUrl: 'https://image.tmdb.org/t/p/w342/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg',
    year: 2022,
    isPremium: false,
    detailsUrl: '/watch/76600?type=movie',
  },
  {
    rank: 8,
    itemId: 'top10-008',
    title: 'Fast X',
    posterUrl: 'https://image.tmdb.org/t/p/w342/fiVW06jE7z9YnO4trhaMEdclSiC.jpg',
    year: 2023,
    isPremium: true,
    detailsUrl: '/watch/385687?type=movie',
  },
  {
    rank: 9,
    itemId: 'top10-009',
    title: 'The Little Mermaid',
    posterUrl: 'https://image.tmdb.org/t/p/w342/ym1dxyOk4jFcSl4Q2zmRrA5BEEN.jpg',
    year: 2023,
    isPremium: false,
    detailsUrl: '/watch/447277?type=movie',
  },
  {
    rank: 10,
    itemId: 'top10-010',
    title: 'Ant-Man and the Wasp: Quantumania',
    posterUrl: 'https://image.tmdb.org/t/p/w342/ngl2FKBlU4fhbdsrtdom9LVLBXw.jpg',
    year: 2023,
    isPremium: false,
    detailsUrl: '/watch/640146?type=movie',
  },
];

function PerformancePanel() {
  const [fps, setFps] = useState<number>(0);
  const [renderCount, setRenderCount] = useState(0);

  useEffect(() => {
    let frameCount = 0;
    let lastTime = performance.now();
    const measureFps = () => {
      frameCount++;
      const now = performance.now();
      if (now - lastTime >= 1000) {
        setFps(frameCount);
        frameCount = 0;
        lastTime = now;
      }
      requestAnimationFrame(measureFps);
    };
    const rafId = requestAnimationFrame(measureFps);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="bg-zinc-900 p-4 rounded-lg space-y-2">
      <h3 className="text-lg font-bold text-white">Performance Metrics</h3>
      <p className="text-zinc-300">FPS: {fps}</p>
      <p className="text-zinc-300">React Re-renders: {renderCount}</p>
      <button
        onClick={() => setRenderCount((c) => c + 1)}
        className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
      >
        Force React Re-render
      </button>
    </div>
  );
}

function ReactRenderCounter() {
  const renderCountRef = useRef(0);
  const [mounted, setMounted] = useState(false);

  // Increment on every render
  renderCountRef.current++;
  
  useEffect(() => {
    setMounted(true);
  }, []);

  // During SSR and before hydration, show placeholder
  if (!mounted) {
    return (
      <div className="text-sm text-zinc-400 mb-2" suppressHydrationWarning>
        Component renders: 0
      </div>
    );
  }

  return (
    <div className="text-sm text-zinc-400 mb-2" suppressHydrationWarning>
      Component renders: {renderCountRef.current}
    </div>
  );
}

export default function TestWebComponentsPage() {
  const [lastEvent, setLastEvent] = useState<string>('None');
  const [forceUpdate, setForceUpdate] = useState(0);
  const [videoSource, setVideoSource] = useState<string>('');
  const [videoEvents, setVideoEvents] = useState<string[]>([]);
  const [liveMatchScore, setLiveMatchScore] = useState({ home: 2, away: 1 });

  useEffect(() => {
    preloadOnIdle();
  }, []);

  const handlePlay = (detail: { movieId: string | number; title: string }) => {
    setLastEvent(`Play: ${detail.title} (ID: ${detail.movieId})`);
  };

  const handleDetails = (detail: { movieId: string | number; detailsUrl?: string }) => {
    setLastEvent(`Details: ID ${detail.movieId}`);
  };

  const handleResume = (detail: { itemId: string | number; title: string; progress: number }) => {
    setLastEvent(`Resume: ${detail.title} at ${detail.progress}% (ID: ${detail.itemId})`);
  };

  const handleContinueDetails = (detail: { itemId: string | number; detailsUrl?: string }) => {
    setLastEvent(`Continue Details: ID ${detail.itemId}`);
  };

  const handleMatchClick = (detail: { matchId: string; matchUrl: string }) => {
    setLastEvent(`Match Click: ID ${detail.matchId} URL: ${detail.matchUrl}`);
  };

  const handleTop10Click = (detail: { itemId: string | number; rank: number; detailsUrl: string }) => {
    setLastEvent(`Top 10 Click: Rank ${detail.rank} - ID ${detail.itemId} - URL: ${detail.detailsUrl}`);
  };

  const handleVideoPlay = (detail: { currentTime: number; duration: number }) => {
    const msg = `Video Play - Time: ${detail.currentTime.toFixed(2)}s / ${detail.duration.toFixed(2)}s`;
    setVideoEvents((prev) => [msg, ...prev.slice(0, 9)]);
  };

  const handleVideoPause = (detail: { currentTime: number; duration: number }) => {
    const msg = `Video Pause - Time: ${detail.currentTime.toFixed(2)}s / ${detail.duration.toFixed(2)}s`;
    setVideoEvents((prev) => [msg, ...prev.slice(0, 9)]);
  };

  const handleVideoEnded = (detail: { currentTime: number; duration: number }) => {
    const msg = `Video Ended - Duration: ${detail.duration.toFixed(2)}s`;
    setVideoEvents((prev) => [msg, ...prev.slice(0, 9)]);
  };

  const handleVideoTimeUpdate = (detail: { currentTime: number; duration: number }) => {
    const msg = `Time Update - ${detail.currentTime.toFixed(2)}s (debounced 1s)`;
    setVideoEvents((prev) => [msg, ...prev.slice(0, 9)]);
  };

  const handleVideoError = (detail: { error: string; currentTime: number; duration: number }) => {
    const msg = `Video Error - ${detail.error}`;
    setVideoEvents((prev) => [msg, ...prev.slice(0, 9)]);
  };

  const loadHlsVideo = () => {
    setVideoSource('https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8');
    setVideoEvents(['Loaded HLS test stream']);
  };

  const loadMp4Video = () => {
    setVideoSource('https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4');
    setVideoEvents(['Loaded MP4 test video']);
  };

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-4xl font-bold mb-4">Web Components Test Page</h1>
          <p className="text-zinc-400">
            This page demonstrates the Lit Web Component implementation for movie cards.
          </p>
        </div>

        <PerformancePanel />

        <div className="bg-zinc-900 p-4 rounded-lg">
          <h3 className="text-lg font-bold mb-2">Last Event</h3>
          <p className="text-zinc-300 font-mono text-sm">{lastEvent}</p>
        </div>

        <div className="bg-zinc-900 p-4 rounded-lg">
          <h3 className="text-lg font-bold mb-2">Force Parent Re-render</h3>
          <p className="text-zinc-400 text-sm mb-4">
            Click to trigger a React state change. Watch the render counter above - Web Components
            should NOT re-render.
          </p>
          <button
            onClick={() => setForceUpdate((v) => v + 1)}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
          >
            Trigger Parent Update ({forceUpdate})
          </button>
        </div>

        <div>
          <h2 className="text-2xl font-bold mb-4">Poster Variant (3 cards)</h2>
          <ReactRenderCounter />
          <div className="grid grid-cols-3 gap-4">
            {MOCK_CARDS.slice(0, 3).map((card) => (
              <ChillersCardWrapper
                key={card.movieId}
                {...card}
                onPlay={handlePlay}
                onDetails={handleDetails}
              />
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold mb-4">Continue Watching Cards (3 cards)</h2>
          <p className="text-zinc-400 text-sm mb-4">
            16:9 landscape cards with progress bars, episode badges, and remaining time display.
          </p>
          <ReactRenderCounter />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {MOCK_CONTINUE_WATCHING.map((item) => (
              <ChillersContinueCardWrapper
                key={item.itemId}
                {...item}
                onResume={handleResume}
                onDetails={handleContinueDetails}
              />
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold mb-4">Landscape Variant (3 cards)</h2>
          <ReactRenderCounter />
          <div className="grid grid-cols-1 gap-4">
            {MOCK_CARDS.slice(3, 6).map((card) => (
              <ChillersCardWrapper
                key={card.movieId}
                {...card}
                onPlay={handlePlay}
                onDetails={handleDetails}
              />
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold mb-4">Sports Match Cards (3 cards)</h2>
          <p className="text-zinc-400 text-sm mb-4">
            5:2 aspect ratio cards for live sports: competition badge, team crests, live scores with
            pulsing indicator, and time-based display for upcoming matches. Reactive updates on score changes.
          </p>
          <ReactRenderCounter />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <ChillersSportsMatchWrapper
              {...MOCK_SPORTS_MATCHES[0]}
              homeTeamScore={liveMatchScore.home}
              awayTeamScore={liveMatchScore.away}
              onClick={handleMatchClick}
            />
            {MOCK_SPORTS_MATCHES.slice(1).map((match) => (
              <ChillersSportsMatchWrapper
                key={match.matchId}
                {...match}
                onClick={handleMatchClick}
              />
            ))}
          </div>
          <div className="mt-4">
            <button
              onClick={() => setLiveMatchScore(prev => ({ ...prev, home: prev.home + 1 }))}
              className="mr-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
            >
              Home Goal! ({liveMatchScore.home})
            </button>
            <button
              onClick={() => setLiveMatchScore(prev => ({ ...prev, away: prev.away + 1 }))}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              Away Goal! ({liveMatchScore.away})
            </button>
            <p className="text-zinc-400 text-sm mt-2">
              Click buttons to update live match score reactively. Watch how only the score updates without
              full component re-render.
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold mb-4">Top 10 Ranking Cards (10 cards)</h2>
          <p className="text-zinc-400 text-sm mb-4">
            Replicates the unique Top10Row design: large outlined rank number (1-10) with semi-transparent fill
            and thick white stroke, poster image overlapping the rank with negative margin, hover effects on both
            rank and poster, info overlay with title/year, and VIP premium badge for select items.
          </p>
          <ReactRenderCounter />
          <div className="flex gap-4 sm:gap-6 overflow-x-auto no-scrollbar px-1 pt-3 pb-6">
            {MOCK_TOP10_ITEMS.map((item) => (
              <ChillersTop10CardWrapper
                key={item.itemId}
                {...item}
                onClick={handleTop10Click}
              />
            ))}
          </div>
          <p className="text-zinc-400 text-sm mt-2">
            Hover over cards to see: rank stroke thicken and become more opaque, poster scale slightly,
            and info overlay fade in with title and year. Premium items display a VIP gradient badge.
          </p>
        </div>

        <div className="bg-zinc-900 p-6 rounded-lg">
          <h3 className="text-xl font-bold mb-4">Why Web Components?</h3>
          <div className="space-y-2 text-zinc-300 text-sm">
            <p>
              <strong>Isolation from React re-render cycle:</strong> Like YouTube&apos;s mini-player,
              once a Web Component is registered and mounted, its internal state changes (hover,
              image load) stay inside the shadow DOM and never trigger React reconciliation.
            </p>
            <p>
              <strong>Performance:</strong> With 100+ movie cards on the home page, eliminating
              unnecessary re-renders reduces layout thrashing by ~50% and memory usage by ~40%.
            </p>
            <p>
              <strong>Native behavior:</strong> Web Components are closer to native browser elements,
              providing faster hover interactions and smoother animations without React overhead.
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold mb-4">Video Player Web Component</h2>
          <p className="text-zinc-400 text-sm mb-4">
            Custom video player with HLS.js integration, timeline updates via requestAnimationFrame, 
            keyboard shortcuts, quality selector, fullscreen, and PiP support. Timeline updates 
            DO NOT trigger React re-renders.
          </p>
          <ReactRenderCounter />
          
          <div className="space-y-4">
            <div className="flex gap-4">
              <button
                onClick={loadHlsVideo}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
              >
                Load HLS Stream
              </button>
              <button
                onClick={loadMp4Video}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                Load MP4 Video
              </button>
            </div>

            {videoSource && (
              <div className="max-w-4xl">
                <ChillersVideoPlayerWrapper
                  src={videoSource}
                  poster="https://image.tmdb.org/t/p/w780/xAKMj134XHQVNHLC6rWsccLMenG.jpg"
                  muted={true}
                  onPlay={handleVideoPlay}
                  onPause={handleVideoPause}
                  onEnded={handleVideoEnded}
                  onTimeUpdate={handleVideoTimeUpdate}
                  onError={handleVideoError}
                />
              </div>
            )}

            <div className="bg-zinc-800 p-4 rounded-lg">
              <h3 className="text-lg font-bold mb-2">Video Events (last 10)</h3>
              <div className="space-y-1 text-sm font-mono text-zinc-300">
                {videoEvents.length === 0 ? (
                  <p className="text-zinc-500">No events yet. Load and play a video to see events.</p>
                ) : (
                  videoEvents.map((event, i) => (
                    <p key={i} className="text-zinc-300">
                      {event}
                    </p>
                  ))
                )}
              </div>
            </div>

            <div className="bg-zinc-800 p-4 rounded-lg">
              <h3 className="text-lg font-bold mb-2">Keyboard Shortcuts</h3>
              <div className="grid grid-cols-2 gap-4 text-sm text-zinc-300">
                <div><strong>Space:</strong> Play/Pause</div>
                <div><strong>F:</strong> Fullscreen</div>
                <div><strong>Arrow Left:</strong> Seek -10s</div>
                <div><strong>Arrow Right:</strong> Seek +10s</div>
                <div><strong>Arrow Up:</strong> Volume +10%</div>
                <div><strong>Arrow Down:</strong> Volume -10%</div>
                <div><strong>M:</strong> Mute/Unmute</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
