export const META_PIXEL_ID = '1177201868044756';

function canTrack() {
  return typeof window !== 'undefined' && typeof window.fbq === 'function';
}

export function trackMetaEvent(eventName, data = {}, eventId) {
  if (!canTrack()) return false;
  if (eventId) {
    window.fbq('track', eventName, data, { eventID: eventId });
  } else {
    window.fbq('track', eventName, data);
  }
  return true;
}

export function trackMetaPageView(pathname = window.location.pathname) {
  const key = `epicframe:meta:page:${pathname}`;
  if (window.sessionStorage.getItem(key)) return false;
  const tracked = trackMetaEvent('PageView', { page_path: pathname });
  if (tracked) window.sessionStorage.setItem(key, '1');
  return tracked;
}

export function trackMetaViewContent(product) {
  if (!product?.id && !product?.name) return;
  const contentId = String(product.id || product.name);
  const key = `epicframe:meta:view:${contentId}`;
  if (window.sessionStorage.getItem(key)) return false;
  const tracked = trackMetaEvent('ViewContent', {
    content_ids: [contentId],
    content_name: product.name,
    content_type: 'product',
    value: (product.priceInPaise || 0) / 100,
    currency: 'INR',
  });
  if (tracked) window.sessionStorage.setItem(key, '1');
  return tracked;
}

export function trackMetaAddToCart(product) {
  const quantity = product.quantity || 1;
  const value = ((product.priceInPaise || 0) * quantity) / 100;
  return trackMetaEvent('AddToCart', {
    content_ids: [String(product.id || product.name)],
    content_name: product.name,
    content_type: 'product',
    contents: [{ id: String(product.id || product.name), quantity }],
    value,
    currency: 'INR',
  });
}

export function trackMetaInitiateCheckout(items, valueInPaise) {
  return trackMetaEvent('InitiateCheckout', {
    content_ids: items.map((item) => String(item.productId || item.id || item.name)),
    content_type: 'product',
    contents: items.map((item) => ({
      id: String(item.productId || item.id || item.name),
      quantity: item.quantity || 1,
    })),
    num_items: items.reduce((total, item) => total + (item.quantity || 1), 0),
    value: valueInPaise / 100,
    currency: 'INR',
  });
}

export function trackMetaPurchaseOnce(orderId, items, valueInPaise, orderNumber) {
  const key = `epicframe:meta:purchase:${orderId}`;
  if (window.sessionStorage.getItem(key)) return false;
  const tracked = trackMetaEvent('Purchase', {
    content_ids: items.map((item) => String(item.productId || item.id || item.name)),
    content_type: 'product',
    contents: items.map((item) => ({
      id: String(item.productId || item.id || item.name),
      quantity: item.quantity || 1,
    })),
    num_items: items.reduce((total, item) => total + (item.quantity || 1), 0),
    value: valueInPaise / 100,
    currency: 'INR',
    order_id: orderNumber,
  }, orderId);
  if (tracked) window.sessionStorage.setItem(key, '1');
  return tracked;
}
