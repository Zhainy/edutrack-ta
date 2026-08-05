import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { seedDatabase } from '@/shared/mocks/seed-database';
import { cleanInvalidDateRecords } from '@/shared/lib/database-helpers';
import { log } from '@/shared/lib/logger';
import './app/styles/globals.css';

async function bootstrap() {
  await seedDatabase();
  await cleanInvalidDateRecords().catch((err) =>
    log.warn('bootstrap', 'Error al limpiar fechas inválidas:', err)
  );

  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

bootstrap().catch((err) => log.error('bootstrap', err));
