import { useEffect, useState } from 'react';

const parse = () => {
  const h = window.location.hash.replace(/^#/, '');
  return h.startsWith('/') ? h : '/';
};

/** current route path (without ?query) */
export function useHashRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route.split('?')[0];
}

/** read one ?query value of the current hash route, e.g. #/play/memory?d=hard */
export function getQuery(name: string): string | null {
  const q = parse().split('?')[1];
  if (!q) return null;
  return new URLSearchParams(q).get(name);
}

export function navigate(path: string, replace = false) {
  if (parse() === path) return;
  if (replace) {
    // swap the address without adding a history step (used for old links)
    history.replaceState(history.state, '', `#${path}`);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    return;
  }
  window.location.hash = path;
}
