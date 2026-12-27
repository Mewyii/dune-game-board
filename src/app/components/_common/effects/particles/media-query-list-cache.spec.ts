import { cacheMediaQueryListsOf } from './media-query-list-cache';

describe('cacheMediaQueryListsOf', () => {
  it('returns the same media query list for repeated queries, so listeners can be removed again', () => {
    const fakeWindow = createWindowCreatingNewMediaQueryLists();
    cacheMediaQueryListsOf(fakeWindow);

    const darkModeQuery = '(prefers-color-scheme: dark)';

    expect(fakeWindow.matchMedia(darkModeQuery)).toBe(fakeWindow.matchMedia(darkModeQuery));
  });

  it('keeps media query lists of different queries apart', () => {
    const fakeWindow = createWindowCreatingNewMediaQueryLists();
    cacheMediaQueryListsOf(fakeWindow);

    const darkModeList = fakeWindow.matchMedia('(prefers-color-scheme: dark)');
    const reducedMotionList = fakeWindow.matchMedia('(prefers-reduced-motion: reduce)');

    expect(darkModeList).not.toBe(reducedMotionList);
    expect(reducedMotionList.media).toBe('(prefers-reduced-motion: reduce)');
  });
});

function createWindowCreatingNewMediaQueryLists(): Window {
  const fakeWindow = {
    matchMedia: (query: string) => ({ media: query }) as MediaQueryList,
  };
  return fakeWindow as unknown as Window;
}
