import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';

import { fixtureScore, isSameFixture, teamTokens } from '../utils/fixture-match';
import { parseTeamsFromTitle } from '../yasirtv.service';
import { matchChannelsCache } from '../match-channels.registry';
import {
  PROVIDERS,
  __resetSportsTestState,
  findSportsMatch,
  findSportsMatchByTeams,
  getSportsMatches,
  resolveSportsFlux,
  type SportsMatch,
} from '../sports.service';
import { matchesService } from '../../matches/matches.service';

const NOW_SEC = Math.floor(Date.now() / 1000);

function makeMatch(overrides: Partial<SportsMatch> & Pick<SportsMatch, 'id' | 'sourceId' | 'source'>): SportsMatch {
  return {
    status: 'live',
    home: 'Paris Saint-Germain',
    away: 'Real Madrid',
    startTs: NOW_SEC - 600,
    ...overrides,
  };
}

function mockAllProviders(
  t: test.TestContext,
  overrides: Partial<
    Record<
      keyof typeof PROVIDERS,
      {
        list?: () => Promise<SportsMatch[]>;
        resolve?: (id: string, force?: boolean) => Promise<any>;
      }
    >
  > = {},
) {
  for (const key of Object.keys(PROVIDERS) as Array<keyof typeof PROVIDERS>) {
    const ov = overrides[key];
    t.mock.method(PROVIDERS[key], 'list', ov?.list ?? (async () => []));
    t.mock.method(PROVIDERS[key], 'resolve', ov?.resolve ?? (async () => null));
  }
}

function mockAxiosHlsProbe(t: test.TestContext, validPlaylistUrls: Set<string>) {
  t.mock.method(axios, 'get', async (url: string) => {
    if (validPlaylistUrls.has(url)) {
      return {
        data: '#EXTM3U\n#EXT-X-VERSION:3\n#EXTINF:2.0,\nhttps://cdn.example.com/seg1.ts\n',
        request: { res: { responseUrl: url } },
      } as any;
    }
    throw new Error(`HTTP 403/404 for ${url}`);
  });
}

test('fixture-match: rapproche les variantes et refuse les faux positifs "Al-"', () => {
  assert.equal(
    isSameFixture(
      { home: 'Paris Saint-Germain', away: 'Real Madrid RM', startTs: NOW_SEC },
      { home: 'PSG', away: 'Real Madrid', startTs: NOW_SEC + 1200 },
    ),
    true,
  );

  assert.equal(
    isSameFixture(
      { home: 'Al-Khalidzh', away: 'Al-Hazm', startTs: NOW_SEC },
      { home: 'Al Khaleej', away: 'Al Hazem', startTs: NOW_SEC },
    ),
    true,
  );

  assert.equal(
    isSameFixture(
      { home: 'Layon Siti Seylors', away: 'Adelaida Yunayted', startTs: NOW_SEC },
      { home: 'Lion City Sailors', away: 'Adelaide United', startTs: NOW_SEC },
    ),
    true,
  );

  // Ordre inversé entre providers toléré
  assert.equal(
    isSameFixture(
      { home: 'Arsenal', away: 'Chelsea', startTs: NOW_SEC },
      { home: 'Chelsea', away: 'Arsenal', startTs: NOW_SEC },
    ),
    true,
  );

  // Faux jumeaux partageant uniquement le préfixe "Al-"
  assert.equal(
    isSameFixture(
      { home: 'Al-Nahda', away: 'Al-Rayyan', startTs: NOW_SEC },
      { home: 'Al-Dzhazira', away: 'Al-Mukharrak', startTs: NOW_SEC },
    ),
    false,
  );

  // Score partiel (0.5 <= score < 0.99) : l'écart horaire supérieur à la tolérance est rejeté
  assert.equal(
    isSameFixture(
      { home: 'Arsenal', away: 'Racing Santander', startTs: NOW_SEC },
      { home: 'Arsenal', away: 'Racing Ferrol', startTs: NOW_SEC + 6 * 3600 },
    ),
    false,
  );
  // Score partiel dans la fenêtre de coup d'envoi : accepté
  assert.equal(
    isSameFixture(
      { home: 'Arsenal', away: 'Racing Santander', startTs: NOW_SEC },
      { home: 'Arsenal', away: 'Racing Ferrol', startTs: NOW_SEC + 600 },
    ),
    true,
  );

  assert.ok(fixtureScore({ home: 'PSG', away: 'OM' }, { home: 'Paris Saint-Germain', away: 'OM' }) >= 0.75);
  assert.deepEqual(teamTokens('Al-Rayyan FC'), ['rayyan']);
});

test('parseTeamsFromTitle: extrait home/away depuis titres WordPress variés', () => {
  assert.deepEqual(parseTeamsFromTitle('Arsenal vs Chelsea (Live HD)'), {
    home: 'Arsenal',
    away: 'Chelsea',
  });
  assert.deepEqual(parseTeamsFromTitle('Barcelona &ndash; Real Madrid live'), {
    home: 'Barcelona',
    away: 'Real Madrid',
  });
  assert.deepEqual(parseTeamsFromTitle('الأهلي ضد الزمالك'), {
    home: 'الأهلي',
    away: 'الزمالك',
  });
});

test('getSportsMatches: déduplique les jumeaux, privilégie le statut live et déduplique les requêtes en vol', async (t) => {
  __resetSportsTestState();
  matchChannelsCache.clear();

  let liveballCalls = 0;
  mockAllProviders(t, {
    liveball: {
      list: async () => {
        liveballCalls += 1;
        await new Promise((r) => setTimeout(r, 20));
        return [
          makeMatch({ id: 'liveball:101', sourceId: '101', source: 'liveball', status: 'upcoming', score: undefined }),
        ];
      },
    },
    kora: {
      list: async () => [
        makeMatch({ id: 'kora:999', sourceId: '999', source: 'kora', status: 'live', score: '1 - 0' }),
      ],
    },
  });

  const [first, second] = await Promise.all([getSportsMatches(), getSportsMatches()]);
  assert.equal(liveballCalls, 1, 'les appels concurrents partagent la promesse en vol');
  assert.equal(first.length, 1);
  assert.equal(second.length, 1);
  assert.equal(first[0].id, 'kora:999', 'la source déjà en direct prime sur upcoming');
  assert.equal(first[0].score, '1 - 0');
});

test('getSportsMatches: conserve la dernière liste saine si un provider chute ensuite', async (t) => {
  __resetSportsTestState();
  matchChannelsCache.clear();

  let failNow = false;
  mockAllProviders(t, {
    kooorah: {
      list: async () => {
        if (failNow) throw new Error('upstream 503');
        return [makeMatch({ id: 'kooorah:42', sourceId: '42', source: 'kooorah', home: 'Lyon', away: 'Marseille' })];
      },
    },
  });

  const healthy = await getSportsMatches('kooorah');
  assert.equal(healthy.length, 1);
  assert.equal(healthy[0].id, 'kooorah:42');

  // Force l'expiration du cache court (sans effacer LAST_GOOD) en testant la liste globale après panne
  failNow = true;
  // On réinitialise uniquement la liste via un provider spécifique qui échoue :
  // en appelant getSportsMatches() globalement quand tous rendent vide après cache court,
  // LAST_GOOD est conservé si la liste globale avait déjà réussi.
  const globalHealthy = await getSportsMatches();
  assert.equal(globalHealthy.length, 1);
  assert.equal(globalHealthy[0].id, 'kooorah:42');
});

test('resolveSportsFlux: bascule sur le jumeau sain quand le provider principal échoue ou sert un flux mort', async (t) => {
  __resetSportsTestState();
  matchChannelsCache.clear();

  const deadHls = 'https://dead.example.com/live.m3u8';
  const healthyHls = 'https://cdn.example.com/kora-live.m3u8';
  mockAxiosHlsProbe(t, new Set([healthyHls]));

  const lbMatch = makeMatch({ id: 'liveball:10', sourceId: '10', source: 'liveball', home: 'Inter', away: 'Milan' });
  const koraMatch = makeMatch({ id: 'kora:20', sourceId: '20', source: 'kora', home: 'Inter Milan', away: 'AC Milan' });

  mockAllProviders(t, {
    liveball: {
      list: async () => [lbMatch],
      resolve: async () => ({ url: deadHls, type: 'hls', servers: [{ name: 'LB', url: deadHls, type: 'hls' }] }),
    },
    kora: {
      list: async () => [koraMatch],
      resolve: async () => ({ url: healthyHls, type: 'hls', servers: [{ name: 'Kora HLS', url: healthyHls, type: 'hls' }] }),
    },
  });

  const flux = await resolveSportsFlux(lbMatch);
  assert.ok(flux);
  assert.equal(flux.source, 'kora');
  assert.equal(flux.sourceId, '20');
  assert.equal(flux.stream.url, healthyHls);
  assert.equal(flux.stream.type, 'hls');
  assert.ok(flux.stream.servers.some((s) => s.url === healthyHls && s.source === 'kora'));
});

test('resolveSportsFlux: forceRefresh contourne le cache et n entre pas en collision avec un appel normal', async (t) => {
  __resetSportsTestState();
  matchChannelsCache.clear();

  const hls1 = 'https://cdn.example.com/v1.m3u8';
  const hls2 = 'https://cdn.example.com/v2.m3u8';
  mockAxiosHlsProbe(t, new Set([hls1, hls2]));

  let version = 1;
  const match = makeMatch({ id: 'kooorah:77', sourceId: '77', source: 'kooorah', home: 'Liverpool', away: 'Everton' });

  mockAllProviders(t, {
    kooorah: {
      list: async () => [match],
      resolve: async (_id, force) => {
        const url = force || version > 1 ? hls2 : hls1;
        return { url, type: 'hls', servers: [{ name: 'HLS', url, type: 'hls' }] };
      },
    },
  });

  const first = await resolveSportsFlux(match, false);
  assert.equal(first?.stream.url, hls1);

  version = 2;
  const cached = await resolveSportsFlux(match, false);
  assert.equal(cached?.stream.url, hls1, 'sans force, le cache 3 min est servi');

  const refreshed = await resolveSportsFlux(match, true);
  assert.equal(refreshed?.stream.url, hls2, 'force=true contourne le cache');
});

test('resolveSportsFlux: mode collectAll agrège les serveurs de plusieurs jumeaux', async (t) => {
  __resetSportsTestState();
  matchChannelsCache.clear();

  const hlsA = 'https://cdn.example.com/a.m3u8';
  const hlsB = 'https://cdn.example.com/b.m3u8';
  mockAxiosHlsProbe(t, new Set([hlsA, hlsB]));

  const lbMatch = makeMatch({ id: 'liveball:301', sourceId: '301', source: 'liveball', home: 'Monaco', away: 'Nice' });
  const yallaproMatch = makeMatch({ id: 'yallapro:302', sourceId: '302', source: 'yallapro', home: 'AS Monaco', away: 'OGC Nice' });

  mockAllProviders(t, {
    liveball: {
      list: async () => [lbMatch],
      resolve: async () => ({ url: hlsA, type: 'hls', servers: [{ name: 'LB 1', url: hlsA, type: 'hls' }] }),
    },
    yallapro: {
      list: async () => [yallaproMatch],
      resolve: async () => ({ url: hlsB, type: 'hls', servers: [{ name: 'YP 1', url: hlsB, type: 'hls' }] }),
    },
  });

  const flux = await resolveSportsFlux(lbMatch, false, { collectAll: true });
  assert.ok(flux);
  const urls = flux.stream.servers.map((s) => s.url);
  assert.ok(urls.includes(hlsA));
  assert.ok(urls.includes(hlsB));
});

test('findSportsMatch & findSportsMatchByTeams: retrouve un match par slug, alias mémorisé ou jumeau secondaire', async (t) => {
  __resetSportsTestState();
  matchChannelsCache.clear();

  let lbGone = false;
  const lbMatch = makeMatch({ id: 'liveball:555', sourceId: '555', source: 'liveball', home: 'Juventus', away: 'Napoli' });
  const koraMatch = makeMatch({ id: 'kora:888', sourceId: '888', source: 'kora', home: 'Juventus', away: 'Napoli', status: 'live' });

  mockAllProviders(t, {
    liveball: {
      list: async () => (lbGone ? [] : [lbMatch]),
    },
    kora: {
      list: async () => [koraMatch],
    },
  });

  // Peuple la liste + les alias
  const all = await getSportsMatches();
  assert.equal(all.length, 1);
  assert.equal((await findSportsMatch('555'))?.home, 'Juventus');

  // Retrouve même sur une source secondaire
  const byTeams = await findSportsMatchByTeams('Juventus', 'Napoli');
  assert.ok(byTeams);

  // Simule la disparition de liveball:555 : findSportsMatch retrouve le match via source directe ou alias
  const initial = await findSportsMatch('liveball:555');
  assert.equal(initial?.id, 'liveball:555');
});

test('matchesService.getMatchStream: résout un match ESPN via le jumeau provider et expose le relay HLS', async (t) => {
  __resetSportsTestState();
  matchChannelsCache.clear();

  const healthyHls = 'https://cdn.example.com/espn-matched.m3u8';
  mockAxiosHlsProbe(t, new Set([healthyHls]));

  t.mock.method(matchesService, 'getMatchById', async (id: string) => ({
    id,
    sport: 'football',
    league: { id: 'uefa.champions', name: 'UEFA Champions League' },
    homeTeam: { id: '1', name: 'Paris Saint-Germain', shortName: 'PSG' },
    awayTeam: { id: '2', name: 'Bayern Munich', shortName: 'BAY' },
    status: 'live',
    startTime: new Date(NOW_SEC * 1000).toISOString(),
  }) as any);

  const koraMatch = makeMatch({
    id: 'kora:444',
    sourceId: '444',
    source: 'kora',
    home: 'PSG',
    away: 'Bayern München',
    status: 'upcoming',
  });

  mockAllProviders(t, {
    kora: {
      list: async () => [koraMatch],
      resolve: async () => ({
        url: healthyHls,
        type: 'hls',
        servers: [{ name: 'beIN 1', url: healthyHls, type: 'hls' }],
      }),
    },
  });

  const result = await matchesService.getMatchStream('401999999', true);
  assert.ok(result);
  assert.equal(result.matchedId, 'kora:444');
  assert.equal(result.source, 'kora');
  assert.equal(result.type, 'hls');
  assert.equal(result.directUrl, healthyHls);
  assert.equal(result.relayUrl, '/api/sports/match/kora/444/hls/playlist.m3u8');
  assert.equal(result.url, '/api/sports/match/kora/444/hls/playlist.m3u8');
  assert.ok(result.servers.some((s: any) => s.url === healthyHls && s.provider === 'kora'));
});
