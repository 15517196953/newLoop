// 首页和库存页共用的商品清单、库存读写与输入校验。
// 本文件不操作页面 DOM，避免两页各自维护一份商品名单。

// 现有 6 件商品，顺序与原先首页一致；本次只维护库存，不增删商品。
const PRODUCTS = [
  { id: 1, name: "冰柠檬茶", category: "饮料", price: 6.5, desc: "清爽解渴" },
  { id: 2, name: "热豆浆", category: "饮料", price: 4, desc: "早餐常备" },
  { id: 3, name: "海苔薯片", category: "零食", price: 7.8, desc: "咸香酥脆" },
  { id: 4, name: "红豆面包", category: "零食", price: 5.5, desc: "下午加餐" },
  { id: 5, name: "抽纸", category: "日用品", price: 9.9, desc: "家庭装" },
  { id: 6, name: "牙刷", category: "日用品", price: 12, desc: "软毛两支装" },
];

// 从未保存过、或某件商品数据损坏时，回退到这个默认库存。
const DEFAULT_STOCK = 10;
// 单件库存上限，避免超长数字把卡片布局撑破。
const MAX_STOCK = 9999;
// 本地存储键名。只存库存数字，不存购物车、不存搜索词。
const INVENTORY_STORAGE_KEY = "xiaoman-inventory";

// 生成一份「每件商品都是默认库存」的表，供读取失败或缺项时兜底。
function defaultInventory() {
  const inventory = {};
  PRODUCTS.forEach((product) => {
    inventory[product.id] = DEFAULT_STOCK;
  });
  return inventory;
}

// 库存必须是非负整数；字符串、小数、负数都视为无效。
function isNonNegativeInteger(value) {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

// 按商品 id 取库存。id 可能是数字或字符串，统一按已知商品查找。
function getStock(inventory, id) {
  const numericId = Number(id);
  if (inventory && isNonNegativeInteger(inventory[numericId])) {
    return inventory[numericId];
  }
  if (inventory && isNonNegativeInteger(inventory[String(numericId)])) {
    return inventory[String(numericId)];
  }
  return DEFAULT_STOCK;
}

// 读取已保存库存。没有数据、JSON 损坏、根节点不是对象时，全部回退为默认值。
// 某件商品缺失或值不合法时，只把该商品回退为默认值。未知 id 忽略。
// 首次打开不会自动写入本地，真正落盘发生在成功保存或成功下单之后。
function loadInventory() {
  const fallback = defaultInventory();
  try {
    const raw = localStorage.getItem(INVENTORY_STORAGE_KEY);
    if (raw == null || raw === "") {
      return fallback;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      console.warn("库存本地数据格式不正确，已回退为默认库存");
      return fallback;
    }
    const inventory = defaultInventory();
    PRODUCTS.forEach((product) => {
      const stored = parsed[String(product.id)] ?? parsed[product.id];
      if (isNonNegativeInteger(stored)) {
        inventory[product.id] = stored;
      }
    });
    return inventory;
  } catch (error) {
    // 浏览器禁用存储或解析失败时，页面仍能打开，只是回到默认库存。
    console.warn("读取库存失败，已回退为默认库存", error);
    return fallback;
  }
}

// 把全部已知商品的库存一次性写入本地。写失败时返回中文说明，调用方不能假装成功。
function saveInventory(inventory) {
  try {
    const payload = {};
    PRODUCTS.forEach((product) => {
      const value = getStock(inventory, product.id);
      payload[String(product.id)] = isNonNegativeInteger(value) ? value : DEFAULT_STOCK;
    });
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(payload));
    return { ok: true };
  } catch (error) {
    console.error("保存库存失败", error);
    return { ok: false, message: "库存没能保存到本地" };
  }
}

// 校验库存输入。先看原始字符串，再判断是否为 0 或正整数。
// 合法：去掉首尾空格后的 0、1、2…，且不超过上限。0 表示缺货，是合法值。
function parseStockInput(raw) {
  const trimmed = String(raw ?? "").trim();
  if (trimmed === "") {
    return { ok: false, message: "请输入库存数量" };
  }
  // 负数（含 -1、-1.5）单独提示，方便店员改回非负整数。
  if (/^-\d+(\.\d+)?$/.test(trimmed)) {
    return { ok: false, message: "库存不能是负数" };
  }
  // 带小数点的写法视为非整数，包括 1.5、1.、.5。
  if (/^\d+\.\d+$/.test(trimmed) || /^\d+\.$/.test(trimmed) || /^\.\d+$/.test(trimmed)) {
    return { ok: false, message: "库存必须是整数" };
  }
  // 文字、符号、中间空格、正号、科学计数法都不接受。
  if (!/^\d+$/.test(trimmed)) {
    return { ok: false, message: "库存必须是数字" };
  }
  // 01、00 这类写法不是「0 或正整数」的规范写法。
  if (!/^(0|[1-9]\d*)$/.test(trimmed)) {
    return { ok: false, message: "库存必须是 0 或正整数" };
  }
  const value = Number(trimmed);
  if (value > MAX_STOCK) {
    return { ok: false, message: "库存不能超过 9999" };
  }
  return { ok: true, value };
}
