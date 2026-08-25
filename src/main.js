import "./styles.css";

/* if you're reading this instead of sending the page to a gm, that's on you */

const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const $ = (sel, root = document) => root.querySelector(sel);

document.documentElement.style.setProperty("--year", `'${new Date().getFullYear()}'`);

initNav();
initReveal();
initCounters();
initSparklines();
initEmbeds();
initLightbox();
initYear();

function initNav() {
  const nav = $(".nav");
  if (!nav) return;
  const onScroll = () => nav.classList.toggle("is-stuck", window.scrollY > 12);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

function initReveal() {
  const nodes = $$("[data-reveal]");
  if (!nodes.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
  );
  nodes.forEach((n) => io.observe(n));
}

function initCounters() {
  const nodes = $$("[data-count]");
  if (!nodes.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        animateCount(entry.target);
        io.unobserve(entry.target);
      }
    },
    { threshold: 0.4 }
  );
  nodes.forEach((n) => io.observe(n));
}

function animateCount(el) {
  const raw = el.dataset.count || "0";
  const prefix = el.dataset.prefix || "";
  const suffix = el.dataset.suffix || "";
  const decimals = Number(el.dataset.decimals || 0);
  const format = el.dataset.format || "short";
  const duration = 1100;
  const start = performance.now();
  const target = Number(raw);

  const tick = (now) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const value = target * eased;
    el.textContent = `${prefix}${formatNum(value, decimals, format)}${suffix}`;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function formatNum(n, decimals, format = "short") {
  if (format === "comma") return Math.round(n).toLocaleString("en-US");
  if (decimals > 0) return n.toFixed(decimals);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")}M`;
  if (n >= 10_000) return `${Math.round(n / 1000)}K`;
  return Math.round(n).toLocaleString("en-US");
}

function initSparklines() {
  $$("[data-spark]").forEach((svg) => {
    const pts = (svg.dataset.spark || "")
      .split(",")
      .map((n) => Number(n.trim()))
      .filter((n) => Number.isFinite(n));
    if (pts.length < 2) return;
    const w = Number(svg.dataset.w || 240);
    const h = Number(svg.dataset.h || 72);
    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const span = max - min || 1;
    const coords = pts.map((v, i) => {
      const x = (i / (pts.length - 1)) * w;
      const y = 8 + (1 - (v - min) / span) * (h - 16);
      return [x, y];
    });
    const line = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c[0].toFixed(1)},${c[1].toFixed(1)}`).join(" ");
    const area = `${line} L${w},${h} L0,${h} Z`;
    const stroke = svg.dataset.stroke || "#5b8cff";
    const fill = svg.dataset.fill || "rgba(91,140,255,.22)";
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.innerHTML = `
      <path d="${area}" fill="${fill}"></path>
      <path d="${line}" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"></path>
    `;
  });
}

let embedScriptLoaded = false;

function initEmbeds() {
  $$("[data-embed]").forEach((card) => {
    const btn = $("[data-play]", card);
    if (!btn) return;
    btn.addEventListener("click", () => openEmbed(card));
  });
}

function openEmbed(card) {
  if (card.classList.contains("is-playing")) return;
  const cite = card.dataset.cite;
  const id = card.dataset.id;
  const stage = $("[data-stage]", card);
  if (!cite || !id || !stage) return;

  card.classList.add("is-playing");
  stage.innerHTML = `
    <blockquote class="tiktok-embed" cite="${cite}" data-video-id="${id}">
      <section>
        <a target="_blank" href="${cite}">watch on tiktok</a>
      </section>
    </blockquote>
  `;
  loadTikTokScript();
}

function loadTikTokScript() {
  const existing = document.querySelector("script[data-tiktok-embed]");
  if (existing) existing.remove();
  const s = document.createElement("script");
  s.src = "https://www.tiktok.com/embed.js";
  s.async = true;
  s.dataset.tiktokEmbed = "1";
  document.body.appendChild(s);
  embedScriptLoaded = true;
}

function initLightbox() {
  const root = $("#lightbox");
  if (!root) return;
  const img = $("img", root);
  const cap = $("[data-lb-cap]", root);

  $$("[data-lb]").forEach((btn) => {
    btn.addEventListener("click", () => {
      img.src = btn.dataset.lb;
      img.alt = btn.dataset.alt || "";
      cap.textContent = btn.dataset.caption || "";
      root.hidden = false;
      document.body.style.overflow = "hidden";
    });
  });

  const close = () => {
    root.hidden = true;
    img.src = "";
    document.body.style.overflow = "";
  };
  $("[data-lb-close]", root)?.addEventListener("click", close);
  root.addEventListener("click", (e) => {
    if (e.target === root) close();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !root.hidden) close();
  });
}

function initYear() {
  $$("[data-year]").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
}
