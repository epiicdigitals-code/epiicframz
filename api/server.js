import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { closeDatabase, connectToDatabase } from './db.js';
import eventsRouter from './routes/events.js';

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json());
app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});
app.use('/api/events', eventsRouter);

let server;

try {
  await connectToDatabase();
  server = app.listen(port, () => {
    console.log(`EpicFrame API listening on http://localhost:${port}`);
  });
} catch (error) {
  console.error('Unable to start the API:', error.message);
  process.exitCode = 1;
}

async function shutDown() {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }

  await closeDatabase();
}

process.on('SIGINT', () => {
  shutDown().then(() => process.exit(0)).catch((error) => {
    console.error('Error during shutdown:', error);
    process.exit(1);
  });
});

process.on('SIGTERM', () => {
  shutDown().then(() => process.exit(0)).catch((error) => {
    console.error('Error during shutdown:', error);
    process.exit(1);
  });
});
