# PDFStudio — Pay-per-use PDF Editor

A production-ready Next.js app with Stripe credit-based monetization.
Users get 3 free exports, then buy credit packs to keep downloading.

---

## Project Structure

```
pdfstudio/
├── app/
│   ├── page.tsx              ← Landing page
│   ├── pricing/page.tsx      ← Pricing page + Stripe checkout
│   ├── editor/page.tsx       ← Full PDF editor
│   ├── dashboard/page.tsx    ← Credit balance & history
│   └── api/
│       ├── create-checkout/  ← Stripe session creation
│       └── webhook/          ← Stripe payment confirmation
├── lib/
│   └── credits.ts            ← Credit logic (swap for DB in prod)
├── .env.example              ← All required env vars
└── vercel.json               ← Deploy config
```

---

## Deploy in 4 Steps

### 1. Clone & install

```bash
git clone <your-repo>
cd pdfstudio
npm install
```

### 2. Set up Stripe

1. Go to [dashboard.stripe.com](https://dashboard.stripe.com)
2. Create **3 products** with one-time prices:
   - **Starter** — $4.00 → copy the `price_xxx` ID
   - **Pro** — $15.00 → copy the `price_xxx` ID
   - **Power** — $40.00 → copy the `price_xxx` ID
3. Get your API keys from Stripe Dashboard → Developers → API keys

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and fill in:

```bash
cp .env.example .env.local
```

```env
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...        # Set up after Vercel deploy
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...

STRIPE_PRICE_STARTER=price_...
STRIPE_PRICE_PRO=price_...
STRIPE_PRICE_POWER=price_...

NEXTAUTH_SECRET=any-random-32-char-string
NEXTAUTH_URL=https://your-app.vercel.app
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
```

### 4. Deploy to Vercel

```bash
npm install -g vercel
vercel --prod
```

Add all env vars in Vercel Dashboard → Project → Settings → Environment Variables.

### 5. Set up Stripe Webhook

After deploy:
1. Stripe Dashboard → Developers → Webhooks → Add endpoint
2. URL: `https://your-app.vercel.app/api/webhook`
3. Event: `checkout.session.completed`
4. Copy the signing secret → add as `STRIPE_WEBHOOK_SECRET` in Vercel

---

## How the Credit System Works

- **3 free credits** given on first visit (localStorage)
- **1 credit consumed** on each PDF download
- **Buying credits** → Stripe checkout → success URL adds credits via localStorage
- Credits persist across sessions in the same browser

### Upgrading to a real database (recommended for production)

Replace the localStorage logic in `lib/credits.ts` with a DB call.

**Supabase (easiest):**
```bash
npm install @supabase/supabase-js
```
```ts
// In api/webhook/route.ts, after payment:
await supabase.from('users').upsert({
  email: session.customer_details.email,
  credits: existingCredits + purchasedCredits
})
```

**Planetscale + Drizzle:**
```bash
npm install drizzle-orm @planetscale/database
```

---

## Monetization Model

| Pack     | Credits | Price | Per PDF |
|----------|---------|-------|---------|
| Starter  | 10      | $4    | $0.40   |
| Pro      | 50      | $15   | $0.30   |
| Power    | 200     | $40   | $0.20   |

**Revenue at scale:**
- 100 Pro sales/month = $1,500 MRR equivalent
- 500 mixed sales/month = ~$6,000

### Customizing prices
Edit `app/pricing/page.tsx` — the `PACKS` array.
Create matching products in Stripe and update the price IDs in your env.

---

## Local Development

```bash
npm run dev
# → http://localhost:3000

# Test Stripe webhooks locally:
stripe listen --forward-to localhost:3000/api/webhook
```

---

## Tech Stack

- **Next.js 14** (App Router)
- **Stripe** — payments + webhooks
- **pdf-lib** — PDF annotation embedding
- **pdfjs-dist** — PDF rendering in browser
- **Vercel** — hosting (zero config)
- **TypeScript** — fully typed

All PDF processing is **client-side** — files never leave the user's browser.
