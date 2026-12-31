const cart = new Map();
let currentCategory = "全部";
// 当前搜索框内容；真正筛选时会去掉前后空格
let currentKeyword = "";

const productGrid = document.getElementById("productGrid");
const productEmpty = document.getElementById("productEmpty");
const productSearch = document.getElementById("productSearch");
const cartList = document.getElementById("cartList");
const cartEmpty = document.getElementById("cartEmpty");
const cartCount = document.getElementById("cartCount");
const cartTotal = document.getElementById("cartTotal");
const notice = document.getElementById("notice");
const cartPanel = document.getElementById("cartPanel");
const clearCartBtn = document.getElementById("clearCartBtn");

function formatPrice(value) {
  return `¥${value.toFixed(2)}`;
}

// 去掉前后空格。只剩空格时当作没有搜索词，避免误筛空列表
function normalizedKeyword() {
  return currentKeyword.trim();
}

function showNotice(message, isError) {
  notice.hidden = false;
  notice.textContent = message;
  notice.classList.toggle("is-error", Boolean(isError));
}

function hideNotice() {
  notice.hidden = true;
  notice.textContent = "";
  notice.classList.remove("is-error");
}

function stockShortageMessage(product, stock) {
  return `${product.name}库存只剩 ${stock} 件，不能再加了。`;
}

// 分类和搜索始终一起生效：先按分类缩小范围，再按商品名称包含关系筛选
function visibleProducts() {
  const keyword = normalizedKeyword();
  return products.filter((item) => {
    const matchCategory =
      currentCategory === "全部" || item.category === currentCategory;
    // 只搜名称，不搜简介，例如「早餐」不会因为热豆浆简介而命中
    const matchName = keyword === "" || item.name.includes(keyword);
    return matchCategory && matchName;
  });
}

function stockLabel(stock) {
  return stock > 0 ? `库存 ${stock}` : "缺货";
}

function renderProducts() {
  const items = visibleProducts();
  // 一条都没有时显示空结果提示，购物车区域不受搜索影响
  productEmpty.hidden = items.length > 0;
  productGrid.innerHTML = items
    .map((item) => {
      const soldOut = item.stock <= 0;
      return `
        <article class="product">
          <h3>${item.name}</h3>
          <p class="product-meta">${item.category} · ${item.desc}</p>
          <div class="product-foot">
            <div class="product-price-stock">
              <span class="price">${formatPrice(item.price)}</span>
              <span class="stock${soldOut ? " is-sold-out" : ""}">${stockLabel(item.stock)}</span>
            </div>
            <button type="button" data-add="${item.id}" ${soldOut ? "disabled" : ""}>加入购物车</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function cartItems() {
  return [...cart.entries()].map(([id, quantity]) => {
    const product = findProduct(id);
    return { ...product, quantity };
  });
}

function renderCart() {
  const items = cartItems();
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  cartCount.textContent = String(count);
  cartTotal.textContent = formatPrice(total);
  cartEmpty.hidden = items.length > 0;
  // 显隐只跟是否有商品走，加购、减到 0、清空、下单都会自动对上
  clearCartBtn.hidden = items.length === 0;
  cartList.innerHTML = items
    .map(
      (item) => `
        <li class="cart-item">
          <div>
            <strong>${item.name}</strong>
            <small>${formatPrice(item.price)}</small>
          </div>
          <div class="qty">
            <button type="button" data-minus="${item.id}">-</button>
            <span>${item.quantity}</span>
            <button type="button" data-plus="${item.id}">+</button>
          </div>
        </li>
      `,
    )
    .join("");
}

// 购物车已有数量加上本次要加的数量，不能超过当前库存
function canAddQuantity(product, extra) {
  const current = cart.get(product.id) || 0;
  return current + extra <= product.stock;
}

function addToCart(id) {
  const product = findProduct(id);
  if (!product) return;

  if (!canAddQuantity(product, 1)) {
    showNotice(stockShortageMessage(product, product.stock), true);
    return;
  }

  cart.set(id, (cart.get(id) || 0) + 1);
  hideNotice();
  renderCart();
}

function changeQuantity(id, delta) {
  const product = findProduct(id);
  if (!product) return;

  if (delta > 0 && !canAddQuantity(product, delta)) {
    showNotice(stockShortageMessage(product, product.stock), true);
    return;
  }

  const next = (cart.get(id) || 0) + delta;
  if (next <= 0) cart.delete(id);
  else cart.set(id, next);
  if (delta > 0) hideNotice();
  renderCart();
}

// 一次清空全部商品，不走模拟下单，也不展示下单成功文案
function clearCart() {
  if (cart.size === 0) return;
  cart.clear();
  hideNotice();
  renderCart();
}

function checkout() {
  if (cart.size === 0) {
    showNotice("购物车是空的，先加一件商品吧。", false);
    return;
  }

  // 下单前再读一次本地库存，避免页面停留期间库存已被改掉后超卖
  syncProductStocks();
  const items = cartItems();
  for (const item of items) {
    const product = findProduct(item.id);
    if (!product || item.quantity > product.stock) {
      const name = product ? product.name : item.name;
      showNotice(`${name}库存不足，不能下单。`, true);
      renderProducts();
      return;
    }
  }

  const nextStocks = {};
  products.forEach((item) => {
    nextStocks[item.id] = item.stock;
  });
  items.forEach((item) => {
    nextStocks[item.id] -= item.quantity;
  });

  const written = writeSavedStocks(nextStocks);
  if (!written.ok) {
    showNotice("下单没有完成，库存没有保存成功，请允许浏览器使用本地存储后再试。", true);
    return;
  }

  syncProductStocks();
  showNotice("模拟下单成功。这只是演示，不会真的付款。", false);
  cart.clear();
  renderCart();
  renderProducts();
}

document.getElementById("filters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  currentCategory = button.dataset.category;
  document.querySelectorAll(".chip").forEach((chip) => {
    chip.classList.toggle("is-active", chip === button);
  });
  // 换分类后仍保留搜索词，两个条件一起过滤
  renderProducts();
});

// 边输入边筛选，不需要额外的搜索按钮；清空后会回到当前分类的全部商品
productSearch.addEventListener("input", () => {
  currentKeyword = productSearch.value;
  renderProducts();
});

productGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add]");
  if (!button || button.disabled) return;
  addToCart(Number(button.dataset.add));
});

cartList.addEventListener("click", (event) => {
  const minus = event.target.closest("[data-minus]");
  const plus = event.target.closest("[data-plus]");
  if (minus) changeQuantity(Number(minus.dataset.minus), -1);
  if (plus) changeQuantity(Number(plus.dataset.plus), 1);
});

clearCartBtn.addEventListener("click", clearCart);

document.getElementById("checkoutBtn").addEventListener("click", checkout);

document.getElementById("cartToggle").addEventListener("click", () => {
  cartPanel.scrollIntoView({ behavior: "smooth", block: "start" });
});

syncProductStocks();
renderProducts();
renderCart();
