import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  Boxes,
  CheckCircle2,
  LayoutDashboard,
  LogOut,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  Truck,
  Users,
  X,
} from 'lucide-react';

const sections = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'collections', label: 'Collections', icon: Boxes },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'sales', label: 'Sales', icon: BarChart3 },
];

async function adminRequest(path, options = {}, csrfToken = '') {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
      ...options.headers,
    },
  });

  if (response.status === 204) return null;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.message || `The admin service returned ${response.status}.`);
    error.status = response.status;
    throw error;
  }
  return payload;
}

function formatMoney(paise = 0) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value));
}

function getCustomizationImageName(orderNumber, itemName, index, photo = '') {
  const safeName = itemName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'customised-calendar';
  const mime = photo.match(/^data:(image\/[^;,]+)[;,]/)?.[1];
  const extension = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : mime === 'image/gif' ? 'gif' : 'jpg';
  return `${orderNumber}-${safeName}-${index + 1}.${extension}`;
}

function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [csrfToken, setCsrfToken] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [activeSection, setActiveSection] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [pageError, setPageError] = useState('');
  const [overview, setOverview] = useState(null);
  const [products, setProducts] = useState([]);
  const [collections, setCollections] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [productDialog, setProductDialog] = useState(null);
  const [collectionDialog, setCollectionDialog] = useState(null);
  const [trackingDialog, setTrackingDialog] = useState(null);
  const [saving, setSaving] = useState(false);
  const [dialogError, setDialogError] = useState('');

  useEffect(() => {
    let active = true;
    adminRequest('/api/admin/session')
      .then((session) => {
        if (active) {
          setCsrfToken(session.csrfToken);
          setAuthenticated(true);
        }
      })
      .catch((error) => {
        if (active && error.status !== 401) setLoginError(error.message);
      })
      .finally(() => { if (active) setAuthChecked(true); });
    return () => { active = false; };
  }, []);

  async function loadAdminData() {
    setLoading(true);
    setPageError('');
    try {
      const [nextOverview, nextProducts, nextCollections, nextOrders, nextCustomers] = await Promise.all([
        adminRequest('/api/admin/overview'),
        adminRequest('/api/admin/products'),
        adminRequest('/api/admin/collections'),
        adminRequest('/api/admin/orders'),
        adminRequest('/api/admin/customers'),
      ]);
      setOverview(nextOverview);
      setProducts(nextProducts);
      setCollections(nextCollections);
      setOrders(nextOrders);
      setCustomers(nextCustomers);
    } catch (error) {
      setPageError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (authenticated) loadAdminData();
  }, [authenticated]);

  async function signIn(event) {
    event.preventDefault();
    setLoginError('');
    try {
      const session = await adminRequest('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setCsrfToken(session.csrfToken);
      setPassword('');
      setAuthenticated(true);
    } catch (error) {
      setLoginError(error.message);
    }
  }

  async function signOut() {
    try {
      await adminRequest('/api/admin/logout', { method: 'POST' }, csrfToken);
      setAuthenticated(false);
      setCsrfToken('');
      setOverview(null);
      setProducts([]);
      setCollections([]);
      setOrders([]);
      setCustomers([]);
    } catch (error) {
      setPageError(error.message);
    }
  }

  function openProductForm(product = null) {
    setDialogError('');
    setProductDialog(product
      ? {
          id: product.id,
          name: product.name,
          collectionSlug: product.collectionSlug,
          image: product.image,
          price: product.priceInPaise == null ? '' : (product.priceInPaise / 100).toFixed(2),
          description: product.description || '',
          active: product.active,
        }
      : { id: '', name: '', collectionSlug: collections[0]?.slug || '', image: '', price: '', description: '', active: false });
  }

  async function saveProduct(event) {
    event.preventDefault();
    setSaving(true);
    setDialogError('');
    try {
      const { id, ...form } = productDialog;
      await adminRequest(id ? `/api/admin/products/${id}` : '/api/admin/products', {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(form),
      }, csrfToken);
      setProductDialog(null);
      await loadAdminData();
    } catch (error) {
      setDialogError(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeProduct(product) {
    if (!window.confirm(`Delete “${product.name}”?`)) return;
    try {
      await adminRequest(`/api/admin/products/${product.id}`, { method: 'DELETE' }, csrfToken);
      await loadAdminData();
    } catch (error) {
      setPageError(error.message);
    }
  }

  function openCollectionForm(collection = null) {
    setDialogError('');
    setCollectionDialog(collection
      ? { id: collection.id, name: collection.name, image: collection.image, description: collection.description || '', active: collection.active }
      : { id: '', name: '', image: '', description: '', active: true });
  }

  async function saveCollection(event) {
    event.preventDefault();
    setSaving(true);
    setDialogError('');
    try {
      const { id, ...form } = collectionDialog;
      await adminRequest(id ? `/api/admin/collections/${id}` : '/api/admin/collections', {
        method: id ? 'PUT' : 'POST',
        body: JSON.stringify(form),
      }, csrfToken);
      setCollectionDialog(null);
      await loadAdminData();
    } catch (error) {
      setDialogError(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeCollection(collection) {
    if (!window.confirm(`Delete the ${collection.name} collection?`)) return;
    try {
      await adminRequest(`/api/admin/collections/${collection.id}`, { method: 'DELETE' }, csrfToken);
      await loadAdminData();
    } catch (error) {
      setPageError(error.message);
    }
  }

  function openTrackingDialog(order) {
    setDialogError('');
    setTrackingDialog({
      id: order.id,
      orderNumber: order.orderNumber,
      fulfillmentStatus: order.fulfillmentStatus || 'processing',
      carrier: order.carrier || '',
      trackingNumber: order.trackingNumber || '',
      trackingUrl: order.trackingUrl || '',
      customer: order.customer,
      items: order.items,
      amountInPaise: order.amountInPaise,
      fulfillmentHistory: order.fulfillmentHistory || [],
    });
  }

  async function saveTracking(event) {
    event.preventDefault();
    setSaving(true);
    setDialogError('');
    try {
      const { id, ...tracking } = trackingDialog;
      await adminRequest(`/api/admin/orders/${id}/tracking`, {
        method: 'PATCH',
        body: JSON.stringify(tracking),
      }, csrfToken);
      setTrackingDialog(null);
      await loadAdminData();
    } catch (error) {
      setDialogError(error.message);
    } finally {
      setSaving(false);
    }
  }

  if (!authChecked) {
    return <main className="admin-login-loading"><span className="admin-spinner" />Checking admin session…</main>;
  }

  if (!authenticated) {
    return (
      <main className="admin-login-page">
        <div className="admin-login-card">
          <a className="admin-login-logo" href="/" aria-label="EpicFramez home">
            <img src="/epicframe-logo.webp" alt="EpicFramez" />
          </a>
          <p className="admin-eyebrow">STORE MANAGEMENT</p>
          <h1>Welcome back</h1>
          <p className="admin-login-copy">Sign in to manage your products, collections, and orders.</p>
          <form onSubmit={signIn}>
            <label className="admin-field">
              <span>Admin email</span>
              <input autoComplete="username" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </label>
            <label className="admin-field">
              <span>Admin password</span>
              <input autoComplete="current-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            </label>
            {loginError && <p className="admin-form-error" role="alert"><AlertCircle size={15} />{loginError}</p>}
            <button className="admin-primary-button" type="submit">Sign in to admin</button>
          </form>
          <a className="admin-back-link" href="/">← Back to storefront</a>
        </div>
      </main>
    );
  }

  const pageTitle = sections.find((section) => section.id === activeSection)?.label || 'Overview';

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a className="admin-sidebar-logo" href="/" aria-label="EpicFramez storefront">
          <img src="/epicframe-logo.webp" alt="EpicFramez" />
        </a>
        <div className="admin-sidebar-label">STORE ADMIN</div>
        <nav className="admin-side-nav" aria-label="Admin sections">
          {sections.map(({ id, label, icon: Icon }) => (
            <button className={activeSection === id ? 'admin-nav-active' : ''} key={id} onClick={() => setActiveSection(id)}>
              <Icon size={18} /><span>{label}</span>
              {id === 'orders' && <span className="admin-nav-count">{overview?.orderCount || 0}</span>}
            </button>
          ))}
        </nav>
        <a className="admin-view-store" href="/">View storefront <ArrowUpRight size={15} /></a>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <p className="admin-breadcrumb">EPICFRAMEZ <span>/</span> ADMIN</p>
            <h1>{pageTitle}</h1>
          </div>
          <div className="admin-top-actions">
            <span className="admin-secure-label"><CheckCircle2 size={15} /> Secure session</span>
            <button className="admin-logout-button" onClick={signOut}><LogOut size={16} /><span>Sign out</span></button>
          </div>
        </header>
        {pageError && <div className="admin-alert" role="alert"><AlertCircle size={17} />{pageError}<button onClick={() => setPageError('')} aria-label="Dismiss error"><X size={15} /></button></div>}
        <div className="admin-content">
          {loading && <div className="admin-loading"><span className="admin-spinner" />Loading store data…</div>}
          {!loading && activeSection === 'overview' && (
            <OverviewSection overview={overview} orders={orders} onViewOrders={() => setActiveSection('orders')} />
          )}
          {!loading && activeSection === 'products' && (
            <ProductsSection products={products} onAdd={() => openProductForm()} onEdit={openProductForm} onDelete={removeProduct} />
          )}
          {!loading && activeSection === 'collections' && (
            <CollectionsSection collections={collections} onAdd={() => openCollectionForm()} onEdit={openCollectionForm} onDelete={removeCollection} />
          )}
          {!loading && activeSection === 'orders' && <OrdersSection orders={orders} onTrack={openTrackingDialog} />}
          {!loading && activeSection === 'customers' && <CustomersSection customers={customers} />}
          {!loading && activeSection === 'sales' && <SalesSection overview={overview} />}
          {loading && <button className="admin-refresh-loading" onClick={loadAdminData}><RefreshCw size={15} /> Refresh</button>}
        </div>
      </main>

      {productDialog && (
        <div className="admin-modal-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setProductDialog(null); }}>
          <form className="admin-modal" onSubmit={saveProduct}>
            <div className="admin-modal-heading">
              <div><p className="admin-eyebrow">CATALOG</p><h2>{productDialog.id ? 'Edit product' : 'Add a product'}</h2></div>
              <button type="button" className="admin-icon-button" onClick={() => setProductDialog(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="admin-form-grid">
              <label className="admin-field admin-field-full"><span>Product name</span><input value={productDialog.name} onChange={(event) => setProductDialog({ ...productDialog, name: event.target.value })} maxLength={120} required /></label>
              <label className="admin-field"><span>Collection</span><select value={productDialog.collectionSlug} onChange={(event) => setProductDialog({ ...productDialog, collectionSlug: event.target.value })} required>{collections.map((collection) => <option key={collection.id} value={collection.slug}>{collection.name}</option>)}</select></label>
              <label className="admin-field"><span>Price (INR)</span><input type="number" min="1" step="0.01" value={productDialog.price} onChange={(event) => setProductDialog({ ...productDialog, price: event.target.value })} placeholder="Set price" required /></label>
              <label className="admin-field admin-field-full"><span>Product image URL or public path</span><input value={productDialog.image} onChange={(event) => setProductDialog({ ...productDialog, image: event.target.value })} placeholder="/product-image.png" required /></label>
              <label className="admin-field admin-field-full"><span>Description</span><textarea rows={3} value={productDialog.description} onChange={(event) => setProductDialog({ ...productDialog, description: event.target.value })} maxLength={2000} /></label>
            </div>
            <label className="admin-checkbox"><input type="checkbox" checked={productDialog.active} onChange={(event) => setProductDialog({ ...productDialog, active: event.target.checked })} /><span>Publish product in the storefront</span></label>
            {dialogError && <p className="admin-form-error" role="alert"><AlertCircle size={15} />{dialogError}</p>}
            <div className="admin-modal-actions"><button type="button" className="admin-secondary-button" onClick={() => setProductDialog(null)}>Cancel</button><button type="submit" className="admin-primary-button" disabled={saving}>{saving ? 'Saving…' : 'Save product'}</button></div>
          </form>
        </div>
      )}

      {collectionDialog && (
        <div className="admin-modal-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setCollectionDialog(null); }}>
          <form className="admin-modal" onSubmit={saveCollection}>
            <div className="admin-modal-heading">
              <div><p className="admin-eyebrow">COLLECTIONS</p><h2>{collectionDialog.id ? 'Edit collection' : 'Add a collection'}</h2></div>
              <button type="button" className="admin-icon-button" onClick={() => setCollectionDialog(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="admin-form-grid">
              <label className="admin-field admin-field-full"><span>Collection name</span><input value={collectionDialog.name} onChange={(event) => setCollectionDialog({ ...collectionDialog, name: event.target.value })} maxLength={80} required /></label>
              <label className="admin-field admin-field-full"><span>Collection icon URL or public path</span><input value={collectionDialog.image} onChange={(event) => setCollectionDialog({ ...collectionDialog, image: event.target.value })} placeholder="/collection-icon.png" required /></label>
              <label className="admin-field admin-field-full"><span>Description</span><textarea rows={3} value={collectionDialog.description} onChange={(event) => setCollectionDialog({ ...collectionDialog, description: event.target.value })} maxLength={500} /></label>
            </div>
            <label className="admin-checkbox"><input type="checkbox" checked={collectionDialog.active} onChange={(event) => setCollectionDialog({ ...collectionDialog, active: event.target.checked })} /><span>Show collection in the storefront</span></label>
            {dialogError && <p className="admin-form-error" role="alert"><AlertCircle size={15} />{dialogError}</p>}
            <div className="admin-modal-actions"><button type="button" className="admin-secondary-button" onClick={() => setCollectionDialog(null)}>Cancel</button><button type="submit" className="admin-primary-button" disabled={saving}>{saving ? 'Saving…' : 'Save collection'}</button></div>
          </form>
        </div>
      )}

      {trackingDialog && (
        <div className="admin-modal-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setTrackingDialog(null); }}>
          <form className="admin-modal admin-tracking-modal" onSubmit={saveTracking}>
            <div className="admin-modal-heading">
              <div><p className="admin-eyebrow">ORDER FULFILLMENT</p><h2>Track {trackingDialog.orderNumber}</h2></div>
              <button type="button" className="admin-icon-button" onClick={() => setTrackingDialog(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="admin-tracking-summary">
              <div><span>Customer</span><strong>{trackingDialog.customer.name}</strong><small>{trackingDialog.customer.email}</small></div>
              <div><span>Delivery address</span><strong>{trackingDialog.customer.address}</strong><small>{trackingDialog.customer.city}, {trackingDialog.customer.postalCode}</small></div>
              <div><span>Order total</span><strong>{formatMoney(trackingDialog.amountInPaise)}</strong><small>{trackingDialog.items.length} item{trackingDialog.items.length === 1 ? '' : 's'}</small></div>
            </div>
            {trackingDialog.items.some((item) => item.customPhoto) && (
              <div className="admin-custom-order-items">
                <h3>Customised calendar files</h3>
                {trackingDialog.items.map((item, index) => item.customPhoto && (
                  <article className="admin-custom-order-item" key={`${item.productId}-${index}`}>
                    <img src={item.customPhoto} alt={item.name} />
                    <div>
                      <strong>{item.name}</strong>
                      <span>Quantity: {item.quantity}</span>
                      {item.customText && <span>Text: {item.customText}</span>}
                      <a href={item.customPhoto} download={getCustomizationImageName(trackingDialog.orderNumber, item.name, index, item.customPhoto)}>Download original image</a>
                    </div>
                  </article>
                ))}
              </div>
            )}
            <div className="admin-tracking-history">
              {['processing', 'shipped', 'delivered'].map((status) => {
                const currentIndex = ['processing', 'shipped', 'delivered'].indexOf(trackingDialog.fulfillmentStatus);
                const statusIndex = ['processing', 'shipped', 'delivered'].indexOf(status);
                return <div className={`admin-tracking-step ${statusIndex <= currentIndex ? 'admin-tracking-step-done' : ''}`} key={status}><span><Truck size={14} /></span><strong>{status}</strong></div>;
              })}
            </div>
            {trackingDialog.fulfillmentHistory.length > 0 && (
              <div className="admin-tracking-timeline">
                <h3>Status history</h3>
                {trackingDialog.fulfillmentHistory.map((entry, index) => <p key={`${entry.status}-${index}`}><strong>{entry.status}</strong><span>{formatDate(entry.at)}</span></p>)}
              </div>
            )}
            {trackingDialog.trackingUrl && <a className="admin-tracking-link" href={trackingDialog.trackingUrl} target="_blank" rel="noreferrer">Open carrier tracking page ↗</a>}
            <div className="admin-form-grid admin-tracking-fields">
              <label className="admin-field"><span>Fulfillment status</span><select value={trackingDialog.fulfillmentStatus} onChange={(event) => setTrackingDialog({ ...trackingDialog, fulfillmentStatus: event.target.value })}><option value="processing">Processing</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option></select></label>
              <label className="admin-field"><span>Carrier</span><input value={trackingDialog.carrier} onChange={(event) => setTrackingDialog({ ...trackingDialog, carrier: event.target.value })} maxLength={100} placeholder="e.g. India Post" /></label>
              <label className="admin-field"><span>Tracking number</span><input value={trackingDialog.trackingNumber} onChange={(event) => setTrackingDialog({ ...trackingDialog, trackingNumber: event.target.value })} maxLength={120} /></label>
              <label className="admin-field"><span>Tracking link (HTTPS)</span><input type="url" value={trackingDialog.trackingUrl} onChange={(event) => setTrackingDialog({ ...trackingDialog, trackingUrl: event.target.value })} maxLength={500} placeholder="https://…" /></label>
            </div>
            {dialogError && <p className="admin-form-error" role="alert"><AlertCircle size={15} />{dialogError}</p>}
            <div className="admin-modal-actions"><button type="button" className="admin-secondary-button" onClick={() => setTrackingDialog(null)}>Cancel</button><button type="submit" className="admin-primary-button" disabled={saving}>{saving ? 'Saving…' : 'Save tracking'}</button></div>
          </form>
        </div>
      )}
    </div>
  );
}

function OverviewSection({ overview, orders, onViewOrders }) {
  const stats = [
    { label: 'Sales revenue', value: formatMoney(overview?.revenueInPaise), icon: BarChart3, note: 'Captured payments' },
    { label: 'Orders', value: overview?.paidOrderCount || 0, icon: ShoppingBag, note: `${overview?.orderCount || 0} total placed` },
    { label: 'Customers', value: overview?.customerCount || 0, icon: Users, note: 'With completed orders' },
    { label: 'Live products', value: overview?.activeProductCount || 0, icon: Package, note: `of ${overview?.productCount || 0} catalog items` },
  ];

  return (
    <>
      <div className="admin-welcome"><div><p className="admin-eyebrow">YOUR STORE AT A GLANCE</p><h2>Welcome to your workspace</h2><p>Manage your catalog and keep an eye on store activity.</p></div><div className="admin-welcome-sparkle"><span>✦</span></div></div>
      <div className="admin-stats-grid">
        {stats.map(({ label, value, icon: Icon, note }) => (
          <article className="admin-stat-card" key={label}><div className="admin-stat-top"><span>{label}</span><Icon size={18} /></div><strong>{value}</strong><small>{note}</small></article>
        ))}
      </div>
      <div className="admin-overview-grid">
        <section className="admin-panel admin-recent-panel">
          <div className="admin-panel-heading"><div><p className="admin-eyebrow">LATEST ACTIVITY</p><h2>Recent orders</h2></div><button className="admin-text-button" onClick={onViewOrders}>View all <ArrowUpRight size={14} /></button></div>
          <OrderTable orders={orders.slice(0, 5)} compact />
        </section>
        <section className="admin-panel admin-quick-panel">
          <p className="admin-eyebrow">QUICK ACTIONS</p><h2>Keep your store fresh</h2>
          <p>Update product details, set prices, and publish items when they are ready for customers.</p>
          <div className="admin-quick-tip"><CheckCircle2 size={16} /><span>Products without a price stay hidden from checkout.</span></div>
        </section>
      </div>
    </>
  );
}

function ProductsSection({ products, onAdd, onEdit, onDelete }) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-heading"><div><p className="admin-eyebrow">STORE CATALOG</p><h2>Products <span className="admin-count-pill">{products.length}</span></h2></div><button className="admin-primary-button admin-add-button" onClick={onAdd}><Plus size={16} /> Add product</button></div>
      {products.length ? (
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Product</th><th>Collection</th><th>Price</th><th>Status</th><th aria-label="Actions" /></tr></thead><tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <td><div className="admin-product-cell"><img src={product.image} alt="" /><span><strong>{product.name}</strong><small>{product.slug}</small></span></div></td>
              <td>{product.collectionSlug}</td>
              <td>{product.priceInPaise == null ? <span className="admin-muted">Set a price</span> : formatMoney(product.priceInPaise)}</td>
              <td><span className={`admin-status ${product.active ? 'admin-status-active' : 'admin-status-draft'}`}>{product.active ? 'Published' : 'Draft'}</span></td>
              <td><div className="admin-row-actions"><button className="admin-icon-button" onClick={() => onEdit(product)} aria-label={`Edit ${product.name}`}><Pencil size={15} /></button><button className="admin-icon-button admin-delete-button" onClick={() => onDelete(product)} aria-label={`Delete ${product.name}`}><Trash2 size={15} /></button></div></td>
            </tr>
          ))}
        </tbody></table></div>
      ) : <EmptyState title="No products yet" description="Add your first product to start building your catalog." />}
    </section>
  );
}

function CollectionsSection({ collections, onAdd, onEdit, onDelete }) {
  return (
    <>
      <div className="admin-panel-heading admin-collection-page-heading"><div><p className="admin-eyebrow">ORGANIZE YOUR CATALOG</p><h2>Collections <span className="admin-count-pill">{collections.length}</span></h2></div><button className="admin-primary-button admin-add-button" onClick={onAdd}><Plus size={16} /> Add collection</button></div>
      <div className="admin-collection-grid">
        {collections.map((collection) => (
          <article className="admin-collection-card" key={collection.id}>
            <img src={collection.image} alt="" />
            <div className="admin-collection-card-copy"><div><h3>{collection.name}</h3><span>{collection.slug}</span></div><span className={`admin-status ${collection.active ? 'admin-status-active' : 'admin-status-draft'}`}>{collection.active ? 'Visible' : 'Hidden'}</span></div>
            <div className="admin-row-actions"><button className="admin-icon-button" onClick={() => onEdit(collection)} aria-label={`Edit ${collection.name}`}><Pencil size={15} /></button><button className="admin-icon-button admin-delete-button" onClick={() => onDelete(collection)} aria-label={`Delete ${collection.name}`}><Trash2 size={15} /></button></div>
          </article>
        ))}
        {!collections.length && <EmptyState title="No collections yet" description="Create a collection to organize your products." />}
      </div>
    </>
  );
}

function OrdersSection({ orders, onTrack }) {
  return <section className="admin-panel"><div className="admin-panel-heading"><div><p className="admin-eyebrow">SALES ACTIVITY</p><h2>Orders <span className="admin-count-pill">{orders.length}</span></h2></div></div><OrderTable orders={orders} onTrack={onTrack} /></section>;
}

function OrderTable({ orders, compact = false, onTrack }) {
  if (!orders.length) return <EmptyState title="No orders yet" description="Paid customer orders will appear here after checkout is enabled." />;

  return (
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Payment</th><th>Fulfillment</th><th>Total</th>{onTrack && <th>Tracking</th>}</tr></thead><tbody>
      {orders.map((order) => (
        <tr key={order.id}>
          <td><strong>{order.orderNumber}</strong>{!compact && <small className="admin-cell-subtitle">{order.items.length} item{order.items.length === 1 ? '' : 's'}</small>}</td>
          <td>{order.customer.name}<small className="admin-cell-subtitle">{order.customer.email}</small></td>
          <td>{formatDate(order.createdAt)}</td>
          <td><span className={`admin-status ${order.status === 'paid' ? 'admin-status-active' : 'admin-status-draft'}`}>{order.status.replace('_', ' ')}</span></td>
          <td><span className={`admin-status ${['shipped', 'delivered'].includes(order.fulfillmentStatus) ? 'admin-status-active' : 'admin-status-draft'}`}>{order.fulfillmentStatus || (order.status === 'paid' ? 'processing' : '—')}</span>{order.trackingNumber && <small className="admin-cell-subtitle">{order.carrier ? `${order.carrier}: ` : ''}{order.trackingNumber}{order.trackingUrl && <> · <a className="admin-inline-tracking-link" href={order.trackingUrl} target="_blank" rel="noreferrer">Open</a></>}</small>}</td>
          <td>{formatMoney(order.amountInPaise)}</td>
          {onTrack && <td><button className="admin-track-button" onClick={() => onTrack(order)} disabled={order.status !== 'paid'} title={order.status === 'paid' ? 'Update order tracking' : 'Tracking is available after payment'}><Truck size={14} /> Track</button></td>}
        </tr>
      ))}
    </tbody></table></div>
  );
}

function CustomersSection({ customers }) {
  return (
    <section className="admin-panel"><div className="admin-panel-heading"><div><p className="admin-eyebrow">CUSTOMER RELATIONSHIPS</p><h2>Customers <span className="admin-count-pill">{customers.length}</span></h2></div></div>
      {customers.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Customer</th><th>Phone</th><th>Orders</th><th>Total spent</th><th>Last order</th></tr></thead><tbody>{customers.map((customer) => <tr key={customer.email}><td><strong>{customer.name}</strong><small className="admin-cell-subtitle">{customer.email}</small></td><td>{customer.phone}</td><td>{customer.orderCount}</td><td>{formatMoney(customer.totalSpentInPaise)}</td><td>{formatDate(customer.lastOrderAt)}</td></tr>)}</tbody></table></div> : <EmptyState title="No customers yet" description="Customer information is added after a successful checkout." />}
    </section>
  );
}

function SalesSection({ overview }) {
  const sales = overview?.monthlySales || [];
  const maxSales = Math.max(1, ...sales.map(([, amount]) => amount));
  return (
    <section className="admin-panel admin-sales-panel">
      <div className="admin-panel-heading"><div><p className="admin-eyebrow">REVENUE TRACKER</p><h2>Sales overview</h2></div><strong className="admin-sales-total">{formatMoney(overview?.revenueInPaise)}</strong></div>
      {sales.length ? (
        <div className="admin-sales-chart" role="img" aria-label="Monthly sales chart">
          {sales.map(([month, amount]) => <div className="admin-sales-bar" key={month}><div className="admin-sales-bar-track"><span style={{ height: `${Math.max(4, amount / maxSales * 100)}%` }} /></div><strong>{formatMoney(amount)}</strong><small>{month}</small></div>)}
        </div>
      ) : <EmptyState title="Sales will show here" description="Your monthly revenue chart will populate after your first successful order." />}
    </section>
  );
}

function EmptyState({ title, description }) {
  return <div className="admin-empty-state"><span className="admin-empty-icon"><Package size={20} /></span><h3>{title}</h3><p>{description}</p></div>;
}

export default AdminPage;
