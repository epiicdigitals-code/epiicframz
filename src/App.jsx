import { useEffect, useState } from 'react';
import { ArrowRight, Menu, Search, ShoppingCart, Sparkles, UserRound, X } from 'lucide-react';

const collections = [
  { name: 'Devotional', image: '/devotional-collection.png', href: '/collections/devotional' },
  { name: 'Vijay Cinema', image: '/cinema-collection-clean.png', href: '/collections/cinema' },
  { name: 'Leaders', image: '/leaders-collection.png' },
];

const additionalCollections = [
  { name: 'Customised', image: '/customised-calendar-collection.png' },
  { name: 'Corporate', image: '/corporate-collection.png' },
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

const collectionPages = {
  '/collections/cinema': {
    name: 'Vijay Cinema',
    heading: 'Vijay Cinema Collection',
    description: 'Explore our featured cinema calendar posters.',
    products: cinemaProducts,
  },
  '/collections/devotional': {
    name: 'Devotional',
    heading: 'Devotional Collection',
    description: 'Explore our devotional calendars for 2027.',
    products: devotionalProducts,
  },
};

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

function WhatsAppIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 448 512" aria-hidden="true">
      <path fill="currentColor" d="M380.9 97.1C339 55.1 283.2 32 223.9 32 102.1 32 3.2 130.9 3.2 252.7c0 39.9 10.5 78.9 30.4 113.1L0 480l117-30.7c32.2 17.6 68.5 26.9 106.8 26.9h.1c121.8 0 220.7-98.9 220.7-220.7 0-59.3-23.1-115.1-65.1-157.1zM223.9 438.7c-33.4 0-66.1-9-94.7-26l-6.8-4-69.4 18.2 18.5-67.7-4.4-7C48.7 322.6 38 288.1 38 252.7 38 150.1 121.4 66.7 224 66.7c49.7 0 96.4 19.4 131.5 54.5s54.5 81.8 54.5 131.5c-.1 102.7-83.6 186-186.1 186zM326.8 297c-5.6-2.8-33.1-16.3-38.2-18.1-5.1-1.9-8.8-2.8-12.5 2.8s-14.4 18.1-17.7 21.8-6.5 4.2-12.1 1.4c-33.1-16.5-54.9-29.4-76.8-66.7-5.8-10 5.8-9.3 16.5-31 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.2-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2s-9.7 1.4-14.8 6.9-19.4 19-19.4 46.3 19.9 53.7 22.7 57.4c2.8 3.7 39.2 59.9 94.9 84 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 33.1-13.5 37.8-26.5s4.7-24.1 3.2-26.5c-1.3-2.6-5-4-10.6-6.8z" />
    </svg>
  );
}

function App() {
  const currentCollection = collectionPages[window.location.pathname.replace(/\/+$/, '')];
  const homePath = currentCollection ? '/' : '';
  const [notice, setNotice] = useState('');
  const [menuOpen, setMenuOpen] = useState(() => window.matchMedia('(min-width: 801px)').matches);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const desktopMenu = window.matchMedia('(min-width: 801px)');
    const syncMenu = () => setMenuOpen(desktopMenu.matches);
    desktopMenu.addEventListener('change', syncMenu);
    return () => desktopMenu.removeEventListener('change', syncMenu);
  }, []);

  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3500);
  }

  const visibleCollectionRows = [collections, additionalCollections].map((row) =>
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
          <button aria-label="Log in" onClick={() => showNotice('Login is coming soon.')}><UserRound size={21} /></button>
          <button aria-label="Shopping cart" onClick={() => showNotice('Your cart is empty.')}><ShoppingCart size={23} /></button>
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
          <div className="collection-product-grid">
            {currentCollection.products.map((product) => (
              <article className="collection-product-card" key={product.name}>
                <img src={product.image} alt={product.name} />
                <div className="collection-product-copy"><h2>{product.name}</h2></div>
              </article>
            ))}
          </div>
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
            <div className="collection-grid collection-grid-primary">
              {visibleCollectionRows[0].map((collection) => <CollectionCard key={collection.name} collection={collection} />)}
            </div>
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
            <a href="/collections/devotional">Devotional</a>
            <a href="/collections/cinema">Vijay Cinema</a>
            <a href={`${homePath}#collections`}>Leaders</a>
            <a href={`${homePath}#collections`}>Customised</a>
            <a href={`${homePath}#collections`}>Corporate</a>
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
