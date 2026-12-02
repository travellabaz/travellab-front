import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Link, { useLocalizedNavigate } from '../components/LocalizedLink';
import { HOTELS_URL } from './HotelsSection';
import { useAuth } from '../context/AuthContext';
import { useModals } from '../context/ModalContext';
import { useLocation } from 'react-router-dom';
import { useWhatsAppTarget } from '../context/WhatsAppTargetContext';
import { stripLocalePrefix } from '../utils/locale';
import { waLink } from '../utils/whatsappContact';

const PILLS_SCROLL_SPEED = 0.6; // px per animation frame
const PILLS_END_PAUSE_MS = 900; // pause once fully revealed, before scrolling back

// Replace the hero badge/pill emoji with icons matching the rest of the
// site's inline-SVG style (stroke="currentColor") instead.
const PLANE_ICON = (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M17.8 19.2 16 11l3.5-3.5a2.1 2.1 0 0 0-3-3L13 8 4.8 6.2a.5.5 0 0 0-.5.8L8 11l-3 3H3l-1 1 3 2 2 3 1-1v-2l3-3 3.9 3.7a.5.5 0 0 0 .8-.5Z" />
  </svg>
);
const FIRE_ICON = (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 2c1 3-3 4-3 7a3 3 0 0 0 6 0c1.5 1 2 3 2 4.5a5 5 0 0 1-10 0C7 9.5 11 8 12 2Z" />
  </svg>
);
const GIFT_PILL_ICON = (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="9" width="16" height="4" />
    <rect x="5" y="13" width="14" height="7" />
    <path d="M12 9v11" />
    <path d="M12 9C9.5 9 8 7.8 8 6.3 8 5 9 4 10.2 4 11.5 4 12 6 12 9ZM12 9c2.5 0 4-1.2 4-2.7C16 5 15 4 13.8 4 12.5 4 12 6 12 9Z" />
  </svg>
);

// Alt text lives in the hero.photoAlts translation array (indexed the same
// as this list) since it can't be resolved until the component has a `t`.
const HERO_PHOTO_SRCS = [
  '/images/hero/aurora.jpg',
  '/images/hero/balloons.jpg',
  '/images/hero/plane-wing.jpg',
  '/images/hero/mosque.jpg',
];

// This page is prerendered at build time (see prerender.mjs) and then
// hydrated — a useState initializer runs during that one build-time
// render and gets baked into the static HTML, so every visitor would
// see whichever photo Math.random() happened to pick at build time.
// Picking it client-side in an effect (after hydration) instead keeps
// the original "changes on every visit" behaviour for real visitors;
// prerendered/JS-less crawlers just get the first photo as a fallback.
// title: JSX for the <h1> — defaults to the homepage's own copy (built
// from the current locale below, since a hook-based default can't live
// in the parameter list). HeroSearch stays a single persistent instance
// across routes (see App.jsx for why), so per-route H1 text has to come
// in as a prop rather than the component being remounted with different
// content.
// visible: the hero is shown on this route. It stays mounted (hidden) everywhere else, and there its
// title must not be an <h1> — every page has its own H1 (SEO: one H1 per page).
export default function HeroSearch({ title, visible = true }) {
  const location = useLocation();
  const isHome = stripLocalePrefix(location.pathname) === '/';
  const { number: waNumber } = useWhatsAppTarget();
  const [photoIndex, setPhotoIndex] = useState(0);
  const { isAuthenticated } = useAuth();
  const { openAuth } = useModals();
  const navigate = useLocalizedNavigate();
  const { t } = useTranslation();
  const pillsRef = useRef(null);
  const photoAlts = t('hero.photoAlts', { returnObjects: true });
  const photo = { src: HERO_PHOTO_SRCS[photoIndex], alt: photoAlts[photoIndex] };

  const heroTitle = title ?? (
    <>
      {t('hero.homeTitlePlain')}{' '}<br />
      <span className="acc">{t('hero.homeTitleAccent')}</span>
    </>
  );

  useEffect(() => {
    setPhotoIndex(Math.floor(Math.random() * HERO_PHOTO_SRCS.length));
  }, []);

  // Mobile-only nudge: the pills row overflows there (see the
  // max-width: 900px rules in global.css). One-shot, not a loop: scrolls
  // all the way to the end to reveal every pill, pauses, then scrolls
  // all the way back to 0 — not to some in-between "peek" position, since
  // anything short of 0 risks partially scrolling Otellər (the first
  // pill) out of view. Resting at 0 already shows as much of the last
  // pill as naturally fits in the remaining width once Otellər and its
  // neighbors are fully in view — nothing if there's no room, however
  // much fits otherwise — without needing a hardcoded peek amount.
  // Stops for good the moment someone actually touches or scrolls it
  // themselves, since it's real navigation, not decoration.
  useEffect(() => {
    const el = pillsRef.current;
    if (!el) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let frameId;
    let stopped = false;
    let phase = 'forward'; // 'forward' -> 'pause' -> 'backward' -> 'done'
    let pauseUntil = 0;
    // Tracked ourselves rather than read back from el.scrollLeft — on iOS
    // Safari a scrollTo() write doesn't necessarily show up on the very
    // next read, which would throw this loop's phase logic off.
    let position = el.scrollLeft;

    const step = (timestamp) => {
      if (stopped) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll > 2) {
        if (phase === 'forward') {
          position = Math.min(maxScroll, position + PILLS_SCROLL_SPEED);
          el.scrollTo({ left: position, behavior: 'auto' });
          if (position >= maxScroll - 0.5) {
            phase = 'pause';
            pauseUntil = timestamp + PILLS_END_PAUSE_MS;
          }
        } else if (phase === 'pause') {
          if (timestamp >= pauseUntil) phase = 'backward';
        } else if (phase === 'backward') {
          position = Math.max(0, position - PILLS_SCROLL_SPEED);
          el.scrollTo({ left: position, behavior: 'auto' });
          if (position <= 0.5) phase = 'done';
        }
      }
      if (phase !== 'done') frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);

    const stop = () => { stopped = true; cancelAnimationFrame(frameId); };
    el.addEventListener('touchstart', stop, { passive: true });
    el.addEventListener('mousedown', stop);
    el.addEventListener('wheel', stop, { passive: true });

    return () => {
      stopped = true;
      cancelAnimationFrame(frameId);
      el.removeEventListener('touchstart', stop);
      el.removeEventListener('mousedown', stop);
      el.removeEventListener('wheel', stop);
    };
  }, []);

  return (
    <>
      <section className="tl-hero">
        <div
          className="tl-hero-photo"
          role="img"
          aria-label={photo.alt}
          style={{ backgroundImage: `url('${photo.src}')` }}
        />
        <div className="tl-hero-bg" />
        <div className="tl-hero-grid" />
        <div className="tl-float tl-float-1">
          🎫 GYD → IST <strong style={{ color: '#1DB47A' }}>{t('hero.floatFlightPrice')}</strong>
        </div>
        <div className="tl-float tl-float-2">{t('hero.floatLabpoint')}</div>
        <div className="tl-hero-content">
          <div className="tl-hero-badge">{PLANE_ICON} {t('hero.badge')}</div>
          {visible ? <h1>{heroTitle}</h1> : <div className="tl-hero-heading">{heroTitle}</div>}
          <p>{t('hero.subtitle')}</p>
          {isHome && (
            <a className="tl-hero-wa" href={waLink(waNumber, t('contact.waGreeting'))} target="_blank" rel="noopener noreferrer">
              {t('contact.waHero')}
            </a>
          )}
        </div>
        {/* Quick-search-type switcher — pinned to the bottom-left of the
            hero, right above the search form. More get added here as they
            go live (next up: "Yanan Turlar" once that integration lands). */}
        <div className="tl-hero-mode-pills" ref={pillsRef}>
          <a href={HOTELS_URL} className="tl-hero-pill tl-hero-pill-accent">{t('hero.pillHotels')}</a>
          {/* Always visible now: logged-out visitors get nudged into
              registering first (that's where their LabPoint balance comes
              from), logged-in ones go straight to the real discounts page. */}
          <button
            type="button"
            className="tl-hero-pill tl-hero-pill-deal"
            onClick={() => (isAuthenticated ? navigate('/endirimler') : openAuth('register'))}
          >
            {t('hero.pillDeals')} {FIRE_ICON}
          </button>
          <Link to="/tours" className="tl-hero-pill">{t('hero.pillTours')}</Link>
          <Link to="/tours?category=Qrup%20Turlar%C4%B1" className="tl-hero-pill">{t('hero.pillGroupTours')}</Link>
          <Link to="/hediyye-karti" className="tl-hero-pill tl-hero-pill-gift">{GIFT_PILL_ICON} {t('hero.pillGiftCard')}</Link>
        </div>
      </section>

      {/* ── FLIGHT SEARCH FORM (sticky) ──
          Filled by the Travelpayouts embed script wired into index.html —
          it renders its own UI into these two divs by id. */}
      <header className="tpwl-search-header" id="search">
        <div className="tpwl-search__wrapper">
          <div className="tpwl__content">
            <div id="tpwl-search" />
          </div>
        </div>
      </header>

      <div className="tpwl-tickets__wrapper">
        <div className="tpwl__content">
          <div id="tpwl-tickets" />
        </div>
      </div>
    </>
  );
}
