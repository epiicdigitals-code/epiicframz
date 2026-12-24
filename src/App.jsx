import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Award, BadgeDollarSign, CheckCircle2, Gem, Heart, Headphones, Mail, MapPin, Menu, PackageCheck, Palette, Phone, RefreshCw, Search, ShieldCheck, ShoppingCart, Sparkles, Truck, UserRound, UsersRound, X } from 'lucide-react';
import AccountPage from './AccountPage.jsx';
import AdminPage from './AdminPage.jsx';
import { getProductSize, productSizes } from '../shared/productSizes.js';
import {
  trackMetaAddToCart,
  trackMetaInitiateCheckout,
  trackMetaPageView,
  trackMetaPurchaseOnce,
  trackMetaViewContent,
} from './utils/metaPixel.js';

const indiaStatesAndCities = {
  'Andaman and Nicobar Islands': ['Port Blair'],
  'Andhra Pradesh': ['Amaravati', 'Guntur', 'Tirupati', 'Vijayawada', 'Visakhapatnam'],
  'Arunachal Pradesh': ['Itanagar', 'Naharlagun', 'Tawang'],
  Assam: ['Dibrugarh', 'Dispur', 'Guwahati', 'Silchar'],
  Bihar: ['Bhagalpur', 'Gaya', 'Muzaffarpur', 'Patna'],
  Chandigarh: ['Chandigarh'],
  Chhattisgarh: ['Bhilai', 'Bilaspur', 'Raipur'],
  'Dadra and Nagar Haveli and Daman and Diu': ['Daman', 'Silvassa'],
  Delhi: ['Delhi', 'New Delhi'],
  Goa: ['Margao', 'Panaji', 'Vasco da Gama'],
  Gujarat: ['Ahmedabad', 'Gandhinagar', 'Rajkot', 'Surat', 'Vadodara'],
  Haryana: ['Faridabad', 'Gurugram', 'Hisar', 'Panipat'],
  'Himachal Pradesh': ['Dharamshala', 'Manali', 'Shimla'],
  'Jammu and Kashmir': ['Jammu', 'Srinagar'],
  Jharkhand: ['Dhanbad', 'Jamshedpur', 'Ranchi'],
  Karnataka: ['Belagavi', 'Bengaluru', 'Hubballi', 'Mangaluru', 'Mysuru'],
  Kerala: ['Kannur', 'Kochi', 'Kozhikode', 'Thiruvananthapuram', 'Thrissur'],
  Ladakh: ['Kargil', 'Leh'],
  Lakshadweep: ['Kavaratti'],
  'Madhya Pradesh': ['Bhopal', 'Gwalior', 'Indore', 'Jabalpur', 'Ujjain'],
  Maharashtra: ['Chhatrapati Sambhajinagar', 'Mumbai', 'Nagpur', 'Nashik', 'Pune'],
  Manipur: ['Imphal'],
  Meghalaya: ['Shillong', 'Tura'],
  Mizoram: ['Aizawl'],
  Nagaland: ['Dimapur', 'Kohima'],
  Odisha: ['Bhubaneswar', 'Cuttack', 'Puri', 'Rourkela'],
  Puducherry: ['Karaikal', 'Puducherry'],
  Punjab: ['Amritsar', 'Chandigarh', 'Jalandhar', 'Ludhiana', 'Patiala'],
  Rajasthan: ['Ajmer', 'Jaipur', 'Jodhpur', 'Kota', 'Udaipur'],
  Sikkim: ['Gangtok'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Dindigul', 'Erode', 'Madurai', 'Salem', 'Thanjavur', 'Thirumangalam', 'Tiruchirappalli', 'Tirunelveli', 'Vellore'],
  Telangana: ['Hyderabad', 'Karimnagar', 'Nizamabad', 'Warangal'],
  Tripura: ['Agartala'],
  'Uttar Pradesh': ['Agra', 'Kanpur', 'Lucknow', 'Noida', 'Prayagraj', 'Varanasi'],
  Uttarakhand: ['Dehradun', 'Haridwar', 'Nainital', 'Rishikesh'],
  'West Bengal': ['Durgapur', 'Howrah', 'Kolkata', 'Siliguri'],
};

const initialCollections = [];

const initialAdditionalCollections = [];

const cinemaProducts = [];

const devotionalProducts = [];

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
    return Array.isArray(storedCart)
      ? storedCart.map((item) => {
          const size = getProductSize(item.sizeId) || productSizes[0];
          return { ...item, sizeId: size.id, sizeLabel: size.label };
        })
      : [];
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

function addProductToCart(items, product) {
  const customizationKey = `${product.customText || ''}:${product.customPhoto || ''}`;
  const existing = items.find((item) =>
    item.productId === product.id &&
    item.sizeId === product.sizeId &&
    `${item.customText || ''}:${item.customPhoto || ''}` === customizationKey
  );
  if (existing) {
    return items.map((item) => item.productId === product.id &&
      item.sizeId === product.sizeId &&
      `${item.customText || ''}:${item.customPhoto || ''}` === customizationKey
      ? { ...item, quantity: Math.min(item.quantity + (product.quantity || 1), 20) }
      : item);
  }
  return [...items, {
    productId: product.id,
    name: product.name,
    image: product.image,
    priceInPaise: product.priceInPaise,
    sizeId: product.sizeId,
    sizeLabel: product.sizeLabel,
    isPreview: product.isPreview === true,
    customText: product.customText || '',
    customPhoto: product.customPhoto || '',
    quantity: product.quantity || 1,
  }];
}

async function storefrontRequest(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    cache: 'no-store',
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
  const image = <img className="collection-image" src={collection.image} alt={`${collection.name} collection`} loading="lazy" decoding="async" />;

  if (!collection.href) {
    return <div className="collection-image-frame">{image}</div>;
  }

  return (
    <a className="collection-image-frame" href={collection.href} aria-label={`Open ${collection.name} collection`}>
      {image}
    </a>
  );
}

function CollectionProductCard({ product, onAddToCart, onBuyNow, isPriority, isInCart }) {
  const selectedSize = productSizes[0];
  const cartProduct = {
    ...product,
    sizeId: selectedSize.id,
    sizeLabel: selectedSize.label,
    priceInPaise: product.priceInPaise,
  };

  useEffect(() => {
    trackMetaViewContent(cartProduct);
  }, [product.id, product.name]);

  return (
    <article className="collection-product-card">
      <img
        src={product.image}
        alt={product.name}
        loading={isPriority ? 'eager' : 'lazy'}
        decoding="async"
        fetchpriority={isPriority ? 'high' : 'auto'}
      />
      <div className="collection-product-copy">
        <h2>{product.name}</h2>
        <p className="collection-product-size">Size: {selectedSize.label}</p>
        <div className="collection-product-purchase">
          <strong>{formatMoney(product.priceInPaise)}</strong>
          <span className="collection-product-shipping">Free delivery</span>
          <div className="collection-product-actions">
            <button className="collection-buy-button" type="button" onClick={() => onBuyNow(cartProduct)}>
              Buy Now
            </button>
            <button className="collection-add-button" type="button" disabled={isInCart} aria-label={isInCart ? `${product.name} is already in your cart` : `Add ${product.name} to cart`} title={isInCart ? 'Already in your cart' : 'Add to Cart'} onClick={() => onAddToCart(cartProduct)}>
              <ShoppingCart size={15} aria-hidden="true" /><span className="collection-add-label">{isInCart ? ' Already in Cart' : ' Add to Cart'}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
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
        <img className="calendar-rotation-template-image" src="/calendar-rotation-brand.webp" alt="EpicFramez" loading="lazy" decoding="async" />
        <div className="calendar-rotation-slot">
          <img
            key={calendar.src}
            className={`calendar-rotation-artwork calendar-rotation-artwork-${motion}`}
            src={calendar.src}
            alt={calendar.alt}
            width="768"
            height="512"
            decoding="async"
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

function AboutPage() {
  return (
    <main className="about-page">
      <section className="about-hero">
        <div className="about-copy">
          <h1>About <span>epiic</span>Framez</h1>
          <div className="about-title-rule"><span /></div>
          <h2>Framing Moments. Cherishing Devotion.</h2>
          <p>At epiicFramez, we believe every moment and every memory deserves to be preserved beautifully. We specialise in premium quality frames and calendar frames that blend tradition, craftsmanship, and elegance.</p>
          <p>From cherished deities to personalised memories, our frames are designed to bring beauty and positivity into your home and workspace.</p>
          <div className="about-features">
            <div><Award size={24} /><span><strong>Premium Quality</strong><small>High-grade materials with fine finishing.</small></span></div>
            <div><Gem size={24} /><span><strong>Elegant Designs</strong><small>Traditional and modern designs for every need.</small></span></div>
            <div><ShieldCheck size={24} /><span><strong>Long Lasting</strong><small>Durable, reliable, and made to last.</small></span></div>
          </div>
        </div>
        <div className="about-gallery" aria-label="EpicFramez frame collection">
          <img className="about-gallery-small about-gallery-left" src="/yaamiruka-bayam-yen-frame-calendar.webp" alt="Wooden devotional frame" loading="lazy" decoding="async" />
          <img className="about-gallery-main" src="/thirupathi-frame-calendar.webp" alt="Framed 2027 calendar" loading="lazy" decoding="async" />
          <img className="about-gallery-small about-gallery-right" src="/raja-alangaram-murugan-frame-calendar.webp" alt="Murugan frame calendar" loading="lazy" decoding="async" />
        </div>
      </section>
      <section className="why-choose" aria-labelledby="why-choose-heading">
        <h2 id="why-choose-heading">Why Choose <span>epiic</span>Framez?</h2>
        <div className="why-choose-grid">
          <article><div className="why-icon"><UsersRound size={26} /></div><h3>Customer First</h3><p>Your satisfaction is our highest priority.</p></article>
          <article><div className="why-icon"><Palette size={26} /></div><h3>Wide Collection</h3><p>Frames for calendars, deities, custom prints and more.</p></article>
          <article><div className="why-icon"><BadgeDollarSign size={26} /></div><h3>Affordable Pricing</h3><p>Premium quality frames at the best prices.</p></article>
          <article><div className="why-icon"><Truck size={26} /></div><h3>Safe Delivery</h3><p>Carefully packed and delivered to your doorstep.</p></article>
        </div>
      </section>
      <section className="about-benefits" aria-label="EpicFramez service benefits">
        <div><PackageCheck size={22} /><span><strong>Secure Packaging</strong><small>Your frames are safe with us.</small></span></div>
        <div><Headphones size={22} /><span><strong>Customer Support</strong><small>We're here to help you.</small></span></div>
        <div><RefreshCw size={22} /><span><strong>Easy Returns</strong><small>Hassle-free return policy.</small></span></div>
        <div><Heart size={22} /><span><strong>Made with Care</strong><small>Crafted with precision and love.</small></span></div>
      </section>
    </main>
  );
}

function ContactPage({ showNotice }) {
  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', message: '' });

  function submitContact(event) {
    event.preventDefault();
    const subject = encodeURIComponent(`Website enquiry from ${contactForm.name.trim()}`);
    const body = encodeURIComponent(`Name: ${contactForm.name.trim()}\nEmail: ${contactForm.email.trim()}\nPhone: ${contactForm.phone.trim()}\n\n${contactForm.message.trim()}`);
    window.location.href = `mailto:epiicframez@gmail.com?subject=${subject}&body=${body}`;
    showNotice('Your email application will open with the enquiry details.');
  }

  return (
    <main className="contact-page">
      <section className="contact-hero">
        <p className="contact-eyebrow">GET IN TOUCH</p>
        <h1>Contact <span>epiic</span>Framez</h1>
        <p>Have a question about a frame, a customised calendar, or your order? We would love to help.</p>
      </section>
      <section className="contact-layout" aria-label="EpicFramez contact details">
        <div className="contact-details">
          <article className="contact-detail-card">
            <div className="contact-detail-icon"><Phone size={21} /></div>
            <div><h2>Call us</h2><a href="tel:+919342706852">+91 9342706852</a></div>
          </article>
          <article className="contact-detail-card">
            <div className="contact-detail-icon"><Mail size={21} /></div>
            <div><h2>Email us</h2><a href="mailto:epiicframez@gmail.com">epiicframez@gmail.com</a></div>
          </article>
          <article className="contact-detail-card">
            <div className="contact-detail-icon"><MapPin size={21} /></div>
            <div><h2>Visit us</h2><p>No 8 Bharathiyar Street<br />Government Hospital opposite, Thirumangalam<br />Madurai - 625706</p></div>
          </article>
          <a className="contact-whatsapp" href="https://wa.me/919342706852" target="_blank" rel="noreferrer">
            <WhatsAppIcon className="contact-whatsapp-icon" />
            <span><strong>Chat on WhatsApp</strong><small>Usually replies quickly</small></span>
          </a>
        </div>
        <form className="contact-form" onSubmit={submitContact}>
          <h2>Send an enquiry</h2>
          <label>Name<input value={contactForm.name} onChange={(event) => setContactForm({ ...contactForm, name: event.target.value })} required minLength={2} /></label>
          <div className="contact-form-row">
            <label>Email<input type="email" value={contactForm.email} onChange={(event) => setContactForm({ ...contactForm, email: event.target.value })} required /></label>
            <label>Phone<input type="tel" value={contactForm.phone} onChange={(event) => setContactForm({ ...contactForm, phone: event.target.value })} required pattern="[0-9+() -]{8,20}" /></label>
          </div>
          <label>Message<textarea value={contactForm.message} onChange={(event) => setContactForm({ ...contactForm, message: event.target.value })} required minLength={10} rows={5} /></label>
          <button type="submit">Send message <ArrowRight size={17} /></button>
        </form>
      </section>
      <section className="contact-map-section" aria-labelledby="contact-map-heading">
        <div className="contact-map-heading">
          <div>
            <p className="contact-eyebrow">OUR LOCATION</p>
            <h2 id="contact-map-heading">Visit epiicFramez</h2>
          </div>
          <a href="https://www.google.com/maps/search/?api=1&query=No+8+Bharathiyar+Street+Government+Hospital+Opposite+Thirumangalam+Madurai+625706" target="_blank" rel="noreferrer">Open in Google Maps <ArrowRight size={15} /></a>
        </div>
        <iframe
          title="epiicFramez location on Google Maps"
          className="contact-map"
          src="https://www.openstreetmap.org/export/embed.html?bbox=77.9750%2C9.8050%2C78.0150%2C9.8450&layer=mapnik&marker=9.8250%2C77.9950"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </section>
    </main>
  );
}

function App() {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  useEffect(() => {
    trackMetaPageView(pathname);
  }, [pathname]);
  if (pathname === '/login05') return <AdminPage />;
  if (pathname === '/account') return <AccountPage />;
  return <StorefrontApp />;
}

function StorefrontApp() {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const collectionSlug = pathname.match(/^\/collections\/([a-z0-9-]+)$/)?.[1] || '';
  const isCartPage = pathname === '/cart';
  const isTrackPage = pathname === '/track';
  const isAboutPage = pathname === '/about';
  const isContactPage = pathname === '/contact';
  const isReviewsPage = pathname === '/reviews';
  const isCustomPage = pathname === '/collections/customised';
  const fallbackCollection = fallbackCollectionPages[collectionSlug];
  const [storeCollections, setStoreCollections] = useState([...initialCollections, ...initialAdditionalCollections]);
  const [collectionProducts, setCollectionProducts] = useState(fallbackCollection?.products || []);
  const [searchProducts, setSearchProducts] = useState([]);
  const [homeProducts, setHomeProducts] = useState([]);
  const [customProduct, setCustomProduct] = useState(null);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customText, setCustomText] = useState('');
  const [customPhoto, setCustomPhoto] = useState('');
  const [customQuantity, setCustomQuantity] = useState(1);
  const [reviews, setReviews] = useState([]);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({ name: '', rating: 5, message: '' });
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [cart, setCart] = useState(readCart);
  const [checkoutDetails, setCheckoutDetails] = useState({ name: '', email: '', phone: '', address: '', state: '', city: '', postalCode: '' });
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [checkoutSuccess, setCheckoutSuccess] = useState('');
  const [trackForm, setTrackForm] = useState({ orderNumber: '', customerName: '' });
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [notice, setNotice] = useState('');
  const [removeConfirm, setRemoveConfirm] = useState(null);
  const [menuOpen, setMenuOpen] = useState(() => window.matchMedia('(min-width: 801px)').matches);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const lastMenuToggleAt = useRef(0);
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
  const hasPreviewItems = cart.some((item) => item.isPreview);

  useEffect(() => {
    const desktopMenu = window.matchMedia('(min-width: 801px)');
    const syncMenu = () => setMenuOpen(desktopMenu.matches);
    desktopMenu.addEventListener('change', syncMenu);
    return () => desktopMenu.removeEventListener('change', syncMenu);
  }, []);

  function toggleMenu(event) {
    const now = Date.now();
    if (event.detail > 1 || now - lastMenuToggleAt.current < 600) return;
    lastMenuToggleAt.current = now;
    setMenuOpen((open) => !open);
  }

  function closeMenuOnMobile() {
    if (window.matchMedia('(max-width: 800px)').matches) setMenuOpen(false);
  }

  useEffect(() => {
    let active = true;
    const loadCollections = () => {
      storefrontRequest('/api/catalog/collections')
        .then((catalogCollections) => {
          if (active) {
            setStoreCollections(catalogCollections
              .filter((collection) => !['devotional', 'cinema', 'leaders', 'corporate', 'customised'].includes(collection.slug))
              .map((collection) => ({
                ...collection,
                href: `/collections/${collection.slug}`,
              })));
          }
        })
        .catch((error) => {
          if (active) console.error('Could not load catalog collections:', error);
        });
    };
    loadCollections();
    const refreshTimer = window.setInterval(loadCollections, 30000);
    const refreshOnFocus = () => {
      if (document.visibilityState === 'visible') loadCollections();
    };
    document.addEventListener('visibilitychange', refreshOnFocus);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      document.removeEventListener('visibilitychange', refreshOnFocus);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadProducts = () => {
      storefrontRequest('/api/catalog/products')
        .then((products) => {
          if (active) {
            const productsById = new Map(products.map((product) => [product.id, product]));
            setCart((items) => items.flatMap((item) => {
              const product = productsById.get(item.productId);
              return product
                ? [{ ...item, name: product.name, image: product.image, priceInPaise: product.priceInPaise }]
                : [];
            }));
            setSearchProducts(products.filter((product) => product.slug !== 'customised-frame-calendar'));
            const foundCustom = products.find((product) => product.slug === 'customised-frame-calendar');
            setCustomProduct(foundCustom || null);
            setHomeProducts(products.filter((product) => product.slug !== 'customised-frame-calendar'));
          }
        })
        .catch((error) => {
          if (active) console.error('Could not load catalog products for search:', error);
        });
    };
    loadProducts();
    const refreshTimer = window.setInterval(loadProducts, 30000);
    const refreshOnFocus = () => {
      if (document.visibilityState === 'visible') loadProducts();
    };
    document.addEventListener('visibilitychange', refreshOnFocus);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      document.removeEventListener('visibilitychange', refreshOnFocus);
    };
  }, []);

  useEffect(() => {
    if (!collectionSlug) return undefined;
    let active = true;
    const fallbackProducts = fallbackCollection?.products || [];
    const loadCollectionProducts = () => {
      storefrontRequest(`/api/catalog/collections/${collectionSlug}/products`)
        .then((products) => {
          if (active) setCollectionProducts(products);
        })
        .catch((error) => {
          if (active) {
            setCollectionProducts(fallbackProducts);
            console.error(`Could not load products for collection "${collectionSlug}":`, error);
          }
        });
    };
    loadCollectionProducts();
    const refreshTimer = window.setInterval(loadCollectionProducts, 30000);
    const refreshOnFocus = () => {
      if (document.visibilityState === 'visible') loadCollectionProducts();
    };
    document.addEventListener('visibilitychange', refreshOnFocus);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      document.removeEventListener('visibilitychange', refreshOnFocus);
    };
  }, [collectionSlug]);

  useEffect(() => {
    let active = true;
    storefrontRequest('/api/reviews')
      .then((nextReviews) => {
        if (active) setReviews(nextReviews);
      })
      .catch(() => {
        if (active) setReviews([]);
      });
    return () => { active = false; };
  }, []);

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

  function openReviewModal() {
    setReviewError('');
    setReviewSuccess('');
    setReviewModalOpen(true);
  }

  function closeReviewModal() {
    if (!reviewLoading) setReviewModalOpen(false);
  }

  async function submitReview(event) {
    event.preventDefault();
    setReviewLoading(true);
    setReviewError('');
    setReviewSuccess('');
    try {
      const review = await storefrontRequest('/api/reviews', {
        method: 'POST',
        body: JSON.stringify(reviewForm),
      });
      setReviews((current) => [review, ...current]);
      setReviewForm({ name: '', rating: 5, message: '' });
      setReviewSuccess('Thank you! Your review has been published.');
    } catch (error) {
      setReviewError(error.message);
    } finally {
      setReviewLoading(false);
    }
  }

  function addToCart(product) {
    if (!product.id || !product.priceInPaise || !product.sizeId) {
      showNotice('This preview product is not available for checkout yet.');
      return;
    }
    const alreadyInCart = cart.some((item) =>
      item.productId === product.id &&
      item.sizeId === product.sizeId &&
      `${item.customText || ''}:${item.customPhoto || ''}` === `${product.customText || ''}:${product.customPhoto || ''}`
    );
    if (alreadyInCart) {
      showNotice('Already in your cart.');
      return;
    }
    trackMetaAddToCart(product);
    setCart((items) => addProductToCart(items, product));
    showNotice(`${product.name} added to your cart.`);
  }

  function buyNow(product) {
    if (!product.id || !product.priceInPaise || !product.sizeId) {
      showNotice('This preview product is not available for checkout yet.');
      return;
    }
    const alreadyInCart = cart.some((item) =>
      item.productId === product.id &&
      item.sizeId === product.sizeId &&
      `${item.customText || ''}:${item.customPhoto || ''}` === `${product.customText || ''}:${product.customPhoto || ''}`
    );
    if (alreadyInCart) {
      showNotice('Already in your cart.');
      window.location.assign('/cart');
      return;
    }

    trackMetaAddToCart(product);
    const updatedCart = addProductToCart(cart, product);
    try {
      window.localStorage.setItem('epicframe-cart', JSON.stringify(updatedCart));
    } catch (error) {
      console.error('Could not save the cart before checkout:', error);
      showNotice('Could not save your cart. Please try again.');
      return;
    }
    setCart(updatedCart);
    window.location.assign('/cart');
  }

  function openCustomModal() {
    setCustomText('');
    setCustomPhoto('');
    setCustomQuantity(1);
    if (window.matchMedia('(max-width: 560px)').matches) {
      window.location.assign('/collections/customised');
      return;
    }
    setCustomModalOpen(true);
  }

  function closeCustomModal() {
    setCustomModalOpen(false);
  }

  function handleCustomPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) {
      setCustomPhoto('');
      return;
    }
    if (!file.type.startsWith('image/')) {
      showNotice('Please choose an image file.');
      event.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showNotice('Please choose an image smaller than 10 MB.');
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setCustomPhoto(typeof reader.result === 'string' ? reader.result : '');
    reader.readAsDataURL(file);
  }

  function getCustomCartProduct() {
    if (!customProduct) return null;
    const size = productSizes[0];
    return {
      ...customProduct,
      sizeId: size.id,
      sizeLabel: size.label,
      priceInPaise: customProduct.priceInPaise,
      customText: customText.trim(),
      customPhoto,
      quantity: customQuantity,
    };
  }

  function addCustomToCart(goToCart = false) {
    if (!customPhoto) {
      showNotice('Please add a photo for the customised calendar.');
      return;
    }
    const product = getCustomCartProduct();
    if (!product) {
      showNotice('Customised checkout is not available yet.');
      return;
    }
    const alreadyInCart = cart.some((item) =>
      item.productId === product.id &&
      item.sizeId === product.sizeId &&
      `${item.customText || ''}:${item.customPhoto || ''}` === `${product.customText || ''}:${product.customPhoto || ''}`
    );
    if (alreadyInCart) {
      showNotice('Already in your cart.');
      setCustomModalOpen(false);
      return;
    }
    const updatedCart = addProductToCart(cart, product);
    try {
      window.localStorage.setItem('epicframe-cart', JSON.stringify(updatedCart));
    } catch (error) {
      console.error('Could not save customised cart item:', error);
      showNotice('Could not save your custom calendar. Please try again.');
      return;
    }
    setCart(updatedCart);
    setCustomModalOpen(false);
    trackMetaAddToCart(product);
    showNotice('Customised calendar added to your cart.');
    if (goToCart) window.location.assign('/cart');
  }

  function changeQuantity(productId, sizeId, quantity) {
    setCart((items) => items.map((item) => item.productId === productId && item.sizeId === sizeId
      ? { ...item, quantity: Math.max(1, Math.min(Number(quantity) || 1, 20)) }
      : item));
  }

  function removeFromCart(productId, sizeId) {
    setCart((items) => items.filter((item) => item.productId !== productId || item.sizeId !== sizeId));
    setRemoveConfirm(null);
    showNotice('Item removed from your cart.');
  }

  async function trackOrder(event) {
    event.preventDefault();
    setTrackLoading(true);
    setTrackError('');
    setTrackedOrder(null);
    try {
      const result = await storefrontRequest('/api/checkout/track', {
        method: 'POST',
        body: JSON.stringify(trackForm),
      });
      setTrackedOrder(result);
    } catch (error) {
      setTrackError(error.message);
    } finally {
      setTrackLoading(false);
    }
  }

  async function beginCheckout(event) {
    event.preventDefault();
    if (hasPreviewItems) {
      setCheckoutError('Preview items cannot be paid for until the live product catalog is connected.');
      return;
    }
    setCheckoutLoading(true);
    setCheckoutError('');
    try {
      trackMetaInitiateCheckout(cart, cartTotalInPaise);
      const paymentOrder = await storefrontRequest('/api/checkout/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer: checkoutDetails,
          items: cart.map((item) => ({
            productId: item.productId,
            sizeId: item.sizeId,
            quantity: item.quantity,
            customText: item.customText || '',
            customPhoto: item.customPhoto || '',
          })),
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
            trackMetaPurchaseOnce(
              paymentOrder.appOrderId,
              paymentOrder.items,
              paymentOrder.amount,
              verified.orderNumber,
            );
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

  const normalizedSearchQuery = searchQuery.trim().toLocaleLowerCase();
  const searchTerms = normalizedSearchQuery.split(/\s+/).filter(Boolean);
  const visibleSearchCollections = normalizedSearchQuery
    ? storeCollections.filter((collection) => {
        const collectionName = collection.name.toLocaleLowerCase();
        return searchTerms.every((term) => collectionName.includes(term));
      })
    : [];
  const visibleSearchProducts = normalizedSearchQuery
    ? searchProducts.filter((product) => {
        const collection = storeCollections.find((item) => item.slug === product.collectionSlug);
        const searchableText = `${product.name} ${product.description || ''} ${product.collectionSlug || ''} ${collection?.name || ''}`.toLocaleLowerCase();
        return searchTerms.every((term) => searchableText.includes(term));
      })
    : [];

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
            onClick={toggleMenu}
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
          <a href={`${homePath}#home`} onClick={closeMenuOnMobile}>HOME</a>
          <a href={`${homePath}#collections`} onClick={closeMenuOnMobile}>PRODUCTS</a>
          <a href="/track" onClick={closeMenuOnMobile}>TRACK ORDER</a>
          <a href="/about" onClick={closeMenuOnMobile}>ABOUT</a>
          <a href="/contact" onClick={closeMenuOnMobile}>CONTACT</a>
        </nav>
        <div className="navbar-actions">
          <button aria-label="Search products or collections" aria-expanded={searchOpen} onClick={() => setSearchOpen((open) => !open)}>
            <Search size={21} />
          </button>
          <a href="/account" aria-label="Sign in with Google"><UserRound size={21} /></a>
          <a className="navbar-cart-link" href="/cart" aria-label={`Shopping cart, ${cart.length} items`}><ShoppingCart size={23} />{cart.length > 0 && <span>{cart.reduce((total, item) => total + item.quantity, 0)}</span>}</a>
        </div>
        {searchOpen && (
          <label className="header-search">
            <Search size={17} />
            <input
              autoFocus
              type="search"
              aria-label="Search products or collections"
              placeholder="Search products or collections"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
            <button type="button" aria-label="Close search" onClick={() => setSearchOpen(false)}><X size={16} /></button>
          </label>
        )}
      </header>
      {searchOpen && normalizedSearchQuery && (
        <section className="store-search-results" aria-live="polite" aria-labelledby="store-search-heading">
          <h1 id="store-search-heading">Search results for “{searchQuery.trim()}”</h1>
          {visibleSearchCollections.length > 0 && (
            <div className="store-search-collections">
              {visibleSearchCollections.map((collection) => (
                <a className="store-search-collection" href={collection.href || `/collections/${collection.slug}`} key={collection.slug}>
                  <img src={collection.image} alt="" loading="lazy" decoding="async" />
                  <span>{collection.name} Collection</span>
                </a>
              ))}
            </div>
          )}
          {visibleSearchProducts.length > 0 && (
            <div className="store-search-products">
              {visibleSearchProducts.map((product) => {
                const collection = storeCollections.find((item) => item.slug === product.collectionSlug);
                return (
                  <a className="store-search-product" href={product.collectionSlug ? `/collections/${product.collectionSlug}` : '#collections'} key={product.id || product.name}>
                    <img src={product.image} alt="" loading="lazy" decoding="async" />
                    <span>{product.name}</span>
                    {collection && <small>{collection.name}</small>}
                  </a>
                );
              })}
            </div>
          )}
          {visibleSearchCollections.length === 0 && visibleSearchProducts.length === 0 && (
            <p className="store-search-empty">No products or collections match your search.</p>
          )}
        </section>
      )}
      {isContactPage ? (
        <ContactPage showNotice={showNotice} />
      ) : isAboutPage ? (
        <AboutPage />
      ) : isReviewsPage ? (
        <main className="reviews-page">
          <nav className="collection-breadcrumbs" aria-label="Breadcrumb">
            <a href="/">Home</a><span>/</span><strong>Customer Reviews</strong>
          </nav>
          <header className="reviews-page-heading">
            <p className="customer-reviews-eyebrow">CUSTOMER REVIEWS</p>
            <h1>What customers say</h1>
            <p>Real feedback shared by EpicFramez customers.</p>
            <button type="button" onClick={openReviewModal}>Write a Review</button>
          </header>
          <div className="customer-review-grid reviews-page-grid">
            {reviews.map((review) => (
              <article className="customer-review-card" key={review.id}>
                <div className="customer-review-stars" aria-label={`${review.rating} out of 5 stars`}>
                  {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                </div>
                <p>“{review.message}”</p>
                <div className="customer-review-author">
                  <span>{review.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span>
                  <div><strong>{review.name}</strong><small>Verified review</small></div>
                </div>
              </article>
            ))}
          </div>
          {!reviews.length && <div className="catalog-empty"><h2>No reviews yet</h2><p>Be the first customer to share your experience.</p></div>}
        </main>
      ) : isCustomPage ? (
        <main className="custom-page">
          <nav className="collection-breadcrumbs" aria-label="Breadcrumb">
            <a href="/">Home</a><span>/</span><a href="/#collections">Our Collections</a><span>/</span><strong>Customised</strong>
          </nav>
          <section className="custom-page-content" aria-labelledby="custom-page-heading">
            <img className="custom-page-image" src="/customised-calendar-collection.webp" alt="Customised calendar" />
            <div className="custom-page-form">
              <h1 id="custom-page-heading">Customised Calendar</h1>
              <p className="custom-page-price">Size: 6" × 12" · {formatMoney(customProduct?.priceInPaise)} · Free delivery</p>
              <label className="custom-field">Photo
                <input type="file" accept="image/*" onChange={handleCustomPhoto} />
              </label>
              {customPhoto && <img className="custom-photo-preview" src={customPhoto} alt="Selected calendar photo" />}
              <label className="custom-field">Text <span>(optional)</span>
                <textarea value={customText} onChange={(event) => setCustomText(event.target.value)} maxLength={120} placeholder="Enter the text to print" />
              </label>
              <label className="custom-field">Quantity
                <select value={customQuantity} onChange={(event) => setCustomQuantity(Math.max(1, Math.min(20, Number(event.target.value) || 1)))}>
                  {Array.from({ length: 20 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}
                </select>
              </label>
              <div className="custom-modal-actions">
                <button type="button" onClick={() => addCustomToCart(false)}>Add to Cart</button>
                <button type="button" className="custom-buy-now" onClick={() => addCustomToCart(true)}>Buy Now</button>
              </div>
            </div>
          </section>
        </main>
      ) : currentCollection ? (
        <main className="product-collection-page">
          <nav className="collection-breadcrumbs" aria-label="Breadcrumb">
            <a href="/">Home</a><span>/</span><a href="/#collections">Our Collections</a><span>/</span><strong>{currentCollection.name}</strong>
          </nav>
          <header className="product-collection-heading">
            <p className="eyebrow">EPICFRAMEZ COLLECTION</p>
            <h1>{currentCollection.heading}</h1>
            <p>{currentCollection.description}</p>
          </header>
          <div className="collection-product-grid">
            {collectionProducts.map((product, index) => (
              <CollectionProductCard
                key={product.id || product.name}
                product={product}
                onAddToCart={addToCart}
                onBuyNow={buyNow}
                isInCart={cart.some((item) => item.productId === product.id && item.sizeId === productSizes[0].id)}
                isPriority={index === 0}
              />
            ))}
          </div>
          {!collectionProducts.length && <div className="catalog-empty"><h2>Products coming soon</h2><p>We are preparing this collection. Please check back soon.</p></div>}
        </main>
      ) : isTrackPage ? (
        <main className="cart-page track-page">
          <nav className="collection-breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><strong>Track order</strong></nav>
          <header className="cart-page-heading"><p className="eyebrow">EPICFRAMEZ ORDERS</p><h1>Track your order</h1><p>Enter your order number and the customer name used at checkout.</p></header>
          <section className="track-layout">
            <form className="track-form" onSubmit={trackOrder}>
              <label>Order number<input value={trackForm.orderNumber} onChange={(event) => setTrackForm({ ...trackForm, orderNumber: event.target.value })} placeholder="EF179..." required /></label>
              <label>Customer name<input value={trackForm.customerName} onChange={(event) => setTrackForm({ ...trackForm, customerName: event.target.value })} placeholder="Name used at checkout" required /></label>
              {trackError && <p className="checkout-error" role="alert">{trackError}</p>}
              <button type="submit" className="checkout-submit-button" disabled={trackLoading}>{trackLoading ? 'Finding order…' : 'Track order'}</button>
            </form>
            {trackedOrder && (
              <article className="track-result">
                <div className="track-result-heading"><div><p>ORDER</p><h2>{trackedOrder.orderNumber}</h2></div><strong>{trackedOrder.fulfillmentStatus}</strong></div>
                <div className="track-steps">
                  {['processing', 'shipped', 'delivered'].map((status, index) => {
                    const currentIndex = ['processing', 'shipped', 'delivered'].indexOf(trackedOrder.fulfillmentStatus);
                    return <div className={index <= currentIndex ? 'track-step track-step-active' : 'track-step'} key={status}><span>{index + 1}</span><strong>{status}</strong></div>;
                  })}
                </div>
                {trackedOrder.items.map((item, index) => <p className="track-item" key={`${item.name}-${index}`}><strong>{item.name}</strong><span>{item.sizeLabel} · Qty {item.quantity}</span></p>)}
                {(trackedOrder.carrier || trackedOrder.trackingNumber) && (
                  <div className="track-shipping"><strong>{trackedOrder.carrier || 'Carrier'}</strong><span>{trackedOrder.trackingNumber}</span></div>
                )}
                {trackedOrder.trackingUrl && <a className="track-link" href={trackedOrder.trackingUrl} target="_blank" rel="noreferrer">Open carrier tracking page</a>}
              </article>
            )}
          </section>
        </main>
      ) : isCartPage ? (
        <main className="cart-page">
          <nav className="collection-breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><strong>Your cart</strong></nav>
          <header className="cart-page-heading"><p className="eyebrow">EPICFRAMEZ CHECKOUT</p><h1>Your cart</h1><p>Review your favourites and enter delivery details to continue.</p></header>
          {checkoutSuccess ? (
            <section className="checkout-success"><CheckCircle2 size={32} /><h2>Thank you for your order!</h2><p>{checkoutSuccess}</p><a href="/track">Track your order</a><a href="/">Continue shopping</a></section>
          ) : cart.length === 0 ? (
            <section className="cart-empty"><ShoppingCart size={30} /><h2>Your cart is waiting</h2><p>Add a published product to get started.</p><a href="/#collections">Explore collections</a></section>
          ) : (
            <div className="cart-layout">
              <section className="cart-items-panel">
                <h2>Your items <span>{cart.length}</span></h2>
                {cart.map((item) => (
                  <article className="cart-item" key={`${item.productId}-${item.sizeId}`}>
                    <img src={item.customPhoto || item.image} alt={item.name} loading="lazy" decoding="async" />
                    <div className="cart-item-details"><h3>{item.name}</h3><span>{item.sizeLabel} · {formatMoney(item.priceInPaise)} each · Free delivery</span>{item.customText && <span className="cart-custom-text">Text: {item.customText}</span>}<div className="cart-item-controls"><label>Qty <select value={item.quantity} onChange={(event) => changeQuantity(item.productId, item.sizeId, event.target.value)}>{Array.from({ length: 20 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select></label><button type="button" onClick={() => setRemoveConfirm(item)}>Remove</button></div></div>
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
                  <label>Mobile number<input type="tel" autoComplete="tel" inputMode="tel" pattern="[0-9+() -]{8,20}" title="Enter a valid mobile number" value={checkoutDetails.phone} onChange={(event) => setCheckoutDetails({ ...checkoutDetails, phone: event.target.value })} required minLength={8} maxLength={20} /></label>
                  <label>Address<input autoComplete="street-address" value={checkoutDetails.address} onChange={(event) => setCheckoutDetails({ ...checkoutDetails, address: event.target.value })} required minLength={6} /></label>
                  <div className="checkout-city-row">
                    <label>State<select autoComplete="address-level1" value={checkoutDetails.state} onChange={(event) => setCheckoutDetails({ ...checkoutDetails, state: event.target.value, city: '' })} required><option value="">Select state</option>{Object.keys(indiaStatesAndCities).map((state) => <option key={state} value={state}>{state}</option>)}</select></label>
                    <label>City<select autoComplete="address-level2" value={checkoutDetails.city} onChange={(event) => setCheckoutDetails({ ...checkoutDetails, city: event.target.value })} required disabled={!checkoutDetails.state}><option value="">Select city</option>{(indiaStatesAndCities[checkoutDetails.state] || []).map((city) => <option key={city} value={city}>{city}</option>)}</select></label>
                  </div>
                  <label>Postal code<input autoComplete="postal-code" value={checkoutDetails.postalCode} onChange={(event) => setCheckoutDetails({ ...checkoutDetails, postalCode: event.target.value })} required minLength={4} /></label>
                  <div className="checkout-courier-row"><span>Courier charges</span><strong>Free</strong></div>
                  <div className="checkout-total-row"><span>Order total</span><strong>{formatMoney(cartTotalInPaise)}</strong></div>
                  {hasPreviewItems && <p className="checkout-preview-note" role="status">Preview checkout: payment is disabled until live products are available.</p>}
                  {checkoutError && <p className="checkout-error" role="alert">{checkoutError}</p>}
                  <button className="checkout-submit-button" type="submit" disabled={checkoutLoading || hasPreviewItems}>{checkoutLoading ? 'Preparing secure payment…' : hasPreviewItems ? 'Preview checkout' : 'Pay securely with Razorpay'}</button>
                  <p className="checkout-secure-note">{hasPreviewItems ? 'Connect and publish products in the catalog to enable payment.' : 'Your payment is securely processed by Razorpay.'}</p>
                </form>
              </section>
            </div>
          )}
        </main>
      ) : (
        <>
          <section className="showcase-banner" aria-label="Calendars and photo frames showcase">
            <img
              src="/calendars-photo-frames-banner.webp"
              alt="EpicFrame calendars and photo frames showcase"
              width="1536"
              height="768"
              fetchpriority="high"
              decoding="async"
            />
          </section>
          <section className="collection-section" id="collections" aria-labelledby="collections-heading">
            <h2 id="collections-heading">Our Products</h2>
            <div className="collection-product-grid home-product-grid">
              {homeProducts.map((product, index) => (
                <CollectionProductCard
                  key={product.id || product.slug || product.name}
                  product={product}
                  onAddToCart={addToCart}
                  onBuyNow={buyNow}
                  isInCart={cart.some((item) => item.productId === product.id && item.sizeId === productSizes[0].id)}
                  isPriority={index < 3}
                />
              ))}
            </div>
            {customProduct && (
              <section className="customised-section" aria-labelledby="customised-heading">
                <h2 id="customised-heading">Customised</h2>
                <button className="customised-image-button" type="button" onClick={openCustomModal} aria-label="Customise a calendar">
                  <img src="/customised-calendar-collection.webp" alt="Customised calendar" />
                </button>
              </section>
            )}
            <CalendarRotation />
            {storeCollections.length > 0 && (
              <div className={`collection-grid collection-grid-secondary ${storeCollections.length === 1 ? 'collection-grid-single' : ''}`}>
                {storeCollections.map((collection) => <CollectionCard key={collection.name} collection={collection} />)}
              </div>
            )}
          </section>
        </>
      )}
      {!isReviewsPage && (
      <section className="customer-reviews" aria-labelledby="customer-reviews-heading">
        <div className="customer-reviews-heading">
          <p className="customer-reviews-eyebrow">CUSTOMER REVIEWS</p>
          <h2 id="customer-reviews-heading">Loved by our customers</h2>
          <button className="write-review-button" type="button" onClick={openReviewModal}>Write a Review</button>
        </div>
        <div className="customer-review-grid">
          {reviews.slice(0, 2).map((review) => (
            <article className="customer-review-card" key={review.id}>
              <div className="customer-review-stars" aria-label={`${review.rating} out of 5 stars`}>
                {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
              </div>
              <p>“{review.message}”</p>
              <div className="customer-review-author">
                <span>{review.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span>
                <div><strong>{review.name}</strong><small>Verified review</small></div>
              </div>
            </article>
          ))}
        </div>
        {!reviews.length && <p className="customer-reviews-empty">No reviews yet. Be the first to share your experience.</p>}
        <a className="see-all-reviews" href="/reviews">See All Reviews <ArrowRight size={16} /></a>
      </section>
      )}
      {reviewModalOpen && (
        <div className="review-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && closeReviewModal()}>
          <section className="review-modal" role="dialog" aria-modal="true" aria-labelledby="review-modal-heading">
            <button className="review-modal-close" type="button" onClick={closeReviewModal} aria-label="Close review form"><X size={18} /></button>
            <p className="customer-reviews-eyebrow">YOUR EXPERIENCE</p>
            <h2 id="review-modal-heading">Write a Review</h2>
            <form onSubmit={submitReview}>
              <label className="review-field">Name
                <input value={reviewForm.name} onChange={(event) => setReviewForm({ ...reviewForm, name: event.target.value })} required minLength={2} maxLength={80} />
              </label>
              <fieldset className="review-rating-field">
                <legend>Rating</legend>
                {[1, 2, 3, 4, 5].map((rating) => (
                  <label key={rating}>
                    <input type="radio" name="rating" value={rating} checked={reviewForm.rating === rating} onChange={() => setReviewForm({ ...reviewForm, rating })} />
                    <span aria-label={`${rating} star${rating > 1 ? 's' : ''}`}>{'★'.repeat(rating)}{'☆'.repeat(5 - rating)}</span>
                  </label>
                ))}
              </fieldset>
              <label className="review-field">Review
                <textarea value={reviewForm.message} onChange={(event) => setReviewForm({ ...reviewForm, message: event.target.value })} required minLength={10} maxLength={1000} rows={5} />
              </label>
              {reviewError && <p className="review-error" role="alert">{reviewError}</p>}
              {reviewSuccess && <p className="review-success" role="status">{reviewSuccess}</p>}
              <button className="review-submit-button" type="submit" disabled={reviewLoading}>{reviewLoading ? 'Publishing…' : 'Publish Review'}</button>
            </form>
          </section>
        </div>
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
              <a className="footer-social-icon footer-whatsapp-link" href="https://wa.me/919342706852" aria-label="WhatsApp EpicFramez" target="_blank" rel="noreferrer">
                <WhatsAppIcon className="footer-whatsapp-logo" />
              </a>
              <a className="footer-social-icon footer-instagram-icon" href="https://www.instagram.com/epiicframez/" target="_blank" rel="noreferrer" aria-label="EpicFramez on Instagram">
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
              </a>
              <a className="footer-social-icon footer-email-icon" href="mailto:epiicframez@gmail.com" aria-label="Email EpicFramez">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="currentColor" d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 4-8 5-8-5V6l8 5 8-5v2Z" />
                </svg>
              </a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>Copyright {new Date().getFullYear()} EpicFramez. All rights reserved.</span>
          <span>PERSONALISED WOOD CRAFT</span>
        </div>
      </footer>
      <a className="floating-whatsapp" href="https://wa.me/919342706852" aria-label="Chat with EpicFramez on WhatsApp" target="_blank" rel="noreferrer">
        <WhatsAppIcon className="floating-whatsapp-logo" />
      </a>
      {customModalOpen && (
        <div className="custom-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && closeCustomModal()}>
          <section className="custom-modal" role="dialog" aria-modal="true" aria-labelledby="custom-modal-heading">
            <button className="custom-modal-close" type="button" onClick={closeCustomModal} aria-label="Close customisation form"><X size={18} /></button>
            <h2 id="custom-modal-heading">Customised Calendar</h2>
            <p>Size: 6" × 12" · {formatMoney(customProduct?.priceInPaise)} · Free delivery</p>
            <label className="custom-field">Photo
              <input type="file" accept="image/*" onChange={handleCustomPhoto} />
            </label>
            {customPhoto && <img className="custom-photo-preview" src={customPhoto} alt="Selected calendar photo" />}
            <label className="custom-field">Text <span>(optional)</span>
              <textarea value={customText} onChange={(event) => setCustomText(event.target.value)} maxLength={120} placeholder="Enter the text to print" />
            </label>
            <label className="custom-field">Quantity
              <select value={customQuantity} onChange={(event) => setCustomQuantity(Math.max(1, Math.min(20, Number(event.target.value) || 1)))}>
                {Array.from({ length: 20 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}
              </select>
            </label>
            <div className="custom-modal-actions">
              <button type="button" onClick={() => addCustomToCart(false)}>Add to Cart</button>
              <button type="button" className="custom-buy-now" onClick={() => addCustomToCart(true)}>Buy Now</button>
            </div>
          </section>
        </div>
      )}
      {notice && <div className="toast" role="status"><Sparkles size={16} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss message"><X size={14} /></button></div>}
      {removeConfirm && (
        <div
          className="remove-confirm-backdrop"
          role="presentation"
          onMouseDown={(event) => event.target === event.currentTarget && setRemoveConfirm(null)}
        >
          <section className="remove-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="remove-confirm-heading">
            <h2 id="remove-confirm-heading">Remove this item?</h2>
            <p>“{removeConfirm.name}” will be removed from your cart.</p>
            <div className="remove-confirm-actions">
              <button type="button" className="remove-confirm-no" onClick={() => setRemoveConfirm(null)}>No</button>
              <button type="button" className="remove-confirm-yes" onClick={() => removeFromCart(removeConfirm.productId, removeConfirm.sizeId)}>Yes, remove</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
