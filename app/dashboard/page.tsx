"use client";
import Link from "next/link";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { getCredits, getTotalUsed, addCredits } from "@/lib/credits";
import styles from "./dashboard.module.css";

function DashboardContent() {
  const [credits, setCredits] = useState(0);
  const [used, setUsed] = useState(0);
  const [success, setSuccess] = useState(false);
  const params = useSearchParams();

  useEffect(() => {
    // Handle returning from Stripe checkout
    const newCredits = params.get("credits");
    const sessionId = params.get("session_id");
    if (newCredits && sessionId) {
      addCredits(parseInt(newCredits, 10));
      setSuccess(true);
      // Clean URL
      window.history.replaceState({}, "", "/dashboard");
    }
    setCredits(getCredits());
    setUsed(getTotalUsed());
  }, [params]);

  return (
    <div className={styles.root}>
      <nav className={styles.nav}>
        <Link href="/" className={styles.logo}>PDF<span>Studio</span></Link>
        <div className={styles.navLinks}>
          <Link href="/editor">Open Editor</Link>
          <Link href="/pricing">Buy More</Link>
        </div>
      </nav>

      <div className={styles.content}>
        {success && (
          <div className={styles.successBanner}>
            ✦ Credits added successfully! Happy editing.
          </div>
        )}

        <h1 className={styles.title}>My Credits</h1>

        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statNum}>{credits}</div>
            <div className={styles.statLabel}>Credits remaining</div>
            <div className={styles.statSub}>1 credit = 1 PDF export</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statNum}>{used}</div>
            <div className={styles.statLabel}>PDFs exported</div>
            <div className={styles.statSub}>Total lifetime exports</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statNum} style={{ color: credits > 5 ? "var(--sage)" : "var(--rust)" }}>
              {credits > 0 ? "Active" : "Empty"}
            </div>
            <div className={styles.statLabel}>Account status</div>
            <div className={styles.statSub}>
              {credits > 0 ? `~${credits} more exports available` : "Buy credits to continue"}
            </div>
          </div>
        </div>

        <div className={styles.actions}>
          <Link href="/editor" className={styles.btnPrimary}>
            Open PDF Editor →
          </Link>
          {credits < 10 && (
            <Link href="/pricing" className={styles.btnSecondary}>
              Top up credits
            </Link>
          )}
        </div>

        {credits === 0 && (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>◎</div>
            <h3>You're out of credits</h3>
            <p>Pick a credit pack to keep editing PDFs without limits.</p>
            <Link href="/pricing" className={styles.btnPrimary}>
              See pricing →
            </Link>
          </div>
        )}

        <div className={styles.howSection}>
          <h2>How credits work</h2>
          <div className={styles.howGrid}>
            {[
              ["Upload & edit freely", "Opening and editing PDFs is always free. No limits."],
              ["Pay to download", "One credit is used when you download your edited PDF."],
              ["Credits never expire", "Buy whenever you want. Use them at your own pace."],
            ].map(([h, d]) => (
              <div key={h} className={styles.howCard}>
                <h4>{h}</h4>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <footer className={styles.footer}>
        <Link href="/" className={styles.logo} style={{ fontSize: "1rem" }}>PDF<span>Studio</span></Link>
        <p>© {new Date().getFullYear()} PDFStudio</p>
      </footer>
    </div>
  );
}

export default function Dashboard() {
  return (
    <Suspense>
      <DashboardContent />
    </Suspense>
  );
}
