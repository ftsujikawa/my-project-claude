/**
 * @jest-environment node
 */
import { createTokenStore } from '../../../src/services/auth/token-store';
import { createJwt } from './jwt-test-helpers';

// Runs without jsdom to reproduce server-side rendering, where `window` does not exist.
describe('createTokenStore（window がない環境）', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('例外を投げず、トークンなしとして振る舞う', () => {
    const store = createTokenStore();

    expect(() => store.save(createJwt({ exp: Date.now() / 1000 + 60 }))).not.toThrow();
    expect(store.get()).toBeNull();
    expect(() => store.clear()).not.toThrow();
  });

  it('保存先の失敗として警告を出さない', () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const store = createTokenStore();

    store.save(createJwt({ exp: Date.now() / 1000 + 60 }));
    store.get();
    store.clear();

    expect(warnSpy).not.toHaveBeenCalled();
  });
});
