# Nimozi storefront

## Deploy the website to Vercel

1. Create a GitHub repository and push this project to it. Do not commit passwords, a Supabase service-role key, or `.env` files.
2. In Vercel, choose **Add New → Project** and import the repository. The included `vercel.json` uses `npm run build` and publishes `dist`.
3. For a live store, add these environment variables for **Production** and **Preview**:
   - `NIMOZI_SUPABASE_URL` — the Supabase Project URL.
   - `NIMOZI_SUPABASE_ANON_KEY` — the public anon/publishable key only.
   To deploy without a database, leave both variables unset; the site builds in local-only demo mode. Do not set only one variable. Never add a service-role key to Vercel's client-side build variables.
4. Deploy. The build writes the public Supabase config into the generated site; the local `supabase-config.js` remains blank.

### Install Nimozi as a phone app

The site is a Progressive Web App (PWA); it installs from its HTTPS deployment and does not require an app-store release. On Android, open the deployed site in Chrome and choose **Install app** or **Add to Home screen**. On iPhone, open it in Safari, tap **Share**, then **Add to Home Screen**. Local Wi-Fi URLs are useful for previews but do not provide the HTTPS requirement for installation on other devices.

## Configure Supabase

1. Create a Supabase project and run [`mobile/supabase/schema.sql`](./mobile/supabase/schema.sql) in its SQL Editor. If the project already uses an older version of this app, rerun the updated schema to add supplier approvals, brand pages, Bags category support, direct supplier checkout, per-item delivery tracking, public supplier WhatsApp links, anonymous purchase activity, and customer point awards. Existing supplier accounts are marked approved when this migration runs.
2. In **Authentication → URL Configuration**, set the Site URL to the deployed Vercel URL and add that URL to the allowed redirect URLs.
3. Create and confirm an account in **Authentication → Users**. As the project owner, assign `role: admin` in the user's **app metadata** and set the matching `public.profiles.role` to `admin`. The app checks both; do not grant admin through public signup.
4. After the first deployment, sign in with that account. The **Admin dashboard** button appears in the header and opens the separate admin dashboard. Review supplier applications, dropshipper storefront applications, and seller product submissions there.

Use the **Admin** link in the storefront footer or open `/admin.html` directly. With Supabase configured, sign in with the admin account's email and password; dashboard access is granted only to accounts assigned the admin role above. The admin dashboard's **Products & stock** page lists every product, lets admins edit each color's stock, and remove products from the storefront. Without Supabase, admin sign-in is unavailable; supplier and dropshipper sample previews are available for layout exploration only and never affect live data. Do not put an admin password in frontend code or share a common password with site visitors.

Suppliers and dropshippers provide a mobile number when signing up; they can update it from their portal. Supplier numbers remain available as WhatsApp contacts on approved products. New suppliers must be approved by an admin before they can submit products or manage inventory. Approved supplier products can be bought directly through checkout. Admins set each approved supplier's public brand name, URL slug, description, logo, cover image, and up to six featured products; customers can shop that supplier's approved products at `/brand/<slug>`. Seller dashboards support product submissions, per-color stock updates, sales summaries, and order-status tracking. Supplier order details are limited to their own product lines and do not include customer addresses or account details; suppliers can advance fulfillment status for their own items. Customers see delivery progress per product line in order history. Dropshippers see orders placed through their own storefront and can submit products for admin approval or add approved supplier products to their store.

The homepage shows the ten latest purchased product lines with quantity and date, labeled “Anonymous shopper”; customer names and account details are not public. The admin dashboard shows customer names, order items, quantities, and delivery details. Admins can award customers or dropshippers points with a reason; customers see their points balance and award history in their account. Points are tracked only and are not currently redeemable as checkout discounts.

The admin dashboard's **Seller & catalogue export** downloads supplier, dropshipper, product, inventory, and storefront-link data as a CSV that can be imported into Google Sheets. This is a manual report/export, not automatic Sheets synchronization; Supabase remains the live app database. The report excludes customer orders and customer contact information.

The local demo catalog and local-demo image changes are not uploaded to Supabase. The demo brand covers use sample stock photos hosted by [Unsplash](https://unsplash.com/license), not arbitrary Google Images results; replace them with brand photography you own or are licensed to use before publishing. The Supabase catalog starts empty until products are added. Sample editorial photos are for layout preview only; replace them with accurate supplier-approved product images before accepting orders.

## Local preview

The storefront's **Brands** navigation page lists active, approved brand pages in alphabetical order. Each card opens that brand's `/brand/<slug>` storefront.

Run `node dev-server.js` and open `http://localhost:8000`. Supplier and dropshipper sample dashboard previews are available from the admin sign-in page while Supabase is not configured. They use local sample data only; a real admin dashboard requires Supabase and an assigned admin account.

## Mobile app

See [`mobile/README.md`](./mobile/README.md) for Flutter setup and mobile Supabase configuration.
