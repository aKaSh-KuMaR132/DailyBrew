const pptxgen = require("pptxgenjs");
const React = require("react"); const ReactDOMServer = require("react-dom/server"); const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require(process.env.SKILL_DIR + "/scripts/apply_theme.js");
const fs = require("fs");

const THEME = { name: "Daily Brew Walkthrough", headFontFace: "Cambria", bodyFontFace: "Calibri",
  colors: { dk1: "F5E6D3", lt1: "2C1810", dk2: "D98A3D", lt2: "3D2419", accent1: "D98A3D", accent2: "8FD0A6", accent3: "F2C26B",
            accent4: "8AB8F0", accent5: "FF8A80", accent6: "A8978A", hlink: "F2C26B", folHlink: "A8978A" } };
const BG = "2C1810", CARD = "3D2419", CREAM = "F5E6D3", COPPER = "D98A3D", MUTED = "C9B4A0";

async function icon(Comp, color = "#" + BG) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color, size: 256 }));
  return "image/png;base64," + (await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64");
}

// ---------------- content (also written to WALKTHROUGH_SCRIPT.md) ----------------
const STEPS = [
  { n: 1, time: "0:15 - 1:00", icon: fa.FaCoffee, title: "The product page, built from a JSON file",
    sub: "One template, zero hard-coded content",
    bullets: ["Price ₹540, MRP ₹600, 3 benefits, ingredients, how to serve", "4 FAQs and a reviews block", "Everything is read from products/classic-cold-brew.json"],
    say: "This is the Daily Brew Classic Cold Brew page. Nothing here is typed into the HTML - the price, benefits, FAQs and reviews are all read from one JSON file.",
    do: ["Open the page (cd webPage, python -m http.server 8080, open localhost:8080).", "Scroll once top to bottom: price/MRP, benefits, ingredients, serve steps, FAQs, reviews.", "Split screen or switch to products/classic-cold-brew.json and point at 'price': 540."] },
  { n: 2, time: "1:00 - 1:40", icon: fa.FaTags, title: "Same template, second product + offer banner",
    sub: "Reusable template; banner hides itself by date",
    bullets: ["Switch Classic → Hazelnut: new content, same code", "Banner text comes from config/offer.json", "Change endDate to the past → banner disappears"],
    say: "Click Hazelnut - different content, same template. The offer banner at the top is driven by offer.json with a start and end date. If I move the end date into the past and refresh, the banner hides itself.",
    do: ["Click the Hazelnut tab (then Caramel/Mocha quickly).", "Open config/offer.json, set endDate to 2025-01-01T00:00:00+05:30, refresh: banner gone.", "Put the original date back (2027-01-31) so the page is restored."] },
  { n: 3, time: "1:40 - 2:00", icon: fa.FaMobileAlt, title: "Mobile-first at 375 px",
    sub: "Designed for the phone first, enhanced for larger screens",
    bullets: ["Browser DevTools → device toolbar → 375 px wide", "No sideways scrolling, tap-friendly FAQ accordion"],
    say: "The page is mobile-first. At 375 pixels everything stacks in one column, the FAQs are tap-to-open and nothing scrolls sideways.",
    do: ["F12 → toggle device toolbar → width 375.", "Scroll the page once; open one FAQ."] },
  { n: 4, time: "2:00 - 2:50", icon: fa.FaRobot, title: "Brew Buddy, the support chatbot",
    sub: "Cheaper than sending the whole knowledge base every time",
    bullets: ["Ask a normal question: “How long does it last after opening?”", "Ask “My order hasn't arrived” → free hand-over to support", "Ask something off-topic → polite “not sure” reply"],
    say: "Brew Buddy answers from a knowledge base. Instead of sending all 32 entries on every call, it retrieves only the top 3, and cheap rules handle small talk, order-status and off-topic questions with zero tokens.",
    do: ["Terminal 1: cd brewbuddy && python server.py (needs GEMINI_API_KEY in .env).", "In the widget on the page ask the three questions on the card.", "Mention the layers: cache → rules → retrieval (BM25) → small/big model routing."] },
  { n: 5, time: "2:50 - 3:35", icon: fa.FaTable, title: "Results table (Part B)",
    sub: "Baseline vs mine, measured, not guessed",
    bullets: ["Tokens, ₹ per 1,000 questions, latency, good answers", "Say which numbers are real runs and which are estimates", "Retrieval recall: 12 of 13 (and the one miss)"],
    say: "Here is the baseline - every call sends the whole knowledge base - against my version. I'll be clear about what is measured: these token numbers are from a dry run, the cost and quality columns come from the real run with my Gemini key.",
    do: ["Run: python evaluate.py (real run) and show the printed table, or open README.md results section.", "Point at the input-token drop (~1,900 → ~230 in the dry run).", "Be upfront about the miss: the 'flavours and price' question does not retrieve kb-010 in the top 3."] },
  { n: 6, time: "3:35 - 4:35", icon: fa.FaBug, title: "One mistake the AI made, that I caught",
    sub: "The knowledge base had unfinished ⟨FILL⟩ placeholders",
    bullets: ["Q: “Does the Mocha cold brew contain dairy?”", "The bot's top entry said: Mocha: ⟨FILL: contains dairy? yes/no⟩", "Fix: never use unfinished entries + don't cache “not sure”"],
    say: "While reviewing the knowledge base I found the AI had left template placeholders in six entries - including allergen and dairy facts. Retrieval ranked the unfinished dairy entry first, so that half-empty text would have been the 'source of truth' handed to the model for an allergy question.",
    do: ["Terminal: python audit.py demo/cache_before_fix.json  (shows 6 unfinished entries + 23 cached 'not sure' answers).", "Terminal: python demo/mistake_demo.py  (BEFORE vs AFTER, no API key needed).", "Show retriever.py: the PLACEHOLDER rule and the startup warning."],
    extra: true },
  { n: 7, time: "4:35 - 5:00", icon: fa.FaRocket, title: "Releasing it safely (bonus)",
    sub: "Preview → test → roll out slowly → one-step undo",
    bullets: ["Preview URL first, behind a feature flag", "Tests: 375 px, banner dates, JSON validation in CI", "Undo: flip the flag off; banner = push enabled:false"],
    say: "To release on a live store: preview first, test the banner dates and the 375-pixel layout, roll out to a small share of traffic, and keep the old version one flag-flip away. A banner problem needs no code deploy - just set enabled to false.",
    do: ["Show the 'Safe release notes' section at the bottom of webPage/README.md.", "End by thanking the viewer."] },
];

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE"; pres.title = "Daily Brew - guided walkthrough"; pres.author = "Daily Brew";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;

  pres.defineSlideMaster({ title: "STEP_CARD", background: { color: BG }, objects: [] });
  pres.defineSlideMaster({ title: "TITLE_CARD", background: { color: BG }, objects: [] });

  const ics = {}; for (const s of STEPS) ics[s.n] = await icon(s.icon);
  const icCream = { check: await icon(fa.FaCheckCircle, "#" + COPPER) };

  // ---- title ----
  let s = pres.addSlide({ masterName: "TITLE_CARD" });
  s.addText("Daily Brew: product page + Brew Buddy chatbot", { x: 0.9, y: 1.7, w: 11.5, h: 2.1, fontSize: 54, bold: true, fontFace: "Cambria", color: CREAM, valign: "top", margin: 0, isTextBox: true, objectName: "Title" });
  s.addText("A 5-minute walkthrough", { x: 0.9, y: 4.0, w: 8, h: 0.6, fontSize: 26, color: COPPER, fontFace: "Calibri", margin: 0, isTextBox: true, objectName: "Subtitle" });
  const labels = ["Product page", "2nd product + offer", "Mobile 375 px", "Chatbot", "Results table", "AI mistake", "Safe release"];
  labels.forEach((l, i) => {
    const x = 0.9 + (i % 4) * 2.95, y = 5.2 + Math.floor(i / 4) * 0.8;
    s.addShape(pres.ShapeType.roundRect, { x, y, w: 2.75, h: 0.62, fill: { color: CARD }, rectRadius: 0.31, objectName: "Chip " + (i + 1) });
    s.addShape(pres.ShapeType.ellipse, { x: x + 0.12, y: y + 0.11, w: 0.4, h: 0.4, fill: { color: COPPER }, objectName: "Chip dot " + (i + 1) });
    s.addText(String(i + 1), { x: x + 0.12, y: y + 0.11, w: 0.4, h: 0.4, align: "center", valign: "middle", fontSize: 14, bold: true, color: BG, margin: 0, isTextBox: true });
    s.addText(l, { x: x + 0.62, y, w: 2.05, h: 0.62, valign: "middle", fontSize: 15, color: CREAM, margin: 0, isTextBox: true });
  });
  s.addNotes(`[0:00 - 0:15]  Switch to this card first, then say:\n"Hi, I'm <name>. In the next five minutes I'll demo the Daily Brew product page and the Brew Buddy chatbot, show my results table, and walk through one mistake the AI made that I caught."\nThen flip to Step 1.`);

  // ---- mistake detail slides (placed right after the step-6 card) ----
  function addMistakeSlides() {
  s = pres.addSlide({ masterName: "STEP_CARD" });
  s.addText("THE MISTAKE", { x: 0.7, y: 0.6, w: 6, h: 0.45, fontSize: 18, bold: true, color: COPPER, charSpacing: 6, margin: 0, isTextBox: true });
  s.addText("What the AI left behind", { x: 0.7, y: 1.1, w: 11.9, h: 0.9, fontSize: 40, bold: true, fontFace: "Cambria", color: CREAM, margin: 0, isTextBox: true });
  s.addShape(pres.ShapeType.roundRect, { x: 0.7, y: 2.3, w: 7.4, h: 3.6, fill: { color: "1B0F0A" }, rectRadius: 0.15, objectName: "Code card" });
  s.addText("kb/kb-023.txt", { x: 1.0, y: 2.45, w: 6.8, h: 0.4, fontSize: 14, color: MUTED, fontFace: "Courier New", margin: 0, isTextBox: true });
  s.addText([{ text: "Mocha: ", options: { color: CREAM } }, { text: "⟨FILL: contains dairy? yes/no⟩", options: { color: "FF8A80", bold: true, breakLine: true } },
             { text: "Caramel: ", options: { color: CREAM } }, { text: "⟨FILL⟩", options: { color: "FF8A80", bold: true, breakLine: true } },
             { text: "Classic: ", options: { color: CREAM } }, { text: "⟨FILL⟩", options: { color: "FF8A80", bold: true } }],
    { x: 1.0, y: 3.0, w: 6.8, h: 1.6, fontSize: 22, fontFace: "Courier New", valign: "top", margin: 0, paraSpaceAfter: 8, isTextBox: true });
  s.addText("Retrieval score 8.3: the top hit for “Does the Mocha contain dairy?”", { x: 1.0, y: 4.9, w: 6.8, h: 0.8, fontSize: 16, color: COPPER, margin: 0, valign: "top", isTextBox: true });
  s.addText([{ text: "Why it matters", options: { bold: true, color: COPPER, fontSize: 24, breakLine: true } },
             { text: "Allergen and dairy answers are safety-critical", options: { bullet: true, breakLine: true } },
             { text: "The bot is told “answer ONLY from the entries below”, so unfinished text became its source of truth", options: { bullet: true, breakLine: true } },
             { text: "6 of 32 entries (kb-020 to kb-025) were unfinished", options: { bullet: true } }],
    { x: 8.5, y: 2.3, w: 4.2, h: 3.7, fontSize: 18, color: CREAM, valign: "top", margin: 0, paraSpaceAfter: 10, isTextBox: true });
  s.addNotes(`[part of 3:35 - 4:35]\nSAY: "Here is the file. The AI wrote the knowledge base with template markers and never filled them. When I asked the bot about dairy, this was the highest-scoring entry, so the model would be given 'FILL: contains dairy yes/no' as its only fact about Mocha. For an allergen question that is the worst place to be guessing."\nDO: run python demo/mistake_demo.py and scroll to the BEFORE section.\nHONESTY NOTE: say how YOU found it (e.g. 'while reading the KB / running audit.py'). Don't claim you found it earlier than you did.`);

  s = pres.addSlide({ masterName: "STEP_CARD" });
  s.addText("THE FIX", { x: 0.7, y: 0.6, w: 6, h: 0.45, fontSize: 18, bold: true, color: COPPER, charSpacing: 6, margin: 0, isTextBox: true });
  s.addText("Three small changes", { x: 0.7, y: 1.1, w: 11.9, h: 0.9, fontSize: 40, bold: true, fontFace: "Cambria", color: CREAM, margin: 0, isTextBox: true });
  const fixes = [["1", "Skip unfinished entries", "retriever.py detects ⟨ ⟩ / FILL and never indexes them, with a startup warning. Unanswerable questions now go to “connect you to support”."],
                 ["2", "Don't cache “not sure”", "Fallback replies were cached forever (23 of 70 cached answers). The cache is also tied to a KB fingerprint, so editing the KB clears it."],
                 ["3", "Check it with a script", "python audit.py lists placeholders, stale cache entries and the 7-day vs 3-day shelf-life mismatch."]];
  fixes.forEach((f, i) => {
    const x = 0.7 + i * 4.1;
    s.addShape(pres.ShapeType.roundRect, { x, y: 2.3, w: 3.85, h: 3.7, fill: { color: CARD }, rectRadius: 0.2, objectName: "Fix card " + f[0] });
    s.addShape(pres.ShapeType.ellipse, { x: x + 0.3, y: 2.6, w: 0.7, h: 0.7, fill: { color: COPPER }, objectName: "Fix number " + f[0] });
    s.addText(f[0], { x: x + 0.3, y: 2.6, w: 0.7, h: 0.7, align: "center", valign: "middle", fontSize: 24, bold: true, color: BG, margin: 0, isTextBox: true });
    s.addText(f[1], { x: x + 0.3, y: 3.45, w: 3.3, h: 0.5, fontSize: 22, bold: true, color: CREAM, margin: 0, valign: "top", isTextBox: true });
    s.addText(f[2], { x: x + 0.3, y: 4.0, w: 3.3, h: 1.85, fontSize: 17, color: CREAM, margin: 0, valign: "top", isTextBox: true });
  });
  s.addNotes(`[part of 3:35 - 4:35]\nSAY: "The fix has three parts. One: the retriever now refuses to use any entry that still has placeholders, and prints a warning at startup. Two: I found the cache was storing 'I'm not sure' answers forever, so those are no longer cached and the cache resets whenever the knowledge base changes. Three: I added audit.py so this is a one-command check."\nDO: show the AFTER section of python demo/mistake_demo.py - the Pune question now ends in support hand-over - then run python audit.py.\nPROOF LINE: "I also re-ran the evaluation after the change and the routing results were unchanged."\nIMPORTANT: the real fix for the content is for YOU to fill kb-020 to kb-025 with true facts (dairy, sweetness, heating, delivery cities). The guard just stops the bot guessing until you do.`);

  }

  // ---- step cards ----
  for (const st of STEPS) {
    s = pres.addSlide({ masterName: "STEP_CARD" });
    s.addShape(pres.ShapeType.roundRect, { x: 0.7, y: 1.3, w: 3.7, h: 4.6, fill: { color: CARD }, rectRadius: 0.25, objectName: "Icon card" });
    s.addShape(pres.ShapeType.ellipse, { x: 1.55, y: 1.85, w: 2.0, h: 2.0, fill: { color: COPPER }, objectName: "Icon circle" });
    s.addImage({ data: ics[st.n], x: 2.05, y: 2.35, w: 1.0, h: 1.0, altText: "Step icon", objectName: "Step icon" });
    s.addText(`STEP ${st.n} OF 7`, { x: 0.7, y: 4.3, w: 3.7, h: 0.5, align: "center", fontSize: 20, bold: true, color: COPPER, charSpacing: 4, margin: 0, isTextBox: true });
    s.addText("NEXT UP", { x: 4.9, y: 0.95, w: 5, h: 0.45, fontSize: 18, bold: true, color: COPPER, charSpacing: 6, margin: 0, isTextBox: true });
    s.addText(st.title, { x: 4.9, y: 1.5, w: 7.9, h: 1.75, fontSize: 40, bold: true, fontFace: "Cambria", color: CREAM, valign: "top", margin: 0, isTextBox: true, objectName: "Title" });
    s.addText(st.sub, { x: 4.9, y: 3.35, w: 7.9, h: 0.6, fontSize: 22, italic: true, color: COPPER, margin: 0, valign: "top", isTextBox: true });
    s.addText(st.bullets.map((b, i) => ({ text: b, options: { bullet: true, breakLine: i < st.bullets.length - 1, paraSpaceAfter: 10 } })),
      { x: 4.9, y: 4.1, w: 7.9, h: 2.3, fontSize: 22, color: CREAM, valign: "top", margin: 0, isTextBox: true, objectName: "What you'll see" });
    for (let i = 1; i <= 7; i++) s.addShape(pres.ShapeType.ellipse, { x: 4.9 + (i - 1) * 0.35, y: 6.75, w: 0.18, h: 0.18, fill: { color: i === st.n ? COPPER : CARD }, line: { color: COPPER, width: 1 }, objectName: "Progress " + i });
    s.addNotes(`[${st.time}]\nSAY: ${st.say}\n\nDO ON SCREEN:\n- ${st.do.join("\n- ")}`);
    if (st.extra) addMistakeSlides();
  }

  // ---- closing ----
  s = pres.addSlide({ masterName: "TITLE_CARD" });
  s.addText("Thanks for watching", { x: 0.9, y: 2.2, w: 11.5, h: 1.4, fontSize: 54, bold: true, fontFace: "Cambria", color: CREAM, valign: "top", margin: 0, isTextBox: true, objectName: "Title" });
  s.addText("Page from JSON · banner by date · cheaper, safer chatbot", { x: 0.9, y: 4.0, w: 11, h: 0.6, fontSize: 24, color: COPPER, margin: 0, isTextBox: true });
  s.addNotes("[end]  Thank the viewer and stop recording. Total must stay under 5:00.");

  await pres.writeFile({ fileName: "DailyBrew_Walkthrough_Guide.pptx" });
  await applyTheme("DailyBrew_Walkthrough_Guide.pptx", THEME);

  // script markdown
  let md = "# Video walkthrough script (5 minutes max)\n\nFlip to the matching slide, read the card for 2-3 seconds, then switch to the demo. Speaker notes in the .pptx hold the same text.\n\n";
  md += "## 0:00 Title card\nSay who you are and what you will show.\n\n";
  for (const st of STEPS) md += `## ${st.time}  Step ${st.n}: ${st.title}\n**Say:** ${st.say}\n\n**Do on screen:**\n${st.do.map(d => "- " + d).join("\n")}\n\n`;
  fs.writeFileSync("WALKTHROUGH_SCRIPT.md", md);
  console.log("ok");
})();
