// The site's own WhatsApp entry points (floating button, home hero): one of the five tour
// managers, picked at random once and remembered, so a returning visitor reaches the same person.
export const SITE_WA_NUMBERS = ['994513433665', '994516383665', '994516413665', '994516263665', '994516103665'];
export const SITE_PHONE = '994513433665';
const STORAGE_KEY = 'tl_wa_number';

export function visitorWaNumber() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && SITE_WA_NUMBERS.includes(saved)) return saved;
    const picked = SITE_WA_NUMBERS[Math.floor(Math.random() * SITE_WA_NUMBERS.length)];
    window.localStorage.setItem(STORAGE_KEY, picked);
    return picked;
  } catch {
    return SITE_WA_NUMBERS[Math.floor(Math.random() * SITE_WA_NUMBERS.length)];
  }
}

// a wa.me link, the form GTM's whatsapp_click trigger listens for
export function waLink(number, text) {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
