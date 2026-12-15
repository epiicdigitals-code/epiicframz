import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';
import { getDatabase } from './db.js';

const scrypt = promisify(scryptCallback);

const initialCollections = [
  { name: 'Devotional', slug: 'devotional', image: '/devotional-collection.png' },
  { name: 'Vijay Cinema', slug: 'cinema', image: '/cinema-collection-clean.png' },
  { name: 'Leaders', slug: 'leaders', image: '/leaders-collection.png' },
  { name: 'Customised', slug: 'customised', image: '/customised-calendar-collection.png' },
  { name: 'Corporate', slug: 'corporate', image: '/corporate-collection.png' },
];

const initialProducts = [
  { name: 'Vijay Gold-Framed Calendar Poster', slug: 'vijay-gold-framed-calendar', collectionSlug: 'cinema', image: '/vijay-gold-framed-calendar.png' },
  { name: 'Ajith Kumar 2027 Calendar', slug: 'ajith-kumar-2027-calendar', collectionSlug: 'cinema', image: '/ajith-2027-calendar.png' },
  { name: 'Vijay 2027 Tamil Calendar Poster', slug: 'vijay-2027-tamil-calendar', collectionSlug: 'cinema', image: '/vijay-2027-tamil-calendar.png' },
  { name: 'Ganesha 2027 Tamil Calendar Poster', slug: 'ganesha-2027-tamil-calendar', collectionSlug: 'devotional', image: '/ganesha-2027-calendar.png' },
  { name: 'Saraswati Devotional Calendar 2027', slug: 'saraswati-devotional-calendar-2027', collectionSlug: 'devotional', image: '/saraswati-2027-calendar.png' },
  { name: 'Golden Vel Wall Calendar 2027', slug: 'golden-vel-wall-calendar-2027', collectionSlug: 'devotional', image: '/vel-2027-calendar.png' },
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
  ]);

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
    { $setOnInsert: { ...product, description: '', priceInPaise: null, active: false, createdAt: new Date(), updatedAt: new Date() } },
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
