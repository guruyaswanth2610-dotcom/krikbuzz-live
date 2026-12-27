import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NEWS_ARTICLES, TEAMS_DIRECTORY } from '../crexData';
import type { MatchInfo } from '../types';
import { TeamFlag } from './TeamFlag';

interface Props {
  matches: MatchInfo[];
  onClose: () => void;
  onSelectLiveMatch: (matchId: string) => void;
  onNavigate: (page: 'series' | 'teams' | 'fixtures' | 'stats' | 'rankings' | 'news') => void;
}

export function SearchModal({
  matches,
  onClose,
  onSelectLiveMatch,
  onNavigate,
}: Props) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const q = query.trim().toLowerCase();

  const matchedMatches = q
    ? matches.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.teamAShort.toLowerCase().includes(q) ||
          m.teamBShort.toLowerCase().includes(q) ||
          (m.series || '').toLowerCase().includes(q) ||
          m.venue.toLowerCase().includes(q),
      )
    : matches.filter((m) => m.isDemo || m.status === 'live');

  const matchedTeams = q
    ? TEAMS_DIRECTORY.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.short.toLowerCase().includes(q) ||
          t.group.toLowerCase().includes(q) ||
          t.captain.toLowerCase().includes(q),
      )
    : TEAMS_DIRECTORY.slice(0, 6);

  const matchedNews = q
    ? NEWS_ARTICLES.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.summary.toLowerCase().includes(q) ||
          n.category.toLowerCase().includes(q),
      )
    : NEWS_ARTICLES.slice(0, 3);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Search Krikbuzz Live"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal-card search-modal">
        <div className="search-input-row">
          <Search size={17} className="search-icon" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search matches, teams, players, leagues, news…"
            aria-label="Search matches, teams, leagues, news"
          />
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close search"
          >
            <X size={18} />
          </button>
        </div>

        <div className="search-results">
          {matchedMatches.length > 0 && (
            <div className="search-group">
              <div className="sub-label">{q ? 'Matches' : 'Live Now'}</div>
              {matchedMatches.slice(0, 5).map((m) => {
                const isLive = m.isDemo || m.status === 'live';
                return (
                  <button
                    key={m.id}
                    type="button"
                    className="search-row"
                    onClick={() => {
                      if (isLive) onSelectLiveMatch(m.id);
                      else onNavigate('fixtures');
                      onClose();
                    }}
                  >
                    <TeamFlag code={m.teamAFlag} fallbackShort={m.teamAShort} size="sm" />
                    <span className="search-row-title">{m.title}</span>
                    <span className="mini-tag">{isLive ? 'LIVE' : m.status.toUpperCase()}</span>
                  </button>
                );
              })}
            </div>
          )}

          {matchedTeams.length > 0 && (
            <div className="search-group">
              <div className="sub-label">Teams</div>
              {matchedTeams.slice(0, 5).map((t) => (
                <button
                  key={`${t.group}-${t.short}`}
                  type="button"
                  className="search-row"
                  onClick={() => {
                    onNavigate('teams');
                    onClose();
                  }}
                >
                  <TeamFlag code={t.flag} fallbackShort={t.short} size="sm" />
                  <span className="search-row-title">{t.name}</span>
                  <span className="mini-tag">{t.group}</span>
                </button>
              ))}
            </div>
          )}

          {matchedNews.length > 0 && (
            <div className="search-group">
              <div className="sub-label">News</div>
              {matchedNews.slice(0, 3).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className="search-row"
                  onClick={() => {
                    onNavigate('news');
                    onClose();
                  }}
                >
                  <span className="search-row-title">{n.title}</span>
                  <span className="mini-tag">{n.category}</span>
                </button>
              ))}
            </div>
          )}

          {matchedMatches.length === 0 &&
            matchedTeams.length === 0 &&
            matchedNews.length === 0 && (
              <div className="empty-state sm">No results found for &ldquo;{query}&rdquo;.</div>
            )}
        </div>
      </div>
    </div>
  );
}
