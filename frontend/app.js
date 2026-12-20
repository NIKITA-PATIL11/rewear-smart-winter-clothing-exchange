const API = (window.API_BASE_URL || "").replace(/\/$/, "");
const LOCAL_KEY = "rewear-local-items";
const PROFILE_KEY = "rewear-profile";
let selectedFile = null;
let selectedItems = [];

const $ = (id) => document.getElementById(id);

function showPage(page) {
  document.querySelectorAll(".page").forEach((el) => el.classList.remove("active"));
  $(page).classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (page === "browse") loadItems();
}

function toast(message, error = false) {
  const el = $("toast");
  el.textContent = message;
  el.className = `toast show${error ? " error" : ""}`;
  setTimeout(() => el.className = "toast", 3000);
}

async function api(path, options = {}) {
  if (!API) throw new Error("OFFLINE");
  const response = await fetch(API + path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "Request failed");
    error.status = response.status;
    throw error;
  }
  return data;
}

function demoItems() {
  return [
    { id:"demo-1", title:"Navy winter jacket", category:"jacket", size:"L", city:"Pune", mode:"donate", status:"available", description:"Warm fleece lining", emoji:"🧥" },
    { id:"demo-2", title:"Woolen sweater", category:"sweater", size:"M", city:"Mumbai", mode:"exchange", status:"available", description:"Soft wool blend", wantedInReturn:"Blanket", emoji:"🧶" },
    { id:"demo-3", title:"Kids puffer jacket", category:"jacket", size:"Kids", city:"Delhi", mode:"donate", status:"available", description:"Good for ages 6-8", emoji:"🧥" },
    { id:"demo-4", title:"Warm wool shawl", category:"shawl", size:"Free", city:"Nashik", mode:"donate", status:"available", description:"Handloom, gently used", emoji:"🧣" },
    { id:"demo-5", title:"Family blanket", category:"blanket", size:"XL", city:"Ahmedabad", mode:"exchange", status:"available", description:"Double layer cotton", wantedInReturn:"Winter jacket", emoji:"🛏️" },
    { id:"demo-6", title:"Wool gloves", category:"gloves", size:"M", city:"Delhi", mode:"donate", status:"available", description:"Pack of two pairs", emoji:"🧤" }
  ];
}

function getLocalItems() {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]"); } catch { return []; }
}

async function loadItems() {
  $("loading").classList.remove("hidden");
  $("itemGrid").innerHTML = "";
  try {
    const params = new URLSearchParams();
    ["city","category","size","mode"].forEach((key) => {
      const value = $(`filter${key[0].toUpperCase() + key.slice(1)}`).value.trim();
      if (value) params.set(key, value);
    });
    if ($("availableOnly").checked) params.set("status", "available");
    let items;
    try {
      items = API ? (await api("/items?" + params.toString())).items : getLocalItems();
    } catch (error) {
      if (error.message === "OFFLINE") items = getLocalItems();
      else throw error;
    }
    if (!API && items.length === 0) items = demoItems();
    selectedItems = items;
    renderItems(items);
  } catch (error) {
    toast("Could not load items. Check API configuration.", true);
  } finally {
    $("loading").classList.add("hidden");
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;" }[char]));
}

function renderItems(items) {
  if (!items.length) {
    $("itemGrid").innerHTML = `<div class="empty"><h3>No items found</h3><p>Try another city or add the first item in this area.</p></div>`;
    return;
  }
  $("itemGrid").innerHTML = items.map((item) => {
    const image = item.imageUrl
      ? `<img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.title)}" onerror="this.replaceWith(document.createTextNode('${item.emoji || "🧥"}'))">`
      : `<span class="emoji-image">${escapeHtml(item.emoji || "🧥")}</span>`;
    return `<article class="item-card">
      <div class="item-card-image">${image}<div class="badges"><span class="badge mode">${item.mode === "exchange" ? "Exchange" : "Donate"}</span>${item.status === "claimed" ? '<span class="badge claimed">Claimed</span>' : ""}</div></div>
      <div class="item-card-body">
        <h3>${escapeHtml(item.title)}</h3>
        <div class="item-meta">${escapeHtml(item.size)} · ${escapeHtml(item.city)} · ${escapeHtml(item.category)}</div>
        ${item.status === "available" ? `<button class="btn btn-primary" onclick="openClaim('${escapeHtml(item.id)}')">Claim item</button>` : '<button class="btn" disabled>Already claimed</button>'}
      </div>
    </article>`;
  }).join("");
}

async function uploadPhoto(file) {
  if (!API) return "";
  const { uploadUrl, imageUrl } = await api("/upload-url", { method:"POST", body:JSON.stringify({ fileType:file.type }) });
  const response = await fetch(uploadUrl, { method:"PUT", headers:{ "Content-Type":file.type }, body:file });
  if (!response.ok) throw new Error("Photo upload failed");
  return imageUrl;
}

document.querySelectorAll("[data-page]").forEach((button) => button.addEventListener("click", () => showPage(button.dataset.page)));

$("photo").addEventListener("change", (event) => {
  selectedFile = event.target.files[0];
  if (!selectedFile) return;
  const preview = $("photoPreview");
  preview.src = URL.createObjectURL(selectedFile);
  preview.classList.add("visible");
  $("photoPrompt").style.display = "none";
});

$("mode").addEventListener("change", () => $("wantedField").hidden = $("mode").value !== "exchange");

$("itemForm").addEventListener("submit", async (event) => {
  event.preventEventDefault?.();
  event.preventDefault();
  const button = $("submitItem");
  button.disabled = true; button.textContent = "Posting...";
  try {
    const profile = {
      contactName: $("contactName").value.trim(),
      contact: $("contact").value.trim()
    };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    let imageUrl = "";
    if (selectedFile) imageUrl = await uploadPhoto(selectedFile);
    const item = {
      title: $("title").value.trim(),
      category: $("category").value,
      size: $("size").value,
      city: $("city").value.trim(),
      mode: $("mode").value,
      wantedInReturn: $("wantedInReturn").value.trim(),
      description: $("description").value.trim(),
      imageUrl,
      contactName: profile.contactName,
      contact: profile.contact
    };
    if (API) await api("/items", { method:"POST", body:JSON.stringify(item) });
    else {
      item.id = `local-${Date.now()}`; item.status = "available";
      const items = getLocalItems(); items.unshift(item); localStorage.setItem(LOCAL_KEY, JSON.stringify(items));
    }
    toast(API ? "Item posted successfully" : "Item saved to this browser");
    event.target.reset();
    selectedFile = null; $("photoPreview").classList.remove("visible"); $("photoPreview").removeAttribute("src"); $("photoPrompt").style.display = "";
    showPage("browse");
  } catch (error) {
    toast(error.message === "OFFLINE" ? "Could not save item" : error.message, true);
  } finally {
    button.disabled = false; button.textContent = "Post item";
  }
});

function openClaim(id) {
  $("claimItemId").value = id;
  $("claimFormView").hidden = false;
  $("claimSuccess").hidden = true;
  $("claimModal").classList.add("open");
  const item = selectedItems.find((entry) => entry.id === id);
  if (item) $("claimerName").value = "";
  const profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
  $("claimerName").value = profile.contactName || "";
  $("claimerContact").value = profile.contact || "";
}

$("closeModal").addEventListener("click", () => $("claimModal").classList.remove("open"));
$("claimModal").addEventListener("click", (event) => { if (event.target === $("claimModal")) $("claimModal").classList.remove("open"); });

$("claimForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("submitClaim"); button.disabled = true; button.textContent = "Claiming...";
  const id = $("claimItemId").value;
  const claimerName = $("claimerName").value.trim();
  const claimerContact = $("claimerContact").value.trim();
  try {
    let result;
    if (API) {
      result = await api(`/items/${encodeURIComponent(id)}/claim`, { method:"POST", body:JSON.stringify({ claimerName, claimerContact }) });
    } else {
      const items = getLocalItems();
      const item = items.find((entry) => entry.id === id) || demoItems().find((entry) => entry.id === id);
      if (!item || item.status === "claimed") throw new Error("This item is already claimed");
      if (items.some((entry) => entry.id === id)) {
        item.status = "claimed";
        localStorage.setItem(LOCAL_KEY, JSON.stringify(items));
      }
      result = { contactName:item.contactName || "Community donor", contact:item.contact || "Please contact through the demo listing" };
      // Demo listings remain clearly available in a new browser session.
    }
    $("claimFormView").hidden = true;
    $("claimSuccess").hidden = false;
    $("donorName").textContent = result.contactName || "Community donor";
    $("donorContact").textContent = result.contact || "";
    const contact = result.contact || "";
    $("donorContact").href = /^https?:/.test(contact) ? contact : /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact) ? `mailto:${contact}` : /^[+\d\s()-]{7,}$/.test(contact) ? `tel:${contact.replace(/\D/g,"")}` : "#";
    await loadItems();
  } catch (error) {
    toast(error.status === 409 ? "Someone just claimed this item" : error.message, true);
  } finally {
    button.disabled = false; button.textContent = "Claim item";
  }
});

["filterCity","filterCategory","filterSize","filterMode","availableOnly"].forEach((id) => $(id).addEventListener("change", loadItems));
$("filterCity").addEventListener("input", (() => { let timer; return () => { clearTimeout(timer); timer=setTimeout(loadItems,300); }; })());

const profile = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
if (profile.contactName) $("contactName").value = profile.contactName;
if (profile.contact) $("contact").value = profile.contact;
