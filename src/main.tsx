import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell } from '@core/AppShell';
import { appModuleRegistry } from '@core/moduleRegistry';
import { registerAllModules } from '@core/registerModules';
import { applyThemeToDocument, loadThemeMode } from '@shared/theme/themeService';
import 'katex/dist/katex.min.css';
import './index.css';

applyThemeToDocument(loadThemeMode());
registerAllModules(appModuleRegistry);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppShell />
  </StrictMode>
);
