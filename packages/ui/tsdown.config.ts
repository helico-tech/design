import babel from '@rolldown/plugin-babel';
import { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'tsdown';
import manifest from './package.json' with { type: 'json' };

/** Every module in `exports`. A new entry needs no change here. */
const entry = Object.values(manifest.exports).flatMap((target) => {
  const source = typeof target === 'string' ? undefined : target['@helico-tech/source'];
  return source?.endsWith('.ts') ? [source] : [];
});

export default defineConfig({
  entry,
  // One file per module: tree shaking works per component and 'use client' stays at the top of each file.
  unbundle: true,
  format: 'esm',
  platform: 'neutral',
  dts: true,
  sourcemap: true,
  plugins: [babel({ presets: [reactCompilerPreset()] })],
});
