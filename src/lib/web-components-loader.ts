export async function loadChillersWebComponents(): Promise<void> {
  if (typeof window === 'undefined') return;
  const { registerChillersWebComponents } = await import(
    '@/components/web-components/register'
  );
  registerChillersWebComponents();
}

export function preloadOnIdle(): void {
  if (typeof window === 'undefined') return;
  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(() => loadChillersWebComponents());
  } else {
    setTimeout(() => loadChillersWebComponents(), 200);
  }
}
