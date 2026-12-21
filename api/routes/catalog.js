import { Router } from 'express';
import { getDatabase } from '../db.js';

const router = Router();

router.use((_request, response, next) => {
  response.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  next();
});

function serialize(document) {
  const { _id, ...fields } = document;
  return { ...fields, id: _id.toString() };
}

router.get('/collections', async (_request, response, next) => {
  try {
    const collections = await getDatabase()
      .collection('collections')
      .find({ active: true })
      .sort({ sortOrder: 1, name: 1 })
      .toArray();
    response.json(collections.map(serialize));
  } catch (error) {
    next(error);
  }
});

router.get('/products', async (_request, response, next) => {
  try {
    const products = await getDatabase()
      .collection('products')
      .find({ active: true, priceInPaise: { $gt: 0 } })
      .sort({ name: 1 })
      .toArray();
    response.json(products.map(serialize));
  } catch (error) {
    next(error);
  }
});

router.get('/collections/:slug/products', async (request, response, next) => {
  try {
    const database = getDatabase();
    const collection = await database.collection('collections').findOne({
      slug: request.params.slug,
      active: true,
    });

    if (!collection) {
      return response.status(404).json({ message: 'Collection not found.' });
    }

    const products = await database.collection('products')
      .find({
        collectionSlug: collection.slug,
        active: true,
        priceInPaise: { $gt: 0 },
      })
      .sort({ name: 1 })
      .toArray();

    response.json(products.map(serialize));
  } catch (error) {
    next(error);
  }
});

export default router;
