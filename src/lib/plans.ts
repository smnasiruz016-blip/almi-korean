import { OLD_PRICE_IDS, PRICE_ID } from "@/lib/billing/price-ids";

const KNOWN: readonly string[] = [PRICE_ID, ...OLD_PRICE_IDS];

/** May a NEW checkout use this price? Never an old one, even if the environment still names it. */
export function isSellablePrice(priceId: string): boolean {
  return !OLD_PRICE_IDS.includes(priceId) && KNOWN.includes(priceId);
}
