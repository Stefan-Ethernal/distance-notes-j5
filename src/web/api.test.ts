import { afterEach, expect, it, vi } from 'vitest';
import type { Conversion } from '../shared/api.js';
import { convert, listConversions } from './api.js';

const CONVERT_FAILED = 'The conversion did not work. Please try again in a moment.';
const LIST_FAILED = 'The last conversions could not be loaded.';

const conversion = {
  id: 1,
  km: '12.5',
  miles: '7.77',
  createdAt: '2026-12-30T10:00:00.000Z',
} satisfies Conversion;

function answerWith(answer: () => Promise<Response>) {
  const fetchFake = vi.fn<typeof fetch>(answer);
  vi.stubGlobal('fetch', fetchFake);
  return fetchFake;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('sends the kilometres as JSON and returns the conversion', async () => {
  const fetchFake = answerWith(async () => Response.json(conversion, { status: 201 }));

  await expect(convert('12.5')).resolves.toEqual(conversion);

  const [url, init] = fetchFake.mock.calls[0]!;
  expect(url).toBe('/api/conversions');
  expect(init).toMatchObject({ method: 'POST', body: '{"km":"12.5"}' });
  expect(new Headers(init?.headers).get('content-type')).toBe('application/json');
});

it('returns the stored conversions', async () => {
  answerWith(async () => Response.json([conversion]));
  await expect(listConversions()).resolves.toEqual([conversion]);
});

const html = () => new Response('<!doctype html><p>Bad gateway</p>', { status: 200 });

it.each<[string, () => Promise<Response>, string, string]>([
  [
    'a 400',
    async () =>
      Response.json({ code: 'VALIDATION_ERROR', message: 'Use a point.' }, { status: 400 }),
    'Use a point.',
    LIST_FAILED,
  ],
  [
    'a 400 without a message',
    async () => Response.json({}, { status: 400 }),
    CONVERT_FAILED,
    LIST_FAILED,
  ],
  [
    'a 500',
    async () => Response.json({ code: 'INTERNAL_ERROR', message: 'Internal' }, { status: 500 }),
    CONVERT_FAILED,
    LIST_FAILED,
  ],
  ['HTML instead of JSON', async () => html(), CONVERT_FAILED, LIST_FAILED],
  ['JSON of another shape', async () => Response.json([{ id: 1 }]), CONVERT_FAILED, LIST_FAILED],
  [
    'an unreadable time',
    async () => Response.json([{ ...conversion, createdAt: 'yesterday' }]),
    CONVERT_FAILED,
    LIST_FAILED,
  ],
  [
    'no connection',
    () => Promise.reject(new TypeError('Failed to fetch')),
    CONVERT_FAILED,
    LIST_FAILED,
  ],
])('turns every failure into a message: %s', async (_case, answer, convertText, listText) => {
  answerWith(answer);
  await expect(convert('12.5')).rejects.toThrow(new Error(convertText));
  await expect(listConversions()).rejects.toThrow(new Error(listText));
});

it.each([
  { name: 'convert', call: () => convert('12.5'), message: CONVERT_FAILED },
  { name: 'listConversions', call: () => listConversions(), message: LIST_FAILED },
])('gives up on a request without an answer: $name', async ({ call, message }) => {
  vi.useFakeTimers();
  // Like the browser's fetch: silent until its signal aborts it.
  vi.stubGlobal(
    'fetch',
    (_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      }),
  );
  const settled = vi.fn();
  const request = call();
  request.then(settled, settled);
  const rejection = expect(request).rejects.toThrow(new Error(message));

  await vi.advanceTimersByTimeAsync(9_999);
  expect(settled).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  await rejection;
});
