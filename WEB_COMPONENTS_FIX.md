# Web Components - Correction du Class Field Shadowing

## Problème
Les Web Components Lit affichaient l'erreur suivante:
```
Error: The following properties on element will not trigger updates as expected because they are set using class fields
```

## Cause
Lorsqu'on utilise les décorateurs Lit (`@property()` et `@state()`), TypeScript peut compiler les propriétés de manière à "shadower" (masquer) les accesseurs créés par les décorateurs, empêchant la réactivité.

## Solution

### ❌ INCORRECT (Ancienne version)
```typescript
export class ChillersMovieCard extends LitElement {
  @property() movieId?: string | number;  // ❌ Pas de declare
  @property() title = '';                  // ❌ Initialisation inline
  @state() private hovered = false;        // ❌ Initialisation inline
}
```

### ✅ CORRECT (Nouvelle version)
```typescript
export class ChillersMovieCard extends LitElement {
  @property() declare movieId: string | number;  // ✅ Avec declare
  @property() declare title: string;             // ✅ Pas d'initialisation inline
  @state() private declare hovered: boolean;     // ✅ Avec declare
  
  constructor() {
    super();
    // ✅ Initialisation dans le constructor
    this.movieId = '';
    this.title = '';
    this.hovered = false;
  }
}
```

## Règles Lit + TypeScript

1. **Toujours utiliser `declare` avec les décorateurs** `@property()` et `@state()`
2. **Ne JAMAIS initialiser inline** les propriétés décorées (pas de `= valeur`)
3. **Initialiser dans le `constructor()`** pour définir les valeurs par défaut
4. **TypeScript config requise**: `useDefineForClassFields: false` dans `tsconfig.json`

## Composants corrigés

Tous les 5 composants Web ont été mis à jour:

1. ✅ `chillers-movie-card.ts` - MovieCard (poster & landscape variants)
2. ✅ `chillers-continue-card.ts` - Continue Watching Card  
3. ✅ `chillers-video-player.ts` - Video Player avec HLS
4. ✅ `chillers-sports-match.ts` - Sports Match Card
5. ✅ `chillers-top10-card.ts` - Top 10 Ranking Card

## Vérification

Pour tester que tout fonctionne:

1. Ouvrir `/test-wc` dans le navigateur
2. Ouvrir la console (F12)
3. Les erreurs "class field shadowing" devraient avoir disparu
4. Les composants devraient s'afficher correctement
5. Les interactions (hover, click) devraient fonctionner

## Référence

Documentation officielle Lit sur ce problème:
https://lit.dev/msg/class-field-shadowing

La syntaxe `declare` indique à TypeScript "ne génère pas de code pour cette propriété, le décorateur s'en occupe". C'est essentiel pour que Lit puisse créer ses propres accesseurs réactifs.
