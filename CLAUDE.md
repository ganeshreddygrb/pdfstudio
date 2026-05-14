# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server at http://localhost:3000
npm run build    # Production build
npm run start    # Start production server
npm run lint     # ESLint via next lint
```

No test suite is configured.

## Architecture

**PDFStudio** is a Next.js 14 App Router application — a pay-per-use PDF editor where users get 3 free exports then purchase credit packs via Stripe.

### Key design decisions

- **All PDF processing is client-side.** Files never leave the user's browser. PDF rendering uses `pdfjs-dist` (loaded from CDN in the editor), and annotation/export uses `pdf-lib`. The editor page draws annotations onto a canvas overlay on top of the rendered PDF, then flattens them into the PDF on download.
- **Credits are localStorage-only.** `lib/credits.ts` is the sole source of truth for credit state. The webhook at `app/api/webhook/route.ts` currently only logs the completed payment — adding credits to a database is a documented TODO. The dashboard page calls `addCredits()` from `lib/credits.ts` when it detects `?success=true` in the URL after Stripe redirects back.
- **No auth is wired up despite next-auth being installed.** The dependency exists but no `[...nextauth]` route or session logic is active.

### Payment flow

```
Pricing page → POST /api/create-checkout (packId) → Stripe Checkout session
→ Stripe redirects to /dashboard?success=true&credits=N
→ Dashboard calls addCredits(N) into localStorage
→ Stripe also fires webhook → POST /api/webhook (signature verified, logs only)
```

Credit packs: Starter (10cr/$4), Pro (50cr/$15), Power (200cr/$40). Price IDs come from env vars (`STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_POWER`).

### Environment variables

Copy `.env.example` to `.env.local`. Required:
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_POWER`
- `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `NEXT_PUBLIC_APP_URL`

For local Stripe webhooks: `stripe listen --forward-to localhost:3000/api/webhook`

### Styling

Global design tokens are in `app/globals.css` (CSS custom properties: `--ink`, `--paper`, `--gold`, `--rust`, `--sage`, etc.). Each page has a co-located CSS Module. Fonts are Playfair Display (headings) and DM Sans (body) loaded via Google Fonts in the root layout.

### webpack override

`next.config.js` disables the `canvas` module in webpack — required for `pdfjs-dist` to work in the browser bundle without a Node canvas polyfill.
