// 商品目录和库存读写。购买页、维护页都先加载本文件，保证两边看到同一份商品和库存。
const DEFAULT_STOCK = 10;
const MAX_STOCK = 9999;
const STOCK_STORAGE_KEY = "xiaoman-store-stock";

// 商品名称、分类、价格、简介以这里为准；本地存储只保存库存数字
const products = [
  { id: 1, name: "冰柠檬茶", category: "饮料", price: 6.5, desc: "清爽解渴" },
  { id: 2, name: "热豆浆", category: "饮料", price: 4, desc: "早餐常备" },
  { id: 3, name: "海苔薯片", category: "零食", price: 7.8, desc: "咸香酥脆" },
  { id: 4, name: "红豆面包", category: "零食", price: 5.5, desc: "下午加餐" },
  { id: 5, name: "抽纸", category: "日用品", price: 9.9, desc: "家庭装" },
  { id: 6, name: "牙刷", category: "日用品", price: 12, desc: "软毛两支装" },
];

function isValidStockNumber(value) {
  return Number.isInteger(value) && value >= 0 && value <= MAX_STOCK;
}

// 本地没有记录、读失败或某个商品数字不合法时，该商品回到初始库存 10
function defaultStockMap() {
  const stocks = {};
  products.forEach((item) => {
    stocks[item.id] = DEFAULT_STOCK;
  });
  return stocks;
}

function readSavedStocks() {
  const stocks = defaultStockMap();
  let raw = null;

  try {
    raw = localStorage.getItem(STOCK_STORAGE_KEY);
  } catch (error) {
    console.error("读取本地库存失败，改用初始库存。", error);
    return stocks;
  }

  if (!raw) return stocks;

  try {
    const data = JSON.parse(raw);
    if (!data || typeof data.stocks !== "object" || data.stocks === null) {
      return stocks;
    }

    products.forEach((item) => {
      const saved = data.stocks[String(item.id)];
      if (isValidStockNumber(saved)) {
        stocks[item.id] = saved;
      }
    });
  } catch (error) {
    console.error("本地库存数据损坏，改用初始库存。", error);
    return defaultStockMap();
  }

  return stocks;
}

// 把本地已保存库存写回商品对象，供页面渲染和加购判断
function syncProductStocks() {
  const stocks = readSavedStocks();
  products.forEach((item) => {
    item.stock = stocks[item.id];
  });
  return stocks;
}

function writeSavedStocks(stockById) {
  const stocks = {};
  products.forEach((item) => {
    stocks[String(item.id)] = stockById[item.id];
  });

  try {
    localStorage.setItem(
      STOCK_STORAGE_KEY,
      JSON.stringify({ saved: true, stocks }),
    );
    return { ok: true };
  } catch (error) {
    console.error("保存库存失败。", error);
    return { ok: false };
  }
}

function findProduct(id) {
  return products.find((item) => item.id === id);
}

// 维护页保存时校验单个输入框。去掉首尾空格后再判断空值、整数和范围。
function validateStockInput(rawValue, productName) {
  const text = String(rawValue ?? "").trim();

  if (text === "") {
    return { ok: false, error: `请填写${productName}的库存。` };
  }

  // 只接受可选负号加数字，1.5、abc、1e2、+3 都算不是整数
  if (!/^-?\d+$/.test(text)) {
    return { ok: false, error: `${productName}的库存必须是整数。` };
  }

  const value = Number(text);
  if (value < 0) {
    return { ok: false, error: `${productName}的库存不能小于 0。` };
  }
  if (value > MAX_STOCK) {
    return { ok: false, error: `${productName}的库存不能大于 9999。` };
  }

  return { ok: true, value };
}

syncProductStocks();
