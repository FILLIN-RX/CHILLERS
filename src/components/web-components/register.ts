let registered = false;

export function registerChillersWebComponents() {
  if (typeof window === 'undefined' || registered) return;
  registered = true;
  import('./chillers-movie-card').then(({ ChillersMovieCard }) => {
    if (!customElements.get('chillers-movie-card')) {
      customElements.define('chillers-movie-card', ChillersMovieCard);
    }
  }).catch(err => {
    console.error('Failed to register chillers-movie-card:', err);
  });
}
