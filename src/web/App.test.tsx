// @vitest-environment jsdom
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Conversion } from '../shared/api.js';
import { App } from './App.js';

type Answer = () => Response | Promise<Response>;

const conversion = (id: number, km: string, miles: string): Conversion => ({
  id,
  km,
  miles,
  createdAt: `2026-12-30T10:00:${String(id).padStart(2, '0')}.000Z`,
});
const converted = conversion(50, '12.5', '7.77');
const older = conversion(2, '5', '3.11');
const oldest = conversion(1, '1', '0.62');

const list =
  (...rows: Conversion[]): Answer =>
  () =>
    Response.json(rows);
const created =
  (row: Conversion): Answer =>
  () =>
    Response.json(row, { status: 201 });
const serverError: Answer = () =>
  Response.json({ code: 'INTERNAL_ERROR', message: 'Internal error' }, { status: 500 });

/** An answer that waits until the test gives it. */
function later() {
  const { promise, resolve } = Promise.withResolvers<Response>();
  return { answer: () => promise, resolve };
}

/** Lets given answers reach the screen, for a test that expects them to change nothing. */
const settled = () => act(() => new Promise<void>((resolve) => setImmediate(resolve)));

/** Answers GET and POST in the given order; a request beyond them gets no connection. */
function fakeApi({ gets, posts = [] }: { gets: Answer[]; posts?: Answer[] }) {
  const waiting = { GET: [...gets], POST: [...posts] };
  const sent: unknown[] = [];
  let listRequests = 0;
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    const method = init?.method === 'POST' ? 'POST' : 'GET';
    if (method === 'POST') sent.push(JSON.parse(String(init?.body)));
    else listRequests += 1;
    const answer = waiting[method].shift();
    if (answer === undefined) throw new TypeError(`Unexpected ${method}`);
    return answer();
  });
  return { sent, listRequests: () => listRequests };
}

const field = () => screen.getByRole('textbox', { name: 'Kilometres' });
const button = () => screen.getByRole('button', { name: /^Convert/ });
const rows = () => screen.queryAllByRole('listitem').map((row) => row.textContent);

beforeEach(() => {
  fakeApi({ gets: [list()] });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it('shows the product name as the page heading', async () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1, name: 'Distance Notes' })).toBeVisible();
  expect(await screen.findByText('No conversions yet.')).toBeVisible();
});

it.each(['a click', 'Enter'])('converts and shows the result: %s', async (way) => {
  const user = userEvent.setup();
  const api = fakeApi({ gets: [list(older), list(converted, older)], posts: [created(converted)] });
  render(<App />);
  await screen.findByText('5 km = 3.11 miles');

  await user.type(field(), way === 'Enter' ? '12.5{Enter}' : '12.5');
  if (way === 'a click') await user.click(button());

  await waitFor(() =>
    expect(screen.getByRole('status')).toHaveTextContent(/^12\.5 km = 7\.77 miles$/),
  );
  await waitFor(() => expect(api.listRequests()).toBe(2));
  expect(rows()).toEqual([
    expect.stringContaining('12.5 km = 7.77 miles'),
    expect.stringContaining('5 km = 3.11 miles'),
  ]);
  expect(api.sent).toEqual([{ km: '12.5' }]);
});

it('shows the last conversions', async () => {
  const first = later();
  fakeApi({ gets: [first.answer] });
  render(<App />);
  expect(screen.getByRole('heading', { level: 2, name: 'Last 10 conversions' })).toBeVisible();
  expect(screen.getByText('Loading conversions…')).toBeVisible();

  first.resolve(Response.json([older, oldest]));

  expect(await screen.findAllByRole('listitem')).toHaveLength(2);
  expect(rows()).toEqual([
    expect.stringContaining('5 km = 3.11 miles'),
    expect.stringContaining('1 km = 0.62 miles'),
  ]);
  const times = screen.getAllByRole('time');
  expect(times.map((time) => time.getAttribute('datetime'))).toEqual([
    older.createdAt,
    oldest.createdAt,
  ]);
  expect(times[0]).toHaveTextContent('2026');
  expect(screen.queryByText('Loading conversions…')).not.toBeInTheDocument();
});

it('shows the last conversions: none yet', async () => {
  render(<App />);
  expect(await screen.findByText('No conversions yet.')).toBeVisible();
  expect(rows()).toEqual([]);
});

it.each(['', 'abc', '1.234', '12,5'])('explains an invalid value: "%s"', async (value) => {
  const user = userEvent.setup();
  const api = fakeApi({ gets: [list()] });
  render(<App />);
  if (value !== '') await user.type(field(), value);

  await user.click(button());

  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(/0 to 999999\.99.*point.*12\.5/);
  expect(field()).toBeInvalid();
  expect(field()).toHaveAccessibleDescription(expect.stringContaining(alert.textContent));
  expect(field()).toHaveValue(value);
  expect(field()).toHaveFocus();
  expect(api.sent).toEqual([]);
});

it.each<[string, Answer, RegExp]>([
  ['a 500', serverError, /did not work.*try again/],
  [
    'a 400',
    () => Response.json({ code: 'VALIDATION_ERROR', message: 'Use a point.' }, { status: 400 }),
    /^Use a point\.$/,
  ],
  ['HTML', () => new Response('<p>Hello</p>'), /did not work.*try again/],
  ['no answer', () => Promise.reject(new TypeError('Failed to fetch')), /did not work.*try again/],
])('reports a failed conversion: %s', async (_case, answer, message) => {
  const user = userEvent.setup();
  fakeApi({ gets: [list()], posts: [answer] });
  render(<App />);
  await user.type(field(), '12.5');

  await user.click(button());

  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(field()).toHaveValue('12.5');
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  expect(button()).toHaveAccessibleName('Convert');
});

it('recovers from a failed list', async () => {
  const user = userEvent.setup();
  fakeApi({ gets: [serverError, list(older)] });
  render(<App />);
  expect(await screen.findByText('The last conversions could not be loaded.')).toBeVisible();
  expect(screen.queryByText('No conversions yet.')).not.toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Try again' }));

  expect(await screen.findByText('5 km = 3.11 miles')).toBeVisible();
  expect(screen.queryByText('The last conversions could not be loaded.')).not.toBeInTheDocument();
  // The button is gone; keyboard users continue at the list, not at the top of the page.
  expect(screen.getByRole('heading', { name: 'Last 10 conversions' })).toHaveFocus();
});

it('recovers from a failed list: converting still works', async () => {
  const user = userEvent.setup();
  fakeApi({ gets: [serverError, list(converted)], posts: [created(converted)] });
  render(<App />);
  await screen.findByRole('button', { name: 'Try again' });

  await user.type(field(), '12.5{Enter}');

  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('12.5 km = 7.77 miles'));
});

it('does not convert twice', async () => {
  const user = userEvent.setup();
  const post = later();
  const api = fakeApi({ gets: [list(), list(converted)], posts: [post.answer] });
  render(<App />);
  await user.type(field(), '12.5');

  await user.dblClick(button());
  expect(button()).toHaveAccessibleName('Converting…');
  expect(button()).toHaveAttribute('aria-disabled', 'true');
  await user.click(button());
  post.resolve(Response.json(converted, { status: 201 }));

  await waitFor(() => expect(button()).toHaveAccessibleName('Convert'));
  expect(button()).not.toHaveAttribute('aria-disabled', 'true');
  expect(api.sent).toEqual([{ km: '12.5' }]);
});

it('does not convert twice with Enter', async () => {
  const user = userEvent.setup();
  const post = later();
  const api = fakeApi({ gets: [list(), list(converted)], posts: [post.answer] });
  render(<App />);

  await user.type(field(), '12.5{Enter}{Enter}');
  await user.keyboard('{Enter}');
  post.resolve(Response.json(converted, { status: 201 }));

  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('12.5 km = 7.77 miles'));
  expect(api.sent).toEqual([{ km: '12.5' }]);
});

it('ignores a late list', async () => {
  const user = userEvent.setup();
  const first = later();
  const reload = later();
  fakeApi({ gets: [first.answer, reload.answer], posts: [created(converted)] });
  render(<App />);
  await user.type(field(), '12.5{Enter}');
  await waitFor(() => expect(rows()).toHaveLength(1));

  reload.resolve(Response.json([converted, older]));
  await waitFor(() => expect(rows()).toHaveLength(2));
  first.resolve(Response.json([older]));
  await settled();

  expect(rows()).toEqual([
    expect.stringContaining('12.5 km = 7.77 miles'),
    expect.stringContaining('5 km = 3.11 miles'),
  ]);
});

it('clears the previous outcome', async () => {
  const user = userEvent.setup();
  fakeApi({
    gets: [list(), list(converted), list(older, converted)],
    posts: [created(converted), serverError, created(older)],
  });
  render(<App />);
  const status = screen.getByRole('status');

  await user.type(field(), '12.5{Enter}');
  await waitFor(() => expect(status).toHaveTextContent('12.5 km = 7.77 miles'));

  await user.clear(field());
  await user.type(field(), '5{Enter}');
  expect(await screen.findByRole('alert')).toHaveTextContent('did not work');
  expect(status).toBeEmptyDOMElement();

  await user.type(field(), '{Enter}');
  await waitFor(() => expect(status).toHaveTextContent('5 km = 3.11 miles'));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();

  await user.clear(field());
  await user.click(button());
  expect(await screen.findByRole('alert')).toBeVisible();
  expect(status).toBeEmptyDOMElement();
});

it('trims spaces', async () => {
  const user = userEvent.setup();
  const api = fakeApi({ gets: [list(), list(converted)], posts: [created(converted)] });
  render(<App />);

  await user.type(field(), '  12.5 {Enter}');

  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('12.5 km = 7.77 miles'));
  expect(api.sent).toEqual([{ km: '12.5' }]);
});

it('keeps the new row when the reload fails', async () => {
  const user = userEvent.setup();
  const reload = later();
  const api = fakeApi({ gets: [list(older), reload.answer], posts: [created(converted)] });
  render(<App />);
  await screen.findByText('5 km = 3.11 miles');

  await user.type(field(), '12.5{Enter}');
  await waitFor(() => expect(api.listRequests()).toBe(2));
  reload.resolve(await serverError());
  await settled();

  expect(screen.getByRole('status')).toHaveTextContent('12.5 km = 7.77 miles');
  expect(rows()).toEqual([
    expect.stringContaining('12.5 km = 7.77 miles'),
    expect.stringContaining('5 km = 3.11 miles'),
  ]);
  expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
});

it('keeps the list error until a load succeeds', async () => {
  const user = userEvent.setup();
  const next = conversion(51, '5', '3.11');
  const reload = later();
  fakeApi({
    gets: [serverError, reload.answer, list(next, converted)],
    posts: [created(converted), created(next)],
  });
  render(<App />);
  await screen.findByRole('button', { name: 'Try again' });

  await user.type(field(), '12.5{Enter}');
  await waitFor(() => expect(rows()).toHaveLength(1));
  reload.resolve(await serverError());
  await settled();
  expect(rows()).toEqual([expect.stringContaining('12.5 km = 7.77 miles')]);
  expect(screen.getByText('The last conversions could not be loaded.')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible();

  await user.clear(field());
  await user.type(field(), '5{Enter}');
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument(),
  );
  expect(rows()).toHaveLength(2);
});

it('keeps at most ten rows', async () => {
  const user = userEvent.setup();
  const ten = Array.from({ length: 10 }, (_, index) =>
    conversion(20 - index, String(100 + index), '1.00'),
  );
  const api = fakeApi({ gets: [list(...ten), serverError], posts: [created(converted)] });
  render(<App />);
  await waitFor(() => expect(rows()).toHaveLength(10));

  await user.type(field(), '12.5{Enter}');
  await waitFor(() => expect(api.listRequests()).toBe(2));

  const items = screen.getAllByRole('listitem');
  expect(items).toHaveLength(10);
  expect(within(items[0]!).getByText('12.5 km = 7.77 miles')).toBeVisible();
  expect(rows().join()).toContain('108 km');
  expect(rows().join()).not.toContain('109 km');
});

it('shows a conversion once when a list already holds it', async () => {
  const user = userEvent.setup();
  const firstLoad = later();
  const post = later();
  const api = fakeApi({ gets: [firstLoad.answer, serverError], posts: [post.answer] });
  render(<App />);
  await user.type(field(), '12.5{Enter}');
  firstLoad.resolve(Response.json([converted, older]));
  await waitFor(() => expect(rows()).toHaveLength(2));

  post.resolve(Response.json(converted, { status: 201 }));
  await waitFor(() =>
    expect(screen.getByRole('status')).toHaveTextContent('12.5 km = 7.77 miles'),
  );
  await waitFor(() => expect(api.listRequests()).toBe(2));
  await settled();

  expect(rows()).toHaveLength(2);
});

it('shows a stored conversion whose answer was lost', async () => {
  const user = userEvent.setup();
  const lost: Answer = () => Promise.reject(new TypeError('connection lost'));
  fakeApi({ gets: [list(older), list(converted, older)], posts: [lost] });
  render(<App />);
  await waitFor(() => expect(rows()).toHaveLength(1));

  await user.type(field(), '12.5{Enter}');

  expect(await screen.findByRole('alert')).toBeVisible();
  await waitFor(() => expect(rows()).toHaveLength(2));
});
