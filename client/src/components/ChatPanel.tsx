import { Send, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ApiError } from '../api';
import type { ChatMessage, User } from '../types';

interface Props {
  messages: ChatMessage[];
  user: User | null;
  onSend: (text: string) => Promise<void>;
  onOpenAuth: () => void;
}

export function ChatPanel({ messages, user, onSend, onOpenAuth }: Props) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<{ msg: string; moderated?: boolean } | null>(
    null,
  );
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) return;
    setSending(true);
    setError(null);
    try {
      await onSend(trimmed);
      setText('');
    } catch (err) {
      if (err instanceof ApiError) {
        setError({
          msg: err.reason ? `${err.message}: ${err.reason}` : err.message,
          moderated: err.moderated,
        });
      } else {
        setError({ msg: 'Failed to send message.' });
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="panel-body chat-panel">
      <div className="chat-banner">
        <ShieldCheck size={14} /> AI-moderated fan chat • Limit 5 msgs / 10s
      </div>

      <div className="chat-scroll" aria-live="polite" aria-label="Fan chat messages">
        {messages.length === 0 ? (
          <div className="empty-state sm">
            Chat is quiet — drop a cheer for your team!
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`chat-msg ${user?.id === m.userId ? 'chat-mine' : ''}`}
            >
              <div className="chat-msg-head">
                <span className="chat-author">
                  {m.userName}
                  {m.userRole === 'admin' && (
                    <span className="admin-chip">ADMIN</span>
                  )}
                </span>
                <span className="chat-time">
                  {new Date(m.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <p className="chat-text">{m.text}</p>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div
          className={`alert-box ${error.moderated ? 'alert-warn' : 'alert-error'}`}
          role="alert"
        >
          <ShieldAlert size={14} />
          <span>{error.msg}</span>
        </div>
      )}

      {user ? (
        <form className="chat-form" onSubmit={(e) => void handleSubmit(e)}>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Say something about the match…"
            maxLength={400}
            aria-label="Chat message"
            disabled={sending}
          />
          <button
            type="submit"
            className="primary-btn icon-only"
            disabled={sending || !text.trim()}
            aria-label="Send chat message"
          >
            <Send size={16} />
          </button>
        </form>
      ) : (
        <button type="button" className="primary-btn full" onClick={onOpenAuth}>
          Sign in to join fan chat
        </button>
      )}
    </div>
  );
}
