"use client";
import Link from "next/link";
import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import styles from "./pricing.module.css";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

const PACKS = [
  {
    id: "starter",
    name: "Starter",
    credits: 10,
    price: 4,
    display: "$4",
    per: "$0.40 per PDF",
    desc: "Perfect for occasional use",
    features: ["10 PDF exports", "All editing tools", "No watermarks", "Credits never expire"],
    priceEnv: "STRIPE_PRICE_STARTER",
  },
  {
    id: "pro",
    name: "Pro",
    credits: 50,
    price: 15,
    display: "$15",
    per: "$0.30 per PDF",
    desc: "Best value for regular users",
    features: ["50 PDF exports", "All editing tools", "No watermarks", "Credits never expire", "Priority support"],
    priceEnv: "STRIPE_PRICE_PRO",
    featured: true,
  },
  {
    id: "power",
    name: "Power",
    credits: 200,
    price: 40,
    display: "$40",
    per: "$0.20 per PDF",
    desc: "For heavy workflows",
    features: ["200 PDF exports", "All editing tools", "No watermarks", "Credits never expire", "Priority support", "Bulk discount"],
    priceEnv: "STRIPE_PRICE_POWER",
  },
];

export default function PricingPage() {
  const [loading, setLoading] = useState<string | null>(null);

  async function handleCheckout(packId: string) {
    setLoading(packId);
    try {
      const res = await fetch("/api/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId }),
      });
      const { url, error } = await res.json();
      if (error) { alert(error); setLoading(null); return; }
      window.location.href = url;
    } catch {
      alert("Something went wrong. Please try again.");
      setLoading(null);
    }
  }

  return (
    <div className={styles.root}>
      <nav className={styles.nav}>
        <Link href="/" className={styles.logo}>PDF<span>Studio</span></Link>
        <div className={styles.navLinks}>
          <Link href="/editor">Try Free</Link>
          <Link href="/dashboard">My Credits</Link>
        </div>
      </nav>

      <div className={styles.hero}>
        <p className={styles.overline}>Simple pricing</p>
        <h1 className={styles.title}>Buy credits.<br /><em>Use anytime.</em></h1>
        <p className={styles.sub}>
          No subscriptions. No monthly fees. One credit = one PDF export with all edits embedded.
          Credits never expire — use them at your own pace.
        </p>
        <div className={styles.freeBanner}>
          ✦ Start with <strong>3 free exports</strong> — no account or card needed
        </div>
      </div>

      <div className={styles.packs}>
        {PACKS.map(pack => (
          <div key={pack.id} className={`${styles.pack} ${pack.featured ? styles.packFeatured : ""}`}>
            {pack.featured && <div className={styles.badge}>Most popular</div>}
            <div className={styles.packTop}>
              <div className={styles.packName}>{pack.name}</div>
              <div className={styles.packDesc}>{pack.desc}</div>
            </div>
            <div className={styles.packPrice}>
              {pack.display}
              <span> / {pack.credits} credits</span>
            </div>
            <div className={styles.packPer}>{pack.per}</div>
            <ul className={styles.features}>
              {pack.features.map(f => (
                <li key={f}><span className={styles.check}>✓</span>{f}</li>
              ))}
            </ul>
            <button
              onClick={() => handleCheckout(pack.id)}
              disabled={loading !== null}
              className={pack.featured ? styles.btnPrimary : styles.btnOutline}
            >
              {loading === pack.id ? "Redirecting…" : `Get ${pack.credits} credits`}
            </button>
          </div>
        ))}
      </div>

      <div className={styles.faqSection}>
        <h2 className={styles.faqTitle}>Questions</h2>
        {[
          ["What counts as one credit?", "One credit is consumed when you download an edited PDF. Uploading and editing is always free — you only pay when you download."],
          ["Do credits expire?", "Never. Buy once and use them whenever you need."],
          ["Is there a free tier?", "Yes — your first 3 PDF exports are completely free. No account or card required."],
          ["What payment methods are accepted?", "All major credit and debit cards via Stripe. Apple Pay and Google Pay are supported in compatible browsers."],
          ["Can I get a refund?", "Yes — if you haven't used your credits, contact us within 7 days for a full refund."],
        ].map(([q, a]) => (
          <details key={q as string} className={styles.faq}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>

      <div className={styles.footer}>
        <Link href="/" className={styles.logo}>PDF<span>Studio</span></Link>
        <p>© {new Date().getFullYear()} PDFStudio</p>
      </div>
    </div>
  );
}
