import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface Props {
  label?: string;
  years: number[];
  value: number;
  onChange: (year: number) => void;
}

/**
 * Compact dark season selector dropdown with checkmark indicator,
 * matching the clean Season / 2027 ▾ menu pattern.
 */
export function SeasonDropdown({
  label = 'Season',
  years,
  value,
  onChange,
}: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <div className="season-dd-wrap" ref={wrapRef}>
      <button
        type="button"
        className="season-dd-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${value}`}
      >
        <span className="season-dd-label">{label}</span>
        <span className="season-dd-value">
          {value}
          <ChevronDown
            size={14}
            className={`season-dd-caret ${open ? 'open' : ''}`}
          />
        </span>
      </button>

      {open && (
        <ul className="season-dd-menu" role="listbox" aria-label={label}>
          {years.map((yr) => {
            const selected = yr === value;
            return (
              <li key={yr} role="option" aria-selected={selected}>
                <button
                  type="button"
                  className={`season-dd-option ${selected ? 'selected' : ''}`}
                  onClick={() => {
                    onChange(yr);
                    setOpen(false);
                  }}
                >
                  <span className="season-dd-check" aria-hidden="true">
                    {selected ? <Check size={14} strokeWidth={2.8} /> : null}
                  </span>
                  <span>{yr}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
