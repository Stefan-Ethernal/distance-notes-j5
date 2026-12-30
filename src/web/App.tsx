import { useCallback, useEffect, useRef, useState } from 'react';
import type { Conversion } from '../shared/api.js';
import { convert, listConversions } from './api.js';
import { ConversionForm, type Outcome } from './ConversionForm.js';
import { ConversionList, type ListState } from './ConversionList.js';

const MAX_ROWS = 10;

export function App() {
  const [outcome, setOutcome] = useState<Outcome>({ kind: 'none' });
  const [rows, setRows] = useState<readonly Conversion[]>([]);
  const [listState, setListState] = useState<ListState>({ kind: 'loading' });
  const converting = useRef(false);
  const latestLoad = useRef(0);

  /** Loads the list; only the newest request may change it, older answers are ignored. */
  const loadList = useCallback((): Promise<void> => {
    const load = ++latestLoad.current;
    return listConversions().then(
      (loaded) => {
        if (load !== latestLoad.current) return;
        setRows(loaded);
        setListState({ kind: 'loaded' });
      },
      (error: unknown) => {
        if (load !== latestLoad.current) return;
        // Once a list has loaded, a failed reload leaves it as it is.
        setListState((current) =>
          current.kind === 'loaded' ? current : { kind: 'failed', message: messageOf(error) },
        );
      },
    );
  }, []);

  useEffect(() => {
    void loadList();
    return () => {
      latestLoad.current += 1;
    };
  }, [loadList]);

  async function handleConvert(km: string): Promise<void> {
    // A ref, because a second click can come before the busy state is rendered.
    if (converting.current) return;
    converting.current = true;
    setOutcome({ kind: 'converting' });
    try {
      const conversion = await convert(km);
      setOutcome({ kind: 'converted', conversion });
      // A list that was loading meanwhile may hold the new conversion already.
      setRows((current) =>
        [conversion, ...current.filter((row) => row.id !== conversion.id)].slice(0, MAX_ROWS),
      );
    } catch (error) {
      setOutcome({ kind: 'failed', message: messageOf(error) });
    } finally {
      converting.current = false;
    }
    // After a failure too: the answer may be lost although the conversion was stored.
    void loadList();
  }

  return (
    <main>
      <header>
        <h1>Distance Notes</h1>
        <p>Convert kilometres to miles and look back at your last conversions.</p>
      </header>
      <ConversionForm
        outcome={outcome}
        onConvert={(km) => void handleConvert(km)}
        onInvalid={() => setOutcome({ kind: 'invalid' })}
      />
      <ConversionList rows={rows} state={listState} onRetry={loadList} />
    </main>
  );
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
