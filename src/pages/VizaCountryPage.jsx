import RelatedLinks from '../components/RelatedLinks';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import Link from '../components/LocalizedLink';
import VizaSection from '../sections/VizaSection';
import FaqSection from '../components/FaqSection';
import Breadcrumb from '../components/Breadcrumb';
import SeoBodyText from '../components/SeoBodyText';
import { getVizaCountryBySlug, vizaCountrySlug } from '../data/vizaCountries';
import { getVizaHub } from '../data/vizaHubs';
import VizaHubPage from './VizaHubPage';
import { toAccusative, toGenitive } from '../utils/ruGrammar';
import UpdatedNote from '../components/UpdatedNote';
import { adminSeoUpdatedAt } from '../data/seoTexts';
import VizaServiceLd from '../components/VizaServiceLd';
import { BASE_URL } from '../data/pageMeta';
import { buildLocalizedPath } from '../utils/locale';

// the countries whose H1 stays "BƏƏ vizası", without "viza dəstəyi" (SEO 2026-12-28)
const PLAIN_H1 = new Set(['birlesmis-ereb-emirlikleri', 'rusiya']);

export default function VizaCountryPage() {
  const { t, i18n } = useTranslation();
  const { country: slug } = useParams();
  const country = getVizaCountryBySlug(slug);
  // a visa hub (/viza/vizasiz-olkeler) has the same address shape as a country
  const hub = country ? null : getVizaHub(slug);
  if (hub) return <VizaHubPage hub={hub} />;

  if (!country) {
    return (
      <main className="tpwl-main">
        <section className="tl-page-top">
          <div className="tl-section" style={{ textAlign: 'center', padding: '48px 20px' }}>
            <h1 style={{ fontFamily: "'Geist Sans', sans-serif", fontSize: 20, fontWeight: 800, color: 'var(--tl-navy)', marginBottom: 10 }}>
              {t('viza.countryNotFound')}
            </h1>
            <Link to="/viza" className="tl-btn-book" style={{ display: 'inline-flex', textDecoration: 'none', background: 'var(--tl-green)', color: '#fff' }}>
              {t('viza.seeAllCountries')}
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const countryName = t(`countries.${country.name}`);
  // Russian declines "in/for <country>" phrases (accusative for "виза в
  // Грецию", genitive for "документы для Греции") — countryName itself
  // stays nominative since it's also used bare elsewhere; see
  // utils/ruGrammar.js for why AZ/EN pass through unchanged.
  const countryNameAcc = toAccusative(countryName, i18n.language);
  const countryNameGen = toGenitive(countryName, i18n.language);
  const faq = [
    { q: t('vizaFaq.countryQ1', { country: countryNameAcc }), a: t('vizaFaq.countryA1', { country: countryNameGen }) },
    { q: t('vizaFaq.countryQ2', { country: countryNameAcc }), a: t('vizaFaq.countryA2', { country: countryNameGen }) },
    { q: t('vizaFaq.countryQ3', { country: countryNameAcc }), a: t('vizaFaq.countryA3', { country: countryNameAcc }) },
  ];

  return (
    <main className="tpwl-main">
      <section className="tl-page-top">
        <div className="tl-section" style={{ paddingBottom: 0 }}>
          <Breadcrumb
            items={[
              { name: t('breadcrumb.home'), to: '/' },
              { name: t('nav.viza'), to: '/viza' },
              { name: t('viza.countryPageBreadcrumb', { country: countryNameAcc }) },
            ]}
          />
          {/* the day its CRM text last changed, and the same date as dateModified (SEO 2026-12-27) */}
          <UpdatedNote date={adminSeoUpdatedAt(`/viza/${country.slug}`)} name={t('viza.countryPageBreadcrumb', { country: countryNameAcc })} />
        </div>
      </section>
      {/* "Almaniya vizası — viza dəstəyi" (SEO 2026-12-28), except the pages whose H1 stays as it was */}
      <VizaSection
        initialCountry={country.name}
        heading={t(PLAIN_H1.has(country.slug) ? 'viza.countryPageBreadcrumb' : 'viza.countryPageH1', { country: countryNameAcc })}
      />
      <VizaServiceLd
        name={t('related.visa', { country: countryName })}
        url={`${BASE_URL}${buildLocalizedPath(`/viza/${vizaCountrySlug(country, i18n.language)}`, i18n.language)}`}
      />
      <FaqSection
        tag={t('toursFaq.tag')}
        title={t('viza.countryPageFaqTitle', { country: countryNameAcc })}
        items={faq}
      />
      <section>
        <div className="tl-section">
          <SeoBodyText key={country.name}>
            {faq.map(({ q, a }) => (
              <p key={q}>
                <strong>{q}</strong>
                <br />
                {a}
              </p>
            ))}
          </SeoBodyText>
        </div>
      </section>
      <RelatedLinks country={country.name} self={`/viza/${slug}`} />
    </main>
  );
}
