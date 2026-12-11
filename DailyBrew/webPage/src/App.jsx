const { useState, useEffect, useRef } = React;

const VARIANTS = [
  { id: "classic-cold-brew", label: "Classic" },
  { id: "hazelnut-cold-brew", label: "Hazelnut" },
  { id: "caramel-cold-brew", label: "Caramel" },
  { id: "mocha-cold-brew", label: "Mocha" },
];

// ----- Offer Banner -----
function OfferBanner({ config }) {
  if (!config || !config.enabled) return null;
  const now = new Date();
  if (now < new Date(config.startDate) || now > new Date(config.endDate)) return null;

  const style = {
    "--banner-bg": config.backgroundColor || "#2c1810",
    "--banner-text": config.textColor || "#f5e6d3",
  };
  return (
    <div className="offer-banner" style={style}>
      <span>{config.text}</span>
      {config.code && <span className="code">{config.code}</span>}
      {config.ctaText && config.ctaLink && <a href={config.ctaLink}>{config.ctaText}</a>}
    </div>
  );
}

// ----- Logo (badge) -----
function Logo() {
  return (
    <svg className="logo-badge" viewBox="0 0 200 200" role="img" aria-label="Daily Brew">
      <defs>
        <path id="logoTop" d="M 34 100 A 66 66 0 0 1 166 100" />
        <path id="logoBottom" d="M 16 100 A 84 84 0 0 0 184 100" />
      </defs>
      <circle cx="100" cy="100" r="97" fill="#fffaf2" />
      <circle cx="100" cy="100" r="95" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle cx="100" cy="100" r="88.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="0.1 7" />
      <text className="logo-arc" fill="currentColor" fontSize="27" textAnchor="middle" letterSpacing="3">
        <textPath href="#logoTop" startOffset="50%">DAILY BREW</textPath>
      </text>
      <text className="logo-arc" fill="currentColor" fontSize="22" textAnchor="middle" letterSpacing="4">
        <textPath href="#logoBottom" startOffset="50%">COFFEE</textPath>
      </text>
      <circle cx="24" cy="100" r="3" fill="currentColor" />
      <circle cx="176" cy="100" r="3" fill="currentColor" />
      {/* takeaway cup */}
      <g transform="translate(100 102) scale(1.22) translate(-100 -92)" strokeLinecap="round" strokeLinejoin="round">
        <path className="steam steam-1" d="M91 60c-3-4 3-6 0-10" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <path className="steam steam-2" d="M100 58c-3-4 3-6 0-10" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <path className="steam steam-3" d="M109 60c-3-4 3-6 0-10" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <rect x="83" y="63" width="34" height="5" rx="2.5" fill="#fffaf2" stroke="currentColor" strokeWidth="2.4" />
        <rect x="79" y="68" width="42" height="8" rx="4" fill="#fffaf2" stroke="currentColor" strokeWidth="2.4" />
        <path d="M82.5 76 L86.5 128 Q87 132 91 132 H109 Q113 132 113.5 128 L117.5 76 Z" fill="#fffaf2" stroke="currentColor" strokeWidth="2.4" />
        <path d="M84.2 93 H115.8 L114.4 117 H85.6 Z" fill="currentColor" />
        <path d="M95 100 H105 M96 105 H104" stroke="#fffaf2" strokeWidth="1.6" fill="none" />
      </g>
    </svg>
  );
}

// ----- Header -----
function SiteHeader() {
  return (
    <header className="site-header">
      <a className="brand" href="#" aria-label="Daily Brew home">
        <Logo />
        <span className="brand-name"></span>
      </a>
      <nav className="site-nav">
        <a href="#">Home</a>
        <a href="#">Shop</a>
        <a href="#">About</a>
        <a href="#">Contact</a>
      </nav>
    </header>
  );
}

// ----- Stars -----
function Stars({ rating, max = 5 }) {
  const full = Math.round(rating);
  return (
    <span className="stars" aria-label={`${rating} out of ${max} stars`}>
      {"★".repeat(full) + "☆".repeat(max - full)}
    </span>
  );
}

// ----- FAQ -----
function FaqItem({ faq, index, open, onToggle }) {
  return (
    <div className={`faq-item ${open ? "open" : ""}`}>
      <button className="faq-question" onClick={onToggle} aria-expanded={open}>
        <span className="faq-num">{String(index + 1).padStart(2, "0")}</span>
        <span className="faq-q-text">{faq.question}</span>
        <span className="faq-icon" aria-hidden="true">+</span>
      </button>
      <div className="faq-answer"><div><p>{faq.answer}</p></div></div>
    </div>
  );
}

function FaqSection({ faqs }) {
  const [openIdx, setOpenIdx] = useState(0);
  return (
    <section className="section faq-layout">
      <div className="faq-intro">
        <h2 className="section-title">Good<br />questions</h2>
        <p>Everything you might want to know before your first sip.</p>
        <div className="faq-help"><b>Still curious?</b>Reach out to our team and we’ll help you pick the right brew.</div>
      </div>
      <div className="faq-list">
        {faqs.map((f, i) => (
          <FaqItem key={i} faq={f} index={i} open={openIdx === i} onToggle={() => setOpenIdx(openIdx === i ? -1 : i)} />
        ))}
      </div>
    </section>
  );
}

function ReviewsSection({ product }) {
  const fmt = (d) => {
    const dt = new Date(d);
    return isNaN(dt) ? d : dt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };
  return (
    <section className="section reviews-layout">
      {product.ratingSummary && (
        <div className="reviews-summary">
          <h2 className="section-title">Loved by sippers</h2>
          <div className="reviews-avg">{product.ratingSummary.average}</div>
          <Stars rating={product.ratingSummary.average} />
          <div className="reviews-meta">Based on {product.ratingSummary.count} reviews</div>
          <span className="verified-note">✓ Verified buyers</span>
        </div>
      )}
      <div className="reviews-list">
        {product.reviews.map((r, i) => (
          <div className="review-card" key={i}>
            <div className="review-header">
              <div className="avatar">{r.author.trim()[0]}</div>
              <div>
                <div className="review-author">{r.author}</div>
                <div className="review-date">{fmt(r.date)}</div>
              </div>
            </div>
            <Stars rating={r.rating} />
            <div className="review-title">{r.title}</div>
            <p className="review-text">{r.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ----- Cafe icon set (line style, inherits text colour) -----
const ICONS = {
  bean: <g transform="rotate(35 12 12)"><ellipse cx="12" cy="12" rx="6" ry="9" /><path d="M12 3c-2.5 3 2.5 6 0 9s2.5 6 0 9" /></g>,
  droplet: <path d="M12 3c3 4 6 7 6 10.5a6 6 0 0 1-12 0C6 10 9 7 12 3z" />,
  leaf: <g><path d="M5 19c0-8 4-13 14-14 0 10-5 14-13 14" /><path d="M5 19c3-5 6-8 10-10" /></g>,
  ice: <g><rect x="5" y="5" width="14" height="14" rx="3" transform="rotate(12 12 12)" /><path d="M9 9.5l2 1M13 14l2 1" /></g>,
  bottle: <g><path d="M10 3h4v3l1.5 2.5V20a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 8.5 20V8.5L10 6z" /><path d="M8.5 12.5h7" /></g>,
  hazelnut: <g><path d="M12 8c-3.8 0-6.5 2.8-6.5 6s2.7 6 6.5 6 6.5-2.8 6.5-6-2.7-6-6.5-6z" /><path d="M7 9.5C7.8 6 9.8 4.5 12 4.5s4.2 1.5 5 5" /><path d="M12 11v6" /></g>,
  cup: <g><path d="M5 10h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" /><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16" /><path d="M9 3.5c0 1.5 1.5 1.5 1.5 3M13 3.5c0 1.5 1.5 1.5 1.5 3" /></g>,
  glass: <g><path d="M7 4h10l-1 16H8z" /><path d="M7.5 9.5h9" /></g>,
  scoop: <g><path d="M7 11a5 5 0 0 1 10 0z" /><path d="M8 11l4 10 4-10" /></g>,
  snow: <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  send: <path d="M5 12h14M13 6l6 6-6 6" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
};

function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name] || ICONS.check}
    </svg>
  );
}

function pickIcon(text, rules, fallback) {
  const t = text.toLowerCase();
  const hit = rules.find(([k]) => t.includes(k));
  return hit ? hit[1] : fallback;
}

const ingredientIcon = (n) =>
  pickIcon(n, [["water", "droplet"], ["hazelnut", "hazelnut"], ["arabica", "bean"], ["coffee", "bean"], ["cocoa", "bean"], ["caramel", "droplet"]], "check");

const benefitIcon = (title, i) =>
  pickIcon(title, [["acid", "leaf"], ["caramel", "droplet"], ["cocoa", "bean"], ["pour", "bottle"], ["drink", "bottle"], ["origin", "bean"], ["bean", "bean"], ["hazelnut", "hazelnut"], ["base", "cup"], ["dessert", "scoop"], ["bottle", "bottle"]], ["bean", "ice", "leaf"][i] || "check");

const stepIcon = (t) =>
  pickIcon(t, [["shake", "bottle"], ["ice cream", "scoop"], ["ice", "ice"], ["milk", "glass"], ["refrigerat", "snow"], ["cinnamon", "cup"]], "cup");

// ----- Product -----
function ProductSection({ product, products, activeId }) {
  const [qty, setQty] = useState(1);
  useEffect(() => setQty(1), [product && product.id]);
  if (!product) return null;

  const savings = product.mrp - product.price;
  const savePct = product.discountPercent || Math.round((savings / product.mrp) * 100);
  const total = product.price * qty;
  const icons = ["☕", "🧊", "🌱"];

  return (
    <>
      {/* HERO */}
      <section className="hero">
        <div className="hero-inner">
          <div className="product-info" key={product.id}>
            <p className="eyebrow">Brewed with care</p>
            <h1 className="product-name">{product.name}</h1>
            <p className="product-tagline">{product.tagline}</p>
            <p className="product-pack">{product.packSize}</p>

            <div className="price-row">
              <span className="price-current">{product.currency}{product.price}</span>
              <span className="price-mrp">{product.currency}{product.mrp}</span>
              <span className="price-save">Save {savePct}%</span>
            </div>

            {product.ratingSummary && (
              <div className="rating-row">
                <Stars rating={product.ratingSummary.average} />
                <span>{product.ratingSummary.average} · {product.ratingSummary.count} reviews</span>
              </div>
            )}

            <div className="cta-row">
              <div className="qty">
                <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity">−</button>
                <span>{qty}</span>
                <button onClick={() => setQty(qty + 1)} aria-label="Increase quantity">+</button>
              </div>
              <button className="btn btn-primary">Add to Cart</button>
              <button className="btn btn-secondary">Buy Now</button>
            </div>
          </div>

          <div className="image-stage">
            <div className="product-image-wrap">
              {Object.values(products).map((p) => (
                <img key={p.id} src={p.image} alt={p.name} className={p.id === activeId ? "on" : ""} />
              ))}
              {product.ratingSummary && (
                <span className="image-chip" key={product.id}>★ {product.ratingSummary.average} · {product.ratingSummary.count} reviews</span>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function ProductDetails({ product }) {
  if (!product) return null;
  const icons = ["☕", "🧊", "🌱"];
  return (
    <>
      {/* Benefits – bento */}
      <section className="section">
        <p className="kicker">The details</p>
        <h2 className="section-title">Why you’ll love it</h2>
        <div className="bento">
          {product.benefits.map((b, i) => (
            <div className={`bento-card ${i === 0 ? "feature" : ""}`} key={i}>
              <div className="bento-top">
                <div className="bento-icon" aria-hidden="true"><Icon name={benefitIcon(b.title, i)} /></div>
                <span className="bento-num">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <div className="bento-body">
                <h3 className="bento-title">{b.title}</h3>
                <p className="bento-desc">{b.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Ingredients – chips */}
      <section className="section ingredients-band">
        <div className="ingredients-head">
          <p className="kicker">What’s inside</p>
          <h2 className="section-title">Ingredients</h2>
          <p className="ingredients-sub">Short list, nothing hidden.</p>
        </div>
        <ul className="ingredient-chips">
          {product.ingredients.split(",").map((raw, i) => {
            const t = raw.trim();
            return (
              <li className="ingredient-chip" key={i}>
                <span className="chip-icon"><Icon name={ingredientIcon(t)} /></span>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </li>
            );
          })}
        </ul>
      </section>

      {/* How to serve – steps */}
      <section className="section">
        <p className="kicker">Make it yours</p>
        <h2 className="section-title">How to serve</h2>
        <ol className="steps-grid">
          {product.howToServe.map((step, i) => (
            <li className="step-card" key={i}>
              <span className="step-icon"><Icon name={stepIcon(step)} /></span>
              <span className="step-num">{String(i + 1).padStart(2, "0")}</span>
              <p>{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <FaqSection faqs={product.faqs} />
      <ReviewsSection product={product} />
    </>
  );
}

// ----- Brew Buddy chat assistant (talks to brewbuddy/server.py) -----
const BUDDY_API = (window.BREW_BUDDY_API || "http://localhost:8000") + "/api/brew-buddy";
const BUDDY_HINTS = ["How do I make cold brew at home?", "How long does it last after opening?", "My order hasn't arrived"];

function BrewBuddy() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState([
    { role: "bot", text: "Hi, I’m Brew Buddy! Ask me about brewing, storage, caffeine, our flavours, offers or your order." },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    if (endRef.current) endRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy, open]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function send(text) {
    const q = (text !== undefined ? text : input).trim();
    if (!q || busy) return;
    setInput("");
    setMsgs((m) => [...m, { role: "user", text: q }]);
    setBusy(true);
    try {
      const res = await fetch(BUDDY_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q }),
      });
      if (!res.ok) throw new Error("bad response");
      const data = await res.json();
      setMsgs((m) => [...m, { role: "bot", text: data.answer }]);
    } catch (err) {
      setMsgs((m) => [...m, { role: "bot", text: "Sorry, I can’t reach the server right now. Please try again shortly or contact our support team." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button className={`buddy-fab ${open ? "is-open" : ""}`} onClick={() => setOpen(!open)} aria-label={open ? "Close Brew Buddy" : "Open Brew Buddy chat"} aria-expanded={open}>
        <Icon name={open ? "close" : "cup"} />
      </button>

      <section className={`buddy-panel ${open ? "open" : ""}`} aria-hidden={!open} aria-label="Brew Buddy chat">
        <header className="buddy-head">
          <span className="buddy-avatar"><Icon name="cup" /></span>
          <div>
            <div className="buddy-title">Brew Buddy</div>
            <div className="buddy-sub">Daily Brew assistant</div>
          </div>
          <button className="buddy-close" onClick={() => setOpen(false)} aria-label="Close chat"><Icon name="close" /></button>
        </header>

        <div className="buddy-msgs" aria-live="polite">
          {msgs.map((m, i) => (
            <div key={i} className={`bubble ${m.role}`}>{m.text}</div>
          ))}
          {msgs.length === 1 && (
            <div className="buddy-hints">
              {BUDDY_HINTS.map((h) => (
                <button key={h} onClick={() => send(h)}>{h}</button>
              ))}
            </div>
          )}
          {busy && <div className="bubble bot typing" aria-label="Brew Buddy is typing"><i /><i /><i /></div>}
          <div ref={endRef} />
        </div>

        <form className="buddy-input" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about cold brew…" maxLength={500} aria-label="Your question" />
          <button type="submit" disabled={busy || !input.trim()} aria-label="Send"><Icon name="send" /></button>
        </form>
      </section>
    </>
  );
}

// ----- App -----
function App() {
  const [products, setProducts] = useState({});
  const [activeId, setActiveId] = useState("classic-cold-brew");
  const [offer, setOffer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const switchTo = (id) => setActiveId(id);

  useEffect(() => {
    async function load() {
      try {
        const [offerRes, ...productRes] = await Promise.all([
          fetch("./config/offer.json"),
          ...VARIANTS.map((v) => fetch(`./products/${v.id}.json`)),
        ]);
        if (!offerRes.ok || productRes.some((r) => !r.ok)) throw new Error("Failed to load data files");

        const list = await Promise.all(productRes.map((r) => r.json()));
        setProducts(Object.fromEntries(list.map((p) => [p.id, p])));
        list.forEach((p) => { const im = new Image(); im.src = p.image; });
        setOffer(await offerRes.json());
      } catch (err) {
        console.error(err);
        setError("Could not load product data. Please check the JSON files.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div className="loading">Loading product…</div>;
  if (error) return <div className="error">{error}</div>;

  const active = products[activeId];

  return (
    <>
      <OfferBanner config={offer} />
      <SiteHeader />
      <ProductSection product={active} products={products} activeId={activeId} />

      <div className="switcher-wrap">
        <div className="product-switcher" role="tablist" aria-label="Choose product" style={{ "--n": VARIANTS.length }}>
          <span className="switch-pill" style={{ "--i": VARIANTS.findIndex((v) => v.id === activeId) }} />
          {VARIANTS.map((v) => {
            const p = products[v.id];
            return (
              <button
                key={v.id}
                role="tab"
                aria-selected={activeId === v.id}
                className={activeId === v.id ? "active" : ""}
                onClick={() => switchTo(v.id)}
              >
                <img src={p.image} alt="" />
                <span>
                  <div className="v-name">{v.label}</div>
                  <div className="v-price">{p.currency}{p.price}</div>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <main className="page">
        <div key={`details-${activeId}`} className="details-swap">
          <ProductDetails product={active} />
        </div>
      </main>

      <BrewBuddy />

      {/* Sticky buy bar – mobile only (shown via CSS) */}
      <div className="mobile-bar">
        <div>
          <div className="price">{active.currency}{active.price}</div>
          <small>{active.packSize}</small>
        </div>
        <button className="btn">Add to cart</button>
      </div>
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);