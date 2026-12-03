import SeoBodyText from './SeoBodyText';
import { seoTextBlocks } from '../data/seoTexts';
import useAdminSeoText from '../hooks/useAdminSeoText';

// The CRM's SEO text of the current page, above the footer. It replaces the page's own built-in
// SEO text (SeoBodyText hides itself when this one exists).
export default function AdminSeoText() {
  const text = useAdminSeoText();
  if (!text) return null;
  return (
    <section className="tl-admin-seo">
      <div className="tl-section">
        <SeoBodyText admin>
          {seoTextBlocks(text).map((block, i) =>
            block.type === 'h2' ? <h2 key={i}>{block.text}</h2> : <p key={i}>{block.text}</p>
          )}
        </SeoBodyText>
      </div>
    </section>
  );
}
