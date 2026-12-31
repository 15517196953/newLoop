const inventoryList = document.getElementById("inventoryList");
const saveStockBtn = document.getElementById("saveStockBtn");
const inventoryNotice = document.getElementById("inventoryNotice");

function showInventoryNotice(message, isError) {
  inventoryNotice.hidden = false;
  inventoryNotice.textContent = message;
  inventoryNotice.classList.toggle("is-error", Boolean(isError));
}

function stockInputId(id) {
  return `stock-${id}`;
}

// 按商品目录顺序画出全部库存行，输入框预填当前已保存库存
function renderInventory() {
  syncProductStocks();
  inventoryList.innerHTML = products
    .map(
      (item) => `
        <div class="inventory-row">
          <div>
            <strong>${item.name}</strong>
            <p class="product-meta">${item.category}</p>
          </div>
          <p class="saved-stock" data-saved-stock="${item.id}">当前库存 ${item.stock}</p>
          <label class="stock-field" for="${stockInputId(item.id)}">
            <span>${item.name}的库存</span>
            <input
              id="${stockInputId(item.id)}"
              name="${stockInputId(item.id)}"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              value="${item.stock}"
            >
          </label>
        </div>
      `,
    )
    .join("");
}

function updateSavedStockLabels(stockById) {
  products.forEach((item) => {
    const label = inventoryList.querySelector(`[data-saved-stock="${item.id}"]`);
    const input = document.getElementById(stockInputId(item.id));
    if (label) label.textContent = `当前库存 ${stockById[item.id]}`;
    if (input) input.value = String(stockById[item.id]);
  });
}

function saveInventory() {
  const nextStocks = {};

  // 按目录顺序检查；遇到第一个不合法项就整次取消，已保存库存全部不动
  for (const item of products) {
    const input = document.getElementById(stockInputId(item.id));
    const result = validateStockInput(input ? input.value : "", item.name);
    if (!result.ok) {
      showInventoryNotice(result.error, true);
      if (input) input.focus();
      return;
    }
    nextStocks[item.id] = result.value;
  }

  const written = writeSavedStocks(nextStocks);
  if (!written.ok) {
    showInventoryNotice("库存没有保存成功，请允许浏览器使用本地存储后再试。", true);
    return;
  }

  syncProductStocks();
  updateSavedStockLabels(nextStocks);
  showInventoryNotice("库存已保存。", false);
}

saveStockBtn.addEventListener("click", saveInventory);

renderInventory();
