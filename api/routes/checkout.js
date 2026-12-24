import { createHmac, timingSafeEqual } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { Router } from 'express';
import { getDatabase } from '../db.js';
import { getProductSize } from '../../shared/productSizes.js';

const router = Router();

router.post('/webhook', async (request, response, next) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = request.get('x-razorpay-signature') || '';
    if (!webhookSecret) {
      return response.status(503).json({ message: 'Razorpay webhook verification is not configured.' });
    }
    if (!Buffer.isBuffer(request.rawBody) || !/^[a-f0-9]{64}$/i.test(signature)) {
      return response.status(400).json({ message: 'Razorpay webhook configuration or signature is invalid.' });
    }

    const expected = createHmac('sha256', webhookSecret).update(request.rawBody).digest();
    const received = Buffer.from(signature, 'hex');
    if (received.length !== expected.length || !timingSafeEqual(expected, received)) {
      return response.status(401).json({ message: 'Razorpay webhook signature could not be verified.' });
    }

    if (request.body?.event !== 'payment.captured') {
      return response.json({ received: true });
    }

    const payment = request.body.payload?.payment?.entity;
    if (!payment || typeof payment.order_id !== 'string' || typeof payment.id !== 'string') {
      return response.status(400).json({ message: 'Razorpay capture event is missing payment details.' });
    }

    const database = getDatabase();
    const order = await database.collection('orders').findOne({ razorpayOrderId: payment.order_id });
    if (!order) return response.status(404).json({ message: 'Order not found for this Razorpay payment.' });
    if (payment.amount !== order.amountInPaise || payment.currency !== 'INR' || payment.status !== 'captured') {
      return response.status(400).json({ message: 'Captured payment details do not match the order.' });
    }

    const paidAt = new Date();
    const update = await database.collection('orders').updateOne(
      { _id: order._id, status: 'payment_pending' },
      {
        $set: {
          status: 'paid',
          razorpayPaymentId: payment.id,
          paidAt,
          fulfillmentStatus: 'processing',
          fulfillmentHistory: [{ status: 'processing', at: paidAt }],
        },
      },
    );
    if (!update.matchedCount) {
      const currentOrder = await database.collection('orders').findOne({ _id: order._id });
      if (currentOrder?.status !== 'paid' || currentOrder.razorpayPaymentId !== payment.id) {
        return response.status(409).json({ message: 'Order is no longer awaiting this payment.' });
      }
    }

    response.json({ received: true });
  } catch (error) {
    next(error);
  }
});

function validCustomer(customer) {
  const phoneDigits = typeof customer?.phone === 'string' ? customer.phone.replace(/\D/g, '') : '';
  return customer &&
    typeof customer.name === 'string' && customer.name.trim().length >= 2 &&
    typeof customer.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) &&
    typeof customer.phone === 'string' && /^[0-9+\-\s()]{8,20}$/.test(customer.phone) && phoneDigits.length >= 8 && phoneDigits.length <= 15 &&
    typeof customer.address === 'string' && customer.address.trim().length >= 6 &&
    typeof customer.state === 'string' && customer.state.trim().length >= 2 &&
    typeof customer.city === 'string' && customer.city.trim().length >= 2 &&
    typeof customer.postalCode === 'string' && /^[A-Za-z0-9 -]{4,12}$/.test(customer.postalCode);
}

router.post('/track', async (request, response, next) => {
  try {
    const orderNumber = typeof request.body?.orderNumber === 'string' ? request.body.orderNumber.trim().toUpperCase() : '';
    const customerName = typeof request.body?.customerName === 'string' ? request.body.customerName.trim().toLowerCase() : '';
    if (!/^EF[A-Za-z0-9-]{8,40}$/i.test(orderNumber) || customerName.length < 2) {
      return response.status(400).json({ message: 'Enter a valid order number and customer name.' });
    }

    const order = await getDatabase().collection('orders').findOne({
      orderNumber,
      status: 'paid',
    });
    if (!order || order.customer?.name?.trim().toLowerCase() !== customerName) {
      return response.status(404).json({ message: 'No matching paid order was found.' });
    }

    response.json({
      orderNumber: order.orderNumber,
      customerName: order.customer.name,
      status: order.status,
      fulfillmentStatus: order.fulfillmentStatus || 'processing',
      fulfillmentHistory: order.fulfillmentHistory || [],
      carrier: order.carrier || '',
      trackingNumber: order.trackingNumber || '',
      trackingUrl: order.trackingUrl || '',
      amountInPaise: order.amountInPaise,
      items: (order.items || []).map((item) => ({
        name: item.name,
        quantity: item.quantity,
        sizeLabel: item.sizeLabel,
      })),
      paidAt: order.paidAt,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/orders', async (request, response, next) => {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keyId || !keySecret) {
      return response.status(503).json({ message: 'Online checkout is not configured yet.' });
    }

    const customer = request.body?.customer;
    const rawItems = request.body?.items;
    if (!validCustomer(customer) || !Array.isArray(rawItems) || rawItems.length < 1 || rawItems.length > 30) {
      return response.status(400).json({ message: 'Enter valid contact and delivery details and at least one product.' });
    }

    const quantities = new Map();
    for (const item of rawItems) {
      const size = getProductSize(item?.sizeId);
      if (!item || !ObjectId.isValid(item.productId) || !size || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
        return response.status(400).json({ message: 'One or more cart items are invalid.' });
      }
      const customText = typeof item.customText === 'string' ? item.customText.trim().slice(0, 120) : '';
      const customPhoto = typeof item.customPhoto === 'string' && item.customPhoto.startsWith('data:image/') ? item.customPhoto.slice(0, 14000000) : '';
      const id = item.productId.toString();
      const cartKey = `${id}:${size.id}:${customText}:${customPhoto ? 'photo' : ''}`;
      const cartItem = quantities.get(cartKey) || { productId: id, sizeId: size.id, quantity: 0, customText, customPhoto };
      cartItem.quantity += item.quantity;
      quantities.set(cartKey, cartItem);
      if (cartItem.quantity > 20) {
        return response.status(400).json({ message: 'A cart item exceeds the maximum quantity of 20.' });
      }
    }

    const database = getDatabase();
    const productIds = [...new Set([...quantities.values()].map((item) => item.productId))];
    const products = await database.collection('products').find({
      _id: { $in: productIds.map((id) => new ObjectId(id)) },
      active: true,
      priceInPaise: { $gt: 0 },
    }).toArray();

    if (products.length !== productIds.length) {
      return response.status(400).json({ message: 'A product in your cart is no longer available.' });
    }

    const productsById = new Map(products.map((product) => [product._id.toString(), product]));
    const items = [...quantities.values()].map(({ productId, sizeId, quantity, customText, customPhoto }) => {
      const product = productsById.get(productId);
      const size = getProductSize(sizeId);
      return {
        productId,
        name: product.name,
        image: product.image,
        customText: customText || '',
        customPhoto: customPhoto || '',
        sizeId: size.id,
        sizeLabel: size.label,
        widthInches: size.widthInches,
        heightInches: size.heightInches,
        quantity,
        priceInPaise: product.priceInPaise,
        courierChargeInPaise: 0,
      };
    });
    const amountInPaise = items.reduce((total, item) => total + item.priceInPaise * item.quantity, 0);
    if (!Number.isSafeInteger(amountInPaise) || amountInPaise < 100) {
      return response.status(400).json({ message: "The order total is invalid or below Razorpay's minimum amount." });
    }

    const orderNumber = `EF${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
    const credentials = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const razorpayResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: 'INR',
        receipt: orderNumber,
      }),
    });
    const razorpayOrder = await razorpayResponse.json();
    if (!razorpayResponse.ok) {
      return response.status(502).json({ message: razorpayOrder.error?.description || 'Razorpay could not create the payment order.' });
    }

    const now = new Date();
    const order = {
      orderNumber,
      customer: {
        name: customer.name.trim(),
        email: customer.email.trim().toLowerCase(),
        phone: customer.phone.trim(),
        address: customer.address.trim(),
        state: customer.state.trim(),
        city: customer.city.trim(),
        postalCode: customer.postalCode.trim(),
      },
      items,
      amountInPaise,
      courierChargeInPaise: 0,
      currency: 'INR',
      status: 'payment_pending',
      razorpayOrderId: razorpayOrder.id,
      createdAt: now,
    };
    const result = await database.collection('orders').insertOne(order);
    response.status(201).json({
      appOrderId: result.insertedId.toString(),
      orderNumber,
      razorpayOrderId: razorpayOrder.id,
      keyId,
      amount: amountInPaise,
      currency: 'INR',
      items,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/verify', async (request, response, next) => {
  try {
    const { appOrderId, razorpay_order_id: razorpayOrderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = request.body || {};
    if (!ObjectId.isValid(appOrderId) || typeof razorpayOrderId !== 'string' ||
        typeof paymentId !== 'string' || typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) {
      return response.status(400).json({ message: 'Payment verification details are invalid.' });
    }

    const database = getDatabase();
    const order = await database.collection('orders').findOne({
      _id: new ObjectId(appOrderId),
      razorpayOrderId,
    });
    if (!order) return response.status(404).json({ message: 'Order not found.' });
    const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    if (!secret || !keyId) return response.status(503).json({ message: 'Payment verification is not configured.' });

    const expected = createHmac('sha256', secret).update(`${razorpayOrderId}|${paymentId}`).digest();
    const received = Buffer.from(signature, 'hex');
    if (received.length !== expected.length || !timingSafeEqual(expected, received)) {
      return response.status(400).json({ message: 'Razorpay payment signature could not be verified.' });
    }

    const credentials = Buffer.from(`${keyId}:${secret}`).toString('base64');
    const paymentResponse = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: `Basic ${credentials}` },
    });
    const payment = await paymentResponse.json();
    if (!paymentResponse.ok) {
      return response.status(502).json({ message: payment.error?.description || 'Razorpay payment status could not be confirmed.' });
    }
    if (payment.order_id !== razorpayOrderId || payment.amount !== order.amountInPaise || payment.currency !== 'INR' || payment.status !== 'captured') {
      return response.status(400).json({ message: 'Razorpay has not confirmed a captured payment for this order.' });
    }

    if (order.status === 'paid') {
      if (order.razorpayPaymentId !== paymentId) {
        return response.status(409).json({ message: 'This order was paid using a different payment.' });
      }
      return response.json({ verified: true, orderNumber: order.orderNumber });
    }
    if (order.status !== 'payment_pending') {
      return response.status(409).json({ message: 'This order is no longer awaiting payment.' });
    }

    const paidAt = new Date();
    await database.collection('orders').updateOne(
      { _id: order._id, status: 'payment_pending' },
      {
        $set: {
          status: 'paid',
          razorpayPaymentId: paymentId,
          paidAt,
          fulfillmentStatus: 'processing',
          fulfillmentHistory: [{ status: 'processing', at: paidAt }],
        },
      },
    );
    response.json({ verified: true, orderNumber: order.orderNumber });
  } catch (error) {
    next(error);
  }
});

export default router;
