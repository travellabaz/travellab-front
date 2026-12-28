import { BASE_URL } from '../data/pageMeta';

// A visa page's Service schema (SEO 2026-12-28): "Almaniya viza dəstəyi", visa support by our TravelAgency
// (index.html's, the same @id), for Azerbaijan.
export default function VizaServiceLd({ name, url }) {
  const service = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name,
    serviceType: 'Visa support',
    url,
    provider: { '@type': 'TravelAgency', '@id': `${BASE_URL}/#organization`, name: 'Travellab', url: `${BASE_URL}/` },
    areaServed: { '@type': 'Country', name: 'AZ' },
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(service) }} />;
}
