import { ObjectId } from 'mongodb';
import { Router } from 'express';
import { getDatabase } from '../db.js';

const router = Router();
const validCategories = new Set(['work', 'personal', 'health', 'social']);

function isValidEvent(event) {
  return (
    typeof event.title === 'string' &&
    event.title.trim().length > 0 &&
    typeof event.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(event.date) &&
    typeof event.time === 'string' &&
    /^\d{2}:\d{2}$/.test(event.time) &&
    typeof event.category === 'string' &&
    validCategories.has(event.category)
  );
}

router.get('/', async (request, response, next) => {
  try {
    const filter = {};
    if (request.query.from || request.query.to) {
      filter.date = {};
      if (request.query.from) filter.date.$gte = String(request.query.from);
      if (request.query.to) filter.date.$lte = String(request.query.to);
    }

    const events = await getDatabase()
      .collection('events')
      .find(filter)
      .sort({ date: 1, time: 1 })
      .toArray();

    response.json(events.map((event) => ({ ...event, id: event._id.toString() })));
  } catch (error) {
    next(error);
  }
});

router.post('/', async (request, response, next) => {
  try {
    if (!isValidEvent(request.body)) {
      return response.status(400).json({
        message: 'Add a title, valid date and time, and choose a category.',
      });
    }

    const event = {
      title: request.body.title.trim(),
      date: request.body.date,
      time: request.body.time,
      category: request.body.category,
      ...(typeof request.body.description === 'string' && request.body.description.trim()
        ? { description: request.body.description.trim() }
        : {}),
      createdAt: new Date(),
    };

    const result = await getDatabase().collection('events').insertOne(event);
    response.status(201).json({ ...event, id: result.insertedId.toString() });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (request, response, next) => {
  try {
    if (!ObjectId.isValid(request.params.id)) {
      return response.status(400).json({ message: 'That event ID is not valid.' });
    }

    const result = await getDatabase()
      .collection('events')
      .deleteOne({ _id: new ObjectId(request.params.id) });

    if (!result.deletedCount) {
      return response.status(404).json({ message: 'Event not found.' });
    }

    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.use((error, _request, response, _next) => {
  console.error('Events API error:', error);
  response.status(500).json({ message: 'Something went wrong while handling events.' });
});

export default router;
