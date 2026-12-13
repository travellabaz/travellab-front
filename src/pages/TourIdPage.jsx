import { Navigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import TourDetailPage from './TourDetailPage';
import TourItineraryPage from './TourItineraryPage';
import TourRoutePage from './TourRoutePage';
import TourHubPage from './TourHubPage';
import { getTourHub } from '../data/tourHubs';
import { archivePathForPost, getLiveRoute, routeSlugForPost } from '../data/tourRoutes';
import { buildLocalizedPath } from '../utils/locale';

// /tours/:id is either a route's permanent page (/tours/istanbul-turu) or an old Instagram tour page
// (/tours/18023530511957484). An old page whose route is live, or whose route went to the archive,
// leads to its new address here too (the server answers it with a 301, see prerender.mjs).
function newAddress(id, lang) {
  const slug = routeSlugForPost(id);
  const target = slug ? `/tours/${slug}` : archivePathForPost(id);
  return target ? buildLocalizedPath(target, lang) : null;
}

export default function TourIdPage() {
  const { id } = useParams();
  const { i18n } = useTranslation();
  const hub = getTourHub(id);
  if (hub) return <TourHubPage hub={hub} />;
  if (getLiveRoute(id)) return <TourRoutePage slug={id} />;
  const target = newAddress(id, i18n.language);
  if (target) return <Navigate to={target} replace />;
  return <TourDetailPage />;
}

export function TourItineraryIdPage() {
  const { id } = useParams();
  const { i18n } = useTranslation();
  const target = newAddress(id, i18n.language);
  if (target) return <Navigate to={target} replace />;
  return <TourItineraryPage />;
}
