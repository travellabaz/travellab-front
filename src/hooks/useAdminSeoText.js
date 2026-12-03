import { useLocation } from 'react-router-dom';
import { adminSeoText } from '../data/seoTexts';
import { getLocaleFromPathname, stripLocalePrefix } from '../utils/locale';

// the CRM's SEO text of the current page and language, or null
export default function useAdminSeoText() {
  const location = useLocation();
  const barePath = stripLocalePrefix(location.pathname).replace(/(.)\/$/, '$1') || '/';
  return adminSeoText(barePath, getLocaleFromPathname(location.pathname));
}
