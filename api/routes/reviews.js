import { Router } from 'express';
import { getDatabase } from '../db.js';

const router = Router();

function serialize(document) {
  const { _id, ...fields } = document;
  return { ...fields, id: _id.toString() };
}

router.get('/', async (_request, response, next) => {
  try {
    const reviews = await getDatabase()
      .collection('reviews')
      .find({ approved: { $ne: false } })
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();
    response.set('Cache-Control', 'no-store');
    response.json(reviews.map(serialize));
  } catch (error) {
    next(error);
  }
});

router.post('/', async (request, response, next) => {
  try {
    const name = String(request.body?.name || '').trim();
    const message = String(request.body?.message || '').trim();
    const rating = Number(request.body?.rating);

    if (name.length < 2 || name.length > 80) {
      return response.status(400).json({ message: 'Please enter a valid name.' });
    }
    if (message.length < 10 || message.length > 1000) {
      return response.status(400).json({ message: 'Review must be between 10 and 1000 characters.' });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return response.status(400).json({ message: 'Please select a rating from 1 to 5.' });
    }

    const result = await getDatabase().collection('reviews').insertOne({
      name,
      message,
      rating,
      approved: true,
      createdAt: new Date(),
    });
    response.status(201).json({
      id: result.insertedId.toString(),
      name,
      message,
      rating,
      approved: true,
      createdAt: new Date(),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
