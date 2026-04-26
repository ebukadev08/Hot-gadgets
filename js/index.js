const BASE = "https://openapi.programming-hero.com/api";
let allPhones = [];
let currentQuery = "";

const grid = document.getElementById("grid");
const emptyState = document.getElementById("emptyState");
const statusBar = document.getElementById("statusBar");
const statusText = document.getElementById("statusText");
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const showAllBtn = document.getElementById("showAllBtn");
const clearBtn = document.getElementById("clearBtn");
const toast = document.getElementById("toast");

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2500);
}
function showSkeletons(n = 8) {
  grid.innerHTML = "";
  emptyState.style.display = "none";
  for (let i = 0; i < n; i++) {
    grid.innerHTML += `<div class="skeleton"><div class="skel-thumb"></div><div class="skel-body"><div class="skel-line"></div><div class="skel-line short"></div></div></div>`;
  }
}

function renderCards(phones) {
  grid.innerHTML = "";
  emptyState.style.display = phones.length === 0 ? "block" : "none";
  phones.forEach((p, i) => {
    const card = document.createElement("div");
    card.className = "phone-card";
    card.style.animationDelay = `${i * 0.04}s`;
    card.dataset.id = p.phone_id || p.slug || "";
    card.dataset.brand = p.brand || "";

    card.innerHTML = `
      <div class="card-thumb">
        <span class="brand-badge">${p.brand || "Unknown"}</span>
        <img src="${p.image}" alt="${p.phone_name}" onerror="this.src='https://placehold.co/110x130/1a1a22/555?text=No+Image'"/>
      </div>
      <div class="card-body">
        <div class="card-name">${p.phone_name}</div>
        <div class="card-slug">${(p.slug || p.phone_id || "").replace(/-/g, " ")}</div>
        <div class="card-tap">Tap for details</div>
      </div>
      <div class="card-detail" id="detail-${p.phone_id || i}">
        <div class="detail-loading"><div class="spinner"></div>Loading details…</div>
      </div>`;

    card.addEventListener("click", () => toggleDetail(card, p));
    grid.appendChild(card);
  });
}
async function toggleDetail(card, p) {
  const isExpanded = card.classList.contains("expanded");
  document
    .querySelectorAll(".phone-card.expanded")
    .forEach((c) => c.classList.remove("expanded"));
  if (isExpanded) return;

  card.classList.add("expanded");
  card.scrollIntoView({ behavior: "smooth", block: "nearest" });

  const detailEl = card.querySelector(".card-detail");
  const id = p.phone_id || p.slug;
  if (!id) {
    detailEl.innerHTML =
      '<p style="color:var(--muted);font-size:0.82rem;padding:0.5rem 0;">No detail available.</p>';
    return;
  }

  // Already loaded?
  if (detailEl.dataset.loaded) return;

  try {
    const res = await fetch(`${BASE}/phone/${id}`);
    const json = await res.json();
    const d = json.data || {};
    const spec = d.mainFeatures || {};
    const others = d.others || {};

    detailEl.innerHTML = `
      <div class="detail-highlight">
        <div class="price">${spec.price || d.releaseDate ? `Released: ${d.releaseDate || "N/A"}` : "Details Below"}</div>
        <div class="rating">⭐ ${d.ratingsCount ? d.ratingsCount + " ratings" : "No ratings yet"}</div>
      </div>
      <div class="detail-grid">
        ${spec.storage ? `<div class="detail-row half"><div class="detail-label">Storage</div><div class="detail-val">${spec.storage}</div></div>` : ""}
        ${spec.displaySize ? `<div class="detail-row half"><div class="detail-label">Display</div><div class="detail-val">${spec.displaySize}</div></div>` : ""}
        ${spec.chipSet ? `<div class="detail-row"><div class="detail-label">Chipset</div><div class="detail-val">${spec.chipSet}</div></div>` : ""}
        ${spec.memory ? `<div class="detail-row half"><div class="detail-label">RAM</div><div class="detail-val">${spec.memory}</div></div>` : ""}
        ${spec.slugifiedName ? `<div class="detail-row half"><div class="detail-label">Model</div><div class="detail-val">${spec.slugifiedName}</div></div>` : ""}
        ${others.Bluetooth ? `<div class="detail-row half"><div class="detail-label">Bluetooth</div><div class="detail-val">${others.Bluetooth}</div></div>` : ""}
        ${others.GPS ? `<div class="detail-row half"><div class="detail-label">GPS</div><div class="detail-val">${others.GPS}</div></div>` : ""}
        ${others.NFC ? `<div class="detail-row half"><div class="detail-label">NFC</div><div class="detail-val">${others.NFC}</div></div>` : ""}
        ${others.USB ? `<div class="detail-row half"><div class="detail-label">USB</div><div class="detail-val">${others.USB}</div></div>` : ""}
        ${d.brand ? `<div class="detail-row"><div class="detail-label">Brand</div><div class="detail-val">${d.brand}</div></div>` : ""}
      </div>`;
    detailEl.dataset.loaded = "1";
  } catch (e) {
    detailEl.innerHTML =
      '<p style="color:var(--muted);font-size:0.82rem;padding:0.5rem 0;">Could not load details.</p>';
  }
}

async function searchPhones(query) {
  if (!query.trim()) {
    showToast("Enter a search term first!");
    return;
  }
  currentQuery = query.trim();
  showSkeletons();
  setStatus(`Searching for "${currentQuery}"…`);
  searchBtn.disabled = true;

  try {
    const res = await fetch(
      `${BASE}/phones?search=${encodeURIComponent(currentQuery)}`,
    );
    const json = await res.json();
    allPhones = json.data || [];
    renderCards(allPhones);
    setStatus(
      `${allPhones.length} result${allPhones.length !== 1 ? "s" : ""} for "${currentQuery}"`,
    );
    if (allPhones.length === 0) showToast("No phones found. Try another term.");
  } catch (e) {
    grid.innerHTML = "";
    setStatus("Error fetching data.");
    showToast("Network error. Please try again.");
  } finally {
    searchBtn.disabled = false;
  }
}
async function showAll() {
  currentQuery = "all";
  showSkeletons(8);
  setStatus("Loading all phones…");
  showAllBtn.disabled = true;

  const queries = ["samsung", "apple", "oppo", "xiaomi", "oneplus"];
  try {
    const results = await Promise.all(
      queries.map((q) =>
        fetch(`${BASE}/phones?search=${q}`).then((r) => r.json()),
      ),
    );
    const seen = new Set();
    allPhones = [];
    results.forEach((r) => {
      (r.data || []).forEach((p) => {
        const key = p.phone_id || p.phone_name;
        if (!seen.has(key)) {
          seen.add(key);
          allPhones.push(p);
        }
      });
    });
    renderCards(allPhones);
    setStatus(`Showing ${allPhones.length} phones across all brands`);
  } catch (e) {
    showToast("Could not load all phones.");
  } finally {
    showAllBtn.disabled = false;
  }
}

function setStatus(msg) {
  statusBar.style.display = "flex";
  statusText.textContent = msg;
}

function clearSearch() {
  grid.innerHTML = "";
  emptyState.style.display = "none";
  statusBar.style.display = "none";
  searchInput.value = "";
  currentQuery = "";
  searchInput.focus();
}

searchBtn.addEventListener("click", () => searchPhones(searchInput.value));
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") searchPhones(searchInput.value);
});
showAllBtn.addEventListener("click", showAll);
clearBtn.addEventListener("click", clearSearch);

// Default load — show oppo as demo
searchPhones("oppo");
