# Daily Brew — Product Page Section

A mobile-first product detail section for the fictional D2C brand **Daily Brew**, built with plain HTML, CSS and React (via CDN, no build step required).

## What’s included

- **Product content driven by JSON**  
  - `products/classic-cold-brew.json`  
  - `products/hazelnut-cold-brew.json`  
  The same React template renders either product. Switch between them with the tabs at the top to prove the template is reusable.

- **Offer banner driven by config**  
  - `config/offer.json`  
  Contains `startDate` / `endDate`. The banner automatically hides itself when the current time is outside that window (or when `enabled: false`).

- **Sections**  
  Price + MRP + discount, 3 benefits, ingredients, how-to-serve steps, 4 FAQs (accordion), customer reviews block with summary rating.

- **Mobile-first**  
  Designed and tested at 375 px width. Progressive enhancement for larger screens (side-by-side hero, multi-column benefits).

## How to run

```bash
cd product-page
python3 -m http.server 8080
# open http://localhost:8080
```

No npm / build required. React + Babel are loaded from CDN.

## File structure

```
product-page/
├── index.html
├── styles.css
├── src/App.jsx          # React components
├── products/
│   ├── classic-cold-brew.json
│   └── hazelnut-cold-brew.json
├── config/
│   └── offer.json
└── README.md
```

## Safe release notes (bonus)

How I would ship this section on a live store:

1. **Preview / staging**  
   Deploy the new section behind a feature flag or to a staging environment that mirrors production data (or uses a copy of the product JSON). Share a preview URL with design + merchandising for visual QA.

2. **Testing checklist**  
   - Visual regression at 375 px, 768 px and 1280 px.  
   - Banner date logic: set system clock (or mock `Date`) before/inside/after the window and confirm show/hide.  
   - JSON schema validation in CI so a malformed product file fails the build.  
   - Accessibility: keyboard navigation of FAQ accordion, screen-reader labels on stars and buttons.  
   - Performance: images already use `loading="lazy"`; ensure the JSON payload stays small.

3. **Release**  
   - Prefer a canary / percentage rollout if the platform supports it.  
   - Or a simple “content version” toggle that points the page at the new JSON + template while keeping the old version available.

4. **Rollback**  
   - Keep the previous product JSON and the previous component version in the repo (or on the CDN).  
   - Feature-flag off → traffic instantly returns to the last known-good render.  
   - If the banner config is the only change, just push a new `offer.json` with `enabled: false` or adjusted dates; no code deploy needed.

5. **Monitoring**  
   After release, watch for JS errors (Sentry / similar), Core Web Vitals on the product page, and add-to-cart conversion for the SKU. Any spike in errors or drop in conversion → flip the flag back.
