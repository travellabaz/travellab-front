import { useTranslation } from 'react-i18next';
import Breadcrumb from '../components/Breadcrumb';
import { OFFICE, officeAddress } from '../data/office';

// /elaqe: the office's address, map, phone, e-mail and hours, the same as the Google profile
export default function ContactPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(OFFICE.mapQuery)}&output=embed`;
  const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(OFFICE.mapQuery)}`;
  return (
    <main className="tpwl-main">
      <section className="tl-page-top">
        <div className="tl-section">
          <Breadcrumb items={[{ name: t('tourDetail.home'), to: '/' }, { name: t('contactPage.title') }]} />
          <h1 className="tl-title" style={{ marginTop: 12 }}>{t('contactPage.title')}</h1>
          <p style={{ maxWidth: 720, color: 'var(--tl-gray-600)', margin: '12px 0 24px' }}>{t('contactPage.intro')}</p>
          <div className="tl-contact-grid">
            <dl className="tl-contact-list">
              <dt>{t('footer.address')}</dt>
              <dd>
                <a href={mapLink} target="_blank" rel="noopener noreferrer">{officeAddress(lang)}</a>
              </dd>
              <dt>{t('contactPage.phone')}</dt>
              <dd>
                <a href={`tel:${OFFICE.phone}`}>{OFFICE.phoneText}</a>
                {' · '}
                <a href={`https://wa.me/${OFFICE.phone.replace('+', '')}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
              </dd>
              <dt>{t('footer.mailAddress')}</dt>
              <dd>
                <a href={`mailto:${OFFICE.email}`}>{OFFICE.email}</a>
              </dd>
              <dt>{t('contactPage.hours')}</dt>
              <dd>
                {t('contactPage.weekdays')}
                <br />
                {t('contactPage.saturday')}
              </dd>
            </dl>
            <iframe
              className="tl-contact-map"
              title={officeAddress(lang)}
              src={mapSrc}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>
    </main>
  );
}
