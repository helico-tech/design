import '@fontsource-variable/figtree/index.css';
import '@fontsource-variable/geist-mono/index.css';
import '@fontsource-variable/ibm-plex-sans/index.css';
import '@fontsource-variable/inter/index.css';
import '@fontsource-variable/jetbrains-mono/index.css';
import '@fontsource-variable/national-park/index.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import '@helico-tech/ui/structure.css';
import './showcase.css';
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app';
import { loadDesigns, loadStyles } from './designs';
import { keepPagesAroundStill } from './kit/scene';
import { readSettings } from './settings';

const container = document.getElementById('app');
if (!container) throw new Error('index.html has no #app');

keepPagesAroundStill();

// The styles must be there before the first paint, and the shell measures itself while it mounts.
const designs = await loadDesigns();
await loadStyles(readSettings(location.search, designs).design);
createRoot(container).render(
  <React.StrictMode>
    <App designs={designs} />
  </React.StrictMode>,
);
