import { isTokenExpired, type ExpiryOptions } from './jwt';

/** The subset of Web Storage we use, so tests and SSR can inject an in-memory implementation. */
export type TokenStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface TokenStoreOptions extends ExpiryOptions {
  storage?: TokenStorage;
  key?: string;
}

export interface TokenStore {
  save: (token: string) => void;
  /** Returns only a usable token; expired or malformed ones are removed on read. */
  get: () => string | null;
  clear: () => void;
}

const DEFAULT_KEY = 'auth.accessToken';

const warn = (fn: string, error: unknown): void => {
  const reason = error instanceof Error ? error.message : String(error);
  console.warn(
    `[DEBUG] ${new Date().toISOString()} tokenStore.${fn}: storage failed: ${reason}`,
    error,
  );
};

/**
 * Storage errors (Safari private mode, quota, disabled cookies) are logged and swallowed:
 * the caller can't recover from them, and treating the user as signed out is the safe default.
 */
export const createTokenStore = ({
  storage,
  key = DEFAULT_KEY,
  now,
  leewaySec,
}: TokenStoreOptions = {}): TokenStore => {
  /**
   * Resolved lazily so importing this module never touches localStorage. Without `window`
   * (SSR) there is simply no token, which is expected rather than a storage failure.
   */
  const resolveStorage = (): TokenStorage | null =>
    storage ?? (typeof window === 'undefined' ? null : window.localStorage);

  const clear = (): void => {
    try {
      resolveStorage()?.removeItem(key);
    } catch (error) {
      warn('clear', error);
    }
  };

  const save = (token: string): void => {
    try {
      resolveStorage()?.setItem(key, token);
    } catch (error) {
      warn('save', error);
    }
  };

  const get = (): string | null => {
    let token: string | null;
    try {
      token = resolveStorage()?.getItem(key) ?? null;
    } catch (error) {
      warn('get', error);
      return null;
    }

    if (token === null) return null;
    if (isTokenExpired(token, { now, leewaySec })) {
      clear();
      return null;
    }
    return token;
  };

  return { save, get, clear };
};
