// ============================================================
// Kirana Cart - Frontend Logic
// Cart data localStorage lo store avuతుంది (login లేకుండా simple ga పని చేయడానికి)
// ============================================================

let allProducts = [];
let cart = JSON.parse(localStorage.getItem('cart') || '{}'); // { productId: quantity }
let activeCategory = '';
let searchQuery = '';

// ---------- DOM refs ----------
const productGrid = document.getElementById('productGrid');
const cartDrawer = document.getElementById('cartDrawer');
const cartOverlay = document.getElementById('cartOverlay');
const cartItemsEl = document.getElementById('cartItems');
const cartTotalEl = document.getElementById('cartTotal');
const cartCountEl = document.getElementById('cartCount');
const checkoutBtn = document.getElementById('checkoutBtn');
const checkoutOverlay = document.getElementById('checkoutOverlay');
const confirmOverlay = document.getElementById('confirmOverlay');
const modalTotalEl = document.getElementById('modalTotal');
const checkoutForm = document.getElementById('checkoutForm');
const checkoutError = document.getElementById('checkoutError');
const placeOrderBtn = document.getElementById('placeOrderBtn');

// ---------- Helpers ----------
function formatPrice(value) {
  return '₹' + Number(value).toLocaleString('en-IN');
}

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(cart));
}

function getProductById(id) {
  return allProducts.find(p => p.id === id);
}

function cartTotal() {
  let total = 0;
  for (const [id, qty] of Object.entries(cart)) {
    const product = getProductById(Number(id));
    if (product) total += Number(product.price) * qty;
  }
  return total;
}

function cartItemCount() {
  return Object.values(cart).reduce((sum, qty) => sum + qty, 0);
}

// ---------- Fetch products from Django API ----------
async function fetchProducts() {
  try {
    const params = new URLSearchParams();
    if (activeCategory) params.set('category', activeCategory);
    if (searchQuery) params.set('search', searchQuery);

    const res = await fetch(`${API_BASE_URL}/products/?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch products');
    const data = await res.json();
    // DRF pagination vాడితే data.results వస్తుంది, లేకపోతే direct list
    allProducts = data.results || data;
    renderProducts();
    renderCart(); // prices update అవ్వడానికి
  } catch (err) {
    productGrid.innerHTML = `
      <p class="empty-state">
        ⚠️ Backend కి connect అవ్వలేకపోయాం.<br>
        Django server run అవుతుందో లేదో చూడండి: <code>python manage.py runserver</code>
      </p>`;
    console.error(err);
  }
}

// ---------- Render product grid ----------
function renderProducts() {
  if (allProducts.length === 0) {
    productGrid.innerHTML = `<p class="empty-state">No products found.</p>`;
    return;
  }

  productGrid.innerHTML = allProducts.map(p => `
    <div class="product-card">
      <img class="product-img" src="${p.image_url || 'https://via.placeholder.com/300?text=No+Image'}" alt="${p.name}">
      <div class="product-body">
        <span class="product-category">${p.category}</span>
        <h3 class="product-name">${p.name}</h3>
        <p class="product-desc">${p.description || ''}</p>
        <div class="product-footer">
          <span class="product-price">${formatPrice(p.price)}</span>
          ${p.in_stock
            ? `<button class="add-btn" data-id="${p.id}">Add</button>`
            : `<span class="stock-tag">Out of stock</span>`}
        </div>
      </div>
    </div>
  `).join('');

  document.querySelectorAll('.add-btn').forEach(btn => {
    btn.addEventListener('click', () => addToCart(Number(btn.dataset.id)));
  });
}

// ---------- Cart operations ----------
function addToCart(productId) {
  cart[productId] = (cart[productId] || 0) + 1;
  saveCart();
  renderCart();
  openCart();
}

function changeQty(productId, delta) {
  const newQty = (cart[productId] || 0) + delta;
  if (newQty <= 0) {
    delete cart[productId];
  } else {
    cart[productId] = newQty;
  }
  saveCart();
  renderCart();
}

function removeFromCart(productId) {
  delete cart[productId];
  saveCart();
  renderCart();
}

function renderCart() {
  const entries = Object.entries(cart);
  cartCountEl.textContent = cartItemCount();

  if (entries.length === 0) {
    cartItemsEl.innerHTML = `<p class="empty-msg">Cart is empty. Add something nice.</p>`;
    checkoutBtn.disabled = true;
  } else {
    cartItemsEl.innerHTML = entries.map(([id, qty]) => {
      const product = getProductById(Number(id));
      if (!product) return '';
      return `
        <div class="cart-item">
          <img src="${product.image_url || 'https://via.placeholder.com/60'}" alt="${product.name}">
          <div class="cart-item-info">
            <p class="cart-item-name">${product.name}</p>
            <p class="cart-item-price">${formatPrice(product.price)}</p>
            <div class="qty-controls">
              <button data-action="dec" data-id="${id}">−</button>
              <span>${qty}</span>
              <button data-action="inc" data-id="${id}">+</button>
            </div>
            <button class="remove-btn" data-action="remove" data-id="${id}">Remove</button>
          </div>
        </div>`;
    }).join('');
    checkoutBtn.disabled = false;

    cartItemsEl.querySelectorAll('[data-action]').forEach(btn => {
      const id = Number(btn.dataset.id);
      const action = btn.dataset.action;
      btn.addEventListener('click', () => {
        if (action === 'inc') changeQty(id, 1);
        else if (action === 'dec') changeQty(id, -1);
        else if (action === 'remove') removeFromCart(id);
      });
    });
  }

  const total = cartTotal();
  cartTotalEl.textContent = formatPrice(total);
  modalTotalEl.textContent = formatPrice(total);
}

// ---------- Drawer open/close ----------
function openCart() {
  cartDrawer.classList.add('open');
  cartOverlay.classList.add('open');
}
function closeCart() {
  cartDrawer.classList.remove('open');
  cartOverlay.classList.remove('open');
}

document.getElementById('cartToggleBtn').addEventListener('click', openCart);
document.getElementById('closeCartBtn').addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);

// ---------- Checkout modal ----------
document.getElementById('checkoutBtn').addEventListener('click', () => {
  checkoutOverlay.classList.add('open');
});
document.getElementById('closeCheckoutBtn').addEventListener('click', () => {
  checkoutOverlay.classList.remove('open');
});
checkoutOverlay.addEventListener('click', (e) => {
  if (e.target === checkoutOverlay) checkoutOverlay.classList.remove('open');
});

checkoutForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  checkoutError.textContent = '';
  placeOrderBtn.disabled = true;
  placeOrderBtn.textContent = 'Placing order…';

  const formData = new FormData(checkoutForm);
  const payload = {
    customer_name: formData.get('customer_name'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    address: formData.get('address'),
    items: Object.entries(cart).map(([id, qty]) => ({
      product_id: Number(id),
      quantity: qty,
    })),
  };

  try {
    const res = await fetch(`${API_BASE_URL}/checkout/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'Order place కాలేదు, మళ్ళీ try చేయండి.');
    }

    // Success
    cart = {};
    saveCart();
    renderCart();
    checkoutForm.reset();
    checkoutOverlay.classList.remove('open');
    closeCart();

    document.getElementById('confirmText').textContent =
      `Order #${data.id} confirmed for ${formatPrice(data.total_amount)}. Details sent to ${data.email}.`;
    confirmOverlay.classList.add('open');

    fetchProducts(); // stock numbers refresh
  } catch (err) {
    checkoutError.textContent = err.message;
  } finally {
    placeOrderBtn.disabled = false;
    placeOrderBtn.textContent = 'Place order';
  }
});

document.getElementById('confirmCloseBtn').addEventListener('click', () => {
  confirmOverlay.classList.remove('open');
});

// ---------- Search & category filters ----------
let searchDebounce;
document.getElementById('searchInput').addEventListener('input', (e) => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    searchQuery = e.target.value.trim();
    fetchProducts();
  }, 350);
});

document.querySelectorAll('.cat-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.cat-chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    activeCategory = chip.dataset.category;
    fetchProducts();
  });
});

// ---------- Init ----------
fetchProducts();
