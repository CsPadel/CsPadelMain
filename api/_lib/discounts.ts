/**
 * Finds the discount for a code a guest typed: first the site's permanent
 * codes (src/constants/menorcaBooking.ts), then the one-time codes made from
 * the Google Sheet's "Discount codes" menu, which the Apps Script checks
 * (apps-script/enquiry-form.gs, handleCodeCheck).
 *
 * One-time codes need PUBLIC_ENQUIRY_ENDPOINT and PAYMENT_WEBHOOK_SECRET in
 * Vercel (both already set for payments). Without them, or if the Apps Script
 * does not answer, only the permanent codes work.
 */
import { findDiscount, type Discount } from '../../src/constants/menorcaBooking.js';

const CODE_PATTERN = /^[A-Z0-9&!-]{3,40}$/;
const TIMEOUT_MS = 8000;

export async function resolveDiscount(input: string | undefined | null): Promise<Discount | undefined> {
  const permanent = findDiscount(input);
  if (permanent) return permanent;

  const code = (input ?? '').replace(/\s+/g, '').toUpperCase();
  const endpoint = process.env.PUBLIC_ENQUIRY_ENDPOINT;
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!CODE_PATTERN.test(code) || !endpoint || !secret) return undefined;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ type: 'code-check', secret, code }),
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const result = (await res.json()) as { status?: string; valid?: boolean; code?: string; percent?: number };
    const percent = Number(result.percent);
    if (result.status === 'success' && result.valid && Number.isInteger(percent) && percent >= 1 && percent <= 100) {
      return { code: result.code || code, percent };
    }
  } catch (err) {
    console.error('discount: could not check one-time code', err);
  }
  return undefined;
}
