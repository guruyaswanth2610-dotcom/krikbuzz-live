import { Bot, CheckCircle2, Mic, MicOff, Send, ShieldAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AskMessage } from '../types';

interface Props {
  messages: AskMessage[];
  onAsk: (question: string) => Promise<void>;
}

const QUICK_QUESTIONS = [
  'Who is the top scorer?',
  'Who has the most wickets?',
  'What is the current run rate?',
  'How many fours and sixes?',
  'What happened in the last over?',
  'What is the weather forecast?',
];

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function getSpeechCtor(): (new () => SpeechRecognitionLike) | null {
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as
    | (new () => SpeechRecognitionLike)
    | null;
}

export function AskPanel({ messages, onAsk }: Props) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const speechSupported = Boolean(getSpeechCtor());

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, loading]);

  const submitQuestion = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setQuestion('');
    try {
      await onAsk(trimmed);
    } finally {
      setLoading(false);
    }
  };

  const toggleVoice = () => {
    const Ctor = getSpeechCtor();
    if (!Ctor) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = new Ctor();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setQuestion(transcript);
        void submitQuestion(transcript);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <div className="panel-body ask-panel">
      <div className="chat-banner ask-banner">
        <Bot size={14} /> Grounded in stored match data only — refuses to invent stats
      </div>

      <div className="quick-chips" aria-label="Suggested questions">
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            className="chip-btn"
            disabled={loading}
            onClick={() => void submitQuestion(q)}
          >
            {q}
          </button>
        ))}
      </div>

      <div className="chat-scroll ask-scroll" aria-live="polite">
        {messages.length === 0 ? (
          <div className="empty-state sm">
            Ask anything about the live match — scores, top scorers, bowling figures, overs, boundaries, or chase math. Out-of-scope questions are refused honestly.
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`ask-bubble ${m.role === 'user' ? 'ask-user' : 'ask-ai'}`}
            >
              <p>{m.text}</p>
              {m.role === 'assistant' && (
                <div className="ask-meta">
                  {m.refused ? (
                    <span className="ground-badge badge-refused">
                      <ShieldAlert size={11} /> Refused (not in match data)
                    </span>
                  ) : (
                    <span className="ground-badge badge-grounded">
                      <CheckCircle2 size={11} /> Verified from DB
                    </span>
                  )}
                  {m.provider && (
                    <span className="provider-tag">{m.provider}</span>
                  )}
                </div>
              )}
            </div>
          ))
        )}
        {loading && (
          <div className="ask-bubble ask-ai ask-thinking">
            Checking stored ball-by-ball data…
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          void submitQuestion(question);
        }}
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={
            listening ? 'Listening… speak your question' : 'Ask the match…'
          }
          aria-label="Ask the match a question"
          disabled={loading}
        />
        {speechSupported && (
          <button
            type="button"
            className={`icon-btn ${listening ? 'mic-active' : ''}`}
            onClick={toggleVoice}
            aria-label={listening ? 'Stop voice input' : 'Ask with voice'}
            title="Voice Ask the Match"
          >
            {listening ? <MicOff size={16} /> : <Mic size={16} />}
          </button>
        )}
        <button
          type="submit"
          className="primary-btn icon-only"
          disabled={loading || !question.trim()}
          aria-label="Submit question"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
