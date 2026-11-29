const menuCategories = window.HANKOOK_MENU;
const menuPhotos = window.HANKOOK_PHOTOS;
const currentCategory = document.body.dataset.menuCategory;
const category = menuCategories[currentCategory];

if (!category) {
  throw new Error(`Unknown Hankook City menu category: ${currentCategory}`);
}
if (!menuPhotos) {
  throw new Error("Hankook City menu photos are not loaded.");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return entities[character];
  });
}

const categoryLinks = Object.entries(menuCategories)
  .map(([id, item]) => {
    const current = id === currentCategory;
    return `<a href="./${item.file}"${current ? ' aria-current="page"' : ""}>${escapeHtml(item.title)}</a>`;
  })
  .join("");

const dishCards = category.dishes
  .map((dish, index) => {
    const photo = menuPhotos[dish.id];
    const backgroundImages = [
      `url('../images/${escapeHtml(dish.id)}.jpg')`,
      photo ? `url('${escapeHtml(photo.url)}')` : null,
      `url('${escapeHtml(category.image)}')`,
    ]
      .filter(Boolean)
      .join(", ");

    return `
      <article class="dish-card" data-id="${escapeHtml(dish.id)}" data-name="${escapeHtml(dish.name)}" data-price="${dish.price}">
        <div class="dish-photo menu-dish-photo" role="img" aria-label="${escapeHtml(dish.name)}" style="background-image: ${backgroundImages}">
          <span class="dish-index">${String(index + 1).padStart(2, "0")}</span>
          <span class="dish-tag">Hankook favorite</span>
        </div>
        <div class="dish-info">
          <div><h3>${escapeHtml(dish.name)}</h3><p>${escapeHtml(dish.description)}</p></div>
          <span class="dish-price">$${dish.price}</span>
        </div>
        <button class="add-button" type="button" aria-label="Add ${escapeHtml(dish.name)} to your bag">Add to bag <span>＋</span></button>
      </article>`;
  })
  .join("");

document.title = `${category.title} | Hankook City — Authentic Korean Food`;
document.querySelector("#menu-page").innerHTML = `
  <div class="announcement">
    <span>Good food, good mood.</span>
    <span class="announcement-detail">Made with love, served with a little Seoul.</span>
    <a href="../index.html#menu">All menu categories <span aria-hidden="true">↗</span></a>
  </div>
  <header class="site-header">
    <a class="wordmark" href="../index.html" aria-label="Hankook City home">
      <span class="wordmark-korean" lang="ko">한국의 맛</span>
      <span class="wordmark-name">HANKOOK <i>CITY</i></span>
    </a>
    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="primary-nav">
      <span class="sr-only">Toggle navigation</span><span></span><span></span>
    </button>
    <nav class="primary-nav" id="primary-nav" aria-label="Main navigation">
      <a href="../index.html">Home</a>
      <a href="../index.html#menu">Menu</a>
      <a href="../index.html#story">Our story</a>
      <a href="../index.html#visit">Find us</a>
      <a href="../account.html">Account</a>
    </nav>
    <button class="bag-button" type="button" aria-label="Open your bag">
      Your bag <span class="bag-count" aria-live="polite">0</span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 12H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>
    </button>
  </header>
  <main>
    <section class="category-page section-wrap">
      <div class="category-page-heading">
        <a class="back-link" href="../index.html#menu"><span aria-hidden="true">←</span> All menu categories</a>
        <p class="eyebrow"><span class="eyebrow-line"></span> ${escapeHtml(category.eyebrow)}</p>
        <h1>${escapeHtml(category.title)} <em>at Hankook City</em></h1>
        <p class="category-description">${escapeHtml(category.description)}</p>
      </div>
      <nav class="category-tabs" aria-label="Browse menu categories">${categoryLinks}</nav>
      <div class="category-count"><span>${category.dishes.length}</span> good things to choose from</div>
      <div class="dish-grid menu-dish-grid">${dishCards}</div>
      <p class="menu-footnote">Please let us know about allergies or dietary preferences when ordering.</p>
    </section>
  </main>
  <footer class="site-footer">
    <a class="wordmark footer-wordmark" href="../index.html">
      <span class="wordmark-korean" lang="ko">한국의 맛</span><span class="wordmark-name">HANKOOK <i>CITY</i></span>
    </a>
    <p>Authentic Korean food, made with heart.</p>
    <span>© <span id="year"></span> Hankook City. Made for sharing.</span>
  </footer>
  <div class="drawer-backdrop" hidden></div>
  <aside class="bag-drawer" aria-label="Your bag" aria-hidden="true">
    <div class="drawer-heading">
      <div><p class="eyebrow">A little something</p><h2>Your bag <span class="drawer-count">(0)</span></h2></div>
      <button class="drawer-close" type="button" aria-label="Close your bag">×</button>
    </div>
    <div class="bag-items"></div>
    <div class="empty-bag"><span aria-hidden="true">✳</span><p>Your bag’s looking a little lonely.</p><a href="../index.html#menu">Find something delicious</a></div>
    <div class="drawer-footer" hidden>
      <div class="subtotal-row"><span>Subtotal</span><strong>$0</strong></div>
      <p class="checkout-note">Pickup and delivery details can be arranged with our team.</p>
      <button class="checkout-button" type="button">Place an order <span aria-hidden="true">↗</span></button>
    </div>
  </aside>
  <div class="toast" role="status" aria-live="polite"></div>
`;
