import { useTranslation } from 'react-i18next';
import Breadcrumb from '../components/Breadcrumb';
import Link from '../components/LocalizedLink';
import { OFFICE } from '../data/office';

// A selection page of the SEO team (/hisseli-odenis, /vip-seyahet, SEO review 2026-12-25): H1, a short intro
// and the way to order here; its text and FAQ are the CRM's (AdminSeoText, under the page).
export default function LandingPage({ page }) {
  const { t } = useTranslation();
  const key = `landing.${page}`;
  return (
    <main className="tpwl-main">
      <section className="tl-page-top">
        <div className="tl-section">
          <Breadcrumb items={[{ name: t('tourDetail.home'), to: '/' }, { name: t(`${key}.h1`) }]} />
          <h1 className="tl-title" style={{ marginTop: 12 }}>{t(`${key}.h1`)}</h1>
          <p style={{ maxWidth: 760, color: 'var(--tl-gray-600)', margin: '12px 0 20px' }}>{t(`${key}.intro`)}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <a
              className="tl-btn-book"
              style={{ display: 'inline-flex', textDecoration: 'none', background: 'var(--tl-green)', color: '#fff' }}
              href={`https://wa.me/${OFFICE.phone.replace('+', '')}?text=${encodeURIComponent(t(`${key}.whatsapp`))}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t('landing.write')}
            </a>
            <Link to="/tours" className="tl-btn-book" style={{ display: 'inline-flex', textDecoration: 'none' }}>
              {t('landing.allTours')}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
