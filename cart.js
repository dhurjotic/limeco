/* ==========================================================================
   limeco.in — Shared Product Catalog, Persistent Cart & Checkout Drawer
   ========================================================================== */

export const CATALOG = [
  {
    id: "kagzi",
    code: "EDITION 01 // PURE CITRUS",
    category: "citrus",
    name: "Kagzi Lime Original",
    origin: "Nagpur & Nilgiri Groves",
    shortDesc: "Sharp, bright, and bone-dry with cold-pressed Kagzi lime zest oils.",
    fizz: "6.2 VOL CO₂",
    notes: "Green Zest · Wet Slate · Crisp Acid",
    swatch: "#b8f232",
    image: "assets/botanical-fizz.jpg",
    packs: {
      6: { label: "6-Pack (6 × 330ml)", price: 580 },
      12: { label: "12-Pack (12 × 330ml)", price: 1080 },
      24: { label: "24-Pack (24 × 330ml)", price: 1980 },
    },
  },
  {
    id: "kaffir",
    code: "EDITION 02 // FOREST BOTANICAL",
    category: "botanical",
    name: "Kaffir & Wild Mint",
    origin: "Coorg Mist Estates",
    shortDesc: "Double-lobed Kaffir lime leaves steeped with cooling wild mountain mint.",
    fizz: "5.6 VOL CO₂",
    notes: "Crushed Leaf · Spearmint · Green Tea",
    swatch: "#39e58c",
    image: "assets/botanical-fizz.jpg",
    packs: {
      6: { label: "6-Pack (6 × 330ml)", price: 580 },
      12: { label: "12-Pack (12 × 330ml)", price: 1080 },
      24: { label: "24-Pack (24 × 330ml)", price: 1980 },
    },
  },
  {
    id: "seasalt",
    code: "EDITION 03 // COASTAL MINERAL",
    category: "mineral",
    name: "Smoked Sea Salt & Lime",
    origin: "Kutch Salt Pans",
    shortDesc: "Coconut-husk cold-smoked sea salt balanced with sharp Kagzi lime.",
    fizz: "6.4 VOL CO₂",
    notes: "Saline Mist · Charred Peel · Wet Stone",
    swatch: "#a4e8e0",
    image: "assets/ritual-pour.jpg",
    packs: {
      6: { label: "6-Pack (6 × 330ml)", price: 580 },
      12: { label: "12-Pack (12 × 330ml)", price: 1080 },
      24: { label: "24-Pack (24 × 330ml)", price: 1980 },
    },
  },
  {
    id: "gondhoraj",
    code: "EDITION 04 // HERITAGE RESERVE",
    category: "heritage",
    name: "Gondhoraj & Yuzu",
    origin: "Bengal Heritage Citrus",
    shortDesc: "Aromatic Bengal Gondhoraj lime paired with rare cold-pressed yuzu.",
    fizz: "6.0 VOL CO₂",
    notes: "White Blossom · Mandarin Oil · Dry Citrus",
    swatch: "#e7ff6e",
    image: "assets/hero-limeco.jpg",
    packs: {
      6: { label: "6-Pack (6 × 330ml)", price: 640 },
      12: { label: "12-Pack (12 × 330ml)", price: 1180 },
      24: { label: "24-Pack (24 × 330ml)", price: 2160 },
    },
  },
  {
    id: "discovery",
    code: "CURATED MIX // ALL 4 EDITIONS",
    category: "citrus",
    name: "Discovery Tasting Case",
    origin: "All 4 Indian Citrus Terroirs",
    shortDesc: "Three chilled cans of each edition—built for tastings, bars, and first-timers.",
    fizz: "5.6–6.4 VOL CO₂",
    notes: "Kagzi · Kaffir · Sea Salt · Gondhoraj",
    swatch: "#d4ff52",
    image: "assets/hero-limeco.jpg",
    packs: {
      12: { label: "12-Pack Mix (3 × 4 Editions)", price: 1080 },
      24: { label: "24-Pack Mix (6 × 4 Editions)", price: 1980 },
    },
  },
];

const STORAGE_KEY = "limeco_cart_v1";
const FREE_SHIPPING_THRESHOLD = 1500;
const SHIPPING_FEE = 99;
const PROMO_CODES = { LIME10: 0.1, SPARK15: 0.15 };

let cart = loadCart();
let activePromo = null;

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function formatINR(amount) {
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

export function findProduct(productId) {
  return CATALOG.find((p) => p.id === productId);
}

export function addToCart(productId, packSize = 12, qty = 1, openDrawer = true) {
  const product = findProduct(productId);
  const pack = product?.packs?.[packSize];
  if (!product || !pack) return;

  const key = `${productId}:${packSize}`;
  const existing = cart.find((item) => item.key === key);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({
      key,
      productId,
      packSize: Number(packSize),
      qty,
    });
  }

  saveCart();
  syncCartUI();
  if (openDrawer) {
    openCartDrawer("cart");
  }
}

function updateItemQty(key, delta) {
  const idx = cart.findIndex((i) => i.key === key);
  if (idx === -1) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) {
    cart.splice(idx, 1);
  }
  saveCart();
  syncCartUI();
}

function calculateTotals() {
  let subtotal = 0;
  let totalCount = 0;

  for (const item of cart) {
    const product = findProduct(item.productId);
    const pack = product?.packs?.[item.packSize];
    if (!pack) continue;
    subtotal += pack.price * item.qty;
    totalCount += item.qty;
  }

  const discountRate = activePromo ? PROMO_CODES[activePromo] || 0 : 0;
  const discount = Math.round(subtotal * discountRate);
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shipping =
    discountedSubtotal === 0 || discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const total = discountedSubtotal + shipping;

  return { subtotal, discount, shipping, total, totalCount };
}

/* --------------------------------------------------------------------------
   Top-layer exit fallback for Firefox / Safari (animate-to-from-top-layer)
   -------------------------------------------------------------------------- */
let supportsDisplayTransition;
function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = "none";
  supportsDisplayTransition = getComputedStyle(probe).display === "block";
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay());
}

async function closeTopLayer(dialogEl) {
  if (!dialogEl.open) return;
  if (!supportsTopLayerExit()) {
    dialogEl.setAttribute("data-closing", "");
    const animations = dialogEl.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 400)),
      ]);
    }
    if (!dialogEl.hasAttribute("data-closing")) return;
    dialogEl.removeAttribute("data-closing");
  }
  dialogEl.close();
}

/* --------------------------------------------------------------------------
   Shared Cart & Checkout Drawer DOM
   -------------------------------------------------------------------------- */
let drawerEl = null;
let currentView = "cart"; // 'cart' | 'checkout' | 'receipt'
let lastOrder = null;

function ensureDrawerMounted() {
  if (drawerEl) return drawerEl;

  drawerEl = document.createElement("dialog");
  drawerEl.id = "cart-drawer";
  drawerEl.className = "cart-drawer";
  drawerEl.setAttribute("closedby", "any");
  drawerEl.setAttribute("aria-labelledby", "cart-drawer-title");

  drawerEl.innerHTML = `
    <div class="drawer-shell">
      <div class="drawer-header">
        <div>
          <span class="mono-tag" id="drawer-eyebrow">CHILLED DISPATCH // LIMECO.IN</span>
          <h1 id="cart-drawer-title">Your Crate</h1>
        </div>
        <button type="button" class="dialog-close" id="drawer-close-btn" aria-label="Close cart drawer">✕</button>
      </div>

      <div class="drawer-body" id="drawer-body"></div>
    </div>
  `;

  document.body.appendChild(drawerEl);

  drawerEl.querySelector("#drawer-close-btn").addEventListener("click", () => {
    closeTopLayer(drawerEl);
  });

  drawerEl.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeTopLayer(drawerEl);
  });

  if (!("closedBy" in HTMLDialogElement.prototype)) {
    let pressedOutside = false;
    const isOutside = (e) => {
      const r = drawerEl.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    drawerEl.addEventListener("pointerdown", (e) => {
      pressedOutside = isOutside(e);
    });
    drawerEl.addEventListener("pointerup", (e) => {
      if (pressedOutside && isOutside(e)) closeTopLayer(drawerEl);
    });
  }

  return drawerEl;
}

export function openCartDrawer(view = "cart") {
  ensureDrawerMounted();
  currentView = view;
  renderDrawerBody();
  if (!drawerEl.open) {
    drawerEl.showModal();
  }
}

function renderDrawerBody() {
  if (!drawerEl) return;
  const title = drawerEl.querySelector("#cart-drawer-title");
  const eyebrow = drawerEl.querySelector("#drawer-eyebrow");
  const body = drawerEl.querySelector("#drawer-body");
  const totals = calculateTotals();

  if (currentView === "receipt" && lastOrder) {
    eyebrow.textContent = "ORDER CONFIRMED // LIMECO.IN";
    title.textContent = `Order #${lastOrder.orderId}`;
    body.innerHTML = `
      <div class="receipt-card">
        <div class="receipt-status mono-tag">CHILLED DISPATCH SCHEDULED</div>
        <p class="receipt-lead">
          Thank you, <strong>${escapeHtml(lastOrder.name)}</strong>. Your chilled crate is queued for dispatch to
          <strong>${escapeHtml(lastOrder.city)}</strong> (${escapeHtml(lastOrder.pin)}).
        </p>
        <dl class="receipt-meta">
          <div><dt class="mono-tag">PAYMENT</dt><dd>${escapeHtml(lastOrder.payment)}</dd></div>
          <div><dt class="mono-tag">TOTAL PAID</dt><dd>${formatINR(lastOrder.total)}</dd></div>
          <div><dt class="mono-tag">CONFIRMATION</dt><dd>${escapeHtml(lastOrder.email)}</dd></div>
        </dl>
        <div class="receipt-items">
          ${lastOrder.items
            .map(
              (item) =>
                `<div class="receipt-line"><span>${item.qty} × ${escapeHtml(item.name)} (${item.packSize}-Pack)</span><span>${formatINR(item.lineTotal)}</span></div>`
            )
            .join("")}
        </div>
        <button type="button" class="btn-primary btn-full" id="receipt-done-btn">Continue Exploring</button>
      </div>
    `;
    body.querySelector("#receipt-done-btn").addEventListener("click", () => {
      closeTopLayer(drawerEl);
    });
    return;
  }

  if (currentView === "checkout") {
    eyebrow.textContent = "STEP 2 OF 2 // CHILLED CHECKOUT";
    title.textContent = "Shipping & Payment";
    body.innerHTML = `
      <form class="checkout-form" id="checkout-form">
        <div class="form-row">
          <div class="form-group">
            <label for="co-name" class="mono-tag">FULL NAME</label>
            <input id="co-name" name="name" type="text" autocomplete="name" placeholder="Aarav Mehta" required autofocus>
          </div>
          <div class="form-group">
            <label for="co-phone" class="mono-tag">PHONE</label>
            <input id="co-phone" name="phone" type="tel" autocomplete="tel" placeholder="+91 98200 12345" required>
          </div>
        </div>

        <div class="form-group">
          <label for="co-email" class="mono-tag">EMAIL FOR TRACKING</label>
          <input id="co-email" name="email" type="email" autocomplete="email" placeholder="you@domain.in" required>
        </div>

        <div class="form-group">
          <label for="co-address" class="mono-tag">STREET ADDRESS</label>
          <input id="co-address" name="address" type="text" autocomplete="street-address" placeholder="14th Road, Bandra West" required>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="co-city" class="mono-tag">CITY</label>
            <select id="co-city" name="city" autocomplete="address-level2">
              <option value="Mumbai">Mumbai</option>
              <option value="Bengaluru">Bengaluru</option>
              <option value="New Delhi">New Delhi</option>
              <option value="Goa">Goa</option>
              <option value="Hyderabad">Hyderabad</option>
              <option value="Pune">Pune</option>
            </select>
          </div>
          <div class="form-group">
            <label for="co-pin" class="mono-tag">PIN CODE</label>
            <input id="co-pin" name="pin" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="postal-code" placeholder="400050" required>
          </div>
        </div>

        <fieldset class="payment-fieldset">
          <legend class="mono-tag">PAYMENT METHOD</legend>
          <label class="pay-option">
            <input type="radio" name="payment" value="UPI (Instant)" checked>
            <span>UPI (GPay / PhonePe / BHIM)</span>
          </label>
          <label class="pay-option">
            <input type="radio" name="payment" value="Card">
            <span>Credit / Debit Card</span>
          </label>
          <label class="pay-option">
            <input type="radio" name="payment" value="Cash on Delivery">
            <span>Cash on Delivery</span>
          </label>
        </fieldset>

        <div class="drawer-summary">
          <div class="summary-row"><span>Subtotal</span><span>${formatINR(totals.subtotal)}</span></div>
          ${totals.discount > 0 ? `<div class="summary-row accent"><span>Promo (${activePromo})</span><span>-${formatINR(totals.discount)}</span></div>` : ""}
          <div class="summary-row"><span>Chilled Delivery</span><span>${totals.shipping === 0 ? "FREE" : formatINR(totals.shipping)}</span></div>
          <div class="summary-row total"><span>Total</span><span>${formatINR(totals.total)}</span></div>
        </div>

        <div class="checkout-actions">
          <button type="button" class="btn-ghost" id="back-to-cart-btn">← Back</button>
          <button type="submit" class="btn-primary">Place Order — ${formatINR(totals.total)}</button>
        </div>
      </form>
    `;

    body.querySelector("#back-to-cart-btn").addEventListener("click", () => {
      currentView = "cart";
      renderDrawerBody();
    });

    body.querySelector("#checkout-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const snapshot = cart.map((item) => {
        const p = findProduct(item.productId);
        const pack = p.packs[item.packSize];
        return {
          name: p.name,
          packSize: item.packSize,
          qty: item.qty,
          lineTotal: pack.price * item.qty,
        };
      });

      lastOrder = {
        orderId: `LIME-${Math.floor(1000 + Math.random() * 9000)}`,
        name: String(fd.get("name") || "").trim(),
        email: String(fd.get("email") || "").trim(),
        city: String(fd.get("city") || ""),
        pin: String(fd.get("pin") || "").trim(),
        payment: String(fd.get("payment") || "UPI"),
        total: totals.total,
        items: snapshot,
      };

      cart = [];
      activePromo = null;
      saveCart();
      currentView = "receipt";
      syncCartUI();
    });
    return;
  }

  // Default: Cart View
  eyebrow.textContent = "CHILLED DISPATCH // LIMECO.IN";
  title.textContent = `Your Crate (${totals.totalCount})`;

  if (cart.length === 0) {
    body.innerHTML = `
      <div class="cart-empty">
        <p>Your crate is currently empty.</p>
        <p class="muted">Start with our 4-edition Discovery Tasting Case or pick your favourite citrus expression.</p>
        <div class="empty-actions">
          <button type="button" class="btn-primary" id="quick-add-discovery">Add Discovery Case — ₹1,080</button>
          <a href="shop.html" class="btn-secondary">Browse Full Store</a>
        </div>
      </div>
    `;
    body.querySelector("#quick-add-discovery").addEventListener("click", () => {
      addToCart("discovery", 12, 1, true);
    });
    return;
  }

  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - (totals.subtotal - totals.discount));
  const progressPct = Math.min(100, Math.round(((totals.subtotal - totals.discount) / FREE_SHIPPING_THRESHOLD) * 100));

  body.innerHTML = `
    <div class="shipping-meter">
      <div class="mono-tag">
        ${remainingForFree === 0 ? "UNLOCKED: FREE CHILLED METRO DELIVERY" : `ADD ${formatINR(remainingForFree)} FOR FREE CHILLED DELIVERY`}
      </div>
      <div class="meter-track"><div class="meter-fill" style="width:${progressPct}%"></div></div>
    </div>

    <ul class="cart-items">
      ${cart
        .map((item) => {
          const p = findProduct(item.productId);
          const pack = p?.packs?.[item.packSize];
          if (!p || !pack) return "";
          return `
            <li class="cart-item">
              <span class="cart-swatch" style="background:${p.swatch}" aria-hidden="true"></span>
              <div class="cart-item-info">
                <strong>${escapeHtml(p.name)}</strong>
                <span class="cart-item-sub">${escapeHtml(pack.label)}</span>
                <span class="cart-item-price">${formatINR(pack.price * item.qty)}</span>
              </div>
              <div class="qty-stepper" aria-label="Quantity for ${escapeHtml(p.name)}">
                <button type="button" class="qty-btn" data-key="${item.key}" data-delta="-1" aria-label="Decrease quantity">−</button>
                <span>${item.qty}</span>
                <button type="button" class="qty-btn" data-key="${item.key}" data-delta="1" aria-label="Increase quantity">+</button>
              </div>
            </li>
          `;
        })
        .join("")}
    </ul>

    <form class="promo-row" id="promo-form">
      <input type="text" id="promo-input" placeholder="Promo code (try LIME10)" value="${activePromo || ""}" aria-label="Promo code">
      <button type="submit" class="btn-ghost">Apply</button>
    </form>

    <div class="drawer-summary">
      <div class="summary-row"><span>Subtotal</span><span>${formatINR(totals.subtotal)}</span></div>
      ${totals.discount > 0 ? `<div class="summary-row accent"><span>Promo (${activePromo})</span><span>-${formatINR(totals.discount)}</span></div>` : ""}
      <div class="summary-row"><span>Chilled Delivery</span><span>${totals.shipping === 0 ? "FREE" : formatINR(totals.shipping)}</span></div>
      <div class="summary-row total"><span>Total</span><span>${formatINR(totals.total)}</span></div>
    </div>

    <button type="button" class="btn-primary btn-full" id="proceed-checkout-btn">
      Proceed to Checkout — ${formatINR(totals.total)} →
    </button>
  `;

  body.querySelectorAll(".qty-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      updateItemQty(btn.dataset.key, Number(btn.dataset.delta));
    });
  });

  body.querySelector("#promo-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const code = body.querySelector("#promo-input").value.trim().toUpperCase();
    if (PROMO_CODES[code]) {
      activePromo = code;
      renderDrawerBody();
    } else {
      activePromo = null;
      renderDrawerBody();
    }
  });

  body.querySelector("#proceed-checkout-btn").addEventListener("click", () => {
    currentView = "checkout";
    renderDrawerBody();
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function syncCartUI() {
  const { totalCount } = calculateTotals();
  document.querySelectorAll(".cart-count").forEach((el) => {
    el.textContent = String(totalCount);
  });
  if (drawerEl?.open) {
    renderDrawerBody();
  }
}

export function initCartTriggers() {
  document.querySelectorAll("[data-open-cart]").forEach((btn) => {
    btn.addEventListener("click", () => openCartDrawer("cart"));
  });
  syncCartUI();
}
