import { useLocation } from 'react-router-dom';
import { adminSeoEntry } from '../data/seoTexts';
import { getLocaleFromPathname, stripLocalePrefix } from '../utils/locale';

// the CRM's SEO content of the current page and language ({ title, description, text, faq }), or null
export function useAdminSeoEntry() {
  const location = useLocation();
  const barePath = stripLocalePrefix(location.pathname).replace(/(.)\/$/, '$1') || '/';
  return adminSeoEntry(barePath, getLocaleFromPathname(location.pathname));
}

// the CRM's SEO text of the current page and language, or null
export default function useAdminSeoText() {
  return useAdminSeoEntry()?.text || null;
}
