# PayoutPulse — Etsy & Print-on-Demand Profit Margin Simulator

A zero-backend, **$0-to-host** web app that calculates real Etsy & POD unit economics (6.5% transaction fee, payment processing, 12%/15% Offsite Ads, ROAS/ad spend, and return reserves) and tells sellers their exact **Break-Even Price** and **Break-Even ROAS**.

Includes the complete **`/vault`** digital product folder and the ready-to-sell **`PayoutPulse-Pro-Toolkit.zip`** for **$9** on Gumroad or Lemon Squeezy.

---

## Project Structure

- `index.html` — Responsive UI, What-If Sale Discount & Free Shipping tester, and printable summary
- `styles.css` — Clean editorial SaaS styling + `@media print` rules
- `src/calculator.js` — Deterministic Etsy & POD profit + algebraic break-even engine
- `src/app.js` — Live DOM bindings, Saved SKU comparison table, CSV export, and `CHECKOUT_URL` config
- `vault/` — The 6 source files of the $9 digital product:
  - `00_START_HERE.md` — Start here guide that lists all toolkit files
  - `01_Etsy_Pricing_and_Fee_Playbook.md` — Etsy pricing and fee playbook
  - `02_POD_Supplier_and_Margin_Benchmarks.md` — POD supplier and margin benchmarks
  - `03_Etsy_SKU_Profit_Tracker.csv` — 50-SKU CSV profit tracker
  - `04_Etsy_SEO_Titles_and_Tags.md` — Etsy SEO guide with 100 starter keywords
  - `05_POD_Supplier_Compare_Sheet.md` — POD supplier compare sheet
- `PayoutPulse-Pro-Toolkit.zip` — Ready-to-sell zip of the 6 `vault/` files (files at the zip root)

---

## $0 Launch Checklist

1. **Create your $9 digital product ($0/mo):**
   - Upload the ready-to-sell `PayoutPulse-Pro-Toolkit.zip` (it contains the 6 `vault/` files at the zip root).
   - Upload to **Gumroad** or **Lemon Squeezy** at **$9**.
   - Paste your checkout link into `CHECKOUT_URL` at the top of `src/app.js`.
2. **Deploy the web app ($0/mo):**
   - Drag-and-drop `C:\Dev\A2` into **Cloudflare Pages** or **Netlify**, or push to **GitHub Pages** / **Vercel**. No build step required.
3. **Get your first users for free:**
   - Record a 30-second TikTok / Reel: *"I built a free tool to check if your Etsy 20% off sale and 'free shipping' are actually losing you money."*
   - Share in `r/EtsySellers`, `r/PrintOnDemand`, and Etsy/Printify Facebook groups.
