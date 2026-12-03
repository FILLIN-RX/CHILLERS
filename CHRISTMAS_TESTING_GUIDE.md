# 🎄 Guide de Test - Feature Films de Noël

## ✅ Tests à effectuer

### 1. Page d'accueil (`/`)

#### Test A: Section "Films de Noël" en première position
```
✓ Ouvrir: http://localhost:3000/
✓ Scroll jusqu'après le Hero Carousel
✓ Vérifier: La PREMIÈRE section est "Films de Noël ❄️"
✓ Vérifier: Cette section apparaît AVANT "Continuer à regarder"
✓ Vérifier: Bouton "Voir tout →" présent en haut à droite
```

**Ordre attendu:**
1. Hero Carousel
2. **Films de Noël ❄️** ⬅️ NOUVEAU!
3. Continuer à regarder
4. Matches sportifs
5. Tendances
6. Nouveautés
7. Séries populaires
8. Animes

#### Test B: Design festif de la section
```
✓ Icône: ❄️ (flocon de neige) avant le titre
✓ Couleur accent: Rouge/vert (au hover)
✓ Cartes: Affichent les films de Noël populaires
✓ Scroll horizontal fluide
```

---

### 2. Page dédiée `/christmas`

#### Test C: Accès à la page
```
✓ Cliquer sur "Voir tout →" depuis la section homepage
✓ OU naviguer directement: http://localhost:3000/christmas
✓ Vérifier: Page charge sans erreur
✓ Vérifier: Titre: "Films et Séries de Noël 🎄"
```

#### Test D: Hero Carousel festif
```
✓ Carousel présent en haut de page
✓ Affiche 10 slides (mix films/séries de Noël)
✓ Auto-play fonctionne
✓ Boutons "Regarder" et "Détails" présents
✓ Design festif (rouge/vert)
```

#### Test E: Les 4 sections de contenu
```
1. ✓ "Films de Noël populaires" (section principale)
2. ✓ "Comédies de Noël" (films feel-good uniquement)
3. ✓ "Classiques de Noël" (films d'avant 2000)
4. ✓ "Séries de Noël" (shows TV festifs)
```

**Pour chaque section:**
```
✓ Titre visible
✓ Icône ❄️ présente
✓ Minimum 3 cartes affichées
✓ Scroll horizontal fonctionne
✓ Hover effects (glare, scale)
✓ Clics sur cartes → page détails
```

---

### 3. SEO & Métadonnées

#### Test F: Open Graph
```bash
# Vérifier les balises meta
curl -s http://localhost:3000/christmas | grep -E "<meta|<title" | head -20
```

**Attendu:**
```html
<title>Films et Séries de Noël 🎄 · CHILLERS</title>
<meta property="og:title" content="Films et Séries de Noël 🎄 | CHILLERS" />
<meta property="og:description" content="Découvrez notre sélection..." />
<meta property="og:url" content="https://www.chillers.site/christmas" />
<meta name="twitter:card" content="summary_large_image" />
```

---

### 4. Performance

#### Test G: Temps de chargement
```
✓ Page d'accueil: Section visible < 2s
✓ Page /christmas: First paint < 1.5s
✓ Images: Lazy loading fonctionne
✓ Skeleton loaders affichés pendant chargement
```

#### Test H: Cache
```bash
# Vérifier le cache Next.js
# Recharger 2x la page /christmas
# 2ème chargement devrait être instantané (< 500ms)
```

---

### 5. Mobile Responsive

#### Test I: Affichage mobile
```
✓ Ouvrir DevTools → Toggle device toolbar
✓ iPhone 12 Pro (390px)
✓ iPad (768px)
✓ Cartes s'adaptent (responsive)
✓ Scroll horizontal fonctionne au touch
✓ Pas de débordement horizontal
```

---

### 6. Interactions utilisateur

#### Test J: Navigation
```
✓ Homepage → Clic "Voir tout" → /christmas ✓
✓ /christmas → Clic carte film → /media/[id] ✓
✓ /christmas → Clic carte série → /tv/[id] ✓
✓ Bouton retour navigateur fonctionne
```

#### Test K: Actions sur cartes
```
✓ Hover desktop → Info overlay apparaît
✓ Hover → Boutons Play & Détails visibles
✓ Clic Play → Ouvre lecteur
✓ Clic Détails → Ouvre page film
✓ Mobile → Titre toujours visible (pas besoin hover)
```

---

## 🐛 Bugs potentiels à surveiller

### Problèmes connus à vérifier:
- [ ] Si aucun film de Noël → Section ne doit pas s'afficher (ou message)
- [ ] Images TMDB qui ne chargent pas → Placeholder avec titre
- [ ] Filtres "Comédies" et "Classiques" vides → Section cachée
- [ ] Cache TMDB expiré → Fallback gracieux

### Erreurs TypeScript:
```bash
# Build doit passer sans erreurs
npm run build

# Attendu: Exit Code 0
# ✓ Compiled successfully
# ✓ Running TypeScript... Finished TypeScript in Xs
```

---

## 📸 Screenshots attendus

### Homepage - Section Films de Noël
```
┌─────────────────────────────────────────────┐
│ [Hero Carousel]                             │
├─────────────────────────────────────────────┤
│ ❄️ Films de Noël            [Voir tout →]  │
│ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐             │
│ │🎄 │ │🎅│ │❄️│ │🎁│ │⛄│ ...          │
│ └───┘ └───┘ └───┘ └───┘ └───┘             │
├─────────────────────────────────────────────┤
│ 🕐 Continuer à regarder                     │
│ ...                                         │
└─────────────────────────────────────────────┘
```

### Page /christmas
```
┌─────────────────────────────────────────────┐
│          Films et Séries de Noël 🎄         │
│                                             │
│ [Hero Carousel festif - 10 slides]          │
├─────────────────────────────────────────────┤
│ ❄️ Films de Noël populaires                │
│ [Scroll horizontal de cartes]               │
├─────────────────────────────────────────────┤
│ ❄️ Comédies de Noël                        │
│ [Scroll horizontal de cartes]               │
├─────────────────────────────────────────────┤
│ ❄️ Classiques de Noël                      │
│ [Scroll horizontal de cartes]               │
├─────────────────────────────────────────────┤
│ ❄️ Séries de Noël                          │
│ [Scroll horizontal de cartes]               │
└─────────────────────────────────────────────┘
```

---

## ✅ Checklist finale

Avant de déployer en production:

- [ ] Tous les tests A-K passent ✓
- [ ] Build Next.js sans erreurs ✓
- [ ] Aucune erreur console browser
- [ ] Aucune erreur 404 sur images
- [ ] Performance Lighthouse > 80
- [ ] Mobile responsive vérifié
- [ ] SEO meta tags corrects
- [ ] Cache fonctionne (revalidate: 300s)
- [ ] Lien "Voir tout" mène bien à /christmas
- [ ] Section apparaît AVANT "Continuer à regarder"

---

## 🚀 Commandes utiles

```bash
# Démarrer le serveur dev
npm run dev
# → http://localhost:3000

# Build production
npm run build

# Vérifier TypeScript
npx tsc --noEmit

# Clear cache Next.js
rm -rf .next

# Redémarrer serveur propre
npm run dev -- --clean
```

---

## 📞 Support

Si un test échoue:
1. Vérifier les logs console (`F12` browser)
2. Vérifier les logs serveur (`npm run dev` output)
3. Clear cache: `rm -rf .next && npm run dev`
4. Vérifier le fichier de review: `.agents/tasks/christmas-review.md`

---

**Happy Testing! 🎄🎅❄️**
