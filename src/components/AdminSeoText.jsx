import { useTranslation } from 'react-i18next';
import SeoBodyText from './SeoBodyText';
import FaqSection from './FaqSection';
import { seoTextBlocks, inlineParts } from '../data/seoTexts';
import { useAdminSeoEntry } from '../hooks/useAdminSeoText';

const Inline = ({ text }) =>
  inlineParts(text).map((part, i) => (part.bold ? <strong key={i}>{part.text}</strong> : <span key={i}>{part.text}</span>));

// The CRM's SEO content of the current page, above the footer: its FAQ (with FAQPage schema) and
// its text. They replace the page's own FAQ and built-in SEO text (FaqSection and SeoBodyText
// hide themselves when the CRM has one).
export default function AdminSeoText() {
  const { t } = useTranslation();
  const entry = useAdminSeoEntry();
  if (!entry || (!entry.text && entry.faq.length === 0)) return null;
  return (
    <>
      {entry.faq.length > 0 && <FaqSection admin tag={t('toursFaq.tag')} title={t('seoFaqTitle')} items={entry.faq} />}
      {entry.text && (
        <section className="tl-admin-seo">
          <div className="tl-section">
            <SeoBodyText admin>
              {seoTextBlocks(entry.text).map((block, i) =>
                block.type === 'h2' ? (
                  <h2 key={i}>{block.text}</h2>
                ) : block.type === 'ul' || block.type === 'ol' ? (
                  <block.type key={i}>
                    {block.items.map((item, j) => (
                      <li key={j}><Inline text={item} /></li>
                    ))}
                  </block.type>
                ) : (
                  <p key={i}><Inline text={block.text} /></p>
                )
              )}
            </SeoBodyText>
          </div>
        </section>
      )}
    </>
  );
}
