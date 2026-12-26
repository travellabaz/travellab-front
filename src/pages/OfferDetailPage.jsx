import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Link from '../components/LocalizedLink';
import { useModals } from '../context/ModalContext';
import { usePageWhatsApp } from '../context/WhatsAppTargetContext';
import { isMobile, pickManager, formatManagerNumber } from '../utils/managers';
import { formatPrice } from '../utils/price';
import { offerGradient } from '../utils/offerVisual';
import { cdnImage } from '../utils/cdnImage';
import { buildPlainTourRequest, buildTourRequestWaText, generateRequestCode } from '../utils/tourPackage';
import { postTourRequest } from '../api/tourRequests';
import OfferCard, { formatOfferDate } from '../components/OfferCard';
import InstallmentCalculator from '../components/InstallmentCalculator';
import Breadcrumb from '../components/Breadcrumb';
import TourStickyBar from '../components/TourStickyBar';
import { WA_ICON } from '../components/TravelProductsCrossSell';

// Kompas's meal codes, the board basis of the room
const MEAL_KEYS = { RO: 'ro', OB: 'ro', BB: 'bb', HB: 'hb', FB: 'fb', AI: 'ai', UAI: 'uai' };

// Kompas writes hotel names in capitals: "TBILISI CENTRALI" -> "Tbilisi Centrali"
const titleCase = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/(^|[\s\-(/'"])(\p{L})/gu, (m, sep, ch) => sep + ch.toUpperCase());

// a stable number for the offer (the request API takes digits): its dates, length and a hash of the rest
function offerRequestId(offer) {
  const key = [offer.hotelName, offer.room, offer.meal, offer.price, offer.currency].join('|');
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) % 100000;
  return `9${offer.checkIn || '0'}${String(offer.nights || 0).padStart(2, '0')}${String(hash).padStart(5, '0')}`;
}

const icon = (children) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);
const ICONS = {
  calendar: icon(<><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>),
  pin: icon(<><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></>),
  moon: icon(<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />),
  plane: icon(<path d="M17.8 19.2 16 11l3.5-3.5a2.1 2.1 0 0 0-3-3L13 8 4.8 6.2a.5.5 0 0 0-.5.8L8 11l-3 3H3l-1 1 3 2 2 3 1-1v-2l3-3 3.9 3.7a.5.5 0 0 0 .8-.5Z" />),
  hotel: icon(<><path d="M3 21V6a1 1 0 0 1 1-1h4v16" /><path d="M16 21v-11a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v11" /><path d="M8 21h13M8 8h4M8 12h4M8 16h4" /></>),
  bed: icon(<path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8M2 16h20M6 10V7a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />),
  meal: icon(<path d="M3 2v7a3 3 0 0 0 6 0V2M6 2v20M18 15V2a4 4 0 0 0-4 4v6a3 3 0 0 0 3 3h1Zm0 0v7" />),
  card: icon(<><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></>),
  shield: icon(<><path d="M12 2 4 5v6c0 5 3.4 8.4 8 11 4.6-2.6 8-6 8-11V5Z" /><path d="m9 12 2 2 4-4" /></>),
  users: icon(<><path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>),
  clock: icon(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></>),
};

// A live Kompas offer (hotel + flight from Baku, a search's result), laid out like a tour route page:
// photos, what is in it, the price card with "WhatsApp yaz" / "Sorğu göndər", the installments, and the
// search's other offers (this hotel's other dates and rooms, other hotels near its price). The offer comes
// in the router state from OfferCard: results are not stored, a fresh link has nothing to show.
export default function OfferDetailPage() {
  const { t } = useTranslation();
  const { state } = useLocation();
  const offer = state?.offer;
  const photos = state?.photos || [];
  const alternatives = state?.alternatives || [];
  const { openManagerContact } = useModals();
  const [manager, setManager] = useState(pickManager);
  const requestCode = useMemo(() => generateRequestCode(), [offer]);
  const [photoIdx, setPhotoIdx] = useState(0);

  useEffect(() => {
    if (offer) setManager(pickManager());
    setPhotoIdx(0);
  }, [offer]);

  const hotelName = offer ? titleCase(offer.hotelName || offer.tourTitle) : '';
  const nightsText = offer?.nights ? t('offerDetail.nights', { n: offer.nights }) : '';
  const dateText =
    offer?.checkIn && offer?.checkOut ? `${formatOfferDate(offer.checkIn)} — ${formatOfferDate(offer.checkOut)}` : formatOfferDate(offer?.checkIn);
  const waMessage = offer
    ? [
        t('offerDetail.waIntro'),
        hotelName,
        [dateText, nightsText, offer.room, offer.meal].filter(Boolean).join(' · '),
        offer.price != null ? formatPrice(offer.price, offer.currency) : null,
        t('tourPackage.waCode', { code: requestCode }),
      ]
        .filter(Boolean)
        .join('\n')
    : null;

  // the floating WhatsApp button writes about this offer too
  usePageWhatsApp(offer ? manager?.number : null, waMessage);

  if (!offer) {
    return (
      <main className="tpwl-main">
        <section className="tl-page-top">
          <div className="tl-section" style={{ textAlign: 'center', padding: '48px 20px' }}>
            <h1 style={{ fontFamily: "'Geist Sans', sans-serif", fontSize: 20, fontWeight: 800, color: 'var(--tl-navy)', marginBottom: 10 }}>
              {t('offerDetail.notFoundTitle')}
            </h1>
            <p style={{ fontSize: 14, color: 'var(--tl-gray-600)', marginBottom: 20 }}>{t('offerDetail.notFoundDesc')}</p>
            <Link to="/tours/search" className="tl-btn-book" style={{ display: 'inline-flex', textDecoration: 'none', background: 'var(--tl-green)', color: '#fff' }}>
              {t('offerDetail.backToSearch')}
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const price = offer.price != null ? { amount: offer.price, currency: offer.currency } : null;
  const cashback = price ? Math.max(1, Math.round(price.amount * 0.01)) : null;
  const mealKey = MEAL_KEYS[String(offer.meal || '').toUpperCase()];
  const mealText = mealKey ? t(`offerDetail.meals.${mealKey}`) : offer.meal;
  const withFlight = /из\s+баку|gds|azal|рейс|flight/i.test(offer.tourTitle || '');
  const place = titleCase(offer.resortTown || '');
  const waHref = `https://wa.me/${manager.number}?text=${encodeURIComponent(waMessage)}`;

  // the offer's photos: the one its card showed first, then the search's pool
  const gallery = [...new Set([offer.photoUrl, ...photos].filter(Boolean))].slice(0, 5);
  const heroPhoto = gallery[photoIdx] || gallery[0] || null;

  // a request to the managers' Telegram group (as on a tour page), then the manager's WhatsApp
  const request = buildPlainTourRequest(
    { id: offerRequestId(offer), title: `${hotelName}${place ? `, ${place}` : ''}${nightsText ? ` — ${nightsText}` : ''}` },
    {
      code: requestCode,
      kind: 'interest',
      hotel: [hotelName, offer.room, mealText].filter(Boolean).join(' · '),
      dates: dateText || null,
      price,
      manager: { name: manager.name, phone: manager.number },
    }
  );
  request.tourUrl = null;
  const sendRequest = () => {
    postTourRequest(request);
    window.open(`https://wa.me/${manager.number}?text=${encodeURIComponent(buildTourRequestWaText(request, t))}`, '_blank');
  };
  const announce = () => postTourRequest(request);

  const included = [
    withFlight && { icon: ICONS.plane, text: t('offerDetail.inclFlight') },
    { icon: ICONS.hotel, text: [hotelName, offer.star ? '★'.repeat(offer.star) : null, nightsText].filter(Boolean).join(' · ') },
    offer.room && { icon: ICONS.bed, text: titleCase(offer.room) },
    mealText && { icon: ICONS.meal, text: mealText },
    { icon: ICONS.card, text: t('offerDetail.inclInstallments') },
  ].filter(Boolean);

  const priceCard = price && (
    <div className="tl-tourp-total">
      <div>
        <span className="tl-tourp-total-label">{t('tourDetail.totalPrice')}</span>
        <strong>{formatPrice(price.amount, price.currency)}</strong>
        <span className="tl-offer-price-note">{t('offerDetail.priceNote')}</span>
      </div>
      {cashback != null && (
        <span className="tl-tourp-cashback" style={{ cursor: 'default' }}>
          +{cashback} {price.currency} {t('tourDetail.cashback')}
        </span>
      )}
    </div>
  );

  const ctaButtons = (
    <div className="tl-tourp-cta">
      {isMobile() ? (
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={announce}
          className="tl-btn-book"
          style={{ display: 'inline-flex', textDecoration: 'none', background: 'var(--tl-green)', color: '#fff', padding: '13px 26px' }}
        >
          {t('common.waWrite')}
        </a>
      ) : (
        <button
          type="button"
          onClick={() => openManagerContact(manager)}
          className="tl-btn-book"
          style={{ border: 'none', cursor: 'pointer', background: 'var(--tl-green)', color: '#fff', padding: '13px 26px' }}
        >
          {t('common.call')}
        </button>
      )}
    </div>
  );

  const managerLine = (
    <p className="tl-offer-manager">
      {t('common.manager')}: {manager.name} — {formatManagerNumber(manager.number)}
    </p>
  );

  const requestCard = (
    <div className="tl-tourp-wachange">
      <h3>{t('offerDetail.requestTitle')}</h3>
      <p>{t('offerDetail.requestDesc')}</p>
      <button type="button" className="tl-tourp-wachange-btn" style={{ border: 'none', cursor: 'pointer', width: '100%' }} onClick={sendRequest}>
        {WA_ICON}
        {t('offerDetail.requestBtn')}
      </button>
    </div>
  );

  const trustBadges = (
    <div className="tl-tourp-trust">
      <span>{ICONS.shield}{t('tourDetail.trustSafe')}</span>
      <span>{ICONS.users}{t('tourDetail.trustPartners')}</span>
      <span>{ICONS.clock}{t('tourDetail.trustSupport')}</span>
    </div>
  );

  const sameHotel = alternatives.filter((o) => o.hotelName === offer.hotelName);
  const otherHotels = alternatives.filter((o) => o.hotelName !== offer.hotelName);
  const nextList = [offer, ...alternatives];
  const conditions = t('offerDetail.conditions', { returnObjects: true });

  return (
    <main className="tpwl-main">
      <section className="tl-page-top">
        <div className="tl-section">
          <Breadcrumb
            items={[
              { name: t('tourDetail.home'), to: '/' },
              { name: t('tourSearch.tourSearchCrumb'), to: '/tours/search' },
              { name: hotelName },
            ]}
          />

          <div className="tl-tourp">
            <div className="tl-tourp-layout">
              <div className="tl-tourp-main">
                {heroPhoto ? (
                  <div className="tl-tourp-hero" role="img" aria-label={hotelName} style={{ backgroundImage: `url('${cdnImage(heroPhoto, 1200)}')` }} />
                ) : (
                  <div className="tl-tourp-hero tl-offer-hero-empty" style={{ background: offerGradient(offer.hotelName) }}>
                    <div className="tl-offer-img-content">
                      {offer.star ? <div className="tl-offer-img-star">{'★'.repeat(offer.star)}</div> : null}
                      <div className="tl-offer-img-place">{place || hotelName}</div>
                    </div>
                  </div>
                )}
                {gallery.length > 1 && (
                  <div className="tl-offer-thumbs">
                    {gallery.map((url, i) => (
                      <button
                        type="button"
                        key={url}
                        className={'tl-offer-thumb' + (i === photoIdx ? ' active' : '')}
                        onClick={() => setPhotoIdx(i)}
                        aria-label={`${hotelName} ${i + 1}`}
                      >
                        <img src={cdnImage(url, 240)} alt="" loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}

                <h1 className="tl-tourp-title">
                  {hotelName}
                  {offer.star ? <span className="tl-offer-stars"> {'★'.repeat(offer.star)}</span> : null}
                </h1>

                <div className="tl-tourp-meta">
                  {dateText && <span>{ICONS.calendar}{dateText}</span>}
                  {place && <span>{ICONS.pin}{place}</span>}
                  {nightsText && <span>{ICONS.moon}{nightsText}</span>}
                  {withFlight && <span>{ICONS.plane}{t('offerDetail.fromBaku')}</span>}
                </div>

                <div className="tl-tourp-mobile-only">{priceCard}</div>

                <div className="tl-tourp-block">
                  <h2 className="tl-tourp-h2">{t('tourDetail.includedTitle')}</h2>
                  <div className="tl-tourp-incl">
                    {included.map((it, i) => (
                      <div className="tl-tourp-incl-item" key={i}>
                        <span className="tl-tourp-incl-ico">{it.icon}</span>
                        <span>{it.text}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {price && (
                  <div className="tl-tourp-block">
                    <InstallmentCalculator basePrice={price.amount} currency={price.currency} />
                  </div>
                )}

                <div className="tl-tourp-block">
                  <h2 className="tl-tourp-h2">{t('tourDetail.conditionsTitle')}</h2>
                  <ul className="tl-tourp-conditions">
                    {(Array.isArray(conditions) ? conditions : []).map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                  {offer.tourTitle && <p className="tl-offer-package">{offer.tourTitle}</p>}
                </div>

                <div className="tl-tourp-mobile-only">
                  {requestCard}
                  {managerLine}
                </div>
              </div>

              <div className="tl-tourp-sidebar-col">
                <div className="tl-tourp-sidebar tl-tourp-desktop-only">
                  {priceCard}
                  {ctaButtons}
                  {managerLine}
                </div>
                <div className="tl-tourp-sidebar tl-tourp-desktop-only">
                  {requestCard}
                  {trustBadges}
                </div>
              </div>
            </div>
          </div>

          {sameHotel.length > 0 && (
            <div className="tl-tourp-similar">
              <h2 className="tl-tourp-h2">{t('offerDetail.sameHotelTitle')}</h2>
              <div className="tl-pkg-grid">
                {sameHotel.map((o, i) => (
                  <OfferCard key={`s${i}`} offer={o} photos={photos} alternatives={nextList} />
                ))}
              </div>
            </div>
          )}
          {otherHotels.length > 0 && (
            <div className="tl-tourp-similar">
              <h2 className="tl-tourp-h2">{t('offerDetail.otherHotelsTitle')}</h2>
              <div className="tl-pkg-grid">
                {otherHotels.map((o, i) => (
                  <OfferCard key={`o${i}`} offer={o} photos={photos} alternatives={nextList} />
                ))}
              </div>
            </div>
          )}
          <p style={{ marginTop: 24 }}>
            <Link to="/tours/search">← {t('offerDetail.backToSearch')}</Link>
          </p>
        </div>
      </section>

      <TourStickyBar price={price} cashback={cashback} waHref={waHref} onWaClick={announce} packageSummary={null} onPackageRequest={() => {}} />
    </main>
  );
}
