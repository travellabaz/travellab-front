import { useTranslation } from 'react-i18next';
import Breadcrumb from '../components/Breadcrumb';
import Link from '../components/LocalizedLink';
import { LIVE_ROUTE_SLUGS } from '../data/tourRoutes';
import { TOUR_SEARCH_COUNTRIES } from '../data/tourSearchCountries';
import { getFlightRouteBySlug } from '../data/flightRoutes';
import { BLOG_POSTS, postSlugForLocale, isPostAvailableInLocale } from '../data/blog';
import { getVizaCountryBySlug, vizaCountrySlug } from '../data/vizaCountries';
import UpdatedNote from '../components/UpdatedNote';
import { adminSeoUpdatedAt } from '../data/seoTexts';
import VizaServiceLd from '../components/VizaServiceLd';
import { BASE_URL } from '../data/pageMeta';
import { buildLocalizedPath } from '../utils/locale';

const SEARCH_SLUGS = new Set(TOUR_SEARCH_COUNTRIES.map((c) => c.slug));

// a table link leads only to a page this build has (a route page between builds may be gone)
function pageExists(to) {
  let m = /^\/tours\/search\/([^/]+)$/.exec(to);
  if (m) return SEARCH_SLUGS.has(m[1]);
  m = /^\/ucuslar\/([^/]+)$/.exec(to);
  if (m) return !!getFlightRouteBySlug(m[1]);
  m = /^\/tours\/([^/]+)$/.exec(to);
  if (m) return LIVE_ROUTE_SLUGS.has(m[1]);
  m = /^\/viza\/([^/]+)$/.exec(to);
  if (m) return !!getVizaCountryBySlug(m[1]);
  return true;
}

// a visa page in its language's own slug (/ru/viza/indiya), not through the 301 of the AZ one
function localTarget(to, lang) {
  const m = /^\/viza\/([^/]+)$/.exec(to);
  const country = m && getVizaCountryBySlug(m[1]);
  return country ? `/viza/${vizaCountrySlug(country, lang)}` : to;
}

// A visa hub (/viza/vizasiz-olkeler): H1, intro and the countries' table from src/data/vizaHubs.js; the
// sections after it and the FAQ are the CRM's text under the page (AdminSeoText, App.jsx).
export default function VizaHubPage({ hub }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'ru' ? 'ru' : 'az';
  const pick = (value) => value[lang] || value.az;
  const article = hub.article && BLOG_POSTS.find((p) => p.slug === hub.article.slug);

  return (
    <main className="tpwl-main">
      <section className="tl-page-top">
        <div className="tl-section">
          <Breadcrumb items={[{ name: t('tourDetail.home'), to: '/' }, { name: t('nav.viza'), to: '/viza' }, { name: pick(hub.h1) }]} />
          <h1 className="tl-title" style={{ marginTop: 12 }}>{pick(hub.h1)}</h1>
          {hub.service && <VizaServiceLd name={pick(hub.service)} url={`${BASE_URL}${buildLocalizedPath(`/viza/${hub.slug}`, lang)}`} />}
          <UpdatedNote date={adminSeoUpdatedAt(`/viza/${hub.slug}`)} name={pick(hub.h1)} />
          <p className="tl-viza-hub-intro">{pick(hub.intro)}</p>

          {hub.countryList && (
            <div className="tl-viza-hub-countries">
              <h2 className="tl-tourp-h2">{pick(hub.countryList.title)}</h2>
              <p className="tl-viza-hub-intro">{pick(hub.countryList.names)}</p>
              <p className="tl-viza-hub-intro">
                {pick(hub.countryList.linksTitle)}{' '}
                {hub.countryList.links
                  .map((link) => ({ link, country: getVizaCountryBySlug(link.slug) }))
                  .filter(({ country }) => country)
                  .map(({ link, country }, i) => (
                    <span key={link.slug}>
                      {i > 0 && ', '}
                      <Link to={`/viza/${vizaCountrySlug(country, lang)}`}>{pick(link.label)}</Link>
                    </span>
                  ))}
                .
              </p>
            </div>
          )}

          {hub.rows && (
          <>
          <h2 className="tl-tourp-h2">{pick(hub.tableTitle)}</h2>
          <div className="tl-viza-hub-table-wrap">
            <table className="tl-viza-hub-table">
              <thead>
                <tr>
                  {pick(hub.columns).map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {hub.rows.map((row) => {
                  const links = row.links.filter((l) => pageExists(l.to));
                  return (
                    <tr key={row.country.az}>
                      <td>{pick(row.country)}</td>
                      {row.format && <td data-label={pick(hub.columns)[1]}>{pick(row.format)}</td>}
                      <td data-label={pick(hub.columns)[row.format ? 2 : 1]}>{pick(row.stay)}</td>
                      <td data-label={pick(hub.columns)[row.format ? 3 : 2]}>
                        {links.length
                          ? links.map((l, i) => (
                              <span key={l.to}>
                                {i > 0 && ', '}
                                <Link to={localTarget(l.to, lang)}>{pick(l.label)}</Link>
                              </span>
                            ))
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {(hub.notes || []).map((note) => (
            <p key={note.az} className="tl-viza-hub-note">
              <strong>{pick(note)}</strong>{' '}
              {note.link && pageExists(note.link.to) && <Link to={localTarget(note.link.to, lang)}>{pick(note.link.label)} →</Link>}
            </p>
          ))}
          <p className="tl-viza-hub-source">{pick(hub.source)}</p>
          </>
          )}
          {article && (
            <p className="tl-viza-hub-source">
              {/* an article without this language's version: its AZ page (a plain link, no language prefix) */}
              {isPostAvailableInLocale(article, lang) ? (
                <Link to={`/blog/${postSlugForLocale(article, lang)}`}>{pick(hub.article.label)} →</Link>
              ) : (
                <a href={`/blog/${article.slug}`}>{pick(hub.article.label)} →</a>
              )}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
