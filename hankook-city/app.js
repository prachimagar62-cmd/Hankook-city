const menuCards = [...document.querySelectorAll(".dish-card")];
const filterButtons = [...document.querySelectorAll(".filter-chip")];
const bagCount = document.querySelector(".bag-count");
const drawer = document.querySelector(".bag-drawer");
const backdrop = document.querySelector(".drawer-backdrop");
const bagItems = document.querySelector(".bag-items");
const emptyBag = document.querySelector(".empty-bag");
const drawerFooter = document.querySelector(".drawer-footer");
const toast = document.querySelector(".toast");

let bag = [];
try {
  const savedBag = JSON.parse(localStorage.getItem("hankook-city-bag") || "[]");
  if (Array.isArray(savedBag)) {
    bag = globalThis.normalizeHankookCart(savedBag).filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        Number.isFinite(item.price) &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0
    );
  }
} catch (error) {
  console.warn("Saved bag could not be read; starting with an empty bag.", error);
}

let toastTimer;

function saveBag() {
  localStorage.setItem("hankook-city-bag", JSON.stringify(bag));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

function renderBag() {
  const itemCount = bag.reduce((total, item) => total + item.quantity, 0);
  const subtotal = bag.reduce((total, item) => total + item.price * item.quantity, 0);
  bagCount.textContent = itemCount;
  document.querySelector(".drawer-count").textContent = `(${itemCount})`;
  document.querySelector(".subtotal-row strong").textContent = `$${subtotal.toFixed(2)}`;
  emptyBag.hidden = bag.length > 0;
  drawerFooter.hidden = bag.length === 0;
  bagItems.innerHTML = bag
    .map(
      (item) => `
        <article class="bag-item">
          <h3>${escapeHtml(item.name)}</h3>
          <span class="bag-item-price">$${(item.price * item.quantity).toFixed(2)}</span>
          <div class="quantity-control" aria-label="${escapeHtml(item.name)} quantity">
            <button type="button" data-action="decrease" data-id="${escapeHtml(item.id)}" aria-label="Remove one ${escapeHtml(item.name)}">−</button>
            <span>${item.quantity}</span>
            <button type="button" data-action="increase" data-id="${escapeHtml(item.id)}" aria-label="Add one ${escapeHtml(item.name)}">+</button>
          </div>
          <button class="remove-item" type="button" data-action="remove" data-id="${escapeHtml(item.id)}">Remove</button>
        </article>`
    )
    .join("");
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return entities[character];
  });
}

function openBag() {
  drawer.classList.add("is-open");
  drawer.setAttribute("aria-hidden", "false");
  backdrop.hidden = false;
  document.body.classList.add("drawer-open");
  document.querySelector(".drawer-close").focus();
}

function closeBag() {
  drawer.classList.remove("is-open");
  drawer.setAttribute("aria-hidden", "true");
  backdrop.hidden = true;
  document.body.classList.remove("drawer-open");
  document.querySelector(".bag-button").focus();
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const { filter } = button.dataset;
    filterButtons.forEach((chip) => {
      const active = chip === button;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    });
    menuCards.forEach((card) => {
      card.hidden = filter !== "all" && card.dataset.category !== filter;
    });
    document.querySelector("#visible-count").textContent = menuCards.filter((card) => !card.hidden).length;
  });
});

document.querySelectorAll(".add-button").forEach((button) => {
  button.addEventListener("click", () => {
    const card = button.closest(".dish-card");
    const existing = bag.find((item) => item.id === card.dataset.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      bag.push({
        id: card.dataset.id,
        name: card.dataset.name,
        price: Number(card.dataset.price),
        quantity: 1,
      });
    }
    saveBag();
    renderBag();
    showToast(`${card.dataset.name} added to your bag.`);
  });
});

bagItems.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const item = bag.find((entry) => entry.id === button.dataset.id);
  if (!item) return;

  if (button.dataset.action === "increase") item.quantity += 1;
  if (button.dataset.action === "decrease") item.quantity -= 1;
  if (button.dataset.action === "remove" || item.quantity <= 0) {
    bag = bag.filter((entry) => entry.id !== button.dataset.id);
  }
  saveBag();
  renderBag();
});

document.querySelector(".bag-button").addEventListener("click", openBag);
document.querySelector(".drawer-close").addEventListener("click", closeBag);
backdrop.addEventListener("click", closeBag);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && drawer.classList.contains("is-open")) closeBag();
});

document.querySelector(".checkout-button").addEventListener("click", () => {
  window.location.assign(new URL("../account.html?checkout=1", window.location.href).href);
});

document.querySelector(".menu-toggle").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const nav = document.querySelector(".primary-nav");
  const expanded = button.getAttribute("aria-expanded") === "true";
  button.setAttribute("aria-expanded", String(!expanded));
  nav.classList.toggle("is-open", !expanded);
});

document.querySelectorAll(".primary-nav a").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelector(".menu-toggle").setAttribute("aria-expanded", "false");
    document.querySelector(".primary-nav").classList.remove("is-open");
  });
});

document.querySelector("#year").textContent = new Date().getFullYear();
renderBag();
