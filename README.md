# GearPort Client

**[Visit GearPort](https://gearport-client.vercel.app/)**

[![GearPort homepage showing the equipment rental marketplace](docs/gearport-home.png)](https://gearport-client.vercel.app/)

`gearport-client` is the Next.js web app for GearPort, an equipment rental marketplace for Bangladesh. It works with the [GearPort Server](https://github.com/mahidul-islam-v/gearport-server) Express API.

The [Vercel frontend](https://gearport-client.vercel.app) serves the home (`/`), equipment (`/equipment`) and sign-in (`/login`) pages with HTTP 200. Protected pages redirect signed-out visitors to sign-in. The [Render API](https://gearport-server.onrender.com/health) is deployed. Hosted email and password sign-in passed Customer and Admin checks. Google sign-in, photo uploads, Stripe test checkout and completion emails each require their provider settings.

## Features

- Browse approved equipment with search, filters, sorting and pagination. Prices are shown in BDT.
- Sign in with email and password or configured Google OAuth. Private equipment details return you to the selected item after sign-in.
- Save favorites, choose rental dates and quantities, and follow a Stripe test checkout through to a verified booking.
- Use separate Customer, Owner and Admin dashboards for rentals, listings, moderation and analytics. The light or dark theme preference persists across visits.

## Run locally

Use Node.js 24 and npm 10 or later. Start the Express API at `http://127.0.0.1:4000` and use the same MongoDB replica set and database for both apps. Run the following from the client repository in PowerShell.

```powershell
npm ci
Copy-Item .env.example .env.local
```

Set `MONGODB_URI` and `MONGODB_DB` in `.env.local`. Set `BETTER_AUTH_SECRET` to a random secret of at least 32 characters and `BETTER_AUTH_URL` to `http://127.0.0.1:3000`. Match the API's `AUTH_ORIGIN` exactly. The template points `GEARPORT_API_URL` and `NEXT_PUBLIC_API_URL` to the local API. The latter is public and is used for direct photo uploads.

```powershell
npm run dev -- --hostname 127.0.0.1
```

Open `http://127.0.0.1:3000`. For Google sign-in, set both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` and register `/api/auth/callback/google` on the frontend origin as the redirect URI.

## Local checks

Run `npm run lint`, `npm run typecheck`, `npm run format:check` and `npm run build`. Start the production build with `npm start -- --hostname 127.0.0.1`. With the API running, browse the catalog, sign in from a private detail page and reload that page and your dashboard. The API repository provides the automated integration tests.

## Deploy to Vercel

1. Import the client repository on Vercel Hobby if eligible. Use the Next.js preset, the repository root, Node.js 24 and `npm run build`. The app uses Next.js server routes for sessions and authenticated pages.
2. Set `GEARPORT_API_URL` and `NEXT_PUBLIC_API_URL` to the deployed Render HTTPS origin. Store the MongoDB and Better Auth values in Vercel's environment settings and make sure both hosts can reach the shared MongoDB replica set.
3. Set `BETTER_AUTH_URL` and the API's `AUTH_ORIGIN` to the same stable frontend HTTPS origin. For Google sign-in, add its callback on that origin to the OAuth configuration. Preview URLs use a different origin and need matching configuration to exercise sign-in.
4. Redeploy after setting the public API URL so it is included at build time. Verify catalog loading, private page reloads and photo upload from the deployed origin. A sleeping free API instance can cause the first catalog request to time out.

## Packages

The app uses `next`, `react`, `react-dom`, `better-auth`, `@better-auth/mongo-adapter` and `mongodb`. The UI uses `tailwindcss`, `@radix-ui/react-slot`, `lucide-react`, `motion`, `recharts`, `react-is`, `class-variance-authority`, `clsx` and `tailwind-merge`. Data and forms use `@tanstack/react-query`, `react-hook-form`, `@hookform/resolvers` and `zod`.
