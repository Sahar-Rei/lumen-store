# Lumen Store

A light-mode demo storefront: **Vite + React + TypeScript (strict)**, React Router, Tailwind CSS,
Lucide, Zod, Firebase Auth (Google only) and Cloud Firestore. No custom backend.

**All payments are simulated. No real charge is ever made.**

## Setup

Requires Node.js 22.12 or newer.

### 1. Firebase project

In the [Firebase console](https://console.firebase.google.com):

1. Create a project and add a **Web app**. Keep the config values it shows.
2. **Authentication → Sign-in method:** enable **Google** only.
3. **Authentication → Settings → Authorized domains:** `localhost` for development, plus your deployed domain.
4. **Firestore Database:** create it in production mode.

### 2. Install and configure

```bash
npm install
cp .env.example .env.local   # then fill in the values
```

| Key | Value |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | `apiKey` from the web app config |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `storageBucket` (optional) |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` (optional) |
| `VITE_FIREBASE_APP_ID` | `appId` |
| `VITE_CATALOG_PROVIDER` | `dummyjson` (default) or `fakestore` |
| `VITE_USE_EMULATORS` | `true` to use local emulators in dev |

### 3. Deploy the security rules (required)

Either paste `firestore.rules` into **Firestore → Rules** and publish, or:

```bash
npx firebase-tools login
npm run deploy:rules -- --project your-project-id
```

Until the rules are deployed, the app shows "catalog couldn't be loaded".
No composite indexes are needed.

### 4. Run

```bash
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview
npm test           # unit tests
npm run test:rules # security rules tests (needs Java 21+, downloads the emulator)
```

To develop without touching your real project, set `VITE_USE_EMULATORS=true` and run
`npx firebase-tools emulators:start --project your-project-id` in a second terminal.

To deploy the site: `npm run build && npx firebase-tools deploy --only hosting --project your-project-id`.

## First run

1. Sign in as `mrsahargames0@gmail.com` to get the Admin Console.
2. Sign in once with a second Google account. It becomes a `client`.
3. As admin, open **Admin → Accounts & Roles** and choose **Make seller**. The change applies live.

## File tree

```
├── firestore.rules          Security rules (the real access control)
├── firebase.json            Rules, hosting and emulator config
├── .env.example
├── tests/                   Security rules tests
└── src/
    ├── main.tsx, index.css
    ├── app/                 App routes, layout, env, error boundary, cart state
    ├── auth/                Google sign-in, session and profile subscription
    ├── rbac/                Roles and route guards
    ├── api/                 Catalog adapters, merge logic, CatalogProvider, tests
    ├── firestore/           Firebase init and all Firestore reads/writes
    ├── payments/            Zod checkout schema, mock gateway, checkout state machine
    ├── components/          Shared UI
    └── pages/               Catalog, Orders, Profile, Seller, admin/
```

## Architecture notes

### How the catalog is assembled

```
REST adapter ──► ApiProduct[] ──┐
productOverrides (live) ────────┼──► mergeCatalog() ──► storefront (hidden items removed)
sellerProducts  (live) ─────────┘                   └─► admin view (hidden items kept)
```

- API ids are prefixed by provider (`dummyjson_12`), so switching providers never applies an
  override to the wrong item.
- An override stores **only the fields that differ** from the API, plus `hidden`. Untouched fields
  keep following the API. Reverting deletes the document.
- Seller and admin store products live in `sellerProducts`, told apart by `origin`.
- The cart stores only ids and quantities. Prices and stock come from the merged catalog, so
  overrides, hiding and deletion apply to carts already filled.
- If overrides can't be read, API products are **not** shown: otherwise hidden items and old prices
  would reappear. If only the API is down, Firestore listings still work.
- To add a provider, implement `CatalogAdapter` and register it in `src/api/adapters/index.ts`.

### Checkout

`idle → processing → succeeded | declined`. A synchronous lock blocks double submits, and a retried
purchase reuses its order id inside a transaction, so it can't create two orders. If saving fails,
the cart is kept.

### Access control

| Collection | Read | Write |
| --- | --- | --- |
| `users` | own record; admin reads all | create own as `client`; owner edits profile fields only; admin upgrades `client → seller` |
| `productOverrides` | public | admin |
| `sellerProducts` | public | seller or admin, own documents only |
| `orders` | buyer or admin | buyer creates; never updated or deleted |

- **Route guards are convenience, not security.** Anyone can edit client code; `firestore.rules`
  is what holds.
- Admin is decided by the **verified** token email, not the stored `role`. Changing a document can't
  make someone admin.
- The admin address appears in `src/rbac/roles.ts` and `firestore.rules`. Change both together.
  Whoever controls that Google account controls the store, so protect it with 2-step verification.
- Seller ownership is checked against `sellerId` on the server; `sellerId`, `origin` and
  `createdAt` are immutable.
- The Firebase web config is public by design. It identifies the project and grants nothing.

### Known limits of this MVP

- **Order totals are not verified on the server.** Rules can't loop over items or see API prices,
  so a modified client can write a `PAID_DEMO` order with any total. Before taking real money, move
  pricing, payment and order creation to a trusted server (for example Cloud Functions).
- Stock is not decremented by a purchase.
- Admin can't edit or delete another seller's listing, and can't downgrade a seller from the app.
  Both can be done in the Firebase console.
- Consider enabling [App Check](https://firebase.google.com/docs/app-check) before a public launch.
- `npm audit` flags `@grpc/grpc-js` through the Firebase 12 SDK. It is used by the Node build only
  (the rules tests) and is not in the browser bundle. Firebase 13 requires Node 24.12+.
