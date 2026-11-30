import { defineConfig } from 'vite';

// GitHub Pages serves this repo as a project site at
// https://<user>.github.io/ScamShield/, so built asset URLs must start with
// /ScamShield/. The name is case-sensitive and must match the repo name.
// The dev server keeps '/' so local development is unchanged.
const PAGES_BASE = '/ScamShield/';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? PAGES_BASE : '/',
}));
