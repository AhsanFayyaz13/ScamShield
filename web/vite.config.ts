import { defineConfig } from 'vite';
import { RDAP_HOSTS } from './src/domain/rdap.ts';

// GitHub Pages serves this repo as a project site at
// https://<user>.github.io/ScamShield/, so built asset URLs must start with
// /ScamShield/. The name is case-sensitive and must match the repo name.
// The dev server keeps '/' so local development is unchanged.
const PAGES_BASE = '/ScamShield/';

// The browser itself enforces the privacy promise: the built page may only talk
// to its own site and the domain-age servers. 'wasm-unsafe-eval' lets the OCR
// engine run; inline styles are used by the score meter.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "worker-src 'self' blob:",
  `connect-src 'self' data: blob: ${RDAP_HOSTS.map((host) => `https://${host}`).join(' ')}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

export default defineConfig(({ command, isPreview }) => ({
  // `npm run preview` serves the built files, so it needs the same base.
  base: command === 'build' || isPreview ? PAGES_BASE : '/',
  plugins: [
    {
      name: 'content-security-policy',
      // Build only: the dev server needs inline scripts and a websocket.
      apply: 'build',
      transformIndexHtml: () => [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY }, injectTo: 'head-prepend' },
      ],
    },
  ],
}));
