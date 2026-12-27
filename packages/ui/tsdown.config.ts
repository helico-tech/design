import babel from '@rolldown/plugin-babel';
import { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'tsdown';

export default defineConfig({
  // Each file in `src` itself is an entry of the package, with a line in `exports` of package.json.
  entry: ['src/*.ts', 'src/design/tokens.ts'],
  // One file per module: tree shaking works per component and 'use client' stays at the top of each file.
  unbundle: true,
  format: 'esm',
  platform: 'neutral',
  dts: true,
  sourcemap: true,
  plugins: [babel({ presets: [reactCompilerPreset()] })],
});
