import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Heart, Menu, Search, ShoppingCart, Sparkles, UserRound, X } from 'lucide-react';
import AdminPage from './AdminPage.jsx';

const initialCollections = [
  { name: 'Devotional', slug: 'devotional', image: '/devotional-collection.png', href: '/collections/devotional' },
  { name: 'Vijay Cinema', slug: 'cinema', image: '/cinema-collection-clean.png', href: '/collections/cinema' },
  { name: 'Leaders', slug: 'leaders', image: '/leaders-collection.png', href: '/collections/leaders' },
];

const initialAdditionalCollections = [
  { name: 'Customised', slug: 'customised', image: '/customised-calendar-collection.png', href: '/collections/customised' },
  { name: 'Corporate', slug: 'corporate', image: '/corporate-collection.png', href: '/collections/corporate' },
];

const cinemaProducts = [
  { name: 'Vijay Gold-Framed Calendar Poster', image: '/vijay-gold-framed-calendar.png' },
  { name: 'Ajith Kumar 2027 Calendar', image: '/ajith-2027-calendar.png' },
  { name: 'Vijay 2027 Tamil Calendar Poster', image: '/vijay-2027-tamil-calendar.png' },
];

const devotionalProducts = [
  { name: 'Ganesha 2027 Tamil Calendar Poster', image: '/ganesha-2027-calendar.png' },
  { name: 'Saraswati Devotional Calendar 2027', image: '/saraswati-2027-calendar.png' },
  { name: 'Golden Vel Wall Calendar 2027', image: '/vel-2027-calendar.png' },
];

const fallbackCollectionPages = {
  cinema: {
    name: 'Vijay Cinema',
    heading: 'Vijay Cinema Collection',
    description: 'Explore our featured cinema calendar posters.',
    products: cinemaProducts,
  },
  devotional: {
    name: 'Devotional',
    heading: 'Devotional Collection',
    description: 'Explore our devotional calendars for 2027.',
    products: devotionalProducts,
  },
};

const rotatingCalendarImages = [
  { src: '/calendar-rotation-2026.webp', alt: 'Tamil calendar for 2026' },
  { src: '/calendar-rotation-2027.webp', alt: 'Tamil calendar for 2027' },
  { src: '/calendar-rotation-2028.webp', alt: 'Tamil calendar for 2028' },
  { src: '/calendar-rotation-2029.webp', alt: 'Tamil calendar for 2029' },
  { src: '/calendar-rotation-colorful.webp', alt: 'Tamil calendar with colorful daily details' },
];

function readCart() {
  try {
    const storedCart = JSON.parse(window.localStorage.getItem('epicframe-cart') || '[]');
    return Array.isArray(storedCart) ? storedCart : [];
  } catch (error) {
    console.error('Could not read the saved cart:', error);
    return [];
  }
}

function formatMoney(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

async function storefrontRequest(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || `The service returned ${response.status}.`);
  }
  return payload;
}

let razorpayScriptPromise;

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve();
      script.onerror = () => {
        razorpayScriptPromise = null;
        reject(new Error('Razorpay checkout could not be loaded. Please try again.'));
      };
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

function CollectionCard({ collection }) {
  const image = <img className="collection-image" src={collection.image} alt={`${collection.name} collection`} />;

  if (!collection.href) {
    return <div className="collection-image-frame">{image}</div>;
  }

  return (
    <a className="collection-image-frame" href={collection.href} aria-label={`Open ${collection.name} collection`}>
      {image}
    </a>
  );
}

function CalendarRotation() {
  const [activeImage, setActiveImage] = useState(0);
  const [motion, setMotion] = useState('center');
  const [isTamil, setIsTamil] = useState(false);

  useEffect(() => {
    let exitTimeoutId;
    let animationFrameId;
    const intervalId = window.setInterval(() => {
      setMotion('leaving');
      exitTimeoutId = window.setTimeout(() => {
        setActiveImage((currentImage) => (currentImage + 1) % rotatingCalendarImages.length);
        setMotion('entering');
        animationFrameId = window.requestAnimationFrame(() => {
          animationFrameId = window.requestAnimationFrame(() => setMotion('center'));
        });
      }, 750);
    }, 4500);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(exitTimeoutId);
      window.cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const calendar = rotatingCalendarImages[activeImage];

  return (
    <section className="calendar-rotation" lang={isTamil ? 'ta' : 'en'} aria-label="Featured rotating calendars">
      <div className="calendar-rotation-heading">
        <h2>{isTamil ? 'வாழ்நாள் முழுவதற்கும் ஒரு காலண்டர்' : 'One Calendar for a Lifetime'}</h2>
        <div className="calendar-rotation-heading-underline" aria-hidden="true">
          <span />
          <Heart size={16} fill="currentColor" />
          <span />
        </div>
      </div>
      <div className="calendar-rotation-copy">
        <p className="calendar-rotation-eyebrow">{isTamil ? 'நீண்ட காலம் நிலைக்கும்' : 'MADE TO LAST'}</p>
        <h3>{isTamil ? 'ஒரே ஃபிரேம். ஒவ்வொரு ஆண்டும் புதிய காலண்டர்.' : 'One Frame. A New Calendar Every Year.'}</h3>
        <p>{isTamil ? 'ஃபிரேமை ஒருமுறை வாங்குங்கள்; ஒவ்வொரு ஆண்டும் காலண்டரை மட்டும் மாற்றுங்கள்.' : 'Buy your frame once, then change only the calendar each year.'}</p>
        <button className="calendar-rotation-cta" type="button" aria-pressed={isTamil} onClick={() => setIsTamil((current) => !current)}>
          {isTamil ? 'Translate to English' : 'Translate in Tamil'} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="calendar-rotation-template">
        <img className="calendar-rotation-template-image" src="/calendar-rotation-brand.png" alt="EpicFramez" />
        <div className="calendar-rotation-slot">
          <img
            key={calendar.src}
            className={`calendar-rotation-artwork calendar-rotation-artwork-${motion}`}
            src={calendar.src}
            alt={calendar.alt}
          />
        </div>
      </div>
    </section>
  );
}

function WhatsAppIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 448 512" aria-hidden="true">
      <path fill="currentColor" d="M380.9 97.1C339 55.1 283.2 32 223.9 32 102.1 32 3.2 130.9 3.2 252.7c0 39.9 10.5 78.9 30.4 113.1L0 480l117-30.7c32.2 17.6 68.5 26.9 106.8 26.9h.1c121.8 0 220.7-98.9 220.7-220.7 0-59.3-23.1-115.1-65.1-157.1zM223.9 438.7c-33.4 0-66.1-9-94.7-26l-6.8-4-69.4 18.2 18.5-67.7-4.4-7C48.7 322.6 38 288.1 38 252.7 38 150.1 121.4 66.7 224 66.7c49.7 0 96.4 19.4 131.5 54.5s54.5 81.8 54.5 131.5c-.1 102.7-83.6 186-186.1 186zM326.8 297c-5.6-2.8-33.1-16.3-38.2-18.1-5.1-1.9-8.8-2.8-12.5 2.8s-14.4 18.1-17.7 21.8-6.5 4.2-12.1 1.4c-33.1-16.5-54.9-29.4-76.8-66.7-5.8-10 5.8-9.3 16.5-31 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.2-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2s-9.7 1.4-14.8 6.9-19.4 19-19.4 46.3 19.9 53.7 22.7 57.4c2.8 3.7 39.2 59.9 94.9 84 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 33.1-13.5 37.8-26.5s4.7-24.1 3.2-26.5c-1.3-2.6-5-4-10.6-6.8z" />
    </svg>
  );
}

function App() {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  return pathname === '/login05' ? <AdminPage /> : <StorefrontApp />;
}

function StorefrontApp() {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const collectionSlug = pathname.match(/^\/collections\/([a-z0-9-]+)$/)?.[1] || '';
  const isCartPage = pathname === '/cart';
  const fallbackCollection = fallbackCollectionPages[collectionSlug];
  const [storeCollections, setStoreCollections] = useState([...initialCollections, ...initialAdditionalCollections]);
  const [collectionProducts, setCollectionProducts] = useState(fallbackCollection?.products || []);
  const [catalogError, setCatalogError] = useState('');
  const [cart, setCart] = useState(readCart);
  const [checkoutDetails, setCheckoutDetails] = useState({ name: '', email: '', phone: '', address: '', city: '', postalCode: '' });
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [checkoutSuccess, setCheckoutSuccess] = useState('');
  const [notice, setNotice] = useState('');
  const [menuOpen, setMenuOpen] = useState(() => window.matchMedia('(min-width: 801px)').matches);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const foundCollection = storeCollections.find((collection) => collection.slug === collectionSlug);
  const currentCollection = collectionSlug
    ? foundCollection
      ? {
          ...foundCollection,
          heading: `${foundCollection.name} Collection`,
          description: foundCollection.description || 'Explore our collection of personalised calendar designs.',
        }
      : fallbackCollection
        ? { ...fallbackCollection, slug: collectionSlug, image: '' }
        : null
    : null;
  const homePath = currentCollection || isCartPage ? '/' : '';
  const cartTotalInPaise = cart.reduce((total, item) => total + item.priceInPaise * item.quantity, 0);

  useEffect(() => {
    const desktopMenu = window.matchMedia('(min-width: 801px)');
    const syncMenu = () => setMenuOpen(desktopMenu.matches);
    desktopMenu.addEventListener('change', syncMenu);
    return () => desktopMenu.removeEventListener('change', syncMenu);
  }, []);

  useEffect(() => {
    let active = true;
    storefrontRequest('/api/catalog/collections')
      .then((catalogCollections) => {
        if (active) {
          setStoreCollections(catalogCollections.map((collection) => ({
            ...collection,
            href: `/collections/${collection.slug}`,
          })));
        }
      })
      .catch((error) => {
        if (active) setCatalogError(`Preview catalog: ${error.message}`);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!collectionSlug) return undefined;
    let active = true;
    const fallbackProducts = fallbackCollection?.products || [];
    storefrontRequest(`/api/catalog/collections/${collectionSlug}/products`)
      .then((products) => {
        if (active) {
          setCollectionProducts(products);
          setCatalogError('');
        }
      })
      .catch((error) => {
        if (active) {
          setCollectionProducts(fallbackProducts);
          setCatalogError(`Preview catalog: ${error.message}`);
        }
      });
    return () => { active = false; };
  }, [collectionSlug]);

  useEffect(() => {
    try {
      window.localStorage.setItem('epicframe-cart', JSON.stringify(cart));
    } catch (error) {
      console.error('Could not save the cart:', error);
    }
  }, [cart]);

  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3500);
  }

  function addToCart(product) {
    if (!product.id || !product.priceInPaise) {
      showNotice('This preview product is not available for checkout yet.');
      return;
    }
    setCart((items) => {
      const existing = items.find((item) => item.productId === product.id);
      if (existing) {
        return items.map((item) => item.productId === product.id
          ? { ...item, quantity: Math.min(item.quantity + 1, 20) }
          : item);
      }
      return [...items, {
        productId: product.id,
        name: product.name,
        image: product.image,
        priceInPaise: product.priceInPaise,
        quantity: 1,
      }];
    });
    showNotice(`${product.name} added to your cart.`);
  }

  function changeQuantity(productId, quantity) {
    setCart((items) => items.map((item) => item.productId === productId
      ? { ...item, quantity: Math.max(1, Math.min(Number(quantity) || 1, 20)) }
      : item));
  }

  function removeFromCart(productId) {
    setCart((items) => items.filter((item) => item.productId !== productId));
  }

  async function beginCheckout(event) {
    event.preventDefault();
    setCheckoutLoading(true);
    setCheckoutError('');
    try {
      const paymentOrder = await storefrontRequest('/api/checkout/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer: checkoutDetails,
          items: cart.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        }),
      });
      setCart(paymentOrder.items);
      await loadRazorpay();
      const checkout = new window.Razorpay({
        key: paymentOrder.keyId,
        amount: paymentOrder.amount,
        currency: paymentOrder.currency,
        order_id: paymentOrder.razorpayOrderId,
        name: 'EpicFramez',
        description: `Order ${paymentOrder.orderNumber}`,
        prefill: {
          name: checkoutDetails.name,
          email: checkoutDetails.email,
          contact: checkoutDetails.phone,
        },
        handler: async (paymentResponse) => {
          setCheckoutLoading(true);
          setCheckoutError('');
          try {
            const verified = await storefrontRequest('/api/checkout/verify', {
              method: 'POST',
              body: JSON.stringify({ appOrderId: paymentOrder.appOrderId, ...paymentResponse }),
            });
            setCart([]);
            setCheckoutSuccess(`Payment received. Your order number is ${verified.orderNumber}.`);
          } catch (error) {
            setCheckoutError(error.message);
          } finally {
            setCheckoutLoading(false);
          }
        },
        modal: { ondismiss: () => setCheckoutLoading(false) },
      });
      checkout.on('payment.failed', (paymentResponse) => {
        setCheckoutError(paymentResponse.error?.description || 'Payment was not completed. You can try again.');
        setCheckoutLoading(false);
      });
      checkout.open();
      setCheckoutLoading(false);
    } catch (error) {
      setCheckoutError(error.message);
      setCheckoutLoading(false);
    }
  }

  const visibleCollectionRows = [storeCollections.slice(0, 3), storeCollections.slice(3)].map((row) =>
    row.filter((collection) => collection.name.toLowerCase().includes(searchQuery.toLowerCase())),
  );
  const hasVisibleCollections = visibleCollectionRows.some((row) => row.length > 0);

  return (
    <div className="site-shell min-h-screen text-stone-900" id="home">
      <div className="announcement-bar" aria-label="Personalised wood craft">
        <div className="announcement-track">
          {[0, 1, 2, 3].map((item) => (
            <div className="announcement-group" key={item} aria-hidden={item > 0}>
              <span>PERSONALISED WOOD CRAFT</span>
              <a href={`${homePath}#collections`} tabIndex={item > 0 ? -1 : undefined}>SHOP NOW <ArrowRight size={14} /></a>
              <span className="announcement-star">✦</span>
            </div>
          ))}
        </div>
      </div>
      <header className="brand-navbar">
        <div className="navbar-brand-group">
          <button
            className="nav-menu-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            aria-controls="site-navigation"
          >
            <Menu size={22} />
          </button>
          <a className="navbar-brand" href={`${homePath}#home`} aria-label="EpicFramez home">
            <img src="/epicframe-logo.webp" alt="EpicFramez logo" />
          </a>
        </div>
        <nav className={`brand-links ${menuOpen ? 'brand-links-open' : ''}`} id="site-navigation" aria-label="Site navigation">
          <a href={`${homePath}#home`} onClick={() => setMenuOpen(false)}>HOME</a>
          <a href={`${homePath}#collections`} onClick={() => setMenuOpen(false)}>PRODUCTS</a>
          <a href={`${homePath}#about-epicframe`} onClick={() => setMenuOpen(false)}>ABOUT</a>
          <button onClick={() => { setMenuOpen(false); showNotice('Thanks for getting in touch with EpicFramez!'); }}>CONTACT</button>
        </nav>
        <div className="navbar-actions">
          <button aria-label="Search collections" aria-expanded={searchOpen} onClick={() => setSearchOpen((open) => !open)}>
            <Search size={21} />
          </button>
          <a href="/login05" aria-label="Admin login"><UserRound size={21} /></a>
          <a className="navbar-cart-link" href="/cart" aria-label={`Shopping cart, ${cart.length} items`}><ShoppingCart size={23} />{cart.length > 0 && <span>{cart.reduce((total, item) => total + item.quantity, 0)}</span>}</a>
        </div>
        {searchOpen && (
          <label className="header-search">
            <Search size={17} />
            <input
              autoFocus
              type="search"
              aria-label="Search collections"
              placeholder="Search collections"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
            <button type="button" aria-label="Close search" onClick={() => setSearchOpen(false)}><X size={16} /></button>
          </label>
        )}
      </header>
      {currentCollection ? (
        <main className="product-collection-page">
          <nav className="collection-breadcrumbs" aria-label="Breadcrumb">
            <a href="/">Home</a><span>/</span><a href="/#collections">Our Collections</a><span>/</span><strong>{currentCollection.name}</strong>
          </nav>
          <header className="product-collection-heading">
            <p className="eyebrow">EPICFRAMEZ COLLECTION</p>
            <h1>{currentCollection.heading}</h1>
            <p>{currentCollection.description}</p>
          </header>
          {catalogError && <p className="catalog-notice" role="status">{catalogError}</p>}
          <div className="collection-product-grid">
            {collectionProducts.map((product) => (
              <article className="collection-product-card" key={product.id || product.name}>
                <img src={product.image} alt={product.name} />
                <div className="collection-product-copy">
                  <h2>{product.name}</h2>
                  {product.priceInPaise > 0 && <div className="collection-product-purchase"><strong>{formatMoney(product.priceInPaise)}</strong><button onClick={() => addToCart(product)}>Add to cart</button></div>}
                </div>
              </article>
            ))}
          </div>
          {!collectionProducts.length && <div className="catalog-empty"><h2>Products coming soon</h2><p>We are preparing this collection. Please check back soon.</p></div>}
        </main>
      ) : isCartPage ? (
        <main className="cart-page">
          <nav className="collection-breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><strong>Your cart</strong></nav>
          <header className="cart-page-heading"><p className="eyebrow">EPICFRAMEZ CHECKOUT</p><h1>Your cart</h1><p>Review your favourites and enter delivery details to continue.</p></header>
          {checkoutSuccess ? (
            <section className="checkout-success"><CheckCircle2 size={32} /><h2>Thank you for your order!</h2><p>{checkoutSuccess}</p><a href="/">Continue shopping</a></section>
          ) : cart.length === 0 ? (
            <section className="cart-empty"><ShoppingCart size={30} /><h2>Your cart is waiting</h2><p>Add a published product to get started.</p><a href="/#collections">Explore collections</a></section>
          ) : (
            <div className="cart-layout">
              <section className="cart-items-panel">
                <h2>Your items <span>{cart.length}</span></h2>
                {cart.map((item) => (
                  <article className="cart-item" key={item.productId}>
                    <img src={item.image} alt={item.name} />
                    <div className="cart-item-details"><h3>{item.name}</h3><span>{formatMoney(item.priceInPaise)} each</span><div className="cart-item-controls"><label>Qty <select value={item.quantity} onChange={(event) => changeQuantity(item.productId, event.target.value)}>{Array.from({ length: 20 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select></label><button onClick={() => removeFromCart(item.productId)}>Remove</button></div></div>
                    <strong className="cart-item-total">{formatMoney(item.priceInPaise * item.quantity)}</strong>
                  </article>
                ))}
                <a className="cart-continue-link" href="/#collections">← Continue shopping</a>
              </section>
              <section className="checkout-panel">
                <h2>Delivery details</h2>
                <form onSubmit={beginCheckout}>
                  <label>Name<input autoComplete="name" value={checkoutDetails.name} onChange={(event) => setCheckoutDetails({ ...checkoutDetails, name: event.target.value })} required minLength={2} /></label>
                  <label>Email<input type="email" autoComplete="email" value={checkoutDetails.email} onChange={(event) => setCheckoutDetails({ ...checkoutDetails, email: event.target.value })} required /></label>
                  <label>Phone<input type="tel" autoComplete="tel" value={checkoutDetails.phone} onChange={(event) => setCheckoutDetails({ ...checkoutDetails, phone: event.target.value })} required minLength={8} /></label>
                  <label>Address<input autoComplete="street-address" value={checkoutDetails.address} onChange={(event) => setCheckoutDetails({ ...checkoutDetails, address: event.target.value })} required minLength={6} /></label>
                  <div className="checkout-city-row">
                    <label>City<input autoComplete="address-level2" value={checkoutDetails.city} onChange={(event) => setCheckoutDetails({ ...checkoutDetails, city: event.target.value })} required minLength={2} /></label>
                    <label>Postal code<input autoComplete="postal-code" value={checkoutDetails.postalCode} onChange={(event) => setCheckoutDetails({ ...checkoutDetails, postalCode: event.target.value })} required minLength={4} /></label>
                  </div>
                  <div className="checkout-total-row"><span>Order total</span><strong>{formatMoney(cartTotalInPaise)}</strong></div>
                  {checkoutError && <p className="checkout-error" role="alert">{checkoutError}</p>}
                  <button className="checkout-submit-button" type="submit" disabled={checkoutLoading}>{checkoutLoading ? 'Preparing secure payment…' : 'Pay securely with Razorpay'}</button>
                  <p className="checkout-secure-note">Your payment is securely processed by Razorpay.</p>
                </form>
              </section>
            </div>
          )}
        </main>
      ) : (
        <>
          <section className="showcase-banner" aria-label="Calendars and photo frames showcase">
            <img
              src="/calendars-photo-frames-banner.png"
              alt="EpicFrame calendars and photo frames showcase"
              width="1536"
              height="704"
            />
          </section>
          <section className="collection-section" id="collections" aria-labelledby="collections-heading">
            <h2 id="collections-heading">Our Collections</h2>
            {catalogError && <p className="catalog-notice" role="status">{catalogError}</p>}
            <div className="collection-grid collection-grid-primary">
              {visibleCollectionRows[0].map((collection) => <CollectionCard key={collection.name} collection={collection} />)}
            </div>
            <CalendarRotation />
            {visibleCollectionRows[1].length > 0 && (
              <div className={`collection-grid collection-grid-secondary ${visibleCollectionRows[1].length === 1 ? 'collection-grid-single' : ''}`}>
                {visibleCollectionRows[1].map((collection) => <CollectionCard key={collection.name} collection={collection} />)}
              </div>
            )}
            {!hasVisibleCollections && <p className="collection-empty">No collections match your search.</p>}
          </section>
        </>
      )}
      <footer className="site-footer" id="about-epicframe">
        <div className="site-footer-inner">
          <div className="footer-brand">
            <a className="footer-logo" href={`${homePath}#home`} aria-label="EpicFramez home">
              <img src="/epicframe-logo.webp" alt="EpicFramez" />
            </a>
            <p>Personalised wood craft to make every moment worth keeping.</p>
          </div>
          <nav className="footer-column footer-explore" aria-label="Footer navigation">
            <h2>Explore</h2>
            <a href={`${homePath}#home`}>Home</a>
            <a href={`${homePath}#collections`}>Our Collections</a>
            <a href="#about-epicframe">About EpicFramez</a>
          </nav>
          <nav className="footer-column footer-collections" aria-label="Our collections">
            <h2>Collections</h2>
            {storeCollections.map((collection) => <a href={collection.href} key={collection.slug}>{collection.name}</a>)}
          </nav>
          <div className="footer-social-block">
            <span className="footer-note"><Sparkles size={14} /> Made for your kind of special moments</span>
            <div className="footer-socials" aria-label="Social and contact icons">
              <a className="footer-social-icon footer-whatsapp-link" href="https://wa.me/919677613483" aria-label="WhatsApp EpicFramez" target="_blank" rel="noreferrer">
                <WhatsAppIcon className="footer-whatsapp-logo" />
              </a>
              <span className="footer-social-icon footer-instagram-icon" role="img" aria-label="Instagram">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <defs>
                    <linearGradient id="instagram-gradient" x1="0" x2="1" y1="1" y2="0">
                      <stop offset="0" stopColor="#feda75" />
                      <stop offset=".35" stopColor="#fa7e1e" />
                      <stop offset=".65" stopColor="#d62976" />
                      <stop offset="1" stopColor="#4f5bd5" />
                    </linearGradient>
                  </defs>
                  <rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="url(#instagram-gradient)" />
                  <rect x="6.5" y="6.5" width="11" height="11" rx="3.3" fill="none" stroke="#fff" strokeWidth="1.8" />
                  <circle cx="12" cy="12" r="2.7" fill="none" stroke="#fff" strokeWidth="1.8" />
                  <circle cx="17.4" cy="6.8" r="1" fill="#fff" />
                </svg>
              </span>
              <span className="footer-social-icon footer-email-icon" role="img" aria-label="Email">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="currentColor" d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 4-8 5-8-5V6l8 5 8-5v2Z" />
                </svg>
              </span>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>Copyright {new Date().getFullYear()} EpicFramez. All rights reserved.</span>
          <span>PERSONALISED WOOD CRAFT</span>
        </div>
      </footer>
      <a className="floating-whatsapp" href="https://wa.me/919677613483" aria-label="Chat with EpicFramez on WhatsApp" target="_blank" rel="noreferrer">
        <WhatsAppIcon className="floating-whatsapp-logo" />
      </a>
      {notice && <div className="toast" role="status"><Sparkles size={16} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><X size={14} /></button></div>}
    </div>
  );
}

export default App;
