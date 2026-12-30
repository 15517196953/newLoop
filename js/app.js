// 模拟商品数据。LoopForge 试用时可以直接改这里。
const products = [
  { id: 1, name: "冰柠檬茶", category: "饮料", price: 6.5, desc: "清爽解渴" },
  { id: 2, name: "热豆浆", category: "饮料", price: 4, desc: "早餐常备" },
  { id: 3, name: "海苔薯片", category: "零食", price: 7.8, desc: "咸香酥脆" },
  { id: 4, name: "红豆面包", category: "零食", price: 5.5, desc: "下午加餐" },
  { id: 5, name: "抽纸", category: "日用品", price: 9.9, desc: "家庭装" },
  { id: 6, name: "牙刷", category: "日用品", price: 12, desc: "软毛两支装" },
];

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

function renderProducts() {
  const items = visibleProducts();
  // 一条都没有时显示空结果提示，购物车区域不受搜索影响
  productEmpty.hidden = items.length > 0;
  productGrid.innerHTML = items
    .map(
      (item) => `
        <article class="product">
          <h3>${item.name}</h3>
          <p class="product-meta">${item.category} · ${item.desc}</p>
          <div class="product-foot">
            <span class="price">${formatPrice(item.price)}</span>
            <button type="button" data-add="${item.id}">加入购物车</button>
          </div>
        </article>
      `,
    )
    .join("");
}

function cartItems() {
  return [...cart.entries()].map(([id, quantity]) => {
    const product = products.find((item) => item.id === id);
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
  cart.set(id, (cart.get(id) || 0) + 1);
  notice.hidden = true;
  renderCart();
}

function changeQuantity(id, delta) {
  const next = (cart.get(id) || 0) + delta;
  if (next <= 0) cart.delete(id);
  else cart.set(id, next);
  renderCart();
}

// 一次清空全部商品，不走模拟下单，也不展示下单成功文案
function clearCart() {
  if (cart.size === 0) return;
  cart.clear();
  notice.hidden = true;
  renderCart();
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
    notice.hidden = false;
    notice.textContent = "购物车是空的，先加一件商品吧。";
    return;
  }
  notice.hidden = false;
  notice.textContent = "模拟下单成功。这只是演示，不会真的付款。";
  cart.clear();
  renderCart();
});

document.getElementById("cartToggle").addEventListener("click", () => {
  cartPanel.scrollIntoView({ behavior: "smooth", block: "start" });
});

renderProducts();
renderCart();
