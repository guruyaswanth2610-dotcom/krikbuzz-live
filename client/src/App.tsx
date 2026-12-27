import {
  BarChart3,
  Bot,
  Calendar,
  ChevronDown,
  ClipboardList,
  LogOut,
  MessageSquare,
  Radio,
  Search,
  Shield,
  Trophy,
  User as UserIcon,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { AdminDrawer } from './components/AdminDrawer';
import { AppLogo } from './components/AppLogo';
import { AskPanel } from './components/AskPanel';
import { AuthModal } from './components/AuthModal';
import { BallFeed } from './components/BallFeed';
import { ChatPanel } from './components/ChatPanel';
import { LeaguesPanel } from './components/LeaguesPanel';
import { MatchCarousel } from './components/MatchCarousel';
import { MatchesStandingsPanel } from './components/MatchesStandingsPanel';
import { NewsPanel } from './components/NewsPanel';
import { PredictionsPanel } from './components/PredictionsPanel';
import { RankingsPanel } from './components/RankingsPanel';
import { Scoreboard, type EventOverlay } from './components/Scoreboard';
import { ScorecardTab } from './components/ScorecardTab';
import { SearchModal } from './components/SearchModal';
import { StatsCornerPanel } from './components/StatsCornerPanel';
import { TeamComparison } from './components/TeamComparison';
import { TeamsPanel } from './components/TeamsPanel';
import type {
  AskMessage,
  BallOutcome,
  BallRecord,
  Bucket,
  ChatMessage,
  InningsSummary,
  LeaderboardEntry,
  MatchInfo,
  Prediction,
  Scorecard,
  StandingRow,
  TeamRankingRow,
  User,
} from './types';
import { useMatchSocket } from './useMatchSocket';

const DEFAULT_MATCH_ID = 'demo';
const TOKEN_KEY = 'krikbuzz_token';
const SCORE_CACHE_KEY = 'krikbuzz_offline_snapshot';

type AppPage =
  | 'live'
  | 'series'
  | 'teams'
  | 'fixtures'
  | 'stats'
  | 'rankings'
  | 'news';
type LeftTab = 'feed' | 'scorecard' | 'compare';
type RightTab = 'predict' | 'chat' | 'ask';
type MobileTab = 'feed' | 'scorecard' | 'compare' | 'predict' | 'chat' | 'ask';

export function App() {
  const [matchId, setMatchId] = useState<string>(DEFAULT_MATCH_ID);
  const [match, setMatch] = useState<MatchInfo | null>(null);
  const [scorecard, setScorecard] = useState<Scorecard | null>(null);
  const [balls, setBalls] = useState<BallRecord[]>([]);
  const [summaries, setSummaries] = useState<InningsSummary[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [askMessages, setAskMessages] = useState<AskMessage[]>([]);

  const [page, setPage] = useState<AppPage>('live');
  const [tournamentMatches, setTournamentMatches] = useState<MatchInfo[]>([]);
  const [iplYear, setIplYear] = useState<number>(2026);
  const [iplTable, setIplTable] = useState<{
    tournament: string;
    year: number;
    availableYears: number[];
    champion: string | null;
    standings: StandingRow[];
    rankings: TeamRankingRow[];
  }>({
    tournament: 'IPL 2026 Points Table',
    year: 2026,
    availableYears: [2027, 2026, 2025, 2024, 2023],
    champion: null,
    standings: [],
    rankings: [],
  });
  const [iccTable, setIccTable] = useState<{
    tournament: string;
    standings: StandingRow[];
    rankings: TeamRankingRow[];
  }>({
    tournament: 'ICC International Standings 2026',
    standings: [],
    rankings: [],
  });
  const [standingsLoading, setStandingsLoading] = useState(false);

  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_KEY),
  );
  const [user, setUser] = useState<User | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowSearch(true);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onShortcut);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onShortcut);
    };
  }, []);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [readyForWs, setReadyForWs] = useState(false);

  const [leftTab, setLeftTab] = useState<LeftTab>('feed');
  const [rightTab, setRightTab] = useState<RightTab>('predict');
  const [mobileTab, setMobileTab] = useState<MobileTab>('feed');

  const [toast, setToast] = useState<{ text: string; kind: 'wicket' | 'info' } | null>(null);
  const [eventOverlay, setEventOverlay] = useState<EventOverlay | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const notificationsRef = useRef(false);
  const lastSeqRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const overlayTimerRef = useRef<number | null>(null);

  const triggerEventOverlay = useCallback((ball: BallRecord) => {
    let next: EventOverlay | null = null;
    if (ball.isWicket) {
      next = {
        key: ball.seq,
        kind: 'wicket',
        title: 'WICKET!',
        subtitle: `${ball.wicketPlayer || ball.batter} out • ${ball.wicketType || 'wicket'}`,
      };
    } else if (ball.runsBat === 6) {
      next = {
        key: ball.seq,
        kind: 'six',
        title: 'SIX!',
        subtitle: `${ball.batter} • massive maximum off ${ball.bowler}`,
      };
    } else if (ball.runsBat === 4) {
      next = {
        key: ball.seq,
        kind: 'four',
        title: 'FOUR!',
        subtitle: `${ball.batter} • boundary off ${ball.bowler}`,
      };
    }
    if (!next) return;
    setEventOverlay(next);
    if (overlayTimerRef.current) clearTimeout(overlayTimerRef.current);
    overlayTimerRef.current = window.setTimeout(() => setEventOverlay(null), 1900);
  }, []);

  const showToast = useCallback((text: string, kind: 'wicket' | 'info' = 'info') => {
    setToast({ text, kind });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  // Validate saved token on mount
  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }
    api
      .me(token)
      .then((res) => setUser(res.user))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
      });
  }, [token]);

  // Load user's predictions when signed in
  const refreshPredictions = useCallback(async () => {
    if (!token) {
      setPredictions([]);
      return;
    }
    try {
      const res = await api.getPredictions(matchId, token);
      setPredictions(res.predictions);
    } catch {
      // ignore transient error
    }
  }, [token, matchId]);

  useEffect(() => {
    void refreshPredictions();
  }, [refreshPredictions]);

  // Load tournament matches, IPL year-wise standings & ICC rankings
  const loadTournament = useCallback(async (yearOverride?: number) => {
    setStandingsLoading(true);
    try {
      const targetYear = yearOverride ?? iplYear;
      const [matchesRes, standingsRes] = await Promise.all([
        api.getMatches(),
        api.getStandings(targetYear),
      ]);
      setTournamentMatches(matchesRes.matches);
      setIplTable(standingsRes.ipl);
      setIccTable(standingsRes.icc);
    } catch {
      // keep existing state on transient offline error
    } finally {
      setStandingsLoading(false);
    }
  }, [iplYear]);

  const handleChangeIplYear = useCallback(
    (year: number) => {
      setIplYear(year);
      void loadTournament(year);
    },
    [loadTournament],
  );

  useEffect(() => {
    void loadTournament();
  }, [loadTournament]);

  useEffect(() => {
    if (page === 'fixtures') {
      void loadTournament();
    }
  }, [page, loadTournament]);

  // Initial match hydration (with offline snapshot fallback)
  const loadInitial = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setReadyForWs(false);
    setEventOverlay(null);
    try {
      const [matchRes, ballsRes, lbRes, chatRes] = await Promise.all([
        api.getMatch(matchId),
        api.getBallsSince(matchId, 0),
        api.getLeaderboard(matchId),
        api.getChat(matchId),
      ]);
      setMatch(matchRes.match);
      setScorecard(matchRes.scorecard);
      setSummaries(matchRes.scorecard.inningsSummaries || []);
      const cycleBalls = ballsRes.balls.filter(
        (b) => b.cycle === matchRes.match.currentCycle,
      );
      setBalls(cycleBalls);
      setLeaderboard(lbRes.leaderboard);
      setChat(chatRes.messages);
      lastSeqRef.current = Math.max(matchRes.lastSeq, ballsRes.lastSeq);

      // Persist snapshot for offline PWA viewing
      try {
        localStorage.setItem(
          SCORE_CACHE_KEY,
          JSON.stringify({
            match: matchRes.match,
            scorecard: matchRes.scorecard,
            balls: cycleBalls.slice(-30),
          }),
        );
      } catch {
        // ignore quota errors
      }
      setReadyForWs(true);
    } catch {
      // Try offline cached snapshot
      const cachedRaw = localStorage.getItem(SCORE_CACHE_KEY);
      if (cachedRaw) {
        try {
          const cached = JSON.parse(cachedRaw) as {
            match: MatchInfo;
            scorecard: Scorecard;
            balls: BallRecord[];
          };
          setMatch(cached.match);
          setScorecard(cached.scorecard);
          setBalls(cached.balls || []);
          setReadyForWs(true);
          return;
        } catch {
          // fall through to error
        }
      }
      setLoadError('Unable to reach Krikbuzz Live server. Check your connection and retry.');
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  const handleSelectLiveMatch = useCallback((nextId: string) => {
    setPage('live');
    setMatchId((prev) => (prev === nextId ? prev : nextId));
  }, []);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  // Cache scorecard updates for offline mode
  useEffect(() => {
    if (!match || !scorecard) return;
    try {
      localStorage.setItem(
        SCORE_CACHE_KEY,
        JSON.stringify({
          match,
          scorecard,
          balls: balls.slice(-30),
        }),
      );
    } catch {
      // ignore
    }
  }, [match, scorecard, balls]);

  const sendWicketNotification = useCallback((ball: BallRecord, sc: Scorecard) => {
    if (!notificationsRef.current) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
      return;
    }
    try {
      new Notification(`WICKET! ${sc.battingTeamShort} ${sc.runs}/${sc.wickets}`, {
        body: `${ball.wicketPlayer || ball.batter} out (${ball.wicketType || 'wicket'}) off ${ball.bowler} at ${ball.overBall}.`,
        icon: '/icon.svg',
      });
    } catch {
      // Ignore if browser blocks direct Notification constructor
    }
  }, []);

  const handleToggleNotifications = async () => {
    if (typeof Notification === 'undefined') {
      showToast('Browser notifications are not supported on this device.', 'info');
      return;
    }
    if (notificationsEnabled) {
      notificationsRef.current = false;
      setNotificationsEnabled(false);
      showToast('Wicket alerts turned off.', 'info');
      return;
    }
    const perm =
      Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission();
    if (perm === 'granted') {
      notificationsRef.current = true;
      setNotificationsEnabled(true);
      showToast('Wicket push alerts enabled!', 'info');
    } else {
      showToast('Notification permission denied by browser.', 'info');
    }
  };

  // Realtime WebSocket hook with ordered replay-before-live
  const { status: wsStatus, replayedCount } = useMatchSocket(
    matchId,
    lastSeqRef,
    readyForWs,
    {
      onBall: (ball, nextScorecard, replayed) => {
        setScorecard((prev) => {
          if (!prev || nextScorecard.cycle !== prev.cycle || nextScorecard.lastSeq >= prev.lastSeq) {
            return nextScorecard;
          }
          return prev;
        });
        setBalls((prev) => {
          if (prev.some((b) => b.seq === ball.seq)) return prev;
          const merged =
            prev.length > 0 && prev[0].cycle !== ball.cycle
              ? [{ ...ball, replayed }]
              : [...prev, { ...ball, replayed }];
          return merged.slice(-120);
        });
        if (!replayed) {
          if (ball.isWicket || ball.runsBat === 4 || ball.runsBat === 6) {
            triggerEventOverlay(ball);
          }
          if (ball.isWicket) {
            showToast(
              `WICKET! ${ball.wicketPlayer || ball.batter} out (${ball.overBall})`,
              'wicket',
            );
            sendWicketNotification(ball, nextScorecard);
          }
        }
      },
      onCommentary: (seq, commentary, source) => {
        setBalls((prev) =>
          prev.map((b) =>
            b.seq === seq ? { ...b, commentary, commentarySource: source } : b,
          ),
        );
      },
      onChat: (msg) => {
        setChat((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg].slice(-100);
        });
      },
      onLeaderboard: (lb) => {
        setLeaderboard(lb);
        void refreshPredictions();
      },
      onPredictionScored: (evt) => {
        showToast(
          `Over ${evt.over} (Inn ${evt.innings}) finished: ${evt.actualRuns} runs (${evt.winningBucket})`,
          'info',
        );
        void refreshPredictions();
      },
      onInningsSummary: (summary) => {
        setSummaries((prev) => {
          if (
            prev.some(
              (s) => s.cycle === summary.cycle && s.innings === summary.innings,
            )
          ) {
            return prev;
          }
          return [...prev, summary];
        });
      },
      onMatchReset: (cycle, nextScorecard) => {
        setMatch((prev) => (prev ? { ...prev, currentCycle: cycle, status: 'live' } : prev));
        setScorecard(nextScorecard);
        setBalls([]);
        setSummaries([]);
        showToast(`New match cycle #${cycle} started!`, 'info');
      },
    },
  );

  // Auth handlers
  const handleLogin = async (email: string, password: string) => {
    const res = await api.login(email, password);
    localStorage.setItem(TOKEN_KEY, res.token);
    setToken(res.token);
    setUser(res.user);
    showToast(`Welcome back, ${res.user.name}!`, 'info');
  };

  const handleSignup = async (email: string, password: string, name: string) => {
    const res = await api.signup(email, password, name);
    localStorage.setItem(TOKEN_KEY, res.token);
    setToken(res.token);
    setUser(res.user);
    showToast(`Account created! Welcome, ${res.user.name}.`, 'info');
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setShowAdmin(false);
    setPredictions([]);
    showToast('Signed out.', 'info');
  };

  const handlePredict = async (innings: 1 | 2, over: number, bucket: Bucket) => {
    if (!token) return;
    const res = await api.placePrediction(matchId, token, {
      innings,
      over,
      bucket,
    });
    setPredictions((prev) => [res.prediction, ...prev]);
  };

  const handleChatSend = async (text: string) => {
    if (!token) return;
    await api.postChat(matchId, token, text);
  };

  const handleAsk = async (question: string) => {
    const userMsg: AskMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: question,
    };
    setAskMessages((prev) => [...prev, userMsg]);
    try {
      const res = await api.ask(matchId, question, token);
      setAskMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.answer,
          grounded: res.grounded,
          refused: res.refused,
          provider: res.provider,
        },
      ]);
    } catch {
      setAskMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'Could not reach the match Q&A service right now.',
          refused: true,
        },
      ]);
    }
  };

  const handleSimulate = async (body: {
    outcome?: BallOutcome;
    count?: number;
    action?: 'step' | 'pause' | 'resume' | 'reset';
  }) => {
    if (!token) return;
    const res = await api.simulate(matchId, token, body);
    if (body.action === 'pause' || body.action === 'resume') {
      setMatch((prev) => (prev ? { ...prev, paused: Boolean(res.paused) } : prev));
    }
  };

  const latestBall = balls.length > 0 ? balls[balls.length - 1] : null;

  return (
    <div className="app-shell">
      <header className="topbar crex-topbar">
        <div className="topbar-left">
          <div
            className="brand"
            onClick={() => setPage('live')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter') setPage('live'); }}
          >
            <AppLogo size={30} />
          </div>

          <nav className="crex-nav" aria-label="Primary navigation">
            <button
              type="button"
              className={page === 'live' ? 'active' : ''}
              onClick={() => setPage('live')}
            >
              Home
            </button>
            <button
              type="button"
              className={page === 'series' ? 'active' : ''}
              onClick={() => setPage('series')}
            >
              Series
            </button>
            <button
              type="button"
              className={page === 'teams' ? 'active' : ''}
              onClick={() => setPage('teams')}
            >
              Teams
            </button>
            <button
              type="button"
              className={page === 'fixtures' ? 'active' : ''}
              onClick={() => setPage('fixtures')}
            >
              Fixtures
            </button>
            <button
              type="button"
              className={page === 'stats' ? 'active' : ''}
              onClick={() => setPage('stats')}
            >
              Stats Corner
            </button>
            <button
              type="button"
              className={page === 'rankings' ? 'active' : ''}
              onClick={() => setPage('rankings')}
            >
              Rankings
            </button>
            <button
              type="button"
              className={page === 'news' ? 'active' : ''}
              onClick={() => setPage('news')}
            >
              News
            </button>

            <div className="more-wrap" ref={moreMenuRef}>
              <button
                type="button"
                className={showMoreMenu ? 'active' : ''}
                onClick={() => setShowMoreMenu((v) => !v)}
                aria-expanded={showMoreMenu}
              >
                More <ChevronDown size={13} />
              </button>
              {showMoreMenu && (
                <div className="more-menu" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setPage('series');
                      setShowMoreMenu(false);
                    }}
                  >
                    Global Leagues (IPL / SA20 / BBL / MLC)
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setPage('live');
                      setRightTab('predict');
                      setMobileTab('predict');
                      setShowMoreMenu(false);
                    }}
                  >
                    Over Predictor & Leaderboard
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setPage('live');
                      setRightTab('chat');
                      setMobileTab('chat');
                      setShowMoreMenu(false);
                    }}
                  >
                    Live Fan Chat
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setPage('live');
                      setRightTab('ask');
                      setMobileTab('ask');
                      setShowMoreMenu(false);
                    }}
                  >
                    Ask the Match (AI)
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="crex-search-pill"
              onClick={() => setShowSearch(true)}
              aria-label="Search matches, teams, and news"
            >
              <Search size={14} />
              <span>Search</span>
            </button>
          </nav>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="icon-btn mobile-search-btn"
            onClick={() => setShowSearch(true)}
            aria-label="Search"
          >
            <Search size={17} />
          </button>
          {user?.role === 'admin' && (
            <button
              type="button"
              className={`icon-pill-btn admin-toggle ${showAdmin ? 'active' : ''}`}
              onClick={() => setShowAdmin((v) => !v)}
              aria-label="Toggle admin simulator controls"
            >
              <Shield size={14} />
              <span className="hide-xs">Simulate</span>
            </button>
          )}

          {user ? (
            <div className="user-pill">
              <UserIcon size={14} />
              <span className="user-pill-name">{user.name}</span>
              <button
                type="button"
                className="icon-btn"
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="primary-btn sm"
              onClick={() => setShowAuth(true)}
            >
              Sign in
            </button>
          )}
        </div>
      </header>

      {showAdmin && user?.role === 'admin' && match && (
        <AdminDrawer
          paused={match.paused}
          onSimulate={handleSimulate}
          onClose={() => setShowAdmin(false)}
        />
      )}

      {toast && (
        <div
          className={`toast ${toast.kind === 'wicket' ? 'toast-wicket' : ''}`}
          role="status"
          aria-live="polite"
        >
          {toast.text}
        </div>
      )}

      <main className="main-content">
        {/* CREX-style horizontal match strip on Home & Fixtures */}
        {tournamentMatches.length > 0 && (page === 'live' || page === 'fixtures') && (
          <MatchCarousel
            matches={tournamentMatches}
            selectedMatchId={matchId}
            liveScorecard={scorecard}
            activePage={page === 'fixtures' ? 'matches' : 'live'}
            onSelectLiveMatch={handleSelectLiveMatch}
            onOpenMatches={() => setPage('fixtures')}
          />
        )}

        {page === 'series' ? (
          <LeaguesPanel />
        ) : page === 'teams' ? (
          <TeamsPanel />
        ) : page === 'stats' ? (
          <StatsCornerPanel />
        ) : page === 'rankings' ? (
          <RankingsPanel />
        ) : page === 'news' ? (
          <NewsPanel />
        ) : page === 'fixtures' ? (
          <MatchesStandingsPanel
            matches={tournamentMatches.map((m) =>
              m.id === matchId && scorecard ? { ...m, scorecard } : m,
            )}
            ipl={iplTable}
            icc={iccTable}
            loading={standingsLoading && tournamentMatches.length === 0}
            onChangeIplYear={handleChangeIplYear}
            onSelectLiveMatch={handleSelectLiveMatch}
          />
        ) : loading ? (
          <div className="loading-state" role="status">
            <div className="spinner" />
            <p>Connecting to live match centre…</p>
          </div>
        ) : loadError || !match || !scorecard ? (
          <div className="error-state" role="alert">
            <h2>Unable to load match</h2>
            <p>{loadError || 'Match data is unavailable.'}</p>
            <button
              type="button"
              className="primary-btn"
              onClick={() => void loadInitial()}
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <Scoreboard
              match={match}
              scorecard={scorecard}
              balls={balls}
              latestBall={latestBall}
              wsStatus={wsStatus}
              replayedCount={replayedCount}
              notificationsEnabled={notificationsEnabled}
              onToggleNotifications={() => void handleToggleNotifications()}
              eventOverlay={eventOverlay}
              onDismissOverlay={() => setEventOverlay(null)}
            />

            {/* Mobile unified tab bar */}
            <nav className="mobile-tabs six-tabs" aria-label="Match sections">
              {(
                [
                  { id: 'feed', label: 'Feed', icon: Radio },
                  { id: 'scorecard', label: 'Card', icon: ClipboardList },
                  { id: 'compare', label: 'Compare', icon: BarChart3 },
                  { id: 'predict', label: 'Predict', icon: Trophy },
                  { id: 'chat', label: 'Chat', icon: MessageSquare },
                  { id: 'ask', label: 'Ask AI', icon: Bot },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={mobileTab === id ? 'active' : ''}
                  onClick={() => setMobileTab(id)}
                >
                  <Icon size={15} />
                  <span>{label}</span>
                </button>
              ))}
            </nav>

            {/* Responsive 2-column broadcast layout on desktop */}
            <div className="workspace-grid">
              <section
                className={`panel left-panel ${
                  mobileTab === 'feed' ||
                  mobileTab === 'scorecard' ||
                  mobileTab === 'compare'
                    ? 'mobile-show'
                    : 'mobile-hide'
                }`}
              >
                <div className="panel-tabs desktop-only" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'feed'}
                    className={leftTab === 'feed' ? 'active' : ''}
                    onClick={() => setLeftTab('feed')}
                  >
                    <Radio size={14} /> Commentary
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'scorecard'}
                    className={leftTab === 'scorecard' ? 'active' : ''}
                    onClick={() => setLeftTab('scorecard')}
                  >
                    <ClipboardList size={14} /> Scorecard
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'compare'}
                    className={leftTab === 'compare' ? 'active' : ''}
                    onClick={() => setLeftTab('compare')}
                  >
                    <BarChart3 size={14} /> Compare
                  </button>
                </div>

                {/* Render based on active tab */}
                <div className="desktop-only">
                  {leftTab === 'feed' ? (
                    <BallFeed balls={balls} summaries={summaries} scorecard={scorecard} />
                  ) : leftTab === 'scorecard' ? (
                    <ScorecardTab scorecard={scorecard} />
                  ) : (
                    <TeamComparison scorecard={scorecard} />
                  )}
                </div>
                <div className="mobile-only">
                  {mobileTab === 'feed' ? (
                    <BallFeed balls={balls} summaries={summaries} scorecard={scorecard} />
                  ) : mobileTab === 'scorecard' ? (
                    <ScorecardTab scorecard={scorecard} />
                  ) : (
                    <TeamComparison scorecard={scorecard} />
                  )}
                </div>
              </section>

              <section
                className={`panel right-panel ${
                  mobileTab === 'predict' ||
                  mobileTab === 'chat' ||
                  mobileTab === 'ask'
                    ? 'mobile-show'
                    : 'mobile-hide'
                }`}
              >
                <div className="panel-tabs desktop-only" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rightTab === 'predict'}
                    className={rightTab === 'predict' ? 'active' : ''}
                    onClick={() => setRightTab('predict')}
                  >
                    <Trophy size={14} /> Predict
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rightTab === 'chat'}
                    className={rightTab === 'chat' ? 'active' : ''}
                    onClick={() => setRightTab('chat')}
                  >
                    <MessageSquare size={14} /> Chat
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={rightTab === 'ask'}
                    className={rightTab === 'ask' ? 'active' : ''}
                    onClick={() => setRightTab('ask')}
                  >
                    <Bot size={14} /> Ask AI
                  </button>
                </div>

                <div className="desktop-only">
                  {rightTab === 'predict' ? (
                    <PredictionsPanel
                      scorecard={scorecard}
                      user={user}
                      predictions={predictions}
                      leaderboard={leaderboard}
                      onPredict={handlePredict}
                      onOpenAuth={() => setShowAuth(true)}
                    />
                  ) : rightTab === 'chat' ? (
                    <ChatPanel
                      messages={chat}
                      user={user}
                      onSend={handleChatSend}
                      onOpenAuth={() => setShowAuth(true)}
                    />
                  ) : (
                    <AskPanel messages={askMessages} onAsk={handleAsk} />
                  )}
                </div>

                <div className="mobile-only">
                  {mobileTab === 'predict' ? (
                    <PredictionsPanel
                      scorecard={scorecard}
                      user={user}
                      predictions={predictions}
                      leaderboard={leaderboard}
                      onPredict={handlePredict}
                      onOpenAuth={() => setShowAuth(true)}
                    />
                  ) : mobileTab === 'chat' ? (
                    <ChatPanel
                      messages={chat}
                      user={user}
                      onSend={handleChatSend}
                      onOpenAuth={() => setShowAuth(true)}
                    />
                  ) : (
                    <AskPanel messages={askMessages} onAsk={handleAsk} />
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </main>

      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onLogin={handleLogin}
          onSignup={handleSignup}
        />
      )}

      {showSearch && (
        <SearchModal
          matches={tournamentMatches}
          onClose={() => setShowSearch(false)}
          onSelectLiveMatch={handleSelectLiveMatch}
          onNavigate={(target) => setPage(target)}
        />
      )}

      {/* CREX-style sticky mobile bottom navigation */}
      <nav className="mobile-bottom-nav" aria-label="Quick app navigation">
        <button
          type="button"
          className={page === 'live' ? 'active' : ''}
          onClick={() => setPage('live')}
        >
          <Radio size={18} />
          <span>Home</span>
        </button>
        <button
          type="button"
          className={page === 'series' ? 'active' : ''}
          onClick={() => setPage('series')}
        >
          <Trophy size={18} />
          <span>Series</span>
        </button>
        <button
          type="button"
          className={page === 'fixtures' ? 'active' : ''}
          onClick={() => setPage('fixtures')}
        >
          <Calendar size={18} />
          <span>Fixtures</span>
        </button>
        <button
          type="button"
          className={page === 'rankings' ? 'active' : ''}
          onClick={() => setPage('rankings')}
        >
          <BarChart3 size={18} />
          <span>Rankings</span>
        </button>
        <button
          type="button"
          className={page === 'stats' || page === 'teams' || page === 'news' ? 'active' : ''}
          onClick={() => setPage(page === 'stats' ? 'news' : page === 'news' ? 'teams' : 'stats')}
        >
          <Shield size={18} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}

export default App;
