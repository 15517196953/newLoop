// 首页：分类筛选、名称搜索、库存展示、购物车与模拟下单。
// 商品清单和库存读写都来自 catalog.js，本文件不再单独维护一份商品数组。

const cart = new Map();
let currentCategory = "全部";
// 当前搜索框内容；真正筛选时会去掉前后空格
let currentKeyword = "";
// 当前已保存库存。加购、购物车上限、下单扣减都读这一份。
let inventory = loadInventory();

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

// 分类和搜索始终一起生效：先按分类缩小范围，再按商品名称包含关系筛选
function visibleProducts() {
  const keyword = normalizedKeyword();
  return PRODUCTS.filter((item) => {
    const matchCategory =
      currentCategory === "全部" || item.category === currentCategory;
    // 只搜名称，不搜简介，例如「早餐」不会因为热豆浆简介而命中
    const matchName = keyword === "" || item.name.includes(keyword);
    return matchCategory && matchName;
  });
}

// 提示文字必须出现在页面上。isError 只改样式，文案本身也能说明结果。
function showNotice(message, isError) {
  notice.hidden = false;
  notice.textContent = message;
  notice.classList.toggle("is-error", Boolean(isError));
}

function hideNotice() {
  notice.hidden = true;
  notice.classList.remove("is-error");
}

function renderProducts() {
  const items = visibleProducts();
  // 一条都没有时显示空结果提示，购物车区域不受搜索影响
  productEmpty.hidden = items.length > 0;
  productGrid.innerHTML = items
    .map((item) => {
      const stock = getStock(inventory, item.id);
      const outOfStock = stock <= 0;
      // 缺货时按钮不可用，并改成「暂时缺货」，同时卡片上仍显示「库存：0」
      const actionButton = outOfStock
        ? `<button type="button" disabled>暂时缺货</button>`
        : `<button type="button" data-add="${item.id}">加入购物车</button>`;
      return `
        <article class="product">
          <h3>${item.name}</h3>
          <p class="product-meta">${item.category} · ${item.desc}</p>
          <p class="product-stock">库存：${stock}</p>
          <div class="product-foot">
            <span class="price">${formatPrice(item.price)}</span>
            ${actionButton}
          </div>
        </article>
      `;
    })
    .join("");
}

function cartItems() {
  return [...cart.entries()].map(([id, quantity]) => {
    const product = PRODUCTS.find((item) => item.id === id);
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

function addToCart(id) {
  const stock = getStock(inventory, id);
  const current = cart.get(id) || 0;
  // 库存为 0，或购物车数量已经等于库存时，不能再加。
  if (stock <= 0 || current >= stock) {
    showNotice("库存不足，不能再加了", true);
    return;
  }
  cart.set(id, current + 1);
  hideNotice();
  renderCart();
}

function changeQuantity(id, delta) {
  const current = cart.get(id) || 0;
  // 加号再加 1 会超过库存时，数量保持不变，并给出说明。
  if (delta > 0) {
    const stock = getStock(inventory, id);
    if (current + delta > stock) {
      showNotice("库存不足，不能再加了", true);
      return;
    }
  }
  const next = current + delta;
  if (next <= 0) cart.delete(id);
  else cart.set(id, next);
  hideNotice();
  renderCart();
}

// 一次清空全部商品，不走模拟下单，也不改库存、不展示下单成功文案
function clearCart() {
  if (cart.size === 0) return;
  cart.clear();
  hideNotice();
  renderCart();
}

document.getElementById("filters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  currentCategory = button.dataset.category;
  document.querySelectorAll(".chip").forEach((chip) => {
    chip.classList.toggle("is-active", chip === button);
  });
  // 换分类后仍保留搜索词，两个条件一起过滤；库存按最新已保存值重绘
  renderProducts();
});

// 边输入边筛选，不需要额外的搜索按钮；清空后会回到当前分类的全部商品
productSearch.addEventListener("input", () => {
  currentKeyword = productSearch.value;
  renderProducts();
});

productGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add]");
  if (!button) return;
  addToCart(Number(button.dataset.add));
});

cartList.addEventListener("click", (event) => {
  const minus = event.target.closest("[data-minus]");
  const plus = event.target.closest("[data-plus]");
  if (minus) changeQuantity(Number(minus.dataset.minus), -1);
  if (plus) changeQuantity(Number(plus.dataset.plus), 1);
});

clearCartBtn.addEventListener("click", clearCart);

document.getElementById("checkoutBtn").addEventListener("click", () => {
  if (cart.size === 0) {
    showNotice("购物车是空的，先加一件商品吧。", false);
    return;
  }

  // 下单前再读一次最新库存，防止库存页刚改小、首页仍拿着旧数字。
  inventory = loadInventory();
  const items = cartItems();
  const overflow = items.find((item) => item.quantity > getStock(inventory, item.id));
  if (overflow) {
    showNotice("有商品数量超过当前库存，请调整购物车后再下单。", true);
    renderProducts();
    return;
  }

  // 先算出扣减后的库存并写入本地；写失败则不下单、不清空购物车。
  const nextInventory = { ...inventory };
  items.forEach((item) => {
    const left = getStock(inventory, item.id) - item.quantity;
    nextInventory[item.id] = left < 0 ? 0 : left;
  });
  const saved = saveInventory(nextInventory);
  if (!saved.ok) {
    showNotice(saved.message, true);
    return;
  }

  inventory = nextInventory;
  showNotice("模拟下单成功。这只是演示，不会真的付款。", false);
  cart.clear();
  renderCart();
  // 下单成功后立刻重绘卡片上的「库存：N」
  renderProducts();
});

document.getElementById("cartToggle").addEventListener("click", () => {
  cartPanel.scrollIntoView({ behavior: "smooth", block: "start" });
});

renderProducts();
renderCart();
