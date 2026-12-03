let registrationPromise: Promise<void> | null = null;
let continueCardRegistrationPromise: Promise<void> | null = null;
let videoPlayerRegistrationPromise: Promise<void> | null = null;
let sportsMatchRegistrationPromise: Promise<void> | null = null;
let top10CardRegistrationPromise: Promise<void> | null = null;
let christmasModalRegistrationPromise: Promise<void> | null = null;

export function registerChillersWebComponents() {
  if (typeof window === 'undefined') return;
  if (registrationPromise) return registrationPromise;
  
  registrationPromise = import('./chillers-movie-card')
    .then(({ ChillersMovieCard }) => {
      if (!customElements.get('chillers-movie-card')) {
        customElements.define('chillers-movie-card', ChillersMovieCard);
      }
    })
    .catch(err => {
      console.error('Failed to register chillers-movie-card:', err);
      registrationPromise = null; // Allow retry on failure
    });
  
  return registrationPromise;
}

export function registerChillersContinueCard() {
  if (typeof window === 'undefined') return;
  if (continueCardRegistrationPromise) return continueCardRegistrationPromise;
  
  continueCardRegistrationPromise = import('./chillers-continue-card')
    .then(({ ChillersContinueCard }) => {
      if (!customElements.get('chillers-continue-card')) {
        customElements.define('chillers-continue-card', ChillersContinueCard);
      }
    })
    .catch(err => {
      console.error('Failed to register chillers-continue-card:', err);
      continueCardRegistrationPromise = null; // Allow retry on failure
    });
  
  return continueCardRegistrationPromise;
}

export function registerChillersVideoPlayer() {
  if (typeof window === 'undefined') return;
  if (videoPlayerRegistrationPromise) return videoPlayerRegistrationPromise;
  
  videoPlayerRegistrationPromise = import('./chillers-video-player')
    .then(({ ChillersVideoPlayer }) => {
      if (!customElements.get('chillers-video-player')) {
        customElements.define('chillers-video-player', ChillersVideoPlayer);
      }
    })
    .catch(err => {
      console.error('Failed to register chillers-video-player:', err);
      videoPlayerRegistrationPromise = null; // Allow retry on failure
    });
  
  return videoPlayerRegistrationPromise;
}

export function registerChillersSportsMatch() {
  if (typeof window === 'undefined') return;
  if (sportsMatchRegistrationPromise) return sportsMatchRegistrationPromise;
  
  sportsMatchRegistrationPromise = import('./chillers-sports-match')
    .then(({ ChillersSportsMatch }) => {
      if (!customElements.get('chillers-sports-match')) {
        customElements.define('chillers-sports-match', ChillersSportsMatch);
      }
    })
    .catch(err => {
      console.error('Failed to register chillers-sports-match:', err);
      sportsMatchRegistrationPromise = null; // Allow retry on failure
    });
  
  return sportsMatchRegistrationPromise;
}

export function registerChillersTop10Card() {
  if (typeof window === 'undefined') return;
  if (top10CardRegistrationPromise) return top10CardRegistrationPromise;
  
  top10CardRegistrationPromise = import('./chillers-top10-card')
    .then(({ ChillersTop10Card }) => {
      if (!customElements.get('chillers-top10-card')) {
        customElements.define('chillers-top10-card', ChillersTop10Card);
      }
    })
    .catch(err => {
      console.error('Failed to register chillers-top10-card:', err);
      top10CardRegistrationPromise = null; // Allow retry on failure
    });
  
  return top10CardRegistrationPromise;
}

export function registerChillersChristmasModal() {
  if (typeof window === 'undefined') return;
  if (christmasModalRegistrationPromise) return christmasModalRegistrationPromise;
  
  christmasModalRegistrationPromise = import('./chillers-christmas-modal')
    .then(({ ChillersChristmasModal }) => {
      if (!customElements.get('chillers-christmas-modal')) {
        customElements.define('chillers-christmas-modal', ChillersChristmasModal);
      }
    })
    .catch(err => {
      console.error('Failed to register chillers-christmas-modal:', err);
      christmasModalRegistrationPromise = null; // Allow retry on failure
    });
  
  return christmasModalRegistrationPromise;
}
