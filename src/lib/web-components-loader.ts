export async function loadChillersWebComponents(): Promise<void> {
  if (typeof window === 'undefined') return;
  const { 
    registerChillersWebComponents,
    registerChillersContinueCard,
    registerChillersVideoPlayer,
    registerChillersSportsMatch,
    registerChillersTop10Card 
  } = await import('@/components/web-components/register');
  
  // Register all components in parallel
  await Promise.all([
    registerChillersWebComponents(),
    registerChillersContinueCard(),
    registerChillersVideoPlayer(),
    registerChillersSportsMatch(),
    registerChillersTop10Card()
  ]);
}

export function preloadOnIdle(): void {
  if (typeof window === 'undefined') return;
  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(() => loadChillersWebComponents());
  } else {
    setTimeout(() => loadChillersWebComponents(), 200);
  }
}
