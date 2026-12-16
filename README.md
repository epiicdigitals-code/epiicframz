# EpicFramez Storefront

A React storefront with collection pages, a protected admin dashboard, MongoDB catalog and order storage, and Razorpay checkout.

## Get started

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env`.
3. In Atlas, create a database user and allow your current IP in Network Access. Select **Connect > Drivers**, copy the SRV connection string into local `.env` as `MONGODB_URI`, and set `MONGODB_DB=epiicframe`. Also set `ADMIN_EMAIL`, a unique `ADMIN_PASSWORD` (at least 12 characters), and your Razorpay test/live `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`.
4. In Google Cloud Console, create a **Web application** OAuth client ID and add `http://localhost:5173` under **Authorized JavaScript origins**. Set `GOOGLE_CLIENT_ID` in `.env`. The API serves this public client ID to the sign-in page; no `VITE_` variable or client secret is needed. For production, add your storefront domain as an authorized origin and set `GOOGLE_CLIENT_ID` on the API host. Do not commit `.env` or expose other credentials. Do not allow MongoDB access from all IPs unless you have a specific, secured reason.
5. Start the API and frontend with `npm run dev`.
6. Open `http://localhost:5173`. Use the website login icon for customer Google sign-in. Visit `/login05` directly for admin login.

The API seeds the five existing collections and the six supplied cinema/devotional products on first run. Seeded products are inactive and have no price until configured in Admin > Products. Only active products with a price can be purchased.

Admin sessions use an HttpOnly, SameSite cookie and expire after eight hours. Sessions are held in memory and will end when the API restarts. Configure Razorpay automatic payment capture and register `/api/checkout/webhook` for the `payment.captured` event so orders are recorded if the customer closes the checkout before returning to the site.

Customer Google sessions use an HttpOnly, SameSite cookie and expire after seven days. They are held in API memory and will end when the API restarts.

On startup, the API creates/updates the configured admin account in the `adminlogin` collection using a salted scrypt password hash; plaintext passwords are not stored. Catalog and order data are stored in the same `epiicframe` database.

## Admin and commerce

- Admin login: `/login05` (configure `ADMIN_EMAIL` and `ADMIN_PASSWORD` before login).
- Customer sign-in: the website login icon opens `/account` and verifies Google sign-in on the API.
- Manage collections and products from the admin dashboard.
- Track paid orders through processing, shipped, and delivered; save the carrier, tracking number, and HTTPS tracking link.
- Orders, customers, and sales populate after successful Razorpay checkout payments.
- Checkout stores customer details and order snapshots in MongoDB. Payment signatures and captured payment status are verified server-side.

## Production build

- `npm run build` creates the frontend in `dist`.
- `npm start` starts the API. Set `PORT`, `MONGODB_URI`, `MONGODB_DB`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `GOOGLE_CLIENT_ID`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in the server environment.

The API provides event, public catalog, protected admin, and Razorpay checkout endpoints.

## Deploy the API on Render

- Push `render.yaml` to GitHub, then create a Blueprint in Render from this repository.
- Add the required Render environment values for MongoDB, admin login, Google sign-in, and Razorpay. The public Google client ID is served by the API, so no Google ID is required in Vercel's frontend build settings.
- Allow the Render service to reach the MongoDB Atlas cluster using the service's outbound IP addresses.
- After deployment, configure the Vercel `/api/*` rewrite to forward requests to the Render service URL.
