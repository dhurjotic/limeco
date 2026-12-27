/* ==========================================================================
   limeco.in — Storefront Catalog Filtering, Sorting & Pack Selection
   ========================================================================== */

import { CATALOG, addToCart, formatINR, initCartTriggers } from "./cart.js?v=2";

const grid = document.getElementById("product-grid");
const filterButtons = document.querySelectorAll(".filter-pill");
const sortSelect = document.getElementById("shop-sort");

let activeFilter = "all";
let activeSort = "featured";
const selectedPacks = Object.fromEntries(
  CATALOG.map((p) => [p.id, Number(Object.keys(p.packs)[1] || Object.keys(p.packs)[0])])
);

function getVisibleProducts() {
  const filtered =
    activeFilter === "all" ? [...CATALOG] : CATALOG.filter((p) => p.category === activeFilter);

  if (activeSort === "price-asc") {
    filtered.sort(
      (a, b) => a.packs[selectedPacks[a.id]].price - b.packs[selectedPacks[b.id]].price
    );
  } else if (activeSort === "price-desc") {
    filtered.sort(
      (a, b) => b.packs[selectedPacks[b.id]].price - a.packs[selectedPacks[a.id]].price
    );
  }
  return filtered;
}

function renderCatalog() {
  const products = getVisibleProducts();
  grid.innerHTML = products
    .map((p) => {
      const packKeys = Object.keys(p.packs).map(Number);
      const currentPackSize = selectedPacks[p.id];
      const currentPack = p.packs[currentPackSize];
      const perCan = Math.round(currentPack.price / currentPackSize);

      return `
        <article class="product-card" data-product-id="${p.id}">
          <div class="product-media">
            <img src="${p.image}" alt="${p.name}" loading="lazy" width="800" height="600">
            <span class="product-badge mono-tag">${p.fizz}</span>
          </div>

          <div class="product-body">
            <div class="product-head">
              <span class="mono-tag">${p.code}</span>
              <span class="tab-swatch" style="--swatch:${p.swatch}" aria-hidden="true"></span>
            </div>

            <h2 class="product-title">${p.name}</h2>
            <p class="product-origin">${p.origin}</p>
            <p class="product-desc">${p.shortDesc}</p>
            <p class="product-notes mono-tag">${p.notes}</p>

            <div class="pack-selector" role="group" aria-label="Pack size for ${p.name}">
              ${packKeys
                .map(
                  (size) => `
                <button
                  type="button"
                  class="pack-pill ${size === currentPackSize ? "is-active" : ""}"
                  data-product="${p.id}"
                  data-size="${size}"
                >
                  ${size}-Pack
                </button>
              `
                )
                .join("")}
            </div>

            <div class="product-footer">
              <div class="product-pricing">
                <strong class="product-price">${formatINR(currentPack.price)}</strong>
                <span class="product-per-can mono-tag">₹${perCan} / CAN</span>
              </div>

              <button
                type="button"
                class="btn-primary add-to-cart-btn"
                data-product="${p.id}"
              >
                Add to Crate
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll(".pack-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedPacks[btn.dataset.product] = Number(btn.dataset.size);
      renderCatalog();
    });
  });

  grid.querySelectorAll(".add-to-cart-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.product;
      addToCart(id, selectedPacks[id], 1, true);
    });
  });
}

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    activeFilter = btn.dataset.filter;
    filterButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
    renderCatalog();
  });
});

sortSelect.addEventListener("change", () => {
  activeSort = sortSelect.value;
  renderCatalog();
});

initCartTriggers();
renderCatalog();
