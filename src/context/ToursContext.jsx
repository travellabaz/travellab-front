import { createContext, useContext, useEffect, useState } from 'react';
import { extractMinPrice } from '../utils/price';
import { withPlainTitle } from '../utils/text';
import { routeCountryForPost, routeSlugForPost } from '../data/tourRoutes';

const API_BASE = 'https://backend.travellab-point.az/site-backend/v1';

const ToursContext = createContext(null);

export function ToursProvider({ children }) {
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(API_BASE + '/tours')
      .then((res) => {
        if (!res.ok) throw new Error('tours request failed: ' + res.status);
        return res.json();
      })
      .then((data) => {
        // Only the posts on a live route are tours (site-backend's import: dates and a price), each card
        // leading to its route's page (/tours/{slug}); a meme, an event or a video is no tour (SEO review
        // 2026-12). Filtered here (not per-section) so every place tours are shown, and the modal's
        // index-into-tours lookup, stay consistent.
        setTours(
          (data || [])
            .filter((t) => routeSlugForPost(t.id) && extractMinPrice(t.description))
            .map((t) => ({ ...withPlainTitle(t), countryAz: routeCountryForPost(t.id) }))
        );
        setLoading(false);
      })
      .catch((err) => {
        console.error('ActionLog.tours.fetchFailed', err);
        setLoading(false);
        setFailed(true);
      });
  }, []);

  return (
    <ToursContext.Provider value={{ tours, loading, empty: !loading && (failed || tours.length === 0) }}>
      {children}
    </ToursContext.Provider>
  );
}

export function useTours() {
  const ctx = useContext(ToursContext);
  if (!ctx) throw new Error('useTours must be used within ToursProvider');
  return ctx;
}
