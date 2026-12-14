import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import Link from '../components/LocalizedLink';
import { HUB_LINKS, hubLinksFor } from '../data/hubLinks';
import { getLocaleFromPathname } from '../utils/locale';

// "Populyar istiqamətlər" on the home page: the hub pages as pills, right under the tours (internal links Google
// follows to the hubs; none on an English page, the hubs have no EN)
export default function PopularHubsSection() {
  const { t } = useTranslation();
  const links = hubLinksFor(HUB_LINKS, getLocaleFromPathname(useLocation().pathname));
  if (!links.length) return null;
  return (
    <section className="tl-popular-hubs">
      <div className="tl-section">
        <h2 className="tl-popular-hubs-title">{t('footer.popular')}</h2>
        <div className="tl-blog-filter tl-popular-hubs-list">
          {links.map((link) => (
            <Link key={link.to} to={link.to} className="tl-blog-filter-pill">
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
