import '@fontsource-variable/inter';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { missingEnvKeys } from './app/env';
import { SetupScreen } from './app/SetupScreen';
import './index.css';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element');
const root = createRoot(container);

if (missingEnvKeys.length > 0) {
  root.render(<SetupScreen missing={missingEnvKeys} />);
} else {
  // Loaded lazily so Firebase never initialises with an incomplete config.
  void import('./app/App').then(({ App }) => {
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  });
}
