export const CONVERSIONS_PATH = '/api/conversions';

export interface Conversion {
  id: number;
  km: string;
  miles: string;
  /** ISO 8601, UTC. */
  createdAt: string;
}

export interface ApiError {
  code: string;
  message: string;
}
