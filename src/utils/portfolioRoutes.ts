import type { PageId } from '../types/portfolio';

export const portfolioPages = ['home', 'bio', 'works', 'resume', 'contact'] as const;
export const portfolioBase = new URL(
  import.meta.env.MODE === 'pages' ? document.baseURI : '/',
  window.location.origin
);

function isPage(value: string): value is PageId {
  return portfolioPages.some((page) => page === value);
}

export function pageUrl(page: PageId): URL {
  return new URL(page === 'home' ? '' : `${page}/`, portfolioBase);
}

export function getCurrentPage(): PageId {
  const legacy = window.location.hash.slice(1);
  if (isPage(legacy)) return legacy;

  const path = window.location.pathname.slice(portfolioBase.pathname.length).replace(/\/$/, '');
  return isPage(path) ? path : 'home';
}

export function replaceLegacyRoute() {
  if (!isPage(window.location.hash.slice(1))) return;
  const url = pageUrl(getCurrentPage());
  url.search = window.location.search;
  window.history.replaceState(null, '', url);
}
