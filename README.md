# PayoutPulse — Etsy & Print-on-Demand Profit Margin Simulator

A zero-backend, **$0-to-host** web app that calculates real Etsy & POD unit economics (6.5% transaction fee, payment processing, 12%/15% Offsite Ads, ROAS/ad spend, and return reserves) and tells sellers their exact **Break-Even Price** and **Break-Even ROAS**.

Includes the complete **`/vault`** digital product folder ready to zip and sell for **$9** on Gumroad or Lemon Squeezy.

---

## Project Structure

- `index.html` — Responsive UI, What-If Sale Discount & Free Shipping tester, and printable summary
- `styles.css` — Clean editorial SaaS styling + `@media print` rules
- `src/calculator.js` — Deterministic Etsy & POD profit + algebraic break-even engine
- `src/app.js` — Live DOM bindings, Saved SKU comparison table, CSV export, and `CHECKOUT_URL` config
- `vault/` — Ready-to-sell $9 digital product (`01_Etsy_Pricing_and_Fee_Playbook.md`, `02_POD_Supplier_and_Margin_Benchmarks.md`, `03_Etsy_SKU_Profit_Tracker.csv`)

---

## $0 Launch Checklist

1. **Create your $9 digital product ($0/mo):**
   - Zip the `vault/` folder.
   - Upload to **Gumroad** or **Lemon Squeezy** at **$9**.
   - Paste your checkout link into `CHECKOUT_URL` at the top of `src/app.js`.
2. **Deploy the web app ($0/mo):**
   - Drag-and-drop `C:\Dev\A2` into **Cloudflare Pages** or **Netlify**, or push to **GitHub Pages** / **Vercel**. No build step required.
3. **Get your first users for free:**
   - Record a 30-second TikTok / Reel: *"I built a free tool to check if your Etsy 20% off sale and 'free shipping' are actually losing you money."*
   - Share in `r/EtsySellers`, `r/PrintOnDemand`, and Etsy/Printify Facebook groups.
