# EpicFrame Calendar

A React calendar with Tailwind CSS, an Express API, and MongoDB event storage.

## Get started

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` to your MongoDB connection string. The API uses the MongoDB driver's defaults; no workload-specific pool or timeout settings are assumed.
3. Start the API and frontend together with `npm run dev`.
4. Open the Vite URL shown in the terminal (usually http://localhost:5173).

The calendar shows sample events in preview mode if the API cannot connect. New events are saved to MongoDB when the API is connected.

## Production build

- `npm run build` creates the frontend in `dist`.
- `npm start` starts the API. Set `PORT`, `MONGODB_URI`, and optionally `MONGODB_DB` in `.env`.

The API provides `GET /api/events`, `POST /api/events`, and `DELETE /api/events/:id`.
