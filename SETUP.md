# Kim's Royal Bloom — backend setup (Firebase, free Spark plan)

The store uses **Firebase** for accounts (email + "Continue with Google") and **Cloud
Firestore** for products, orders, customer profiles and store settings.

Already set up for you:

| What | Value |
|---|---|
| Firebase project | **Royal Bloom** (`optimistic-tube-518101-r1`) |
| Sign-in methods | Email/Password, Google |
| Firestore database | `(default)`, location **eur3 (Europe)**, production mode |
| Security rules | [`firebase/firestore.rules`](firebase/firestore.rules) (published) |
| Web app | "Royal Bloom website" → values in `.env.local` |

If you ever lose `.env.local`, copy `.env.example` and fill it from Firebase console →
Project settings → Your apps → **Royal Bloom website** → *Config*. These values are public by
design; the security rules decide who can read or change what.

## Who can do what (enforced by Firestore rules)

- **Anyone** can browse visible products and place an order (orders always start as *pending*).
- **Signed-in customers** can read their own orders and edit their own name/phone.
- **Admins** can see every order, change order status, and add/edit/delete products and settings.
- Nobody can make themselves an admin from the website.

## Make someone an admin

1. They create an account on the site (email or Google).
2. Firebase console → **Firestore Database → Data → profiles** → open their document.
3. Change the `role` field from `customer` to `admin`.

They can now open `/admin` (type it in the address bar; it isn't linked on the site).

## When you publish the website

1. Deploy (Vercel, Netlify and Firebase Hosting all have free plans). Add the six
   `VITE_FIREBASE_…` values from `.env.local` as environment variables on the host.
2. Firebase console → **Authentication → Settings → Authorized domains → Add domain** and add
   your site's domain (e.g. `royalbloom.vercel.app`). Without this, Google sign-in shows an
   "unauthorized domain" error on the live site.
3. Google Cloud console → **Google Auth Platform → Branding**: add the same domain under
   *Authorized domains* (optional but recommended).

## Changing the security rules

Edit [`firebase/firestore.rules`](firebase/firestore.rules), then paste it into Firebase console →
Firestore Database → **Rules** → **Publish**.

## Free-plan limits (Spark)

50,000 document reads, 20,000 writes and 20,000 deletes per day, 1 GiB stored. Product photos
uploaded in the dashboard are stored inside the product document (resized to about 100 KB), which
is fine for a catalog of a few dozen products.

## Installable app (PWA)

The site is an installable web app: `public/manifest.webmanifest` (name, colours, icons in
`public/icons/`) and `public/sw.js` (caches the shop for fast repeat visits and offline use of
pages already visited; Firebase data and sign-in are never cached). Signed-in customers see an
"Install" prompt (Android/desktop Chrome & Edge) or "Add to Home Screen" steps (iPhone).
After changing `sw.js`, bump its `VERSION` so returning visitors get the update.

## Security headers

`vercel.json` (Vercel) and `public/_headers` (Netlify) send a Content-Security-Policy,
HSTS, X-Frame-Options, nosniff, Referrer-Policy and Permissions-Policy. The same values live
in `security-headers.json` and are applied by `npm run preview`, so you can test the
production build locally exactly as it will run live. If you add a new outside service
(e.g. analytics), add its domain to the policy in all three places.
