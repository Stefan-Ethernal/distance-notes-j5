import { CONVERSIONS_PATH, type ApiError, type Conversion } from '../shared/api.js';

const TIMEOUT_MS = 10_000;
const CONVERT_FAILED = 'The conversion did not work. Please try again in a moment.';
const LIST_FAILED = 'The last conversions could not be loaded.';

/** Rejects with an `Error` whose message can be shown to the user. */
export async function convert(km: string): Promise<Conversion> {
  const { status, body } = await request(CONVERT_FAILED, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ km }),
  });
  if (status === 400 && isApiError(body)) throw new Error(body.message);
  if (status !== 201 || !isConversion(body)) throw new Error(CONVERT_FAILED);
  return body;
}

/** Rejects with an `Error` whose message can be shown to the user. */
export async function listConversions(): Promise<Conversion[]> {
  const { status, body } = await request(LIST_FAILED);
  if (status !== 200 || !Array.isArray(body) || !body.every(isConversion)) {
    throw new Error(LIST_FAILED);
  }
  return body;
}

async function request(
  failure: string,
  init: RequestInit = {},
): Promise<{ status: number; body: unknown }> {
  const controller = new AbortController();
  // The limit covers the body too, so it ends only when the body has been read.
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(CONVERSIONS_PATH, { ...init, signal: controller.signal });
    return { status: response.status, body: await response.json() };
  } catch (cause) {
    throw new Error(failure, { cause });
  } finally {
    clearTimeout(timer);
  }
}

function isApiError(value: unknown): value is ApiError {
  return (
    isRecord(value) &&
    typeof value['code'] === 'string' &&
    typeof value['message'] === 'string' &&
    value['message'] !== ''
  );
}

function isConversion(value: unknown): value is Conversion {
  return (
    isRecord(value) &&
    typeof value['id'] === 'number' &&
    typeof value['km'] === 'string' &&
    typeof value['miles'] === 'string' &&
    typeof value['createdAt'] === 'string' &&
    !Number.isNaN(Date.parse(value['createdAt']))
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
