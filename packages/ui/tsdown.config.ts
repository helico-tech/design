import babel from '@rolldown/plugin-babel';
import { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/index.ts', 'src/design/tokens.ts'],
  // One file per module: tree shaking works per component and 'use client' stays at the top of each file.
  unbundle: true,
  format: 'esm',
  platform: 'neutral',
  dts: true,
  sourcemap: true,
  plugins: [babel({ presets: [reactCompilerPreset()] })],
});
