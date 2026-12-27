import { Clock, Newspaper, X } from 'lucide-react';
import { useState } from 'react';
import { NEWS_ARTICLES, type NewsArticle } from '../crexData';

const CATS: Array<'All' | NewsArticle['category']> = [
  'All',
  'ICC',
  'IPL',
  'Women',
  'Stats',
];

export function NewsPanel() {
  const [cat, setCat] = useState<'All' | NewsArticle['category']>('All');
  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(null);

  const visible = NEWS_ARTICLES.filter((a) =>
    cat === 'All' ? true : a.category === cat,
  );
  const featured = visible[0];
  const rest = visible.slice(1);

  return (
    <div className="crex-page">
      <section className="tournament-banner">
        <div className="banner-flex">
          <div>
            <span className="summary-badge">
              <Newspaper size={13} /> Cricket News
            </span>
            <h2>Latest Stories, Previews & Analysis</h2>
            <p className="muted-sm">
              Match reports, league updates, women&apos;s cricket highlights, and data-backed insights.
            </p>
          </div>
          <div className="filter-pills" role="tablist" aria-label="Filter news">
            {CATS.map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={cat === c}
                className={`filter-pill ${cat === c ? 'active' : ''}`}
                onClick={() => setCat(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </section>

      {featured && (
        <article
          className="news-featured"
          style={{ borderLeftColor: featured.accent }}
          onClick={() => setActiveArticle(featured)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter') setActiveArticle(featured); }}
        >
          <div className="news-meta-row">
            <span className="open-badge">{featured.category}</span>
            <span className="news-time">
              <Clock size={12} /> {featured.timeAgo} • {featured.readTime}
            </span>
          </div>
          <h3>{featured.title}</h3>
          <p>{featured.summary}</p>
        </article>
      )}

      <div className="news-grid">
        {rest.map((a) => (
          <article
            key={a.id}
            className="news-card"
            style={{ borderTopColor: a.accent }}
            onClick={() => setActiveArticle(a)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter') setActiveArticle(a); }}
          >
            <div className="news-meta-row">
              <span className="mini-tag">{a.category}</span>
              <span className="news-time">{a.timeAgo}</span>
            </div>
            <h4>{a.title}</h4>
            <p>{a.summary}</p>
            <span className="news-read">{a.readTime} →</span>
          </article>
        ))}
      </div>

      {activeArticle && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => { if (e.target === e.currentTarget) setActiveArticle(null); }}
        >
          <div className="modal-card news-modal">
            <div className="modal-head">
              <span className="open-badge">{activeArticle.category}</span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setActiveArticle(null)}
                aria-label="Close article"
              >
                <X size={18} />
              </button>
            </div>
            <h3>{activeArticle.title}</h3>
            <span className="news-time">
              <Clock size={12} /> {activeArticle.timeAgo} • {activeArticle.readTime}
            </span>
            <p className="news-body-text">{activeArticle.summary}</p>
            <p className="news-body-text">{activeArticle.body}</p>
          </div>
        </div>
      )}
    </div>
  );
}
