import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" });

const PACKS: Record<string, { priceId: string; credits: number }> = {
  starter: { priceId: process.env.STRIPE_PRICE_STARTER!, credits: 10 },
  pro:     { priceId: process.env.STRIPE_PRICE_PRO!,     credits: 50 },
  power:   { priceId: process.env.STRIPE_PRICE_POWER!,   credits: 200 },
};

export async function POST(req: NextRequest) {
  try {
    const { packId } = await req.json();
    const pack = PACKS[packId];
    if (!pack) return NextResponse.json({ error: "Invalid pack" }, { status: 400 });

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price: pack.priceId, quantity: 1 }],
      success_url: `${baseUrl}/dashboard?session_id={CHECKOUT_SESSION_ID}&credits=${pack.credits}&pack=${packId}`,
      cancel_url: `${baseUrl}/pricing?cancelled=1`,
      metadata: { packId, credits: String(pack.credits) },
      allow_promotion_codes: true,
      billing_address_collection: "auto",
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error("Stripe error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
