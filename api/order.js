// Vercel serverless function: receives an order from the website and
// creates one row in the Notion database "Orders Overview".
// NOTION_TOKEN and NOTION_DATABASE_ID are set in Vercel (never in the browser code).

const nodemailer = require("nodemailer");

const PRICE = 12; // EUR per calendar
const shipCost = q => (q <= 2 ? 2.9 : q === 3 ? 4.19 : q <= 5 ? 5.19 : 7.69); // DHL at cost
const clean = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);


// Tells the shop owner about a new order (optional: only if GMAIL_USER and GMAIL_APP_PASSWORD are set in Vercel).
// A failing email must never make the customer's order fail, so errors are only logged.
async function notifyOwner(o) {
  const user = process.env.GMAIL_USER, pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return;
  try {
    const transport = nodemailer.createTransport({
      host: "smtp.gmail.com", port: 587, secure: false, auth: { user, pass },
      connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 10000,
    });
    const total = "\u20ac" + o.total.toFixed(2).replace(/\.00$/, "");
    await transport.sendMail({
      from: "sujinprk.com shop <hello@sujinprk.com>",
      to: process.env.NOTIFY_TO || user,
      subject: "New order: " + o.qty + " x Art Calendar 2027 (" + total + ")",
      text: [
        "New order on sujinprk.com",
        "",
        "Name: " + o.name,
        "Email: " + o.email,
        "Quantity: " + o.qty,
        "Delivery: " + o.delivery,
        o.address ? "Address: " + o.address : null,
        "Total to pay: " + total,
        "",
        "Set the status to Paid in Notion once the payment has arrived.",
      ].filter(x => x !== null).join("\n"),
    });
  } catch (e) {
    console.error("Owner notification failed", e && e.message);
  }
}
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const token = process.env.NOTION_TOKEN;
  const dbId = process.env.NOTION_DATABASE_ID;
  if (!token || !dbId) return res.status(500).json({ error: "Server not configured" });

  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});

  const first = clean(b.first, 80), last = clean(b.last, 80);
  const email = clean(b.email, 200);
  const qty = Math.floor(Number(b.qty));
  const ship = b.delivery === "Shipping to my home";
  const delivery = ship ? "Shipping to my home" : "Receive it in person";

  if (!first || !last || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !(qty >= 1 && qty <= 10)) {
    return res.status(400).json({ error: "Invalid order" });
  }

  const address = ship
    ? [clean(b.street, 120) + " " + clean(b.nr, 20), clean(b.zip, 20) + " " + clean(b.city, 80), clean(b.country, 80)].join(", ")
    : "";
  if (ship && address.replace(/[ ,]/g, "").length < 6) return res.status(400).json({ error: "Address missing" });

  const shipping = ship ? shipCost(qty) : 0;
  const total = Math.round((qty * PRICE + shipping) * 100) / 100; // always computed here, never trusted from the browser
  const date = new Date().toISOString().slice(0, 10);

  const lines = [
    "Delivery: " + delivery,
    ship ? "Address: " + address : null,
    "Calendars: " + qty + " x " + PRICE.toFixed(2) + " EUR",
    ship ? "Shipping (DHL): " + shipping.toFixed(2) + " EUR" : null,
    "Total to pay: " + total.toFixed(2) + " EUR",
  ].filter(Boolean);

  const page = {
    parent: { database_id: dbId },
    properties: {
      "Name": { title: [{ text: { content: first + " " + last } }] },
      "E-Mail": { email: email },
      "Amount": { number: qty },
      "Total (EUR)": { number: total },
      "Datum": { date: { start: date } },
      "Auswählen": { select: { name: delivery } },
      "Status": { select: { name: "New" } },
    },
    children: lines.map(t => ({
      object: "block", type: "paragraph",
      paragraph: { rich_text: [{ type: "text", text: { content: t } }] },
    })),
  };

  try {
    const r = await fetch("https://api.notion.com/v1/pages", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + token,
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(page),
    });
    if (!r.ok) {
      console.error("Notion error", r.status, await r.text());
      return res.status(502).json({ error: "Could not save order" });
    }
    await notifyOwner({ name: first + " " + last, email, qty, delivery, address, total });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: "Could not save order" });
  }
};
