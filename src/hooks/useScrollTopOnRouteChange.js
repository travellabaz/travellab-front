import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

// The original only reset scroll on hashchange (not on first paint) —
// same here: skip the very first render, then jump to top on every
// subsequent navigation.
export default function useScrollTopOnRouteChange() {
  const location = useLocation();
  const isFirst = useRef(true);

  useEffect(() => {
    const first = isFirst.current;
    isFirst.current = false;
    // a link to a block of a page (/labpoint#nece-isleyir) lands on that block, also on the first paint
    if (location.hash) {
      const id = decodeURIComponent(location.hash.slice(1));
      const timer = setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 50);
      return () => clearTimeout(timer);
    }
    if (first) {
      return undefined;
    }
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    return undefined;
  }, [location.pathname, location.hash]);
}
