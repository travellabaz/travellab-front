import { useTranslation } from 'react-i18next';
import { useWhatsAppTarget } from '../context/WhatsAppTargetContext';
import { waLink } from '../utils/whatsappContact';

const WA_ICON = (
  <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
    <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.75-.72 2-1.41.25-.69.25-1.28.17-1.41-.07-.12-.27-.2-.57-.34M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.93.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.23-9.43 9.44-9.43 2.52 0 4.89.98 6.67 2.77a9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.23 9.43-9.44 9.43m8.03-17.46A11.3 11.3 0 0 0 12.05.72C5.79.72.7 5.81.7 12.07c0 2 .52 3.95 1.52 5.67L.6 23.6l6-1.57a11.3 11.3 0 0 0 5.44 1.39h.01c6.26 0 11.35-5.09 11.35-11.35 0-3.03-1.18-5.88-3.32-8.03" />
  </svg>
);

// WhatsApp on every page, bottom right: a tour's own manager on a tour page, otherwise the
// visitor's remembered manager with the site's greeting
export default function FloatingWhatsApp() {
  const { t } = useTranslation();
  const { target, number } = useWhatsAppTarget();
  const href = target ? waLink(target.phone, target.text) : waLink(number, t('contact.waGreeting'));
  return (
    <a
      className={'tl-wa-float' + (target ? ' tl-wa-float-tour' : '')}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('contact.waButton')}
      title={t('contact.waButton')}
    >
      {WA_ICON}
    </a>
  );
}
