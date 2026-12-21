import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { closeDatabase, connectToDatabase } from './db.js';
import adminRouter from './routes/admin.js';
import authRouter from './routes/auth.js';
import catalogRouter from './routes/catalog.js';
import checkoutRouter from './routes/checkout.js';
import eventsRouter from './routes/events.js';
import reviewsRouter from './routes/reviews.js';
import { seedCatalog } from './seed.js';

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({
  limit: '12mb',
  verify: (request, _response, buffer) => {
    request.rawBody = Buffer.from(buffer);
  },
}));
app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});
app.use('/api/auth', authRouter);
app.use('/api/events', eventsRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/catalog', catalogRouter);
app.use('/api/admin', adminRouter);
app.use('/api/checkout', checkoutRouter);
app.use((error, _request, response, _next) => {
  console.error('API error:', error);
  response.status(500).json({ message: 'Something went wrong while handling this request.' });
});

let server;

try {
  await connectToDatabase();
  await seedCatalog();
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
