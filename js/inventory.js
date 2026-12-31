// 库存维护页：列出全部商品，校验输入，点「保存库存」且全部合法后才写入本地。
// 输入过程中的修改不会落盘；未保存就返回或刷新，仍显示上次已保存的值。

const inventoryList = document.getElementById("inventoryList");
const inventoryForm = document.getElementById("inventoryForm");
const saveNotice = document.getElementById("saveNotice");

// 当前已保存库存，用来显示「当前库存」和填写输入框初始值。
let savedInventory = loadInventory();

function showSaveNotice(message, isError) {
  saveNotice.hidden = false;
  saveNotice.textContent = message;
  saveNotice.classList.toggle("is-error", Boolean(isError));
}

function hideSaveNotice() {
  saveNotice.hidden = true;
  saveNotice.classList.remove("is-error");
}

// 清掉上一次各输入框旁边的错误说明。
function clearFieldErrors() {
  PRODUCTS.forEach((product) => {
    const error = document.getElementById(`stock-error-${product.id}`);
    const input = document.getElementById(`stock-${product.id}`);
    if (error) {
      error.hidden = true;
      error.textContent = "";
    }
    if (input) {
      input.removeAttribute("aria-invalid");
    }
  });
}

function showFieldError(productId, message) {
  const error = document.getElementById(`stock-error-${productId}`);
  const input = document.getElementById(`stock-${productId}`);
  if (error) {
    error.hidden = false;
    error.textContent = message;
  }
  if (input) {
    input.setAttribute("aria-invalid", "true");
  }
}

// 按商品清单渲染卡片。名称、分类只读，只能改库存数量。
function renderInventoryForm() {
  inventoryList.innerHTML = PRODUCTS.map((product) => {
    const stock = getStock(savedInventory, product.id);
    const inputId = `stock-${product.id}`;
    const errorId = `stock-error-${product.id}`;
    return `
      <article class="inventory-card">
        <h3>${product.name}</h3>
        <p class="product-meta">${product.category}</p>
        <p class="saved-stock">当前库存：${stock}</p>
        <label class="stock-label" for="${inputId}">${product.name}的库存</label>
        <input
          id="${inputId}"
          class="stock-input"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          value="${stock}"
          aria-describedby="${errorId}"
        >
        <p class="field-error" id="${errorId}" hidden></p>
      </article>
    `;
  }).join("");
}

inventoryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  hideSaveNotice();
  clearFieldErrors();

  const nextInventory = {};
  let firstInvalidInput = null;

  // 逐项校验。任一不合法则一件都不写，已保存库存保持原值。
  PRODUCTS.forEach((product) => {
    const input = document.getElementById(`stock-${product.id}`);
    const parsed = parseStockInput(input ? input.value : "");
    if (!parsed.ok) {
      showFieldError(product.id, parsed.message);
      if (!firstInvalidInput && input) {
        firstInvalidInput = input;
      }
      return;
    }
    nextInventory[product.id] = parsed.value;
  });

  if (firstInvalidInput) {
    showSaveNotice("库存没有保存，请先改正标出的输入。", true);
    firstInvalidInput.focus();
    return;
  }

  const saved = saveInventory(nextInventory);
  if (!saved.ok) {
    showSaveNotice(saved.message, true);
    return;
  }

  savedInventory = loadInventory();
  // 保存成功后刷新「当前库存」展示，输入框继续显示刚保存的值。
  PRODUCTS.forEach((product) => {
    const card = document.getElementById(`stock-${product.id}`)?.closest(".inventory-card");
    const savedLine = card ? card.querySelector(".saved-stock") : null;
    if (savedLine) {
      savedLine.textContent = `当前库存：${getStock(savedInventory, product.id)}`;
    }
  });
  showSaveNotice("库存已保存", false);
});

renderInventoryForm();
