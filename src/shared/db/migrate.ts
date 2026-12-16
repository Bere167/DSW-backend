import 'dotenv/config';
import { closeDatabase, connectDatabase, getOrm } from './orm.js';

async function runMigrations(): Promise<void> {
  const command = process.argv[2];
  if (command === 'test') {
    process.env.NODE_ENV = 'test';
  } else if (command !== undefined && command !== 'down') {
    throw new Error(`Comando de migración desconocido: ${command}`);
  }

  await connectDatabase();
  try {
    const migrator = getOrm().getMigrator();
    if (command === 'down') {
      await migrator.down();
    } else {
      await migrator.up();
    }
  } finally {
    await closeDatabase();
  }
}

runMigrations().catch(error => {
  console.error('No se pudieron ejecutar las migraciones:', error);
  process.exitCode = 1;
});
