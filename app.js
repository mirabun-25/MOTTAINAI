const STORAGE_KEY = "mottainai-foods-v1";

const categoryEmoji = {
  野菜: "🥕",
  "肉・魚": "🐟",
  乳製品: "🥛",
  果物: "🍎",
  その他: "🥚",
};

const addDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const defaultFoods = [
  { id: "egg", name: "卵", category: "乳製品", quantity: "6個", expiry: addDays(1), emoji: "🥚" },
  { id: "lettuce", name: "レタス", category: "野菜", quantity: "1/2個", expiry: addDays(2), emoji: "🥬" },
  { id: "tomato", name: "トマト", category: "野菜", quantity: "3個", expiry: addDays(4), emoji: "🍅" },
  { id: "milk", name: "牛乳", category: "乳製品", quantity: "900ml", expiry: addDays(5), emoji: "🥛" },
  { id: "salmon", name: "鮭", category: "肉・魚", quantity: "2切れ", expiry: addDays(3), emoji: "🐟" },
  { id: "apple", name: "りんご", category: "果物", quantity: "2個", expiry: addDays(8), emoji: "🍎" },
];

const recipes = [
  { id: "omlet", title: "野菜たっぷりオムレツ", emoji: "🍳", ingredients: ["卵", "レタス", "トマト"], steps: ["卵を溶きほぐす", "野菜を細かく切る", "フライパンで卵と野菜を焼く"], time: "10分" },
  { id: "salad", title: "鮭と彩りサラダ", emoji: "🥗", ingredients: ["鮭", "レタス", "トマト"], steps: ["鮭を焼く", "野菜を切る", "盛り付けてドレッシングをかける"], time: "15分" },
  { id: "stew", title: "ミルク野菜シチュー", emoji: "🍲", ingredients: ["牛乳", "レタス", "トマト"], steps: ["野菜を一口大に切る", "鍋でやわらかく煮る", "牛乳を加えて10分煮込む"], time: "25分" },
  { id: "fried", title: "鮭のバターソテー", emoji: "🐟", ingredients: ["鮭", "レタス"], steps: ["鮭に塩こしょうをする", "バターで両面を焼く", "レタスを添える"], time: "12分" },
  { id: "toast", title: "フルーツヨーグルト", emoji: "🥣", ingredients: ["りんご", "牛乳"], steps: ["りんごを薄切りにする", "ヨーグルトと牛乳を器に入れる", "りんごをのせる"], time: "5分" },
  { id: "sandwich", title: "野菜サンド", emoji: "🥪", ingredients: ["卵", "レタス", "トマト"], steps: ["卵をゆでる", "パンにマヨネーズと具材を挟む", "半分に切る"], time: "8分" },
];

let foods = loadFoods();
let activeCategory = "all";

function loadFoods() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : defaultFoods;
  } catch {
    return defaultFoods;
  }
}

function saveFoods() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(foods));
}

function daysUntil(expiry) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${expiry}T00:00:00`);
  return Math.ceil((target - today) / 86400000);
}

function expiryLabel(expiry) {
  const days = daysUntil(expiry);
  if (days < 0) return "期限切れ";
  if (days === 0) return "今日まで";
  if (days === 1) return "明日まで";
  return `あと${days}日`;
}

function expiryClass(expiry) {
  const days = daysUntil(expiry);
  if (days < 0) return "overdue";
  if (days <= 3) return "";
  return "safe";
}

function foodEmoji(food) {
  return food.emoji || categoryEmoji[food.category] || "🥕";
}

function renderExpiring() {
  const sorted = [...foods].sort((a, b) => a.expiry.localeCompare(b.expiry)).slice(0, 4);
  document.getElementById("expiringRow").innerHTML = sorted.length
    ? sorted.map((food) => `
      <article class="food-card">
        <div class="food-emoji">${foodEmoji(food)}</div>
        <div class="food-info">
          <h3>${escapeHtml(food.name)}</h3>
          <p>${escapeHtml(food.quantity || "数量未設定")}</p>
          <span class="expiry ${expiryClass(food.expiry)}">${expiryLabel(food.expiry)}</span>
        </div>
      </article>`).join("")
    : `<div class="empty-state">登録された食材はありません</div>`;
}

function renderInventory() {
  const search = document.getElementById("searchInput").value.trim().toLowerCase();
  const filtered = foods.filter((food) => {
    const categoryMatch = activeCategory === "all" || food.category === activeCategory;
    const searchMatch = !search || food.name.toLowerCase().includes(search);
    return categoryMatch && searchMatch;
  });
  document.getElementById("inventoryGrid").innerHTML = filtered.length
    ? filtered.map((food) => `
      <article class="food-card">
        <button class="delete-food" type="button" data-delete="${escapeHtml(food.id)}" aria-label="${escapeHtml(food.name)}を削除">×</button>
        <div class="food-emoji">${foodEmoji(food)}</div>
        <div class="food-info">
          <h3>${escapeHtml(food.name)}</h3>
          <p>${escapeHtml(food.category)}・${escapeHtml(food.quantity || "数量未設定")}</p>
          <span class="expiry ${expiryClass(food.expiry)}">${expiryLabel(food.expiry)}</span>
        </div>
      </article>`).join("")
    : `<div class="empty-state">該当する食材がありません</div>`;
}

function matchedRecipes() {
  const names = foods.map((food) => food.name);
  return recipes.map((recipe) => ({
    ...recipe,
    matches: recipe.ingredients.filter((ingredient) => names.includes(ingredient)).length,
  })).sort((a, b) => b.matches - a.matches);
}

function renderRecipes() {
  const matched = matchedRecipes();
  document.getElementById("matchCount").textContent = matched.length;
  const markup = matched.map((recipe) => `
    <button class="recipe-card" type="button" data-recipe="${recipe.id}">
      <div class="recipe-card-image">${recipe.emoji}</div>
      <div class="recipe-card-body">
        <h3>${recipe.title}</h3>
        <p>${recipe.time} ・ ${recipe.ingredients.join("・")}</p>
        <span class="match-badge">在庫に合う食材 ${recipe.matches}品</span>
      </div>
    </button>`).join("");
  document.getElementById("recipeGrid").innerHTML = markup;
}

function renderRecipeRow() {
  const matched = matchedRecipes();
  document.getElementById("recipeRow").innerHTML = matched.slice(0, 4).map((recipe) => `
    <button class="recipe-card" type="button" data-recipe="${recipe.id}">
      <div class="recipe-card-image">${recipe.emoji}</div>
      <div class="recipe-card-body">
        <h3>${recipe.title}</h3>
        <p>${recipe.time} ・ ${recipe.ingredients.join("・")}</p>
        <span class="match-badge">在庫に合う食材 ${recipe.matches}品</span>
      </div>
    </button>`).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  })[char]);
}

function switchView(viewName) {
  document.querySelectorAll(".view").forEach((view) => view.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === viewName));
  const view = document.getElementById(`${viewName}View`);
  if (view) view.classList.add("active");
  document.querySelector(".sidebar").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openCamera() {
  document.getElementById("cameraDialog").showModal();
  document.getElementById("expiryDate").value = addDays(7);
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function updateStats() {
  const used = Math.min(foods.length + 7, 16);
  const achievement = Math.min(100, Math.round((used / 16) * 100));
  document.getElementById("usedCount").textContent = `${used}品目`;
  document.getElementById("achievementValue").textContent = `${achievement}%`;
  document.getElementById("progressRing").style.setProperty("--progress", `${achievement}%`);
}

document.querySelectorAll(".nav-item").forEach((item) => item.addEventListener("click", () => switchView(item.dataset.view)));
document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => switchView(button.dataset.go)));
["openCameraButton", "openCameraButton2"].forEach((id) => document.getElementById(id).addEventListener("click", openCamera));

document.getElementById("menuButton").addEventListener("click", () => document.querySelector(".sidebar").classList.toggle("open"));
document.getElementById("searchInput").addEventListener("input", renderInventory);
document.getElementById("categoryFilters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  document.querySelectorAll(".filter-pill").forEach((pill) => pill.classList.toggle("active", pill === button));
  renderInventory();
});

document.getElementById("inventoryGrid").addEventListener("click", (event) => {
  const button = event.target.closest("[data-delete]");
  if (!button) return;
  foods = foods.filter((food) => String(food.id) !== button.dataset.delete);
  saveFoods();
  renderAll();
  showToast("食材を削除しました");
});

document.getElementById("photoInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    document.getElementById("previewImage").src = reader.result;
    document.getElementById("photoPreview").hidden = false;
    document.getElementById("uploadArea").hidden = true;
  };
  reader.readAsDataURL(file);
});

document.getElementById("removePhoto").addEventListener("click", () => {
  document.getElementById("photoInput").value = "";
  document.getElementById("photoPreview").hidden = true;
  document.getElementById("uploadArea").hidden = false;
});

document.getElementById("saveFoodButton").addEventListener("click", () => {
  const name = document.getElementById("foodName").value.trim();
  const expiry = document.getElementById("expiryDate").value;
  if (!name || !expiry) {
    showToast("食材名と期限を入力してください");
    return;
  }
  const category = document.getElementById("foodCategory").value;
  foods.push({
    id: `food-${Date.now()}`,
    name,
    category,
    quantity: document.getElementById("foodQuantity").value.trim() || "数量未設定",
    expiry,
  });
  saveFoods();
  document.getElementById("cameraDialog").close();
  document.getElementById("cameraForm").reset();
  document.getElementById("photoPreview").hidden = true;
  document.getElementById("uploadArea").hidden = false;
  document.getElementById("expiryDate").value = addDays(7);
  renderAll();
  showToast(`${name}を冷蔵庫に登録しました`);
});

document.addEventListener("click", (event) => {
  const recipeButton = event.target.closest("[data-recipe]");
  if (!recipeButton) return;
  const recipe = recipes.find((item) => item.id === recipeButton.dataset.recipe);
  if (!recipe) return;
  document.getElementById("recipeDetail").innerHTML = `
    <button class="icon-button recipe-detail-close" type="button" data-close-recipe aria-label="閉じる">×</button>
    <div class="recipe-detail-header">
      <div class="recipe-detail-icon">${recipe.emoji}</div>
      <div><p class="eyebrow">${recipe.time}</p><h2>${recipe.title}</h2></div>
    </div>
    <h3>材料</h3>
    <p>${recipe.ingredients.join("・")}</p>
    <h3>作り方</h3>
    <ol>${recipe.steps.map((step) => `<li>${step}</li>`).join("")}</ol>`;
  document.getElementById("recipeDialog").showModal();
});

document.getElementById("recipeDialog").addEventListener("click", (event) => {
  if (event.target.closest("[data-close-recipe]")) event.currentTarget.close();
});

document.getElementById("notificationButton").addEventListener("click", () => {
  const soon = foods.filter((food) => daysUntil(food.expiry) >= 0 && daysUntil(food.expiry) <= 3);
  showToast(soon.length ? `期限が近い食材は${soon.length}品目です。今日のレシピを確認しましょう。` : "期限が近い食材はありません");
});

function renderAll() {
  renderExpiring();
  renderInventory();
  renderRecipes();
  renderRecipeRow();
  updateStats();
}

const today = new Date();
document.getElementById("todayLabel").textContent = today.toLocaleDateString("ja-JP", { month: "long", day: "numeric", weekday: "short" });
renderAll();
