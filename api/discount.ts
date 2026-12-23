/**
 * POST /api/discount – the booking form's "Apply" button for codes the page
 * does not know itself (one-time codes from the Google Sheet). Answers
 * { valid: true, code, percent } or { valid: false }. It never marks a code
 * used: that happens when the payment arrives (api/stripe-webhook.ts).
 */
import { json } from './_lib/payments.js';
import { resolveDiscount } from './_lib/discounts.js';

export async function POST(request: Request): Promise<Response> {
  let body: { code?: string };
  try {
    body = await request.json();
  } catch {
    return json({ valid: false }, 400);
  }
  const discount = await resolveDiscount(String(body.code ?? '').slice(0, 60));
  return json(discount ? { valid: true, code: discount.code, percent: discount.percent } : { valid: false });
}
