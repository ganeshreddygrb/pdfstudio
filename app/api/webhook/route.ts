import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-06-20" });

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature")!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err: any) {
    console.error("Webhook signature error:", err.message);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const credits = parseInt(session.metadata?.credits || "0", 10);
    const customerId = session.customer as string;
    const email = session.customer_details?.email;

    // TODO: Store credits in your database here.
    // Example with Supabase:
    // await supabase.from('credits').upsert({ email, credits, stripe_customer_id: customerId })
    //
    // Example with Planetscale / Drizzle:
    // await db.insert(creditsTable).values({ email, credits, stripeCustomerId: customerId })

    console.log(`✅ Payment complete: ${credits} credits for ${email}`);
  }

  return NextResponse.json({ received: true });
}

export const dynamic = "force-dynamic";
