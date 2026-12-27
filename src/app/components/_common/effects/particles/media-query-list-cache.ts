/**
 * tsParticles adds its theme listener to a new MediaQueryList and later tries to remove it from another new one.
 * The removal therefore never works and every particles container stays in memory with its canvas.
 * Returning the same MediaQueryList for the same query makes the removal work.
 */
export function cacheMediaQueryListsOf(targetWindow: Window): void {
  const createMediaQueryList = targetWindow.matchMedia.bind(targetWindow);
  const mediaQueryListsByQuery = new Map<string, MediaQueryList>();

  targetWindow.matchMedia = (query: string) => {
    const cachedMediaQueryList = mediaQueryListsByQuery.get(query);
    if (cachedMediaQueryList) {
      return cachedMediaQueryList;
    }

    const mediaQueryList = createMediaQueryList(query);
    mediaQueryListsByQuery.set(query, mediaQueryList);
    return mediaQueryList;
  };
}
