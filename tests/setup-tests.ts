import '@testing-library/jest-dom';
import { TextDecoder } from 'node:util';

// jsdom omits TextDecoder although every supported browser ships it; JWT decoding relies on it.
if (typeof globalThis.TextDecoder === 'undefined') {
  globalThis.TextDecoder = TextDecoder as typeof globalThis.TextDecoder;
}
