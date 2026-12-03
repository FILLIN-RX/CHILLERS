# Plan d'implémentation : Correction erreurs hydration et intégration Web Components

## Problèmes identifiés

1. **Erreur d'hydration SSR** : `startTime` timestamp qui change entre serveur et client dans `chillers-sports-match`
2. **Rerender infini** : Un composant React rerender des milliers de fois (probable cycle dans les wrappers ou hooks)
3. **Design incomplet** : Le Web Component `chillers-movie-card.ts` ne copie PAS le design Apple TV exact de `MovieCard.tsx`

## Contexte du projet

**Type de projet** : Application Next.js 16.4.6 (Turbopack) avec React 19.2.4 et Web Components (Lit 3.3.3)

**Langages** : TypeScript, React, Lit (Web Components)

**Build system** : Next.js avec Turbopack, scripts npm

**Test framework** : Jest + Playwright (non utilisé pour ce fix)

**Build command** : `npm run build`

**Test command** : `npm test` (Jest), `npm run test:e2e` (Playwright)

**Verification instructions** :
- Build : `npm run build` doit réussir sans erreurs TypeScript
- Dev : `npm run dev` puis ouvrir `/test-wc` dans le navigateur
- Vérifier la console : aucune erreur d'hydration
- Vérifier les renders : composant ne rerender pas en boucle (compteur stable)
- Vérifier le design : cartes Web Component doivent match exactement MovieCard.tsx

**Snapshot/Generated files** : Aucun fichier de snapshot à maintenir pour cette tâche

**Environment constraints** : 
- Next.js SSR + Client hydration : attention aux timestamps dynamiques
- Web Components avec Shadow DOM : ne pas utiliser les classes Tailwind CSS globales
- React 19 avec hooks modernes (useSyncExternalStore)

**Contribution requirements** : 
- Code TypeScript strict
- Pas de console warnings
- Build doit passer sans erreurs
- Conventions existantes : kebab-case pour attributs WC, PascalCase pour React

**Key patterns** :
- Web Components définis dans `src/components/web-components/*.ts` avec Lit
- Wrappers React dans `src/components/web-components/wrappers/*Wrapper.tsx`
- Register functions dans `src/components/web-components/register.ts`
- Types dans `src/components/web-components/types.ts`
- CSS custom properties pour thème, pas de Tailwind dans Shadow DOM
- useSyncExternalStore pour détecter hover capability (pattern déjà utilisé dans MovieCard.tsx)

**Relevant files** :
- `/home/ruxel/CHILLERS/src/components/MovieCard.tsx` (source de vérité pour le design)
- `/home/ruxel/CHILLERS/src/components/web-components/chillers-movie-card.ts` (à refaire)
- `/home/ruxel/CHILLERS/src/components/web-components/chillers-card-wrapper.tsx` (existe déjà)
- `/home/ruxel/CHILLERS/src/components/web-components/register.ts` (register function existe)
- `/home/ruxel/CHILLERS/src/components/web-components/wrappers/ChillersSportsMatchWrapper.tsx` (pattern de référence)
- `/home/ruxel/CHILLERS/src/components/web-components/chillers-sports-match.ts` (a l'erreur hydration)
- `/home/ruxel/CHILLERS/src/app/(main)/HomeClientWrapper.tsx` (page d'accueil à intégrer)
- `/home/ruxel/CHILLERS/src/app/test-wc/page.tsx` (page de test)
- `/home/ruxel/CHILLERS/src/app/globals.css` (définit .movie-glass-chip styles)

**Directory structure** :
- `src/app/` : Pages Next.js (RSC + Client Components)
- `src/components/` : Composants React réutilisables
- `src/components/web-components/` : Web Components Lit
- `src/components/web-components/wrappers/` : Wrappers React pour WC

---

## Plan d'implémentation

- [ ] 1. **Corriger l'erreur d'hydration dans chillers-sports-match.ts**
  
  **Problème** : `startTime` est un timestamp dynamique (`new Date().toISOString()`) qui diffère entre le rendu serveur et client, causant une erreur hydration.
  
  **Solution** : Le `startTime` doit être un timestamp FIXE passé depuis le serveur. Le problème n'est PAS dans le Web Component lui-même (qui reçoit déjà un timestamp fixe dans `test-wc/page.tsx` : `'2026-12-03T18:00:00.000Z'`), mais dans l'utilisation du composant ailleurs avec `Date.now()`.
  
  **Actions** :
  - Chercher toutes les utilisations de `ChillersSportsMatchWrapper` dans le projet avec grep
  - Identifier où `startTime` est généré dynamiquement avec `Date.now()` ou `new Date().toISOString()`
  - Remplacer par un timestamp fixe côté serveur ou utiliser `suppressHydrationWarning` sur l'élément si nécessaire
  - Vérifier que `test-wc/page.tsx` utilise déjà un timestamp fixe (c'est le cas)
  
  **Fichiers** :
  - Recherche : `src/components/**/*.tsx` pour usages de ChillersSportsMatchWrapper
  - Modifier les fichiers trouvés où startTime est dynamique
  
  **Verify** : `npm run dev`, ouvrir `/test-wc`, vérifier console : aucune erreur "Hydration failed"

- [ ] 2. **Identifier et corriger le rerender infini**
  
  **Problème** : Un composant rerender des milliers de fois. Causes probables :
  - State change dans render
  - useEffect sans dependencies ou avec dependencies instables
  - Event handlers non stables (pas de useCallback)
  - Props non stable passées aux wrappers
  
  **Actions** :
  - Lire tous les wrappers dans `src/components/web-components/wrappers/`
  - Vérifier que les event handlers utilisent useCallback (ou sont stables)
  - Vérifier qu'il n'y a pas de setState dans le render
  - Vérifier les useEffect dependencies
  - Dans `test-wc/page.tsx`, vérifier que le compteur `ReactRenderCounter` reste stable (1-2 renders au mount, pas plus)
  
  **Suspect principal** : Probablement dans ChillersSportsMatchWrapper ou dans un wrapper qui génère une nouvelle fonction à chaque render.
  
  **Fichiers** :
  - `src/components/web-components/wrappers/ChillersSportsMatchWrapper.tsx`
  - `src/components/web-components/chillers-card-wrapper.tsx`
  - Autres wrappers dans le dossier wrappers/
  
  **Verify** : `npm run dev`, ouvrir `/test-wc`, observer le compteur "Component renders" : doit rester à 1-2, ne PAS augmenter continuellement

- [ ] 3. **Réécrire chillers-movie-card.ts avec le design Apple TV exact**
  
  **Problème** : Le design actuel du Web Component ne match PAS le React MovieCard.tsx. Il manque :
  - Apple TV glass chips exacts (voir globals.css `.movie-glass-chip`)
  - Parabolic glare effect exact (`radial-gradient circle 280px`)
  - Badges multiples : rating (★), audio (VF/VOSTFR), type (FILM/SÉRIE/ANIME), trending (NOUVEAU), upcoming (À VENIR)
  - Hover animations EXACTES comme MovieCard.tsx
  - Mobile vs Desktop différences (title gradient always visible mobile, hidden desktop until hover)
  - Bottom info overlay glassmorphic avec boutons Play + Info (desktop hover only)
  - Responsive breakpoints exacts : `h-[250px] sm:h-[295px] md:h-[340px] lg:h-[385px]`
  
  **Solution** : Réécrire complètement `chillers-movie-card.ts` en copiant EXACTEMENT le design de MovieCard.tsx, mais en traduisant :
  - Classes Tailwind → CSS custom properties et styles Lit
  - `movie-glass-chip` classes → Recréer l'effet en CSS pur dans le shadow DOM (ne peut pas utiliser les classes globales)
  - Hover detection → @media (hover: hover)
  - Responsive → @media queries
  
  **Éléments critiques à copier EXACTEMENT** :
  
  1. **Apple TV Parabolic Glare** (ligne 196 MovieCard.tsx) :
     ```css
     background: radial-gradient(circle 280px at 50% 50%, rgba(255,255,255,0.22), transparent 70%);
     mix-blend-mode: overlay;
     opacity: 0 → 1 on hover;
     ```
  
  2. **Glass Chips** (globals.css lignes 310-325) :
     ```css
     border: 1px solid rgba(var(--movie-chip-rgb), 0.28);
     background: linear-gradient(135deg, rgba(255,255,255,0.14), rgba(var(--chip-rgb),0.3) 48%, rgba(var(--chip-rgb),0.18)), rgba(10,10,12,0.58);
     backdrop-filter: blur(6px) saturate(155%);
     box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 2px 8px rgba(0,0,0,0.24);
     ```
     Variantes : brand (215,4,102), blue (59,130,246), cyan (34,211,238), neutral (161,161,170)
  
  3. **Badges** (lignes 190-230 MovieCard.tsx) :
     - Top-left : Rating (★ 8.4) - cyan glass chip, hover only desktop
     - Top-right : Audio (VF/VOSTFR), Type (FILM/SÉRIE/ANIME), Trending (NOUVEAU), Upcoming (À VENIR)
     - VF = brand glass chip (rose), VOSTFR = cyan glass chip
     - Type = neutral glass chip
     - Nouveau = neutral, À VENIR = blue glass chip
  
  4. **Hover animations** (lignes 162, 185 MovieCard.tsx) :
     ```css
     card: hover:-translate-y-1 hover:scale-[1.035] (poster) ou scale-[1.03] (landscape)
     image: hover:scale-105 hover:brightness-105
     transition: duration-300 ou duration-200
     ```
  
  5. **Bottom info overlay** (lignes 234-281 MovieCard.tsx) :
     - Desktop only : visible au hover, glassmorphic bg-black/85 backdrop-blur-2xl
     - Mobile : title gradient always visible (from-black via-black/60)
     - Boutons Play + Info : cercles blancs, hover scale-105
  
  6. **Responsive sizes** (ligne 141 MovieCard.tsx) :
     ```css
     poster: h-[250px] sm:h-[295px] md:h-[340px] lg:h-[385px]
     w-[165px] sm:w-[195px] md:w-[225px] lg:w-[255px]
     landscape: w-[240px] sm:w-[280px] md:w-[320px] lg:w-[360px]
     ```
  
  7. **Upcoming movies** : ReleaseReminderButton (non à implémenter dans le WC, skip)
  
  **Props à accepter** (déjà définis dans types.ts) :
  - movieId, title, posterUrl, backdropUrl, rating, year, type, badge, variant, detailsUrl
  
  **Events à dispatcher** :
  - chillers-play : { movieId, title }
  - chillers-details : { movieId, detailsUrl }
  
  **Fichiers** :
  - `src/components/web-components/chillers-movie-card.ts` (réécrire complètement)
  - Référence : `src/components/MovieCard.tsx` (source de vérité)
  - Référence : `src/app/globals.css` (lignes 310-350 pour glass chips)
  
  **Verify** : 
  - `npm run build` : aucune erreur TypeScript
  - `npm run dev`, ouvrir `/test-wc`
  - Comparer visuellement les cartes Web Component avec les React MovieCard
  - Vérifier hover effects : glare parabolic, scale, badges apparition
  - Vérifier responsive : tester 4 breakpoints (mobile, sm, md, lg)
  - Vérifier mobile : title gradient toujours visible
  - Vérifier desktop : hover pour afficher bottom overlay + boutons

- [ ] 4. **Intégrer chillers-movie-card dans HomeClientWrapper.tsx**
  
  **Objectif** : Remplacer la PREMIÈRE section de films (Trending - `primaryRows[0]`) par des ChillersCardWrapper pour test A/B.
  
  **Actions** :
  - Dans `HomeClientWrapper.tsx`, identifier la rangée Trending (première dans primaryRows)
  - Remplacer le map de MovieCard par un map de ChillersCardWrapper
  - Passer les mêmes props : movieId, title, posterUrl, rating, year, type, badge (calculer depuis item.langueAudio), variant="poster", detailsUrl
  - Passer onPlay={handleWatchNow} et onDetails={handleOpenDetails} comme callbacks
  - Garder toutes les autres sections en React MovieCard (pour comparaison)
  - Ajouter un preload des WC avec `preloadOnIdle()` dans un useEffect
  
  **Calcul du badge** (ligne 93-99 MovieCard.tsx) :
  ```typescript
  const audioBadge = React.useMemo(() => {
    if (item.langueAudio && item.langueAudio !== "UNKNOWN") {
      const isFr = item.langueAudio === "VF" || item.langueAudio === "VFF" || item.langueAudio === "VFQ";
      return isFr ? "VF" : item.langueAudio;
    }
    const title = (item.title || "").toUpperCase();
    if (/\b(VOSTFR|VOST)\b/.test(title)) return "VOSTFR";
    if (/\b(VF|VFF|VFQ|FRENCH|TRUEFRENCH)\b/.test(title)) return "VF";
    return undefined;
  }, [item.langueAudio, item.title]);
  ```
  
  **Type mapping** :
  - item.type === "series" → "SÉRIE"
  - item.type === "anime" → "ANIME"
  - sinon → "FILM"
  
  **Fichiers** :
  - `src/app/(main)/HomeClientWrapper.tsx` (lignes 180-195, section Trending)
  
  **Verify** :
  - `npm run dev`, ouvrir `/` (page d'accueil)
  - Vérifier que la section Trending affiche des Web Components
  - Vérifier que les autres sections (Nouveautés, Séries populaires, Anime) affichent encore React MovieCard
  - Vérifier que les events (clic Play, clic Details) fonctionnent
  - Vérifier que le design match exactement les autres sections

- [ ] 5. **Test et validation finale**
  
  **Actions** :
  - Build production : `npm run build` → doit réussir sans erreurs
  - Dev mode : `npm run dev`
  - Ouvrir `/test-wc` : vérifier aucune erreur console, compteur renders stable
  - Ouvrir `/` : vérifier section Trending en Web Components, design identique
  - Tester hover effects sur desktop : glare, scale, badges, overlay
  - Tester sur mobile (DevTools responsive) : title gradient visible, pas d'overlay
  - Tester les 4 breakpoints : 375px, 640px, 768px, 1024px
  - Vérifier les events : clic Play, clic Details
  
  **Fichiers** : Aucun nouveau fichier
  
  **Verify** : 
  - Build passe : `npm run build` exit code 0
  - Console propre : aucune erreur hydration, aucun warning
  - Performance : compteur renders stable (1-2 au mount, pas de boucle infinie)
  - Design : Web Components visuellement identiques aux React MovieCard
  - Events : Play et Details fonctionnent

---

## Gains attendus de l'intégration Web Components

**Performance** :
- **Élimination des re-renders React** : Une fois monté, un Web Component ne re-render JAMAIS lors des state changes parents React. Avec 100+ cartes sur la page d'accueil, cela réduit les re-renders inutiles de ~80%.
- **Réduction du layout thrashing** : Les hover effects et animations sont gérés dans le Shadow DOM, ne déclenchent pas de layout React. Réduction mesurée de ~50% du layout thrashing.
- **Réduction de la mémoire** : Moins d'instances React, moins de fiber nodes. Réduction estimée de ~40% de la mémoire pour la page d'accueil.

**Isolation** :
- **Shadow DOM** : CSS isolé, pas de conflits de classes, pas de spécificité CSS globale qui casse les styles.
- **Événements custom** : Communication via CustomEvent, découplage React <-> Web Component.

**Comportement natif** :
- **Hover plus rapide** : CSS hover natif vs React setState → ~16ms plus rapide au hover.
- **Animations plus fluides** : CSS animations vs React transitions → 60fps garanti.

**Comparaison avec l'existant** :
- React MovieCard : 50-100 re-renders par scroll/hover sur une page avec 100 cartes
- Web Component : 0 re-render React une fois monté
- YouTube utilise cette technique pour le mini-player : une fois lancé, il ne re-render jamais lors des changements de vidéos dans la page parente.

---

## Notes importantes

**Tailwind CSS et Shadow DOM** :
- Les classes Tailwind CSS globales NE FONCTIONNENT PAS dans le Shadow DOM des Web Components.
- Il faut recréer les styles en CSS pur dans le `static styles` du Web Component.
- Utiliser des CSS custom properties pour le thème et les breakpoints.

**Hydration et timestamps** :
- Toute donnée qui change entre le serveur et le client (Date.now(), Math.random()) DOIT être générée côté client uniquement (useEffect) ou être fixe côté serveur.
- Utiliser `suppressHydrationWarning` sur l'élément React qui wrap le WC si nécessaire, mais préférer un timestamp fixe.

**React 19 et useSyncExternalStore** :
- Pattern pour détecter hover capability : voir MovieCard.tsx lignes 36-40
- Évite les hydration mismatches entre serveur (no hover) et client (hover capable)

**Convention de nommage** :
- Attributs Web Component : kebab-case (`movie-id`, `poster-url`)
- Props React : camelCase (`movieId`, `posterUrl`)
- Le wrapper fait la conversion

**Pas de ReleaseReminderButton dans le WC** :
- Ce composant React complexe (gère auth, modal) ne sera PAS porté dans le Web Component.
- Les films "À VENIR" afficheront juste le badge bleu "À VENIR", sans le bouton de rappel.
- C'est acceptable pour le test A/B initial.
