import { decodeJwt, isTokenExpired } from '../../../src/services/auth/jwt';
import { createJwt } from './jwt-test-helpers';

const NOW_MS = Date.UTC(2026, 0, 1, 0, 0, 0);
const NOW_SEC = NOW_MS / 1000;

describe('decodeJwt', () => {
  it('ペイロードのクレームを取り出す', () => {
    const token = createJwt({ sub: 'user-1', exp: NOW_SEC + 60 });

    expect(decodeJwt(token)).toEqual({ sub: 'user-1', exp: NOW_SEC + 60 });
  });

  it('base64url の文字（- と _）やマルチバイト文字を含むペイロードも読める', () => {
    const token = createJwt({ name: '山田太郎', note: '>>>???' });

    expect(decodeJwt(token)).toEqual({ name: '山田太郎', note: '>>>???' });
  });

  it.each([
    ['区切りが足りない', 'header.payload'],
    ['base64url として不正', 'header.@@@.signature'],
    ['JSON として不正', `header.${Buffer.from('not json').toString('base64url')}.sig`],
    ['ペイロードがオブジェクトでない', `header.${Buffer.from('123').toString('base64url')}.sig`],
  ])('%s場合は null を返し、原因をログに残す', (_, token) => {
    const spy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    expect(decodeJwt(token)).toBeNull();
    expect(spy).toHaveBeenCalledWith(expect.stringContaining('[DEBUG]'));

    spy.mockRestore();
  });

  it('ログにトークン本体を含めない', () => {
    const spy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const token = 'secret-header.secret-payload';

    decodeJwt(token);

    expect(spy).not.toHaveBeenCalledWith(expect.stringContaining('secret'));
    spy.mockRestore();
  });
});

describe('isTokenExpired', () => {
  it('exp が現在より後なら有効', () => {
    expect(isTokenExpired(createJwt({ exp: NOW_SEC + 60 }), { now: () => NOW_MS })).toBe(false);
  });

  it('exp が現在以前なら期限切れ', () => {
    expect(isTokenExpired(createJwt({ exp: NOW_SEC }), { now: () => NOW_MS })).toBe(true);
  });

  it('leeway の秒数だけ早めに期限切れとみなす', () => {
    const token = createJwt({ exp: NOW_SEC + 30 });

    expect(isTokenExpired(token, { now: () => NOW_MS, leewaySec: 30 })).toBe(true);
    expect(isTokenExpired(token, { now: () => NOW_MS, leewaySec: 29 })).toBe(false);
  });

  it('exp がない、または数値でないトークンは期限切れとみなす', () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});

    expect(isTokenExpired(createJwt({ sub: 'user-1' }), { now: () => NOW_MS })).toBe(true);
    expect(isTokenExpired(createJwt({ exp: 'tomorrow' }), { now: () => NOW_MS })).toBe(true);

    jest.restoreAllMocks();
  });

  it('不正なトークンは期限切れとみなす', () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});

    expect(isTokenExpired('broken', { now: () => NOW_MS })).toBe(true);

    jest.restoreAllMocks();
  });

  it('オプションを省略すると現在時刻を使う', () => {
    const farFuture = Math.floor(Date.now() / 1000) + 3600;

    expect(isTokenExpired(createJwt({ exp: farFuture }))).toBe(false);
  });
});
