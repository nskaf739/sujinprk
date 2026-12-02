/* Sends the payment confirmation email for paid orders.
   Runs on GitHub Actions every few minutes (see .github/workflows/confirm-emails.yml).
   Finds Notion orders with Status = "Paid" and "Confirmation sent" unchecked, emails the customer
   from hello@sujinprk.com via Gmail, then ticks "Confirmation sent". */
import nodemailer from "nodemailer";

const {
  NOTION_TOKEN, NOTION_DATABASE_ID, GMAIL_USER, GMAIL_APP_PASSWORD,
  DRY_RUN, NOTION_API_BASE = "https://api.notion.com",
} = process.env;

const FROM = "Sujin Park <hello@sujinprk.com>";
const SUBJECT = "Order confirmed: Art Calendar 2027";
const PAID = "Paid";            // value of the "Status" select that means: payment confirmed
const SENT = "Confirmation sent"; // checkbox property

const PRICE = 12;
const shipCost = q => (q <= 0 ? 0 : q <= 2 ? 2.9 : q === 3 ? 4.19 : q <= 5 ? 5.19 : 7.69);
const money = n => "€" + (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, "");

export function deliveryNote(delivery) {
  return /ship/i.test(delivery)
    ? "I will ship your calendar by DHL to the address you gave me and let you know once it is on its way."
    : "I will get in touch to arrange a time to hand it over to you.";
}

export function buildEmail({ firstName, quantity, delivery, total }) {
  return [
    `Hiya ${firstName},`,
    ``,
    `thank you so much for your order.`,
    ``,
    `Your payment has been received and your order is confirmed. Thank you!`,
    ``,
    `ORDER SUMMARY`,
    `Product: Art Calendar 2027 (Series 01, 21.0 × 14.8 cm)`,
    `Quantity: ${quantity}`,
    `Delivery: ${delivery}`,
    `Total paid: ${total}`,
    ``,
    `WHAT HAPPENS NEXT`,
    deliveryNote(delivery),
    ``,
    `Please keep this email as your confirmation.`,
    `If you have any questions, just reply to this email.`,
    ``,
    `Warmly,`,
    `Sujin`,
    ``,
    ``,
    `sujinprk.com`,
  ].join("\n");
}

async function notion(path, method = "GET", body) {
  const r = await fetch(NOTION_API_BASE + path, {
    method,
    headers: { Authorization: "Bearer " + NOTION_TOKEN, "Notion-Version": "2022-06-28", "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error(`Notion ${method} ${path} -> ${r.status} ${await r.text()}`);
  return r.json();
}

const text = rt => (rt || []).map(t => t.plain_text || "").join("");

async function totalFor(page, qty, delivery) {
  // the website writes "Total to pay: 12.00 EUR" into the page body; fall back to recomputing
  try {
    const blocks = await notion(`/v1/blocks/${page.id}/children?page_size=50`);
    for (const b of blocks.results) {
      const m = text(b.paragraph && b.paragraph.rich_text).match(/Total to pay:\s*([\d.,]+)\s*EUR/i);
      if (m) return money(parseFloat(m[1].replace(",", ".")));
    }
  } catch (e) { console.warn("Could not read page body, recomputing total:", e.message); }
  return money(qty * PRICE + (/ship/i.test(delivery) ? shipCost(qty) : 0));
}

async function main() {
  if (!NOTION_TOKEN || !NOTION_DATABASE_ID || !GMAIL_USER || !GMAIL_APP_PASSWORD) {
    if (!DRY_RUN) { console.log("Not configured yet (missing secrets). Nothing to do."); return; }
  }
  const q = await notion(`/v1/databases/${NOTION_DATABASE_ID}/query`, "POST", {
    filter: { and: [
      { property: "Status", select: { equals: PAID } },
      { property: SENT, checkbox: { equals: false } },
    ] },
    page_size: 20,
  });
  console.log(`${q.results.length} order(s) to confirm`);
  const transport = DRY_RUN ? null : nodemailer.createTransport({
    host: "smtp.gmail.com", port: 587, secure: false, auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD },
  });
  let failed = 0;
  for (const page of q.results) {
    const p = page.properties;
    const name = text(p["Name"] && p["Name"].title).trim();
    const email = p["E-Mail"] && p["E-Mail"].email;
    const qp = p["Amount"] || p["Nummer"];
    const quantity = (qp && qp.number) || 1;
    const delivery = (p["Auswählen"] && p["Auswählen"].select && p["Auswählen"].select.name) || "Receive it in person";
    if (!email) { console.error(`Skipping "${name}": no email address`); failed++; continue; }
    const firstName = name.split(/\s+/)[0] || "there";
    const total = await totalFor(page, quantity, delivery);
    const body = buildEmail({ firstName, quantity, delivery, total });
    if (DRY_RUN) { console.log(`--- would send to ${email}\nSubject: ${SUBJECT}\n\n${body}\n`); continue; }
    // tick first, so a failure after sending can never email the customer twice
    await notion(`/v1/pages/${page.id}`, "PATCH", { properties: { [SENT]: { checkbox: true } } });
    try {
      await transport.sendMail({ from: FROM, to: email, replyTo: "hello@sujinprk.com", subject: SUBJECT, text: body });
      console.log(`Sent confirmation to ${email}`);
    } catch (e) {
      console.error(`Sending to ${email} failed:`, e.message);
      await notion(`/v1/pages/${page.id}`, "PATCH", { properties: { [SENT]: { checkbox: false } } });
      failed++;
    }
  }
  if (failed) process.exit(1);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
