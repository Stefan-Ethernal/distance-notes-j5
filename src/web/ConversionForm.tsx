import { useRef, useState } from 'react';
import type { Conversion } from '../shared/api.js';
import { isValidKm } from '../shared/conversion.js';

export type Outcome =
  | { kind: 'none' }
  | { kind: 'invalid' }
  | { kind: 'converting' }
  | { kind: 'converted'; conversion: Conversion }
  | { kind: 'failed'; message: string };

const INVALID_KM =
  'Enter a number from 0 to 999999.99, with a point and at most two decimals, like 12.5.';

interface ConversionFormProps {
  outcome: Outcome;
  /** Gets a trimmed value that the shared rule accepts. */
  onConvert: (km: string) => void;
  onInvalid: () => void;
}

export function ConversionForm({ outcome, onConvert, onInvalid }: ConversionFormProps) {
  const [value, setValue] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const busy = outcome.kind === 'converting';
  const invalid = outcome.kind === 'invalid';

  function submit(): void {
    if (busy) return;
    const km = value.trim();
    if (isValidKm(km)) {
      onConvert(km);
    } else {
      onInvalid();
      field.current?.focus();
    }
  }

  return (
    <section className="card">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label htmlFor="km">Kilometres</label>
        <p id="km-hint" className="hint">
          0 to 999999.99, up to two decimals
        </p>
        <div className="entry">
          <input
            ref={field}
            id="km"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            aria-invalid={invalid}
            aria-describedby={invalid ? 'km-error km-hint' : 'km-hint'}
          />
          {/* Not `disabled`: that would take the focus away from a keyboard user. */}
          <button type="submit" aria-disabled={busy}>
            {busy ? 'Converting…' : 'Convert'}
          </button>
        </div>
        {(outcome.kind === 'invalid' || outcome.kind === 'failed') && (
          <p id="km-error" className="error" role="alert">
            {outcome.kind === 'invalid' ? INVALID_KM : outcome.message}
          </p>
        )}
      </form>
      {/* Always in the page, so that a screen reader announces what appears in it. */}
      <p className="result" role="status">
        {outcome.kind === 'converted' && (
          <>
            <span>{outcome.conversion.km} km = </span>
            <strong>{outcome.conversion.miles} miles</strong>
          </>
        )}
      </p>
    </section>
  );
}
