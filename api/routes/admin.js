import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { ObjectId } from 'mongodb';
import { Router } from 'express';
import { getDatabase } from '../db.js';

const router = Router();
const cookieName = 'epicframe_admin';
const sessionLifetimeMs = 8 * 60 * 60 * 1000;
const sessions = new Map();
const failedLogins = new Map();
const scrypt = promisify(scryptCallback);

router.use((_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store');
  next();
});

function getSessionToken(request) {
  const match = (request.headers.cookie || '').match(/(?:^|;\s*)epicframe_admin=([a-f0-9]{64})(?:;|$)/);
  return match ? match[1] : '';
}

function setSessionCookie(response, token, maxAge) {
  const attributes = [
    `${cookieName}=${token}`,
    'HttpOnly',
    'SameSite=Strict',
    'Path=/api/admin',
    `Max-Age=${maxAge}`,
  ];
  if (process.env.NODE_ENV === 'production') attributes.push('Secure');
  response.setHeader('Set-Cookie', attributes.join('; '));
}

function requireAdmin(request, response, next) {
  const token = getSessionToken(request);
  const session = sessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    if (token) sessions.delete(token);
    setSessionCookie(response, '', 0);
    return response.status(401).json({ message: 'Admin login required.' });
  }
  session.expiresAt = Date.now() + sessionLifetimeMs;
  request.adminCsrfToken = session.csrfToken;
  next();
}

function requireCsrfToken(request, response, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return next();
  const candidate = request.get('x-csrf-token') || '';
  if (!/^[a-f0-9]{64}$/i.test(candidate)) {
    return response.status(403).json({ message: 'A valid admin security token is required.' });
  }
  const expected = Buffer.from(request.adminCsrfToken, 'hex');
  const received = Buffer.from(candidate, 'hex');
  if (received.length !== expected.length || !timingSafeEqual(expected, received)) {
    return response.status(403).json({ message: 'A valid admin security token is required.' });
  }
  next();
}

function allowLoginAttempt(ip) {
  const now = Date.now();
  for (const [address, attempt] of failedLogins) {
    if (attempt.resetAt <= now) failedLogins.delete(address);
  }
  const attempt = failedLogins.get(ip);
  if (!attempt || attempt.resetAt <= now) {
    failedLogins.set(ip, { count: 0, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  return attempt.count < 6;
}

function recordFailedLogin(ip) {
  const attempt = failedLogins.get(ip);
  if (attempt) attempt.count += 1;
}

function serialize(document) {
  const { _id, ...fields } = document;
  return { ...fields, id: _id.toString() };
}

function slugify(value) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function isValidImage(value) {
  return typeof value === 'string' &&
    (value.startsWith('/') && !value.startsWith('//') || /^https:\/\/[^\s]+$/i.test(value));
}

function normalizeProduct(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const collectionSlug = typeof body.collectionSlug === 'string' ? body.collectionSlug.trim() : '';
  const image = typeof body.image === 'string' ? body.image.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const price = body.price === '' || body.price === null || body.price === undefined ? null : Number(body.price);

  if (!name || name.length > 120 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(collectionSlug) ||
      !isValidImage(image) || description.length > 2000 ||
      (price !== null && (!Number.isFinite(price) || price <= 0 || price > 10000000))) {
    return null;
  }

  const priceInPaise = price === null ? null : Math.round(price * 100);
  if (priceInPaise !== null && priceInPaise < 1) return null;
  return {
    name,
    slug: slugify(name),
    collectionSlug,
    image,
    description,
    priceInPaise,
    active: body.active === true && priceInPaise !== null && priceInPaise > 0,
  };
}

function normalizeCollection(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const image = typeof body.image === 'string' ? body.image.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const slug = slugify(name);

  if (!name || name.length > 80 || !slug || !isValidImage(image) || description.length > 500) {
    return null;
  }

  return { name, slug, image, description, active: body.active !== false };
}

router.post('/login', async (request, response, next) => {
  try {
    const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const configuredPassword = process.env.ADMIN_PASSWORD;
    if (!configuredEmail || !configuredPassword || configuredPassword.length < 12) {
      return response.status(503).json({ message: 'Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters in the server environment.' });
    }

    const ip = request.ip || 'unknown';
    if (!allowLoginAttempt(ip)) {
      return response.status(429).json({ message: 'Too many login attempts. Try again in 15 minutes.' });
    }

    const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : '';
    const password = typeof request.body?.password === 'string' ? request.body.password : '';
    const account = email === configuredEmail && password.length <= 1024
      ? await getDatabase().collection('adminlogin').findOne({ email, role: 'admin' })
      : null;
    let passwordMatches = false;

    if (account && /^[a-f0-9]{32}$/i.test(account.passwordSalt || '') && /^[a-f0-9]{128}$/i.test(account.passwordHash || '')) {
      const candidateHash = await scrypt(password, account.passwordSalt, 64);
      passwordMatches = timingSafeEqual(candidateHash, Buffer.from(account.passwordHash, 'hex'));
    }

    if (!passwordMatches) {
      recordFailedLogin(ip);
      return response.status(401).json({ message: 'The admin email or password is incorrect.' });
    }

    failedLogins.delete(ip);
    for (const [token, session] of sessions) {
      if (session.expiresAt <= Date.now()) sessions.delete(token);
    }
    const token = randomBytes(32).toString('hex');
    const csrfToken = randomBytes(32).toString('hex');
    sessions.set(token, { expiresAt: Date.now() + sessionLifetimeMs, csrfToken });
    setSessionCookie(response, token, sessionLifetimeMs / 1000);
    response.json({ authenticated: true, csrfToken });
  } catch (error) {
    next(error);
  }
});

router.get('/session', requireAdmin, (_request, response) => {
  const token = getSessionToken(_request);
  response.json({ authenticated: true, csrfToken: sessions.get(token).csrfToken });
});

router.post('/logout', (request, response) => {
  const token = getSessionToken(request);
  if (token) sessions.delete(token);
  setSessionCookie(response, '', 0);
  response.status(204).end();
});

router.use(requireAdmin);
router.use(requireCsrfToken);

router.get('/overview', async (_request, response, next) => {
  try {
    const database = getDatabase();
    const ordersStore = database.collection('orders');
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);

    const [productCount, activeProductCount, collectionCount, orderCount, paidSummary, customerSummary, monthlySales, recentOrders] = await Promise.all([
      database.collection('products').countDocuments({}),
      database.collection('products').countDocuments({ active: true }),
      database.collection('collections').countDocuments({}),
      ordersStore.countDocuments({}),
      ordersStore.aggregate([
        { $match: { status: 'paid' } },
        { $group: { _id: null, revenueInPaise: { $sum: '$amountInPaise' }, paidOrderCount: { $sum: 1 } } },
      ]).toArray(),
      ordersStore.aggregate([
        { $match: { status: 'paid' } },
        { $group: { _id: { $toLower: '$customer.email' } } },
        { $count: 'customerCount' },
      ]).toArray(),
      ordersStore.aggregate([
        { $match: { status: 'paid', paidAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$paidAt' } },
            amountInPaise: { $sum: '$amountInPaise' },
          },
        },
        { $sort: { _id: 1 } },
      ]).toArray(),
      ordersStore.find({}).sort({ createdAt: -1 }).limit(6).toArray(),
    ]);

    response.json({
      productCount,
      activeProductCount,
      collectionCount,
      orderCount,
      paidOrderCount: paidSummary[0]?.paidOrderCount || 0,
      customerCount: customerSummary[0]?.customerCount || 0,
      revenueInPaise: paidSummary[0]?.revenueInPaise || 0,
      monthlySales: monthlySales.map(({ _id, amountInPaise }) => [_id, amountInPaise]),
      recentOrders: recentOrders.map(serialize),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/products', async (_request, response, next) => {
  try {
    const products = await getDatabase().collection('products').find({}).sort({ createdAt: -1 }).toArray();
    response.json(products.map(serialize));
  } catch (error) {
    next(error);
  }
});

router.post('/products', async (request, response, next) => {
  try {
    const product = normalizeProduct(request.body || {});
    if (!product) {
      return response.status(400).json({ message: 'Enter a name, collection, image, and a valid price.' });
    }

    const database = getDatabase();
    const collectionExists = await database.collection('collections').findOne({ slug: product.collectionSlug });
    if (!collectionExists) {
      return response.status(400).json({ message: 'Select an existing collection.' });
    }

    const now = new Date();
    const result = await database.collection('products').insertOne({
      ...product,
      createdAt: now,
      updatedAt: now,
    });
    response.status(201).json({ ...product, createdAt: now, updatedAt: now, id: result.insertedId.toString() });
  } catch (error) {
    if (error.code === 11000) return response.status(409).json({ message: 'A product with that name already exists.' });
    next(error);
  }
});

router.put('/products/:id', async (request, response, next) => {
  try {
    if (!ObjectId.isValid(request.params.id)) {
      return response.status(400).json({ message: 'That product ID is not valid.' });
    }
    const product = normalizeProduct(request.body || {});
    if (!product) {
      return response.status(400).json({ message: 'Enter a name, collection, image, and a valid price.' });
    }

    const database = getDatabase();
    const collectionExists = await database.collection('collections').findOne({ slug: product.collectionSlug });
    if (!collectionExists) {
      return response.status(400).json({ message: 'Select an existing collection.' });
    }

    const result = await database.collection('products').findOneAndUpdate(
      { _id: new ObjectId(request.params.id) },
      { $set: { ...product, updatedAt: new Date() } },
      { returnDocument: 'after' },
    );
    if (!result) return response.status(404).json({ message: 'Product not found.' });
    response.json(serialize(result));
  } catch (error) {
    if (error.code === 11000) return response.status(409).json({ message: 'A product with that name already exists.' });
    next(error);
  }
});

router.delete('/products/:id', async (request, response, next) => {
  try {
    if (!ObjectId.isValid(request.params.id)) {
      return response.status(400).json({ message: 'That product ID is not valid.' });
    }
    const result = await getDatabase().collection('products').deleteOne({ _id: new ObjectId(request.params.id) });
    if (!result.deletedCount) return response.status(404).json({ message: 'Product not found.' });
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.get('/collections', async (_request, response, next) => {
  try {
    const collections = await getDatabase().collection('collections').find({}).sort({ sortOrder: 1, name: 1 }).toArray();
    response.json(collections.map(serialize));
  } catch (error) {
    next(error);
  }
});

router.post('/collections', async (request, response, next) => {
  try {
    const collection = normalizeCollection(request.body || {});
    if (!collection) {
      return response.status(400).json({ message: 'Enter a valid collection name and image.' });
    }
    const now = new Date();
    const collectionStore = getDatabase().collection('collections');
    const sortOrder = await collectionStore.countDocuments({});
    const result = await collectionStore.insertOne({ ...collection, sortOrder, createdAt: now });
    response.status(201).json({ ...collection, sortOrder, createdAt: now, id: result.insertedId.toString() });
  } catch (error) {
    if (error.code === 11000) return response.status(409).json({ message: 'That collection already exists.' });
    next(error);
  }
});

router.put('/collections/:id', async (request, response, next) => {
  try {
    if (!ObjectId.isValid(request.params.id)) {
      return response.status(400).json({ message: 'That collection ID is not valid.' });
    }
    const collection = normalizeCollection(request.body || {});
    if (!collection) {
      return response.status(400).json({ message: 'Enter a valid collection name and image.' });
    }
    const database = getDatabase();
    const existing = await database.collection('collections').findOne({ _id: new ObjectId(request.params.id) });
    if (!existing) return response.status(404).json({ message: 'Collection not found.' });
    if (existing.slug !== collection.slug && await database.collection('products').countDocuments({ collectionSlug: existing.slug })) {
      return response.status(409).json({ message: "Move this collection's products before changing its name." });
    }

    const result = await database.collection('collections').findOneAndUpdate(
      { _id: new ObjectId(request.params.id) },
      { $set: { ...collection, updatedAt: new Date() } },
      { returnDocument: 'after' },
    );
    response.json(serialize(result));
  } catch (error) {
    if (error.code === 11000) return response.status(409).json({ message: 'That collection already exists.' });
    next(error);
  }
});

router.delete('/collections/:id', async (request, response, next) => {
  try {
    if (!ObjectId.isValid(request.params.id)) {
      return response.status(400).json({ message: 'That collection ID is not valid.' });
    }
    const database = getDatabase();
    const collection = await database.collection('collections').findOne({ _id: new ObjectId(request.params.id) });
    if (!collection) return response.status(404).json({ message: 'Collection not found.' });
    if (await database.collection('products').countDocuments({ collectionSlug: collection.slug })) {
      return response.status(409).json({ message: "Move or delete this collection's products first." });
    }
    await database.collection('collections').deleteOne({ _id: collection._id });
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.get('/orders', async (_request, response, next) => {
  try {
    const orders = await getDatabase().collection('orders').find({}).sort({ createdAt: -1 }).limit(200).toArray();
    response.json(orders.map(serialize));
  } catch (error) {
    next(error);
  }
});

router.patch('/orders/:id/tracking', async (request, response, next) => {
  try {
    if (!ObjectId.isValid(request.params.id)) {
      return response.status(400).json({ message: 'That order ID is not valid.' });
    }

    const { fulfillmentStatus, carrier, trackingNumber, trackingUrl } = request.body || {};
    const allowedStatuses = ['processing', 'shipped', 'delivered'];
    if (!allowedStatuses.includes(fulfillmentStatus) ||
        typeof carrier !== 'string' || carrier.trim().length > 100 ||
        typeof trackingNumber !== 'string' || trackingNumber.trim().length > 120 ||
        typeof trackingUrl !== 'string' || trackingUrl.trim().length > 500 ||
        (trackingUrl.trim() && !/^https:\/\/[^\s]+$/i.test(trackingUrl.trim()))) {
      return response.status(400).json({ message: 'Enter a valid fulfillment status and tracking details.' });
    }

    const orderStore = getDatabase().collection('orders');
    const orderId = new ObjectId(request.params.id);
    const order = await orderStore.findOne({ _id: orderId });
    if (!order) return response.status(404).json({ message: 'Order not found.' });
    if (order.status !== 'paid') {
      return response.status(409).json({ message: 'Only paid orders can be prepared or shipped.' });
    }

    const now = new Date();
    const currentStatus = order.fulfillmentStatus || 'processing';
    const update = {
      $set: {
        fulfillmentStatus,
        carrier: carrier.trim(),
        trackingNumber: trackingNumber.trim(),
        trackingUrl: trackingUrl.trim(),
        fulfillmentUpdatedAt: now,
      },
    };
    const history = Array.isArray(order.fulfillmentHistory) ? order.fulfillmentHistory : [];
    if (history.length === 0) {
      const initialStatus = { status: currentStatus, at: order.paidAt || order.createdAt };
      update.$set.fulfillmentHistory = currentStatus === fulfillmentStatus
        ? [initialStatus]
        : [initialStatus, { status: fulfillmentStatus, at: now }];
    } else if (currentStatus !== fulfillmentStatus) {
      update.$push = { fulfillmentHistory: { status: fulfillmentStatus, at: now } };
    }

    const filter = { _id: orderId, status: 'paid' };
    filter.fulfillmentStatus = order.fulfillmentStatus === undefined
      ? { $exists: false }
      : order.fulfillmentStatus;
    const updateResult = await orderStore.updateOne(filter, update);
    if (!updateResult.matchedCount) {
      return response.status(409).json({ message: 'This order changed while you were updating it. Refresh and try again.' });
    }

    const updatedOrder = await orderStore.findOne({ _id: orderId });
    if (!updatedOrder) return response.status(404).json({ message: 'Order not found.' });
    response.json(serialize(updatedOrder));
  } catch (error) {
    next(error);
  }
});

router.get('/customers', async (_request, response, next) => {
  try {
    const customers = await getDatabase().collection('orders').aggregate([
      { $match: { status: 'paid' } },
      { $sort: { paidAt: 1 } },
      {
        $group: {
          _id: { $toLower: '$customer.email' },
          name: { $last: '$customer.name' },
          email: { $last: '$customer.email' },
          phone: { $last: '$customer.phone' },
          orderCount: { $sum: 1 },
          totalSpentInPaise: { $sum: '$amountInPaise' },
          lastOrderAt: { $max: '$paidAt' },
        },
      },
      { $sort: { lastOrderAt: -1 } },
      { $limit: 500 },
    ]).toArray();
    response.json(customers.map(({ _id, ...customer }) => customer));
  } catch (error) {
    next(error);
  }
});

export default router;
