import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';
import { getDatabase } from './db.js';

const scrypt = promisify(scryptCallback);

const initialCollections = [
  { name: 'Devotional', slug: 'devotional', image: '/devotional-collection.png' },
  { name: 'Vijay Cinema', slug: 'cinema', image: '/cinema-collection-clean.png' },
  { name: 'Leaders', slug: 'leaders', image: '/leaders-collection.png' },
  { name: 'Customised', slug: 'customised', image: '/customised-calendar-collection.png' },
];

const initialProducts = [
  { name: 'Vijay 2027 Frame Calendar', slug: 'vijay-2027-frame-calendar', collectionSlug: 'cinema', image: '/vijay-2027-frame-calendar.webp', priceInPaise: 34900, active: true },
  { name: 'Customised Frame Calendar', slug: 'customised-frame-calendar', collectionSlug: 'customised', image: '/customised-calendar-collection.webp', priceInPaise: 34900, active: true },
  { name: 'Thirupathi Frame Calendar', slug: 'thirupathi-frame-calendar', collectionSlug: 'devotional', image: '/thirupathi-frame-calendar.webp', priceInPaise: 34900, active: true },
  { name: 'Yaamiruka Bayam Yen Frame Calendar', slug: 'yaamiruka-bayam-yen-frame-calendar', collectionSlug: 'devotional', image: '/yaamiruka-bayam-yen-frame-calendar.webp', priceInPaise: 34900, active: true },
  { name: 'Raja Alangaram Murugan Frame Calendar', slug: 'raja-alangaram-murugan-frame-calendar', collectionSlug: 'devotional', image: '/raja-alangaram-murugan-frame-calendar.webp', priceInPaise: 34900, active: true },
];

export async function seedCatalog() {
  const database = getDatabase();
  const collectionStore = database.collection('collections');
  const productStore = database.collection('products');

  await Promise.all([
    collectionStore.createIndex({ slug: 1 }, { unique: true }),
    productStore.createIndex({ slug: 1 }, { unique: true }),
    database.collection('adminlogin').createIndex({ email: 1 }, { unique: true }),
    database.collection('orders').createIndex({ orderNumber: 1 }, { unique: true }),
    database.collection('orders').createIndex({ razorpayOrderId: 1 }, { unique: true }),
    database.collection('orders').createIndex({ status: 1, createdAt: -1 }),
    database.collection('reviews').createIndex({ approved: 1, createdAt: -1 }),
  ]);

  await collectionStore.deleteOne({ slug: 'corporate' });

  await Promise.all(initialCollections.map((collection) => collectionStore.updateOne(
    { slug: collection.slug },
    {
      $set: { sortOrder: initialCollections.indexOf(collection) },
      $setOnInsert: { ...collection, active: true, createdAt: new Date() },
    },
    { upsert: true },
  )));

  await Promise.all(initialProducts.map((product) => productStore.updateOne(
    { slug: product.slug },
    {
      $set: {
        name: product.name,
        collectionSlug: product.collectionSlug,
        image: product.image,
        description: '',
        updatedAt: new Date(),
      },
      $setOnInsert: {
        slug: product.slug,
        priceInPaise: product.priceInPaise,
        active: product.active,
        createdAt: new Date(),
      },
    },
    { upsert: true },
  )));

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password && password.length >= 12) {
    const salt = randomBytes(16).toString('hex');
    const passwordHash = (await scrypt(password, salt, 64)).toString('hex');
    const adminStore = database.collection('adminlogin');
    await adminStore.deleteMany({ managedByEnvironment: true, email: { $ne: email } });
    await adminStore.updateOne(
      { email },
      {
        $set: { email, passwordSalt: salt, passwordHash, role: 'admin', managedByEnvironment: true, updatedAt: new Date() },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true },
    );
  }
}
