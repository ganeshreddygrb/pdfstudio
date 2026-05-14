"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import styles from "./page.module.css";

const FEATURES = [
  { icon: "✦", title: "Annotate & Highlight", desc: "Mark up any PDF with highlights, shapes, and freehand drawings." },
  { icon: "◈", title: "Add Text Anywhere", desc: "Place typed text precisely on any page at any font size." },
  { icon: "⊕", title: "Draw Freely", desc: "Freehand pen tool for signatures, sketches, and corrections." },
  { icon: "⌘", title: "Multi-page Support", desc: "Navigate, zoom, and edit across every page of your document." },
  { icon: "↓", title: "Instant Download", desc: "Annotations baked directly into the PDF — no watermarks on paid credits." },
  { icon: "◎", title: "100% Browser-based", desc: "Your files never leave your device. Complete privacy, always." },
];

const STEPS = [
  { n: "01", label: "Upload your PDF", desc: "Drag & drop or click to open any PDF file from your device." },
  { n: "02", label: "Edit it", desc: "Use our full suite of tools — text, highlights, shapes, freehand drawing." },
  { n: "03", label: "Download", desc: "One click exports your edited PDF with all changes embedded." },
];

export default function Home() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  return (
    <div className={styles.root}>
      {/* Nav */}
      <nav className={`${styles.nav} ${scrolled ? styles.navScrolled : ""}`}>
        <Link href="/" className={styles.logo}>PDF<span>Studio</span></Link>
        <div className={styles.navLinks}>
          <Link href="/pricing">Pricing</Link>
          <Link href="/editor">Try Free</Link>
          <Link href="/pricing" className={styles.navCta}>Buy Credits</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.heroGrid} aria-hidden />
        <div className={styles.heroContent}>
          <div className={styles.heroBadge}>✦ No subscription required</div>
          <h1 className={styles.heroTitle}>
            Edit any PDF.<br />
            <em>Pay once,</em><br />
            download clean.
          </h1>
          <p className={styles.heroSub}>
            Annotate, highlight, sign and mark up PDFs directly in your browser.
            Buy a credit pack — use it whenever you need. No monthly fees.
          </p>
          <div className={styles.heroCtas}>
            <Link href="/editor" className={styles.ctaPrimary}>Try it free →</Link>
            <Link href="/pricing" className={styles.ctaSecondary}>See pricing</Link>
          </div>
          <p className={styles.heroNote}>First 3 edits free. No account needed.</p>
        </div>
        <div className={styles.heroVisual} aria-hidden>
          <div className={styles.mockDoc}>
            <div className={styles.mockBar}><span /><span /><span /></div>
            <div className={styles.mockPage}>
              <div className={styles.mockLine} style={{ width: "80%" }} />
              <div className={styles.mockLine} style={{ width: "60%" }} />
              <div className={styles.mockHighlight} />
              <div className={styles.mockLine} style={{ width: "90%" }} />
              <div className={styles.mockLine} style={{ width: "70%" }} />
              <div className={styles.mockAnnot}>← signed</div>
              <div className={styles.mockLine} style={{ width: "55%" }} />
              <div className={styles.mockRect} />
              <div className={styles.mockLine} style={{ width: "75%" }} />
              <div className={styles.mockLine} style={{ width: "50%" }} />
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className={styles.section}>
        <div className={styles.sectionInner}>
          <p className={styles.overline}>How it works</p>
          <h2 className={styles.sectionTitle}>Three steps to a perfect PDF</h2>
          <div className={styles.steps}>
            {STEPS.map(s => (
              <div key={s.n} className={styles.step}>
                <span className={styles.stepNum}>{s.n}</span>
                <h3>{s.label}</h3>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className={`${styles.section} ${styles.sectionDark}`}>
        <div className={styles.sectionInner}>
          <p className={styles.overline} style={{ color: "var(--gold)" }}>Everything you need</p>
          <h2 className={styles.sectionTitle} style={{ color: "#faf9f7" }}>A full toolkit, nothing bloated</h2>
          <div className={styles.features}>
            {FEATURES.map(f => (
              <div key={f.title} className={styles.featureCard}>
                <span className={styles.featureIcon}>{f.icon}</span>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing teaser */}
      <section className={styles.section}>
        <div className={styles.sectionInner} style={{ textAlign: "center" }}>
          <p className={styles.overline}>Simple pricing</p>
          <h2 className={styles.sectionTitle}>Buy credits. Use them anytime.</h2>
          <p style={{ color: "var(--muted)", maxWidth: 520, margin: "1rem auto 2.5rem" }}>
            One credit = one PDF export. Credits never expire. Start with 3 free edits, no card required.
          </p>
          <div className={styles.pricingRow}>
            {[
              { name: "Starter", credits: 10, price: "$4", per: "$0.40 / PDF" },
              { name: "Pro", credits: 50, price: "$15", per: "$0.30 / PDF", featured: true },
              { name: "Power", credits: 200, price: "$40", per: "$0.20 / PDF" },
            ].map(p => (
              <div key={p.name} className={`${styles.pricingCard} ${p.featured ? styles.pricingFeatured : ""}`}>
                {p.featured && <div className={styles.pricingBadge}>Most popular</div>}
                <div className={styles.pricingName}>{p.name}</div>
                <div className={styles.pricingPrice}>{p.price}</div>
                <div className={styles.pricingCredits}>{p.credits} credits</div>
                <div className={styles.pricingPer}>{p.per}</div>
                <Link href="/pricing" className={p.featured ? styles.ctaPrimary : styles.ctaOutline}>
                  Get started
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA banner */}
      <section className={styles.ctaBanner}>
        <div className={styles.sectionInner} style={{ textAlign: "center" }}>
          <h2 style={{ color: "#faf9f7", fontSize: "clamp(2rem,5vw,3.5rem)", marginBottom: "1.5rem" }}>
            Ready to edit your first PDF?
          </h2>
          <Link href="/editor" className={styles.ctaPrimary} style={{ fontSize: "1.1rem", padding: "16px 40px" }}>
            Open the editor — free →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <Link href="/" className={styles.logo} style={{ fontSize: "1.1rem" }}>PDF<span>Studio</span></Link>
          <div className={styles.footerLinks}>
            <Link href="/pricing">Pricing</Link>
            <Link href="/editor">Editor</Link>
            <Link href="/dashboard">My Credits</Link>
          </div>
          <p style={{ color: "var(--muted)", fontSize: "0.8rem" }}>
            © {new Date().getFullYear()} PDFStudio. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
