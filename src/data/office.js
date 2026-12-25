// The office as Google, 2GIS and Yandex have it (SEO review 2026-12-25): the footer, /elaqe and the
// TravelAgency schema in index.html say the same. Change all of them together.
export const OFFICE = {
  street: { az: 'Cəfər Cabbarlı küçəsi 40', ru: 'ул. Джафара Джаббарлы 40', en: '40 Jafar Jabbarli Street' },
  building: 'Caspian Business Center',
  city: { az: 'Bakı', ru: 'Баку', en: 'Baku' },
  phone: '+994513433665',
  phoneText: '+994 51 343 36 65',
  email: 'info@travellab.az',
  // a Google Maps link and embed by the address, no API key
  mapQuery: 'Travellab, Cəfər Cabbarlı küçəsi 40, Caspian Business Center, Bakı',
};

export const officeAddress = (lang) => {
  const l = lang === 'ru' || lang === 'en' ? lang : 'az';
  return `${OFFICE.street[l]}, ${OFFICE.building}, ${OFFICE.city[l]}`;
};
