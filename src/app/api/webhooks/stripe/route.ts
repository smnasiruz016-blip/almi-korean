import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { verifyRouterSignature } from "@/lib/router-auth";
import { prisma } from "@/lib/prisma";
import { isOwnEvent } from "@/lib/billing/own-event";
import { sendSubscriptionConfirmationEmail } from "@/lib/email";
import { logRefusal, logError } from "@/lib/observability";

// Stripe webhook: keep the subscription status in sync so hasPaidAccess() is accurate.
// Accepts EITHER an almi-billing-router HMAC (a forwarded event) OR a direct Stripe signature.
export async function POST(req: Request) {
  const body = await req.text(); // raw body required for signature verification
  let event: Stripe.Event;
  if (verifyRouterSignature(body, req.headers.get("x-almi-router-signature"))) {
    event = JSON.parse(body) as Stripe.Event; // trusted via the router's per-product HMAC
  } else {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
    try {
      event = getStripe().webhooks.constructEvent(body, req.headers.get("stripe-signature") ?? "", secret);
    } catch {
      // A rejected signature is a security event in its own right: either a misrouted sibling
      // or somebody posting forged billing events at us. It was silent before.
      logRefusal({ route: "/api/webhooks/stripe", status: 403, reason: "bad-signature", req });
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }
  }

  // Another product's payment must never change an account here. 200, so it is not sent again.
  const own = await isOwnEvent(event, async (id) => Boolean(await prisma.user.findFirst({ where: { stripeSubscriptionId: id }, select: { id: true } })));
  if (!own) {
    console.warn("[stripe-webhook] ignored: not an event of this product", { eventId: event.id, eventType: event.type });
    return NextResponse.json({ received: true, ignored: true });
  }

  async function syncSubscription(sub: Stripe.Subscription) {
    const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
    const periodEnd = (sub as unknown as { current_period_end?: number }).current_period_end;
    await prisma.user.updateMany({
      where: { stripeCustomerId: customerId },
      data: {
        stripeSubscriptionId: sub.id,
        subscriptionStatus: sub.status,
        subscriptionCurrentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : null,
      },
    });
  }

  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      await syncSubscription(sub);
      // Confirmation email only on first creation — this event fires exactly
      // once per subscription, so no idempotency guard is needed here.
      // Fire-and-forget: a mail failure must not fail the webhook.
      if (event.type === "customer.subscription.created") {
        try {
          const customerId =
            typeof sub.customer === "string" ? sub.customer : sub.customer.id;
          const recipient = await prisma.user.findFirst({
            where: { stripeCustomerId: customerId },
            select: { email: true, name: true },
          });
          if (recipient?.email) {
            await sendSubscriptionConfirmationEmail({
              to: recipient.email,
              name: recipient.name,
              isTrial: sub.status === "trialing",
              trialEnd: sub.trial_end ? new Date(sub.trial_end * 1000) : null,
              planLabel: null,
            });
          }
        } catch (err) {
          // Was a bare console.error: it bypassed the redactor, and a Stripe SDK error can
          // echo the customer's email straight back in its message.
          logError({ route: "/api/webhooks/stripe", op: "send-subscription-confirmation", error: err });
        }
      }
      break;
    }
    default:
      break;
  }
  return NextResponse.json({ received: true });
}
