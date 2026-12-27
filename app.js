/* ==========================================================================
   limeco.in — Interactive Choreography & Effervescence Engine
   ========================================================================== */

const EDITIONS = {
  kagzi: {
    code: "EDITION 01 // PURE CITRUS",
    name: "Kagzi Lime Original",
    desc: "Pressed from thin-skinned Indian Kagzi limes harvested at dawn. Sharp, bright, and bone-dry with a lingering zest oil finish that cuts through heat.",
    fizz: "Champagne Perlage (6.2g/L)",
    notes: "Green Zest, Wet Slate, Crisp Acid",
    temp: "4°C — Chilled Over Clear Ice",
    badge: "6.2 VOL CO₂ · 0 KCAL",
    priceLabel: "Add 12-Pack — ₹1,080",
    packValue: "Kagzi Lime Original (12-Pack) — ₹1,080",
    glow: "rgba(184, 242, 50, 0.24)",
  },
  kaffir: {
    code: "EDITION 02 // FOREST BOTANICAL",
    name: "Kaffir & Wild Mint",
    desc: "Double-lobed Kaffir lime leaves from Coorg steeped with wild mountain mint. Lush, aromatic, and cooling—built for humid afternoons.",
    fizz: "Velvet Micro-Bubble (5.6g/L)",
    notes: "Crushed Leaf, Spearmint, Green Tea",
    temp: "5°C — Neat in a Tall Highball",
    badge: "5.6 VOL CO₂ · BOTANICAL",
    priceLabel: "Add 12-Pack — ₹1,080",
    packValue: "Kaffir & Wild Mint (12-Pack) — ₹1,080",
    glow: "rgba(57, 229, 140, 0.24)",
  },
  seasalt: {
    code: "EDITION 03 // COASTAL MINERAL",
    name: "Smoked Sea Salt & Lime",
    desc: "Sun-evaporated Kutch sea salt gently cold-smoked over coconut husk, balanced with sharp lime juice for an electrifying mineral finish.",
    fizz: "High-Tension Spark (6.4g/L)",
    notes: "Saline Mist, Charred Peel, Wet Stone",
    temp: "3°C — Over Hand-Carved Ice",
    badge: "6.4 VOL CO₂ · ELECTROLYTE",
    priceLabel: "Add 12-Pack — ₹1,080",
    packValue: "Smoked Sea Salt & Lime (12-Pack) — ₹1,080",
    glow: "rgba(164, 232, 224, 0.24)",
  },
  gondhoraj: {
    code: "EDITION 04 // HERITAGE RESERVE",
    name: "Gondhoraj & Yuzu",
    desc: "Bengal's prized 'King of Aroma' Gondhoraj lime paired with cold-pressed yuzu. Intensely floral on the nose, razor-crisp on the palate.",
    fizz: "Fine Vintage Perlage (6.0g/L)",
    notes: "White Blossom, Mandarin Oil, Dry Citrus",
    temp: "6°C — Chilled Tulip Glass",
    badge: "6.0 VOL CO₂ · SMALL BATCH",
    priceLabel: "Add 12-Pack — ₹1,180",
    packValue: "Gondhoraj & Yuzu (12-Pack) — ₹1,180",
    glow: "rgba(231, 255, 110, 0.25)",
  },
};

/* --------------------------------------------------------------------------
   1. Sticky Header State
   -------------------------------------------------------------------------- */
const header = document.getElementById("site-header");
const updateHeader = () => {
  header.classList.toggle("is-scrolled", window.scrollY > 32);
};
window.addEventListener("scroll", updateHeader, { passive: true });
updateHeader();

/* --------------------------------------------------------------------------
   2. Interactive Editions Switcher
   -------------------------------------------------------------------------- */
const tabs = document.querySelectorAll(".edition-tab");
const panel = document.getElementById("edition-panel");
const editionCode = document.getElementById("edition-code");
const editionName = document.getElementById("edition-name");
const editionDesc = document.getElementById("edition-desc");
const specFizz = document.getElementById("spec-fizz");
const specNotes = document.getElementById("spec-notes");
const specTemp = document.getElementById("spec-temp");
const stageBadge = document.getElementById("stage-badge");
const stageGlow = document.getElementById("stage-glow");
const stageOrderBtn = document.getElementById("stage-order-btn");

let currentEditionKey = "kagzi";

function selectEdition(key) {
  const data = EDITIONS[key];
  if (!data) return;
  currentEditionKey = key;

  tabs.forEach((tab) => {
    const active = tab.dataset.edition === key;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
    if (active) {
      panel.setAttribute("aria-labelledby", tab.id);
    }
  });

  editionCode.textContent = data.code;
  editionName.textContent = data.name;
  editionDesc.textContent = data.desc;
  specFizz.textContent = data.fizz;
  specNotes.textContent = data.notes;
  specTemp.textContent = data.temp;
  stageBadge.textContent = data.badge;
  stageOrderBtn.textContent = data.priceLabel;
  stageGlow.style.background = `radial-gradient(circle at 50% 50%, ${data.glow}, transparent 68%)`;
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => selectEdition(tab.dataset.edition));
});

/* --------------------------------------------------------------------------
   3. Effervescence Canvas (respects prefers-reduced-motion + pauses off-screen)
   -------------------------------------------------------------------------- */
const fizzStage = document.getElementById("fizz-stage");
const canvas = document.getElementById("fizz-canvas");
const ctx = canvas.getContext("2d");
const fizzToggle = document.getElementById("fizz-toggle");
const fizzToggleLabel = document.getElementById("fizz-toggle-label");
const marqueeTrack = document.getElementById("marquee-track");

const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let userPaused = reducedMotionQuery.matches;
let stageSkipped = false;
let rafId = null;
let bubbles = [];

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = fizzStage.getBoundingClientRect();
  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function initBubbles() {
  const rect = fizzStage.getBoundingClientRect();
  const count = Math.min(55, Math.max(22, Math.floor(rect.width / 26)));
  bubbles = Array.from({ length: count }, () => ({
    x: Math.random() * rect.width,
    y: Math.random() * rect.height,
    r: 1 + Math.random() * 2.6,
    vy: 0.45 + Math.random() * 1.15,
    vx: (Math.random() - 0.5) * 0.25,
    alpha: 0.14 + Math.random() * 0.35,
  }));
}

function renderFrame() {
  if (userPaused || stageSkipped) {
    rafId = null;
    return;
  }

  const width = fizzStage.clientWidth;
  const height = fizzStage.clientHeight;
  ctx.clearRect(0, 0, width, height);

  for (const b of bubbles) {
    b.y -= b.vy;
    b.x += b.vx + Math.sin(b.y * 0.02) * 0.15;
    if (b.y < -10) {
      b.y = height + 10;
      b.x = Math.random() * width;
    }

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(212, 255, 82, ${b.alpha})`;
    ctx.fill();
  }

  rafId = requestAnimationFrame(renderFrame);
}

function syncFizzAnimation() {
  fizzToggle.classList.toggle("is-paused", userPaused);
  fizzToggleLabel.textContent = userPaused ? "Play Fizz" : "Pause Fizz";
  fizzToggle.setAttribute(
    "aria-label",
    userPaused
      ? "Play background effervescence and marquee animations"
      : "Pause background effervescence and marquee animations"
  );
  marqueeTrack.classList.toggle("is-paused", userPaused);

  if (userPaused || stageSkipped) {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (userPaused) {
      ctx.clearRect(0, 0, fizzStage.clientWidth, fizzStage.clientHeight);
    }
  } else if (rafId === null) {
    rafId = requestAnimationFrame(renderFrame);
  }
}

fizzToggle.addEventListener("click", () => {
  userPaused = !userPaused;
  syncFizzAnimation();
});

// Efficient background processing via contentvisibilityautostatechange + IO fallback
fizzStage.addEventListener("contentvisibilityautostatechange", (event) => {
  stageSkipped = event.skipped;
  syncFizzAnimation();
});

if (!("contentVisibility" in document.documentElement.style)) {
  const stageObserver = new IntersectionObserver(
    (entries) => {
      stageSkipped = !entries[0].isIntersecting;
      syncFizzAnimation();
    },
    { rootMargin: "150px" }
  );
  stageObserver.observe(fizzStage);
}

window.addEventListener("resize", () => {
  resizeCanvas();
  initBubbles();
});

resizeCanvas();
initBubbles();
syncFizzAnimation();

/* --------------------------------------------------------------------------
   4. Scroll-Reveal Fallback for Browsers Without Scroll-Driven Animations
   -------------------------------------------------------------------------- */
if (
  !CSS.supports("(animation-timeline: view()) and (animation-range: entry)") &&
  window.matchMedia("(prefers-reduced-motion: no-preference)").matches
) {
  const revealEls = document.querySelectorAll(".reveal-item");
  revealEls.forEach((el) => {
    el.style.opacity = "0";
    el.style.transform = "translateY(24px)";
    el.style.transition = "opacity 0.6s ease, transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)";
  });

  const revealObserver = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = "1";
          entry.target.style.transform = "translateY(0)";
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  revealEls.forEach((el) => revealObserver.observe(el));
}

/* --------------------------------------------------------------------------
   5. Native Modal Dialog (with closedby fallback & returnValue handling)
   -------------------------------------------------------------------------- */
const dialog = document.getElementById("tasting-dialog");
const openTastingBtn = document.getElementById("open-tasting-btn");
const heroReserveBtn = document.getElementById("hero-reserve-btn");
const footerReserveBtn = document.getElementById("footer-reserve-btn");
const dialogCloseBtn = document.getElementById("dialog-close-btn");
const packSelect = document.getElementById("pack-select");
const reserveForm = document.getElementById("reserve-form");
const toast = document.getElementById("toast");

function openReservationModal(preselectPack) {
  if (preselectPack) {
    packSelect.value = preselectPack;
  }
  dialog.showModal();
}

openTastingBtn.addEventListener("click", () => openReservationModal());
heroReserveBtn.addEventListener("click", () => openReservationModal());
footerReserveBtn.addEventListener("click", () => openReservationModal("Discovery Mix (All 4 Editions) — ₹1,080"));
stageOrderBtn.addEventListener("click", () => openReservationModal(EDITIONS[currentEditionKey].packValue));

dialogCloseBtn.addEventListener("click", () => {
  dialog.close("cancel");
});

// Fallback light-dismiss for browsers without closedby="any"
if (!("closedBy" in HTMLDialogElement.prototype)) {
  let pressedOutside = false;
  const isOutside = (e) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  dialog.addEventListener("pointerdown", (e) => {
    pressedOutside = isOutside(e);
  });
  dialog.addEventListener("pointerup", (e) => {
    if (pressedOutside && isOutside(e)) dialog.close("cancel");
  });
}

let toastTimer = null;
function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 4500);
}

dialog.addEventListener("close", () => {
  if (dialog.returnValue === "confirm") {
    const name = document.getElementById("customer-name").value.trim() || "Friend";
    const city = document.getElementById("customer-city").value;
    showToast(`Reserved ${packSelect.value} for ${name} (${city}). Chilled dispatch details sent.`);
    reserveForm.reset();
  }
  dialog.returnValue = "";
});
