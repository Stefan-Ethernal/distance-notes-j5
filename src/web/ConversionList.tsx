import { useCallback, useRef, useState } from 'react';
import type { Conversion } from '../shared/api.js';

export type ListState =
  { kind: 'loading' } | { kind: 'loaded' } | { kind: 'failed'; message: string };

interface ConversionListProps {
  /** Newest first. Can hold a new conversion before the list has loaded. */
  rows: readonly Conversion[];
  state: ListState;
  /** Resolves when the load has ended, whether it worked or not. */
  onRetry: () => Promise<void>;
}

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function ConversionList({ rows, state, onRetry }: ConversionListProps) {
  const [retrying, setRetrying] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  // The button goes when a load succeeds; keep a keyboard user at the list. Stable, because React
  // runs the cleanup whenever the callback changes, not only when the button goes.
  const retryButton = useCallback((button: HTMLButtonElement) => {
    return () => {
      if (button === document.activeElement) heading.current?.focus();
    };
  }, []);

  async function retry(): Promise<void> {
    if (retrying) return;
    setRetrying(true);
    await onRetry();
    setRetrying(false);
  }

  return (
    <section aria-labelledby="list-heading">
      <h2 id="list-heading" ref={heading} tabIndex={-1}>
        Last 10 conversions
      </h2>
      <div aria-live="polite">
        {state.kind === 'loading' && <p className="note">Loading conversions…</p>}
        {state.kind === 'loaded' && rows.length === 0 && (
          <p className="note">No conversions yet.</p>
        )}
        {state.kind === 'failed' && (
          <div className="list-error">
            <p>{state.message}</p>
            <button
              type="button"
              className="secondary"
              aria-disabled={retrying}
              onClick={() => void retry()}
              ref={retryButton}
            >
              {retrying ? 'Loading…' : 'Try again'}
            </button>
          </div>
        )}
      </div>
      {rows.length > 0 && (
        // The role is explicit because Safari drops it from a list without markers.
        <ol role="list">
          {rows.map((row) => (
            <li key={row.id}>
              <span className="conversion">
                {row.km} km = {row.miles} miles
              </span>
              <time dateTime={row.createdAt}>{timeFormat.format(new Date(row.createdAt))}</time>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
