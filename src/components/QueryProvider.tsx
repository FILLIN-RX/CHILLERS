"use client";

import { useState } from "react";
import { type Query } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { getQueryClient } from "@/services/queryClient";
import type { ReactNode } from "react";

const PERSIST_KEY = "chillers-query-cache";
const PERSIST_BUSTER = "chillers-cache-v3";
const PERSIST_MAX_AGE = 24 * 60 * 60 * 1000; // 24h

function getSafeStorage(): Storage | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return window.localStorage;
  } catch {
    // Certains navigateurs mobiles/refusent le stockage selon le mode privé.
    // Le cache TanStack reste utilisable en mémoire sans persistance.
    return undefined;
  }
}

// Persister uniquement les fiches et référentiels compacts/stables :
// les résultats paginés volumineux (search, infinite listings) restent en mémoire.
const PERSISTED_ROOT_KEYS = new Set<unknown>([
  "media-details",
  "person-details",
  "season-episodes",
  "genres",
  "oha",
  "live",
  "matches",
]);

function shouldDehydrateQuery(query: Query): boolean {
  if (query.state.status !== "success") return false;
  const key = query.queryKey[0];
  if (!PERSISTED_ROOT_KEYS.has(key)) return false;
  // Évite de persister les scores live rafraîchis toutes les 5s ou recherches volatiles.
  if (key === "live" && query.queryKey[1] === "scores") return false;
  if (key === "matches" && query.queryKey[1] === "list") return false;
  return true;
}

/**
 * Provider that wraps the app tree with the singleton QueryClient.
 * Persiste les fiches déjà consultées (media/person/genres/chaînes) en localStorage :
 * après un reload, l'UI affiche le cache instantanément puis révalide en arrière-plan.
 */
export default function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => getQueryClient());
  // Lazy init : côté serveur, `storage` est undefined → persister no-op
  // (l'arbre rendu est identique pendant l'hydration, pas d'effet ni de setState).
  const [persister] = useState(() =>
    createSyncStoragePersister({
      storage: getSafeStorage(),
      key: PERSIST_KEY,
      throttleTime: 1000,
    }),
  );

  return (
    <PersistQueryClientProvider
      client={client}
      persistOptions={{
        persister,
        buster: PERSIST_BUSTER,
        maxAge: PERSIST_MAX_AGE,
        dehydrateOptions: { shouldDehydrateQuery },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
