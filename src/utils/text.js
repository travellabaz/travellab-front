export function truncate(str, max) {
  if (!str) return '';
  return str.length > max ? str.slice(0, max).trim() + '…' : str;
}

// Instagram captions carry flags and other emoji; Windows shows a flag as two letters ("th", "us"),
// so tour titles (H1, <title>, cards) are plain text
export function stripEmoji(text) {
  return (text || '')
    .replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{200D}\u{20E3}]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s\-–—|:,.!]+/, '')
    .trim();
}

export function withPlainTitle(tour) {
  return tour && tour.title ? { ...tour, title: stripEmoji(tour.title) } : tour;
}
