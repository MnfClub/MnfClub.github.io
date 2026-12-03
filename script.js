const SUPABASE_URL = "https://xzvdapnhnupnqeulibaq.supabase.co";
const SUPABASE_KEY = "sb_publishable_I0HO71_s3SMEXIHKd9duKg_QSiU_H6H";
const BUCKET_NAME = "designs-media";
const ADMIN_EMAIL = "ss4459206@gmail.com";

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const CATEGORIES = [
  "Studio apartment",
  "2 bedroom apartment",
  "Garage",
  "Yacht",
  "Farm",
  "Jet",
  "Wedding Chapel",
  "Czech Gloryhole Hut",
  "8 ball pool",
  "editor"
];

const BADGES = ["Founder", "Designer", "Exper", "None"];
const IMG_BANNERS = ["founder", "designer", "exper"];
const NEON_STYLES = ["none", "gold", "rainbow", "violet"];

// Mathematical Bold Italic (𝐄𝐱𝐩) for Design Titles
const BOLD_ITALIC_UPPER = "𝑨𝑩𝑪𝑫𝑬𝑭𝑮𝑯𝑰𝑱𝑲𝑳𝑴𝑵𝑶𝑷𝑸𝑹𝑺𝑻𝑼𝑽𝑾𝑿𝒀𝒁";
const BOLD_ITALIC_LOWER = "𝒂𝒃𝒄𝒅𝒆𝒇𝒈𝒉𝒊𝒋𝒌𝒍𝒎𝒏𝒐𝒑𝒒𝒓𝒔𝒕𝒖𝒗𝒘𝒙𝒚𝒛";
const SANS_BOLD_UPPER   = "𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭";
const SANS_BOLD_LOWER   = "𝖺𝖻𝖼𝖽𝖾𝖿𝗀𝗁𝗂𝗃𝗄𝗅𝗆𝗇𝗈𝗉𝗊𝗋𝗌𝗍𝗎𝗏𝗐𝗑𝗒𝗓";

function mapStylishText(text, upperMap, lowerMap) {
  if (!text) return "";
  const upperArr = Array.from(upperMap);
  const lowerArr = Array.from(lowerMap);
  return Array.from(text).map(ch => {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) return upperArr[code - 65] || ch;
    if (code >= 97 && code <= 122) return lowerArr[code - 97] || ch;
    return ch;
  }).join("");
}

function toStylishDesignTitle(text) {
  return mapStylishText(text, BOLD_ITALIC_UPPER, BOLD_ITALIC_LOWER);
}

function toSansBold(text) {
  return mapStylishText(text, SANS_BOLD_UPPER, SANS_BOLD_LOWER);
}

// 18+ Age Gate
function initAgeGate() {
  const accepted = sessionStorage.getItem("mnf_age_18_ok") === "true";
  const modal = document.getElementById("ageGateModal");
  if (!modal) return;
  if (!accepted) {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
  }
}

function confirmAgeGate(isAdult) {
  const modal = document.getElementById("ageGateModal");
  if (isAdult) {
    sessionStorage.setItem("mnf_age_18_ok", "true");
    if (modal) {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }
  } else {
    document.getElementById("ageGateQuestionView").classList.add("hidden");
    document.getElementById("ageGateBlockedView").classList.remove("hidden");
  }
}

function resetAgeGateQuestion() {
  document.getElementById("ageGateBlockedView").classList.add("hidden");
  document.getElementById("ageGateQuestionView").classList.remove("hidden");
}

// Discounts (1% to 100%)
function getDiscountsMap() {
  try {
    const raw = JSON.parse(localStorage.getItem("mnf_design_discounts") || "{}");
    const clean = {};
    Object.entries(raw).forEach(([id, pct]) => {
      const n = Number(pct);
      if (n >= 1 && n <= 100) clean[String(id)] = Math.round(n);
    });
    return clean;
  } catch {
    return {};
  }
}

function getDesignDiscountPercent(item) {
  if (!item) return 0;
  const localMap = getDiscountsMap();
  if (localMap[String(item.id)] !== undefined) {
    return Number(localMap[String(item.id)]) || 0;
  }
  const dbPct = Number(item.discount_percent ?? 0);
  return (dbPct >= 1 && dbPct <= 100) ? Math.round(dbPct) : 0;
}

async function applyDesignDiscount(designId, pct) {
  if (!isAdminUser()) return;
  const cleanPct = Math.min(100, Math.max(1, Math.round(Number(pct) || 0)));
  try {
    const map = getDiscountsMap();
    map[String(designId)] = cleanPct;
    localStorage.setItem("mnf_design_discounts", JSON.stringify(map));
  } catch {}

  const target = allDesigns.find(d => String(d.id) === String(designId));
  if (target) target.discount_percent = cleanPct;

  await sb.from("designs").update({ discount_percent: cleanPct }).eq("id", designId);
  renderShowcase();
  if (activePortfolioCreatorId) renderCreatorPortfolio();
  renderAdminDashboard();
  if (activeInspectedDesign && String(activeInspectedDesign.id) === String(designId)) {
    activeInspectedDesign.discount_percent = cleanPct;
    renderModalPriceBlock(activeInspectedDesign);
  }
}

async function clearDesignDiscount(designId) {
  if (!isAdminUser()) return;
  try {
    const map = getDiscountsMap();
    delete map[String(designId)];
    localStorage.setItem("mnf_design_discounts", JSON.stringify(map));
  } catch {}

  const target = allDesigns.find(d => String(d.id) === String(designId));
  if (target) target.discount_percent = 0;

  await sb.from("designs").update({ discount_percent: null }).eq("id", designId);
  renderShowcase();
  if (activePortfolioCreatorId) renderCreatorPortfolio();
  renderAdminDashboard();
  if (activeInspectedDesign && String(activeInspectedDesign.id) === String(designId)) {
    activeInspectedDesign.discount_percent = 0;
    renderModalPriceBlock(activeInspectedDesign);
  }
}

// ==================== MNF Coins Economy ====================
function getCoinsMap() {
  try { return JSON.parse(localStorage.getItem("mnf_coins_balances") || "{}"); } catch { return {}; }
}

function setCoinsLocal(profileId, amount) {
  if (!profileId) return;
  try {
    const map = getCoinsMap();
    map[String(profileId)] = Math.max(0, Number(amount) || 0);
    localStorage.setItem("mnf_coins_balances", JSON.stringify(map));
  } catch {}
}

function getMnfCoins(profile) {
  if (!profile) return 0;
  const localMap = getCoinsMap();
  const dbCoins = Number(profile.mnf_coins ?? 0);
  if (localMap[String(profile.id)] !== undefined) {
    return Math.max(0, Number(localMap[String(profile.id)]) || 0);
  }
  return Math.max(0, dbCoins);
}

// Persists a profile's MNF Coins balance to the DB, falling back to localStorage
// if the mnf_coins column doesn't exist yet on this database.
async function persistMnfCoins(profileId, nextBalance) {
  const safeBalance = Math.max(0, Math.round(Number(nextBalance) || 0));
  setCoinsLocal(profileId, safeBalance);
  const profile = profilesMap[profileId];
  if (profile) profile.mnf_coins = safeBalance;
  if (currentProfile && String(currentProfile.id) === String(profileId)) currentProfile.mnf_coins = safeBalance;

  const { error } = await sb.from("profiles").update({ mnf_coins: safeBalance }).eq("id", profileId);
  return !error;
}

async function adminGrantCoins(profileId, delta) {
  if (!isAdminUser()) return;
  const profile = profilesMap[profileId];
  if (!profile) return;
  const next = getMnfCoins(profile) + (Number(delta) || 0);
  await persistMnfCoins(profileId, next);
  renderAdminDashboard();
  renderNavControls();
}

async function adminSetExactCoins(profileId) {
  if (!isAdminUser()) return;
  const input = elById(`coinsAmount_${profileId}`);
  if (!input) return;
  const next = Math.max(0, Number(input.value) || 0);
  await persistMnfCoins(profileId, next);
  renderAdminDashboard();
  renderNavControls();
}

// ==================== Ban System ====================
function getBannedMap() {
  try { return JSON.parse(localStorage.getItem("mnf_banned_users") || "{}"); } catch { return {}; }
}

function setBannedLocal(profileId, banned) {
  if (!profileId) return;
  try {
    const map = getBannedMap();
    map[String(profileId)] = Boolean(banned);
    localStorage.setItem("mnf_banned_users", JSON.stringify(map));
  } catch {}
}

function isUserBanned(profile) {
  if (!profile) return false;
  const localMap = getBannedMap();
  if (localMap[String(profile.id)] !== undefined) return Boolean(localMap[String(profile.id)]);
  return Boolean(profile.banned);
}

async function adminToggleBan(profileId) {
  if (!isAdminUser()) return;
  const profile = profilesMap[profileId];
  if (!profile) return;
  const nextBanned = !isUserBanned(profile);
  setBannedLocal(profileId, nextBanned);
  profile.banned = nextBanned;

  const { error } = await sb.from("profiles").update({ banned: nextBanned }).eq("id", profileId);
  renderAdminDashboard();
}

async function adminDeleteUser(profileId) {
  if (!isAdminUser()) return;
  const profile = profilesMap[profileId];
  if (!profile) return;
  if (!confirm(`Delete ${profile.display_name || "this user"}'s account? They will be able to sign up again with a fresh profile.`)) return;

  const { error } = await sb.from("profiles").delete().eq("id", profileId);
  if (!error) {
    delete profilesMap[profileId];
    await fetchShowcaseData();
    renderAdminDashboard();
  } else {
    showToast(error.message || "Failed to delete user.", 3000);
  }
}

function showBannedNoticeModal() {
  const modal = elById("bannedNoticeModal");
  if (modal) { modal.classList.remove("hidden"); modal.classList.add("flex"); }
}

function closeBannedNoticeModal() {
  const modal = elById("bannedNoticeModal");
  if (modal) { modal.classList.add("hidden"); modal.classList.remove("flex"); }
}

function computeDiscountedPrice(originalPrice, pct) {
  const orig = Math.max(0, Number(originalPrice) || 0);
  const safePct = Math.min(100, Math.max(0, Number(pct) || 0));
  if (safePct <= 0) return orig;
  return Math.round(orig * (1 - safePct / 100));
}

function renderCardPriceBadgeHtml(item) {
  const orig = Math.max(0, Number(item.price) || 0);
  const pct = getDesignDiscountPercent(item);
  if (pct >= 1 && pct <= 100) {
    const finalPrice = computeDiscountedPrice(orig, pct);
    return `
      <div class="absolute bottom-2 right-2 z-10 px-2.5 py-1 rounded bg-black/85 border border-emerald-400/40 font-mono flex items-center gap-1.5">
        <span class="text-xs font-black text-white">${finalPrice.toLocaleString()}</span>
        <span class="text-[11px] text-on-surface-variant line-through">${orig.toLocaleString()}</span>
        <span class="text-xs font-black text-emerald-400">${pct}%</span>
      </div>
    `;
  }
  return `
    <div class="absolute bottom-2 right-2 z-10 px-2.5 py-1 rounded bg-black/80 border border-white/10 font-mono text-xs font-bold text-secondary">
      ${orig.toLocaleString()} cash mnfclub
    </div>
  `;
}

function renderModalPriceBlock(item) {
  const wrap = document.getElementById("modalPriceBlock");
  if (!wrap || !item) return;
  const orig = Math.max(0, Number(item.price) || 0);
  const pct = getDesignDiscountPercent(item);
  if (pct >= 1 && pct <= 100) {
    const finalPrice = computeDiscountedPrice(orig, pct);
    wrap.innerHTML = `
      <span class="font-mono text-2xl font-black text-white">${finalPrice.toLocaleString()}</span>
      <span class="font-mono text-base text-on-surface-variant line-through">${orig.toLocaleString()}</span>
      <span class="font-mono text-lg font-black text-emerald-400">${pct}%</span>
      <span class="font-mono text-xs text-tertiary">cash mnfclub</span>
    `;
  } else {
    wrap.innerHTML = `
      <span class="font-mono text-2xl font-black text-secondary">${orig.toLocaleString()}</span>
      <span class="font-mono text-xs text-tertiary">cash mnfclub</span>
    `;
  }
}

// ---------- Null-safe DOM helpers (never throw on missing elements) ----------
function elById(id) { return document.getElementById(id); }
function setText(id, value) { const n = elById(id); if (n) n.textContent = (value ?? ""); }
function setHtml(id, value) { const n = elById(id); if (n) n.innerHTML = (value ?? ""); }
function setSrc(id, value) { const n = elById(id); if (n && value) n.src = value; }
function setClass(id, className) { const n = elById(id); if (n) n.className = className; }
function showEl(id, visible) { const n = elById(id); if (n) n.classList.toggle("hidden", !visible); }

function showToast(message, duration = 2200) {
  const toast = elById("mnfToast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), duration);
}

function getBaseUrl() {
  return window.location.origin + window.location.pathname;
}

function generateCreatorShortLink(creatorId) {
  const profile = profilesMap[creatorId];
  if (profile?.display_name) {
    const slug = encodeURIComponent(profile.display_name.trim().replace(/\s+/g, "-"));
    return `${getBaseUrl()}?c=${slug}`;
  }
  return `${getBaseUrl()}#c=${encodeURIComponent(String(creatorId))}`;
}

function generateExpServiceShortLink(expItem) {
  if (!expItem) return getBaseUrl();
  const creator = profilesMap[expItem.user_id];
  if (creator?.display_name) {
    const slug = encodeURIComponent(creator.display_name.trim().replace(/\s+/g, "-"));
    return `${getBaseUrl()}?exp=${slug}`;
  }
  return `${getBaseUrl()}#exp=${encodeURIComponent(String(expItem.user_id))}`;
}

async function copyToClipboardWithToast(text, toastMsg) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    }
  } catch {}
  showToast(toastMsg || "Short Link Copied!");
}

// Click tracking for sorting
function getDesignClicksMap() {
  try { return JSON.parse(localStorage.getItem("mnf_design_clicks") || "{}"); } catch { return {}; }
}
function getDesignClickCount(item) {
  if (!item) return 0;
  return Number(getDesignClicksMap()[String(item.id)] || 0);
}
function incrementDesignClick(designId) {
  if (!designId) return;
  try {
    const map = getDesignClicksMap();
    map[String(designId)] = (Number(map[String(designId)]) || 0) + 1;
    localStorage.setItem("mnf_design_clicks", JSON.stringify(map));
  } catch {}
}

// Download file storage
function getDownloadUrlsMap() {
  try { return JSON.parse(localStorage.getItem("mnf_design_downloads") || "{}"); } catch { return {}; }
}
function setDesignDownloadUrl(designId, url) {
  if (!designId || !url) return;
  try {
    const map = getDownloadUrlsMap();
    map[String(designId)] = url;
    localStorage.setItem("mnf_design_downloads", JSON.stringify(map));
  } catch {}
}
function getDesignDownloadUrl(item) {
  if (!item) return "";
  return getDownloadUrlsMap()[String(item.id)] || item.download_url || "";
}

// Neon glow class for design cards based on creator's primary badge
function getCardNeonGlowClass(badge) {
  if (badge === "Founder") return "card-glow-founder";
  if (badge === "Trusted") return "card-glow-trusted";
  if (badge === "Designer") return "card-glow-designer";
  if (badge === "Exper") return "card-glow-exper";
  return "";
}

// SEO preset chips
const SEO_PRESETS = [
  "MNF Club Property", "MNF Club House Design", "MNF Club Real Estate",
  "MNF Club editor", "MNF Club fram", "MNF Club 2bedroom",
  "MNF Club garage", "MNF Club jet", "MNF Club Czech Gloryhole Hut",
  "MNF Club studio apartment"
];

function showSeoChips() {
  const container = elById("seoChipsContainer");
  if (!container) return;
  container.innerHTML = SEO_PRESETS.map(tag =>
    `<span class="seo-chip" onmousedown="event.preventDefault(); insertSeoTag('${tag.replace(/'/g, "\\'")}')">${tag}</span>`
  ).join("");
  container.classList.remove("hidden");
  container.classList.add("flex");
}

function hideSeoChipsDelayed() {
  setTimeout(() => {
    const container = elById("seoChipsContainer");
    if (container) { container.classList.add("hidden"); container.classList.remove("flex"); }
  }, 200);
}

function insertSeoTag(tag) {
  const input = elById("designDescInput");
  if (!input) return;
  const current = input.value.trim();
  if (current.includes(tag)) return;
  input.value = current ? `${current}, ${tag}` : tag;
  input.focus();
}

// Download file toggle
function toggleDownloadFileInput() {
  const checked = elById("designDownloadCheck")?.checked;
  const wrap = elById("designDownloadFileWrap");
  if (wrap) wrap.classList.toggle("hidden", !checked);
}

// Profile completeness check before messaging
function isProfileComplete() {
  if (!currentProfile) return false;
  return Boolean(
    (currentProfile.display_name || "").trim() &&
    (currentProfile.contact || "").trim() &&
    (currentProfile.avatar_url || "").trim()
  );
}

function persistPendingGate(gateInfo) {
  try { localStorage.setItem(PENDING_GATE_KEY, JSON.stringify(gateInfo)); } catch {}
}

function consumePendingGate() {
  try {
    const raw = localStorage.getItem(PENDING_GATE_KEY);
    if (!raw) return null;
    localStorage.removeItem(PENDING_GATE_KEY);
    return JSON.parse(raw);
  } catch { return null; }
}

function runGateInfoAction(gateInfo) {
  if (!gateInfo) return;
  if (gateInfo.type === "message" && gateInfo.recipientId) {
    openDirectMessage(gateInfo.recipientId);
  } else if (gateInfo.type === "download" && gateInfo.url) {
    window.open(gateInfo.url, "_blank");
  }
}

// Locks the Creator Profile Card open until the user fills and saves it
function openProfileCardGate(statusText) {
  profileCardMandatory = true;
  openPanel("profileCardPanel", true);
  showEl("profileCardGateNotice", true);
  showEl("profileCardCloseBtn", false);
  const msg = elById("profileStatusMsg");
  if (msg) msg.textContent = statusText || "Please complete and save your Creator Profile Card (Name, Discord, and Image) to continue.";
}

function attemptClosePanels() {
  if (profileCardMandatory && !isProfileComplete()) {
    showToast("Please complete and save your Creator Profile Card first!", 3000);
    return;
  }
  profileCardMandatory = false;
  showEl("profileCardGateNotice", false);
  showEl("profileCardCloseBtn", true);
  closePanels();
}

function requireProfileBeforeMessage(callback, gateInfo) {
  if (!currentSessionUser) {
    if (gateInfo) persistPendingGate(gateInfo);
    signInWithGoogle();
    return;
  }
  if (!isProfileComplete()) {
    pendingGateAction = callback;
    openProfileCardGate("Please complete and save your Creator Profile Card (Name, Discord, and Image) before sending messages.");
    return;
  }
  callback();
}

function requireProfileBeforeDownload(event, url, gateInfo) {
  if (event) event.preventDefault();
  event?.stopPropagation();
  if (!url) return;

  if (!currentSessionUser) {
    persistPendingGate(gateInfo || { type: "download", url });
    signInWithGoogle();
    return;
  }
  if (!isProfileComplete()) {
    pendingGateAction = () => window.open(url, "_blank");
    openProfileCardGate("Please complete and save your Creator Profile Card (Name, Discord, and Image) before downloading.");
    return;
  }
  window.open(url, "_blank");
}

function handleModalDownloadClick(event) {
  const url = elById("modalDownloadLink")?.getAttribute("href") || "";
  requireProfileBeforeDownload(event, url, { type: "download", url });
}

function setSiteFooterVisible(visible) {
  const footer = elById("siteFooter");
  if (footer) footer.classList.toggle("hidden", !visible);
}

// Logo click: clean refresh back into the +18 age gate (same tab)
function resetToAgeGate(e) {
  if (e && e.preventDefault) e.preventDefault();
  try { sessionStorage.removeItem("mnf_age_18_ok"); } catch {}
  closeInspectorModal();
  closePanels();
  if (activePortfolioCreatorId) closeCreatorPortfolioView();
  showShowcaseView();
  window.scrollTo({ top: 0, behavior: "auto" });
  initAgeGate();
}

// Creator Profile Showcase & Short Link
let activePortfolioCreatorId = null;

function getCreatorShortLink(creatorId) {
  const base = window.location.origin + window.location.pathname;
  return `${base}#c=${encodeURIComponent(String(creatorId || ""))}`;
}

function openCreatorProfileFromInspector() {
  if (!activeInspectedDesign) return;
  const creatorId = activeInspectedDesign.user_id;
  closeInspectorModal();
  openCreatorPortfolio(creatorId, true);
}

function openCreatorPortfolio(creatorId, updateHash = false) {
  if (!creatorId) return;
  activePortfolioCreatorId = String(creatorId);
  showShowcaseView();
  closePanels();

  if (updateHash) {
    try {
      history.replaceState(null, "", `#c=${encodeURIComponent(activePortfolioCreatorId)}`);
    } catch {
      window.location.hash = `c=${encodeURIComponent(activePortfolioCreatorId)}`;
    }
  }

  renderCreatorPortfolio();
  const panel = document.getElementById("creatorPortfolioView");
  panel.classList.remove("hidden");
  panel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function closeCreatorPortfolioView() {
  activePortfolioCreatorId = null;
  document.getElementById("creatorPortfolioView").classList.add("hidden");
  if ((window.location.hash || "").startsWith("#c=")) {
    try {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch {
      window.location.hash = "";
    }
  }
}

async function copyCreatorShortLink() {
  if (!activePortfolioCreatorId) return;
  const shortLink = generateCreatorShortLink(activePortfolioCreatorId);
  await copyToClipboardWithToast(shortLink, "Short Link Copied!");
  const label = document.getElementById("creatorShortLinkText");
  if (label) {
    label.textContent = "Copied!";
    setTimeout(() => { label.textContent = "Copy Short Link"; }, 1800);
  }
}

function renderCreatorPortfolio() {
  if (!activePortfolioCreatorId) return;
  const creator = profilesMap[activePortfolioCreatorId] || {
    id: activePortfolioCreatorId,
    display_name: "MNF Creator",
    contact: "N/A",
    avatar_url: "logo.jpg",
    badge: "None"
  };

  const badge = creator.badge || "None";
  const cardBox = document.getElementById("portfolioCreatorCardBox");
  if (cardBox) {
    cardBox.className = `lg:col-span-4 ${getCreatorCardGlowClass(badge, activePortfolioCreatorId)} rounded-2xl p-5 space-y-4`;
  }
  applyShowcaseFrameGlow(badge, activePortfolioCreatorId);

  document.getElementById("portfolioCreatorAvatar").src = creator.avatar_url || "logo.jpg";
  setHtml("portfolioCreatorRoleFrame", renderRoleFrameOverlay(creator));
  const nameEl = document.getElementById("portfolioCreatorName");
  nameEl.textContent = creator.display_name || "MNF Creator";
  nameEl.className = `font-bold text-base ${getEffectiveNeonClass(badge, activePortfolioCreatorId)} truncate`;

  document.getElementById("portfolioCreatorBadgeText").innerHTML = renderTitleGlowText(creator);
  document.getElementById("portfolioCreatorDiscord").textContent = creator.contact ? `Discord: ${creator.contact}` : "Discord: Not Listed";

  const creatorDesigns = allDesigns
    .filter(d => String(d.user_id) === String(activePortfolioCreatorId))
    .filter(d => (d.status || "approved") === "approved")
    .filter(d => !isDesignExpiredForPublic(d))
    .sort(compareDesignsByStarsAndAlphabet);

  document.getElementById("portfolioCreatorStats").textContent = `${creatorDesigns.length} ${creatorDesigns.length === 1 ? "Design" : "Designs"}`;

  const portfolioMsgBtn = elById("portfolioMessageBtn");
  if (portfolioMsgBtn) {
    portfolioMsgBtn.classList.remove("hidden");
  }

  const prioWrap = document.getElementById("portfolioPriorityWrap");
  const prioGrid = document.getElementById("portfolioPriorityGrid");
  const prioCount = document.getElementById("portfolioPriorityCount");
  const prioItems = creatorDesigns.filter(d => isDesignPriorityActive(d));

  if (prioItems.length > 0) {
    prioWrap.classList.remove("hidden");
    prioCount.textContent = `${prioItems.length} Active`;
    prioGrid.innerHTML = "";
    prioItems.forEach(item => {
      prioGrid.appendChild(buildDesignCardElement(item, creator, { forceGold: true, showExpiryBadge: true }));
    });
  } else {
    prioWrap.classList.add("hidden");
    prioGrid.innerHTML = "";
  }

  const catsWrap = document.getElementById("portfolioCategoriesWrap");
  catsWrap.innerHTML = "";

  const activeCats = CATEGORIES.filter(cat => creatorDesigns.some(d => d.category === cat));
  if (activeCats.length === 0) {
    catsWrap.innerHTML = `<div class="glass-card rounded-xl p-6 text-sm text-on-surface-variant">No published designs for this creator yet.</div>`;
    return;
  }

  activeCats.forEach(cat => {
    const items = creatorDesigns.filter(d => d.category === cat).sort(compareDesignsByStarsAndAlphabet);
    const block = document.createElement("div");
    block.className = "space-y-3";
    block.innerHTML = `
      <div class="flex items-center justify-between border-b border-white/10 pb-2">
        <h4 class="text-lg font-bold text-on-surface">${cat}</h4>
        <span class="font-mono text-xs text-on-surface-variant">${items.length}</span>
      </div>
    `;
    const grid = document.createElement("div");
    grid.className = "grid grid-cols-1 sm:grid-cols-2 gap-5";
    items.forEach(item => {
      grid.appendChild(buildDesignCardElement(item, creator, { showExpiryBadge: true }));
    });
    block.appendChild(grid);
    catsWrap.appendChild(block);
  });
}

function checkHashCreatorRoute() {
  const params = new URLSearchParams(window.location.search);
  const qc = params.get("c");
  if (qc) {
    const slug = decodeURIComponent(qc).replace(/-/g, " ").trim().toLowerCase();
    const match = Object.values(profilesMap).find(p =>
      (p.display_name || "").toLowerCase() === slug ||
      (p.display_name || "").toLowerCase().replace(/\s+/g, "-") === decodeURIComponent(qc).toLowerCase()
    );
    if (match) { openCreatorPortfolio(match.id, false); return; }
  }

  const qexp = params.get("exp");
  if (qexp) {
    const slug = decodeURIComponent(qexp).replace(/-/g, " ").trim().toLowerCase();
    const match = Object.values(profilesMap).find(p =>
      (p.display_name || "").toLowerCase() === slug ||
      (p.display_name || "").toLowerCase().replace(/\s+/g, "-") === decodeURIComponent(qexp).toLowerCase()
    );
    if (match) {
      showExpServicesSection();
      return;
    }
  }

  const hash = window.location.hash || "";
  if (hash.startsWith("#c=")) {
    const cid = decodeURIComponent(hash.slice(3)).trim();
    if (cid) openCreatorPortfolio(cid, false);
  } else if (hash.startsWith("#exp=")) {
    showExpServicesSection();
  }
}

// Stars & User Likes Tracking
function getDesignStarsMap() {
  try {
    return JSON.parse(localStorage.getItem("mnf_design_stars") || "{}");
  } catch {
    return {};
  }
}

function setDesignStarsLocal(designId, count) {
  if (!designId) return;
  try {
    const map = getDesignStarsMap();
    map[String(designId)] = Math.max(0, Number(count) || 0);
    localStorage.setItem("mnf_design_stars", JSON.stringify(map));
  } catch {}
}

function getUserStarredIds() {
  try {
    return JSON.parse(localStorage.getItem("mnf_user_starred_designs") || "[]");
  } catch {
    return [];
  }
}

function hasUserStarredDesign(designId) {
  return getUserStarredIds().includes(String(designId));
}

function setUserStarredDesign(designId, starred) {
  try {
    const list = new Set(getUserStarredIds());
    const key = String(designId);
    if (starred) list.add(key);
    else list.delete(key);
    localStorage.setItem("mnf_user_starred_designs", JSON.stringify(Array.from(list)));
  } catch {}
}

function getDesignStarsCount(item) {
  if (!item) return 0;
  const localMap = getDesignStarsMap();
  const dbStars = Number(item.stars ?? item.likes ?? 0);
  if (localMap[String(item.id)] !== undefined) {
    return Math.max(dbStars, Number(localMap[String(item.id)]) || 0);
  }
  return Math.max(0, dbStars);
}

async function persistDesignStars(designId, nextStars) {
  const safeStars = Math.max(0, Number(nextStars) || 0);
  setDesignStarsLocal(designId, safeStars);

  const target = allDesigns.find(d => String(d.id) === String(designId));
  if (target) {
    target.stars = safeStars;
  }

  let res = await sb.from("designs").update({ stars: safeStars }).eq("id", designId);
  if (res.error) {
    await sb.from("designs").update({ likes: safeStars }).eq("id", designId);
  }
}

async function toggleDesignStar(event, designId) {
  if (event) event.stopPropagation();
  const item = allDesigns.find(d => String(d.id) === String(designId));
  if (!item) return;

  const currentStars = getDesignStarsCount(item);
  const alreadyStarred = hasUserStarredDesign(designId);
  const nextStars = alreadyStarred ? Math.max(0, currentStars - 1) : currentStars + 1;

  setUserStarredDesign(designId, !alreadyStarred);
  await persistDesignStars(designId, nextStars);

  renderShowcase();
  if (activePortfolioCreatorId) renderCreatorPortfolio();
  if (isAdminUser() && !document.getElementById("adminPageView").classList.contains("hidden")) {
    renderAdminDashboard();
  }
  if (activeInspectedDesign && String(activeInspectedDesign.id) === String(designId)) {
    updateModalStarUI(item);
  }
}

async function toggleDesignStarFromModal() {
  if (!activeInspectedDesign) return;
  await toggleDesignStar(null, activeInspectedDesign.id);
}

function updateModalStarUI(item) {
  const btn = document.getElementById("modalStarBtn");
  const countEl = document.getElementById("modalStarCount");
  if (!btn || !countEl || !item) return;

  const stars = getDesignStarsCount(item);
  const starred = hasUserStarredDesign(item.id);
  countEl.textContent = stars;

  if (starred) {
    btn.className = "px-3 py-1.5 rounded-xl bg-yellow-400 text-slate-950 font-mono text-xs font-black transition shrink-0 flex items-center gap-1 shadow-md shadow-yellow-400/30";
  } else {
    btn.className = "px-3 py-1.5 rounded-xl bg-surface-container-high border border-yellow-400/35 text-yellow-300 font-mono text-xs font-bold hover:border-yellow-300 transition shrink-0 flex items-center gap-1";
  }
}

// Local metadata storage for Priority subscriptions & Listing expiry timers
function getDesignTimersMap() {
  try {
    return JSON.parse(localStorage.getItem("mnf_design_timers") || "{}");
  } catch {
    return {};
  }
}

function setDesignTimerMeta(designId, patch) {
  if (!designId) return;
  try {
    const map = getDesignTimersMap();
    const key = String(designId);
    map[key] = { ...(map[key] || {}), ...patch };
    localStorage.setItem("mnf_design_timers", JSON.stringify(map));
  } catch {}
}

function getEffectivePriorityUntil(item) {
  const meta = getDesignTimersMap()[String(item.id)] || {};
  const localUntil = meta.priorityUntil ? new Date(meta.priorityUntil).getTime() : 0;
  const dbUntil = item.priority_until ? new Date(item.priority_until).getTime() : 0;
  const maxUntil = Math.max(localUntil, dbUntil);

  if (maxUntil > 0) return maxUntil;
  if (item.is_featured && !meta.priorityCleared) return Infinity;
  return 0;
}

function isDesignPriorityActive(item) {
  const until = getEffectivePriorityUntil(item);
  if (until === Infinity) return true;
  return until > Date.now();
}

function getEffectiveListingExpiresAt(item) {
  const meta = getDesignTimersMap()[String(item.id)] || {};
  const localExp = meta.listingExpiresAt ? new Date(meta.listingExpiresAt).getTime() : 0;
  const dbExp = item.expires_at ? new Date(item.expires_at).getTime() : 0;
  return Math.max(localExp, dbExp);
}

function isDesignExpiredForPublic(item) {
  const exp = getEffectiveListingExpiresAt(item);
  return exp > 0 && exp <= Date.now();
}

function formatRemainingTime(targetMs) {
  if (!targetMs || targetMs === Infinity) return "";
  const diff = targetMs - Date.now();
  if (diff <= 0) return "Expired";
  const totalMins = Math.floor(diff / 60000);
  const days = Math.floor(totalMins / 1440);
  const hours = Math.floor((totalMins % 1440) / 60);
  const mins = totalMins % 60;
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${Math.max(1, mins)}m left`;
}

function getLocalGalleryMap() {
  try {
    return JSON.parse(localStorage.getItem("mnf_design_galleries") || "{}");
  } catch {
    return {};
  }
}

function saveLocalGallery(designId, urls) {
  if (!designId || !Array.isArray(urls) || urls.length === 0) return;
  try {
    const map = getLocalGalleryMap();
    map[String(designId)] = urls;
    localStorage.setItem("mnf_design_galleries", JSON.stringify(map));
  } catch {}
}

function getDesignImages(item) {
  if (!item) return [];
  const list = [];
  const addUrl = (u) => {
    if (typeof u === "string" && u.trim() && !list.includes(u.trim())) {
      list.push(u.trim());
    }
  };

  if (Array.isArray(item.gallery_urls)) {
    item.gallery_urls.forEach(addUrl);
  } else if (typeof item.gallery_urls === "string" && item.gallery_urls.trim()) {
    try {
      const parsed = JSON.parse(item.gallery_urls);
      if (Array.isArray(parsed)) parsed.forEach(addUrl);
    } catch {}
  }

  const localMap = getLocalGalleryMap();
  if (item.id && Array.isArray(localMap[String(item.id)])) {
    localMap[String(item.id)].forEach(addUrl);
  }

  addUrl(item.full_url);
  addUrl(item.thumb_url);
  return list;
}

// ==================== Lightweight Card Thumbnails ====================
// Separate, tightly-compressed thumbnail gallery used for card/grid browsing.
// Only the full-resolution gallery (getDesignImages) is loaded once a design
// is actually opened in the detail modal, keeping grid browsing cheap.
function getLocalThumbGalleryMap() {
  try {
    return JSON.parse(localStorage.getItem("mnf_design_thumb_galleries") || "{}");
  } catch {
    return {};
  }
}

function saveLocalThumbGallery(designId, urls) {
  if (!designId || !Array.isArray(urls) || urls.length === 0) return;
  try {
    const map = getLocalThumbGalleryMap();
    map[String(designId)] = urls;
    localStorage.setItem("mnf_design_thumb_galleries", JSON.stringify(map));
  } catch {}
}

function getDesignCardThumbs(item) {
  if (!item) return [];
  const list = [];
  const addUrl = (u) => {
    if (typeof u === "string" && u.trim() && !list.includes(u.trim())) {
      list.push(u.trim());
    }
  };

  if (Array.isArray(item.gallery_thumb_urls)) {
    item.gallery_thumb_urls.forEach(addUrl);
  } else if (typeof item.gallery_thumb_urls === "string" && item.gallery_thumb_urls.trim()) {
    try {
      const parsed = JSON.parse(item.gallery_thumb_urls);
      if (Array.isArray(parsed)) parsed.forEach(addUrl);
    } catch {}
  }

  const localMap = getLocalThumbGalleryMap();
  if (item.id && Array.isArray(localMap[String(item.id)])) {
    localMap[String(item.id)].forEach(addUrl);
  }

  // Legacy designs published before thumbnails existed: fall back to the
  // full-resolution images rather than showing nothing.
  if (list.length === 0) return getDesignImages(item);
  return list;
}

function designNeedsThumbnailUpgrade(item) {
  if (!item) return false;
  if (Array.isArray(item.gallery_thumb_urls) && item.gallery_thumb_urls.length > 0) return false;
  if (typeof item.gallery_thumb_urls === "string" && item.gallery_thumb_urls.trim()) {
    try {
      const parsed = JSON.parse(item.gallery_thumb_urls);
      if (Array.isArray(parsed) && parsed.length > 0) return false;
    } catch {}
  }
  const localMap = getLocalThumbGalleryMap();
  if (item.id && Array.isArray(localMap[String(item.id)]) && localMap[String(item.id)].length > 0) return false;
  return true;
}

// Admin tool for handling existing heavy images safely: fetches the design's
// current full-resolution cover image once, compresses it into a lightweight
// thumbnail, and stores it — without touching the full-resolution gallery
// used by the detail modal.
async function adminRegenerateThumbnail(designId) {
  if (!isAdminUser()) return;
  const item = allDesigns.find(d => String(d.id) === String(designId));
  if (!item) return;

  const sourceUrl = item.full_url || item.thumb_url;
  if (!sourceUrl) return;

  showToast("Generating lightweight thumbnail...", 2500);
  try {
    const resp = await fetch(sourceUrl);
    if (!resp.ok) throw new Error("Could not fetch source image.");
    const blob = await resp.blob();
    const sourceFile = new File([blob], "source.jpg", { type: blob.type || "image/jpeg" });
    const thumbUrl = await uploadMedia(sourceFile, "design-thumbs");

    const existingThumbs = getDesignCardThumbs(item);
    const nextThumbs = [thumbUrl, ...existingThumbs.slice(1)];

    await sb.from("designs").update({ thumb_url: thumbUrl, gallery_thumb_urls: nextThumbs }).eq("id", designId);
    saveLocalThumbGallery(designId, nextThumbs);
    await fetchShowcaseData();
    showToast("Thumbnail generated!", 2000);
  } catch (err) {
    showToast(err.message || "Failed to generate thumbnail.", 3000);
  }
}

function renderSingleBadgeGlowText(badge) {
  if (!badge || badge === "None") return "";
  if (badge === "Founder") return `<span class="text-xs title-text-founder">Founder</span>`;
  if (badge === "Trusted") return `<span class="text-xs title-text-trusted">Trusted</span>`;
  if (badge === "Designer") return `<span class="text-xs title-text-designer">Designer</span>`;
  if (badge === "Exper") return `<span class="text-xs title-text-exper">Exper</span>`;
  return "";
}

function getProfileBadges(profile) {
  const raw = profile?.badge || "None";
  if (Array.isArray(raw)) return raw.filter(b => b && b !== "None");
  return String(raw).split(",").map(b => b.trim()).filter(b => b && b !== "None");
}

function hasProfileBadge(profile, badge) {
  return getProfileBadges(profile).includes(badge);
}

function getPrimaryBadge(profile) {
  const badges = getProfileBadges(profile);
  if (badges.includes("Founder")) return "Founder";
  if (badges.includes("Designer")) return "Designer";
  if (badges.includes("Exper")) return "Exper";
  return "None";
}

function renderTitleGlowText(badgeOrProfile) {
  if (typeof badgeOrProfile === "object" && badgeOrProfile !== null) {
    const badges = getProfileBadges(badgeOrProfile);
    if (badges.length === 0) return "";
    return badges.map(b => renderSingleBadgeGlowText(b)).join(" ");
  }
  return renderSingleBadgeGlowText(badgeOrProfile);
}

// Role Frames / Overlays rendered directly over a Creator Card avatar.
// Supports multiple active badges stacking seamlessly on the same avatar.
function renderRoleFrameOverlay(profile) {
  const badges = getProfileBadges(profile);
  if (!badges.length) return "";
  return badges.map(b => {
    if (b === "Founder") {
      return `<span class="role-frame-ring role-ring-founder"></span><span class="role-frame-badge role-badge-founder" title="Founder">👑</span>`;
    }
    if (b === "Designer") {
      return `<span class="role-frame-ring role-ring-designer"></span><span class="role-frame-badge role-badge-designer" title="Designer">🖌️</span>`;
    }
    if (b === "Exper") {
      return `<span class="role-frame-ring role-ring-exper"></span><span class="role-frame-badge role-badge-exper" title="Exper">⚡</span>`;
    }
    return "";
  }).join("");
}

function getImgBannerFrameClass(bannerKey) {
  if (bannerKey === "founder") return "img-banner-frame-founder";
  if (bannerKey === "trusted") return "img-banner-frame-trusted";
  if (bannerKey === "designer") return "img-banner-frame-designer";
  if (bannerKey === "exper") return "img-banner-frame-exper";
  return "border border-white/10";
}

function renderLuxuryBannerTag(bannerKey) {
  if (bannerKey === "founder") {
    return `
      <div class="absolute top-2 right-2 z-10 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 font-mono text-[10px] font-black shadow-lg shadow-amber-500/40 flex items-center gap-1">
        <span>👑</span>
        <span>FOUNDER</span>
      </div>
    `;
  }
  if (bannerKey === "trusted") {
    return `
      <div class="absolute top-2 right-2 z-10 px-2.5 py-1 rounded-full bg-gradient-to-r from-sky-400 to-blue-500 text-slate-950 font-mono text-[10px] font-black shadow-lg shadow-sky-500/40 flex items-center gap-1">
        <span>✔</span>
        <span>TRUSTED</span>
      </div>
    `;
  }
  if (bannerKey === "designer") {
    return `
      <div class="absolute top-2 right-2 z-10 px-2.5 py-1 rounded-full bg-gradient-to-r from-purple-400 to-fuchsia-500 text-slate-950 font-mono text-[10px] font-black shadow-lg shadow-purple-500/40 flex items-center gap-1">
        <span>✦</span>
        <span>DESIGNER</span>
      </div>
    `;
  }
  if (bannerKey === "exper") {
    return `
      <div class="absolute top-2 right-2 z-10 px-2.5 py-1 rounded-full bg-gradient-to-r from-emerald-400 to-green-500 text-slate-950 font-mono text-[10px] font-black shadow-lg shadow-emerald-500/40 flex items-center gap-1">
        <span>⚡</span>
        <span>EXPER</span>
      </div>
    `;
  }
  return "";
}

// Automatic Neon Name & Design Title Color based on Rank/Badge + Custom Overrides
function getEffectiveNeonClass(badge, profileId) {
  const extras = getCreatorExtras(profileId);
  if (extras.neon && extras.neon !== "none") {
    if (extras.neon === "gold") return "neon-name-gold";
    if (extras.neon === "rainbow") return "neon-name-rainbow";
    if (extras.neon === "violet") return "neon-name-violet";
  }
  if (badge === "Founder") return "neon-name-gold";
  if (badge === "Trusted") return "neon-name-sky";
  if (badge === "Designer") return "neon-name-violet";
  if (badge === "Exper") return "neon-name-emerald";
  return "neon-name-none";
}

function getDesignTitleRankClass(badge, profileId) {
  const extras = getCreatorExtras(profileId);
  if (extras.neon && extras.neon !== "none") {
    if (extras.neon === "gold") return "neon-name-gold";
    if (extras.neon === "rainbow") return "neon-name-rainbow";
    if (extras.neon === "violet") return "neon-name-violet";
  }
  if (badge === "Founder") return "neon-name-gold";
  if (badge === "Trusted") return "neon-name-sky";
  if (badge === "Designer") return "neon-name-violet";
  if (badge === "Exper") return "neon-name-emerald";
  return "design-title-default";
}

function getCreatorCardGlowClass(badge, profileId) {
  const extras = getCreatorExtras(profileId);
  const effectiveTier = extras.banner || badge;
  if (effectiveTier === "Founder" || effectiveTier === "founder") return "creator-card-founder";
  if (effectiveTier === "Trusted" || effectiveTier === "trusted") return "creator-card-trusted";
  if (effectiveTier === "Designer" || effectiveTier === "designer") return "creator-card-designer";
  if (effectiveTier === "Exper" || effectiveTier === "exper") return "creator-card-exper";
  return "blue-neon-card";
}

// Signature role glow across the whole Creator Showcase / Profile View frame
function getShowcaseFrameGlowClass(badge, profileId) {
  const extras = getCreatorExtras(profileId);
  const effectiveTier = extras.banner || badge;
  if (effectiveTier === "Founder" || effectiveTier === "founder") return "showcase-frame-founder";
  if (effectiveTier === "Trusted" || effectiveTier === "trusted") return "showcase-frame-trusted";
  if (effectiveTier === "Designer" || effectiveTier === "designer") return "showcase-frame-designer";
  if (effectiveTier === "Exper" || effectiveTier === "exper") return "showcase-frame-exper";
  return "";
}

function getShowcaseHeaderAccentClass(badge, profileId) {
  const extras = getCreatorExtras(profileId);
  const effectiveTier = extras.banner || badge;
  if (effectiveTier === "Founder" || effectiveTier === "founder") return "title-text-founder";
  if (effectiveTier === "Trusted" || effectiveTier === "trusted") return "title-text-trusted";
  if (effectiveTier === "Designer" || effectiveTier === "designer") return "title-text-designer";
  if (effectiveTier === "Exper" || effectiveTier === "exper") return "title-text-exper";
  return "text-secondary";
}

function applyShowcaseFrameGlow(badge, profileId) {
  const section = elById("creatorPortfolioView");
  if (section) {
    const glowClasses = ["showcase-frame-founder", "showcase-frame-trusted", "showcase-frame-designer", "showcase-frame-exper"];
    section.classList.remove(...glowClasses);
    const cls = getShowcaseFrameGlowClass(badge, profileId);
    if (cls) section.classList.add(cls);
  }
  setClass("creatorShowcaseHeaderLabel", `font-mono text-xs uppercase tracking-wider font-bold ${getShowcaseHeaderAccentClass(badge, profileId)}`);
}

function getCreatorExtras(profileId) {
  try {
    const map = JSON.parse(localStorage.getItem("mnf_creator_extras") || "{}");
    return map[profileId] || { banner: "", neon: "none" };
  } catch {
    return { banner: "", neon: "none" };
  }
}

function setCreatorExtras(profileId, patch) {
  try {
    const map = JSON.parse(localStorage.getItem("mnf_creator_extras") || "{}");
    map[profileId] = { ...(map[profileId] || { banner: "", neon: "none" }), ...patch };
    localStorage.setItem("mnf_creator_extras", JSON.stringify(map));
  } catch {}
}


let currentSessionUser = null;
let currentProfile = null;
let allDesigns = [];
let profilesMap = {};
let cardSlideIndexes = {};
let activeFilter = "ALL";
let zoomLevel = 1;
let activeInspectedDesign = null;
let activeInspectedCreator = null;
let modalImages = [];
let modalSlideIndex = 0;
let requireAdminApproval = localStorage.getItem("mnf_require_approval") === "true";
let adminSectionsOpen = { stars: false, designs: false, discount: false, creators: false, chatMonitor: false, expServices: false, coins: false };
let allExpServices = [];
let allUserMessages = [];
let activeDmRecipientId = null;
let dmPendingImageFile = null;
let profileCardMandatory = false;
let pendingGateAction = null;
const PENDING_GATE_KEY = "mnf_pending_gate";
let lastShowcaseFreshnessSignature = "";

// Cheap, network-free signature of time-sensitive design/exp-service state
// (priority active? listing expired?) used to skip unnecessary re-renders.
function getShowcaseFreshnessSignature() {
  const designsSig = allDesigns
    .map(d => `${d.id}:${isDesignPriorityActive(d)}:${isDesignExpiredForPublic(d)}`)
    .join("|");
  const expSig = allExpServices
    .map(s => `${s.id}:${isExpPriorityActive(s)}`)
    .join("|");
  return `${designsSig}#${expSig}`;
}

function isAdminUser() {
  return Boolean(
    currentSessionUser &&
    (currentSessionUser.email || "").toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
}

function hasBypassApproval(badge) {
  if (isAdminUser()) return true;
  const badges = String(badge).split(",").map(b => b.trim());
  return badges.some(b => b === "Founder" || b === "Designer" || b === "Exper");
}

function hasPendingApprovals() {
  return allDesigns.some(d => d.status === "pending");
}

function hasAdminRedDotAlert() {
  return hasPendingApprovals();
}

function updateChatFabVisibility() {
  const container = document.getElementById("chatFabContainer");
  const customerDot = document.getElementById("customerUnreadDot");
  if (!container) return;
  const show = Boolean(currentSessionUser);
  container.classList.toggle("hidden", !show);
  if (customerDot) {
    customerDot.classList.toggle("hidden", !hasUnreadCustomerMessages());
  }
  updateNotificationBar();
}

function toggleDurationValueInput() {
  const unit = document.getElementById("designDurationUnit")?.value || "permanent";
  const wrap = document.getElementById("designDurationValueWrap");
  const label = document.getElementById("designDurationValueLabel");
  const input = document.getElementById("designDurationValue");
  if (!wrap || !label || !input) return;

  if (unit === "permanent") {
    wrap.classList.add("hidden");
  } else {
    wrap.classList.remove("hidden");
    if (unit === "hours") {
      label.textContent = "Hours Count";
      input.value = input.value || "24";
    } else {
      label.textContent = "Days Count";
      input.value = input.value || "2";
    }
  }
}

function handleHeroPublishClick() {
  if (!currentSessionUser) {
    signInWithGoogle();
    return;
  }
  openPanel("publishDesignPanel");
}

async function init() {
  initAgeGate();
  setupCategorySelects();
  renderCategoryFilters();
  updateApprovalModeUI();
  await fetchShowcaseData();
  renderArticlesPublic();
  checkHashCreatorRoute();

  window.addEventListener("hashchange", checkHashCreatorRoute);

  document.addEventListener("paste", handleClipboardPaste);

  // Egress optimization: this tick never hits the network. It only re-renders
  // (and therefore reloads) card images when a client-side timer actually
  // crossed a threshold (a listing/priority expired), instead of rebuilding
  // every image on every tick regardless of whether anything changed. Hidden
  // (backgrounded) tabs skip the work entirely.
  setInterval(() => {
    if (document.hidden) return;
    const sig = getShowcaseFreshnessSignature();
    if (sig === lastShowcaseFreshnessSignature) return;
    lastShowcaseFreshnessSignature = sig;
    renderShowcase();
    if (activePortfolioCreatorId) renderCreatorPortfolio();
  }, 90000);

  setInterval(async () => {
    if (currentSessionUser && !document.hidden) {
      await fetchUserMessages();
      updateChatFabVisibility();
      updateNotificationBar();
    }
  }, 20000);

  const { data: { session } } = await sb.auth.getSession();
  await handleSessionState(session);

  sb.auth.onAuthStateChange(async (_event, session) => {
    await handleSessionState(session);
  });
}

function setupCategorySelects() {
  const optionsHtml = CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join("");
  document.getElementById("designCategorySelect").innerHTML = optionsHtml;
  document.getElementById("editDesignCategory").innerHTML = optionsHtml;

  const bulkSelect = elById("bulkDiscountCategorySelect");
  if (bulkSelect) {
    bulkSelect.innerHTML = `<option value="">— Select Category —</option>` + optionsHtml;
  }

  const roundsSelect = elById("experRoundsInput");
  if (roundsSelect) {
    roundsSelect.innerHTML = Array.from({ length: 50 }, (_, i) => i + 1)
      .map(n => `<option value="${n}" ${n === 1 ? "selected" : ""}>${n} Round${n > 1 ? "s" : ""}</option>`)
      .join("");
  }
}

async function handleSessionState(session) {
  currentSessionUser = session?.user || null;
  renderNavControls();
  updateChatFabVisibility();

  if (currentSessionUser) {
    await loadUserProfile();

    if (!isAdminUser() && currentProfile && isUserBanned(currentProfile)) {
      await sb.auth.signOut();
      currentSessionUser = null;
      currentProfile = null;
      renderNavControls();
      showShowcaseView();
      showBannedNoticeModal();
      return;
    }

    if (isAdminUser()) {
      await syncFounderBadgeForAdmin();
    }
    await fetchUserMessages();
  } else {
    currentProfile = null;
    closePanels();
    showShowcaseView();
  }

  if (!isAdminUser()) {
    showShowcaseView();
  }

  updateOwnerActionsVisibility();
  await fetchShowcaseData();
  renderNavControls();
  updateNotificationBar();

  if (currentSessionUser) {
    const pending = consumePendingGate();
    if (pending) {
      if (!isProfileComplete()) {
        pendingGateAction = () => runGateInfoAction(pending);
        openProfileCardGate();
      } else {
        runGateInfoAction(pending);
      }
    }
  }
}

async function syncFounderBadgeForAdmin() {
  if (!currentSessionUser || !isAdminUser()) return;
  const existingBadges = getProfileBadges(currentProfile || {});
  if (!existingBadges.includes("Founder")) {
    existingBadges.unshift("Founder");
  }
  const badgeStr = existingBadges.length > 0 ? existingBadges.join(",") : "Founder";
  const payload = {
    id: currentSessionUser.id,
    email: currentSessionUser.email || ADMIN_EMAIL,
    display_name: currentProfile?.display_name || "Zeko",
    contact: currentProfile?.contact || "",
    avatar_url: currentProfile?.avatar_url || "",
    badge: badgeStr,
    updated_at: new Date().toISOString()
  };
  await sb.from("profiles").upsert(payload);
  currentProfile = payload;
  profilesMap[currentSessionUser.id] = payload;
  updateStudioProfileUI();
  renderNavControls();
}

async function signInWithGoogle() {
  const { error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: window.location.origin + window.location.pathname
    }
  });
  if (error) {
    alert(error.message);
  }
}

function renderNavControls() {
  const area = document.getElementById("navAuthArea");
  if (currentSessionUser) {
    const displayName = currentProfile?.display_name || "Creator";
    const avatarUrl = currentProfile?.avatar_url || "logo.jpg";
    const hasUnreadAdmin = isAdminUser() && hasAdminRedDotAlert();
    const adminBtnHtml = isAdminUser()
      ? `<button type="button" onclick="openAdminPage()"
           class="relative px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-mono text-xs font-black hover:brightness-110 transition shadow-md">
           Admin
           ${hasUnreadAdmin ? `<span class="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-600 ring-2 ring-[#051424] animate-pulse"></span>` : ""}
         </button>`
      : "";

    const badge = currentProfile?.badge || "None";
    const badges = String(badge).split(",").map(b => b.trim());
    const isExper = badges.includes("Exper");
    const experBtnHtml = isExper
      ? `<button type="button" onclick="openExperPanel()"
           class="px-4 py-1.5 rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 text-slate-950 font-mono text-xs font-black hover:brightness-110 transition shadow-md">
           Exper
         </button>`
      : "";

    const coinsBalance = getMnfCoins(currentProfile || { id: currentSessionUser.id });

    area.innerHTML = `
      <div class="mnf-coins-badge px-3 py-1.5 rounded-full font-mono text-xs flex items-center gap-1.5">
        <span>💰</span>
        <span>${coinsBalance.toLocaleString()} MNF Coins</span>
      </div>
      <button type="button" onclick="openBuyCoinsModal()"
        class="buy-coins-btn px-3 py-1.5 rounded-full font-mono text-xs flex items-center gap-1">
        <span>+</span>
        <span>Buy MNF Coins</span>
      </button>

      <button type="button" onclick="openPanel('publishDesignPanel')"
        class="px-4 py-1.5 rounded-full bg-gradient-to-r from-secondary-container to-secondary text-on-secondary-container font-mono text-xs font-bold hover:brightness-110 transition shadow-md">
        Publish
      </button>

      ${experBtnHtml}

      ${adminBtnHtml}

      <button type="button" onclick="openPanel('profileCardPanel')"
        class="flex items-center gap-2 bg-surface-container-high border border-secondary/30 hover:border-secondary px-3 py-1.5 rounded-full transition group">
        <img src="${avatarUrl}" alt="Avatar" class="w-6 h-6 rounded-full object-cover border border-secondary/50" />
        <span class="text-xs font-bold text-on-surface group-hover:text-secondary">${displayName}</span>
      </button>

      <button type="button" onclick="signOutUser()"
        class="px-3.5 py-1.5 rounded-full bg-red-950/40 border border-red-500/30 text-red-300 font-mono text-xs font-bold hover:bg-red-900/50 transition">
        Sign Out
      </button>
    `;
  } else {
    area.innerHTML = `
      <button type="button" onclick="signInWithGoogle()"
        class="bg-secondary-container text-on-secondary-container px-5 py-2 rounded-full font-mono text-xs font-bold transition hover:scale-105 hover:bg-secondary hover:text-on-secondary flex items-center gap-2">
        <span class="material-symbols-outlined text-base">login</span>
        Sign In with Google
      </button>
    `;
  }
}

function openAdminPage() {
  if (!isAdminUser()) return;
  closePanels();
  document.getElementById("mainShowcaseWrapper").classList.add("hidden");
  document.getElementById("adminPageView").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
  renderAdminDashboard();
  fetchAllUserMessagesAdmin();
}

function showShowcaseView() {
  document.getElementById("adminPageView").classList.add("hidden");
  document.getElementById("mainShowcaseWrapper").classList.remove("hidden");
  const expSec = elById("expServicesSection");
  const catSec = elById("categoriesSection");
  const recentSec = elById("recentActivitySection");
  if (expSec) expSec.classList.add("hidden");
  if (catSec) catSec.classList.remove("hidden");
  if (recentSec) recentSec.classList.remove("hidden");
}

function openPanel(panelId, forceOpen) {
  if (profileCardMandatory && !isProfileComplete() && panelId !== "profileCardPanel") {
    showToast("Please complete and save your Creator Profile Card first!", 3000);
    panelId = "profileCardPanel";
    forceOpen = true;
  }
  showShowcaseView();
  const profilePanel = document.getElementById("profileCardPanel");
  const publishPanel = document.getElementById("publishDesignPanel");
  const experPanel = document.getElementById("experPublishPanel");

  const targetPanel = document.getElementById(panelId);
  const isAlreadyOpen = targetPanel && !targetPanel.classList.contains("hidden");

  profilePanel.classList.add("hidden");
  publishPanel.classList.add("hidden");
  if (experPanel) experPanel.classList.add("hidden");

  if ((forceOpen || !isAlreadyOpen) && targetPanel) {
    targetPanel.classList.remove("hidden");
    targetPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function closePanels() {
  document.getElementById("profileCardPanel").classList.add("hidden");
  document.getElementById("publishDesignPanel").classList.add("hidden");
  const ep = document.getElementById("experPublishPanel");
  if (ep) ep.classList.add("hidden");
}

async function signOutUser() {
  await sb.auth.signOut();
  profileCardMandatory = false;
  pendingGateAction = null;
  showEl("profileCardGateNotice", false);
  showEl("profileCardCloseBtn", true);
  closePanels();
  showShowcaseView();
  updateChatFabVisibility();
}

// Resizes/compresses an image client-side before upload to cut Storage and
// Cached Egress usage. Non-images, SVGs, and already-small images pass through
// untouched; any failure falls back to the original file so uploads never break.
function getCompressionSettingsForFolder(folder) {
  if (folder === "avatars") return { maxDim: 512, quality: 0.85 };
  if (folder === "chat-images") return { maxDim: 1280, quality: 0.8 };
  if (folder === "design-thumbs") return { maxDim: 420, quality: 0.68 }; // lightweight card thumbnail
  return { maxDim: 1600, quality: 0.8 }; // full-resolution design gallery images (modal/zoom)
}

function compressImageFile(file, { maxDim = 1600, quality = 0.8 } = {}) {
  return new Promise((resolve) => {
    if (!file || !file.type || !file.type.startsWith("image/") || file.type === "image/svg+xml") {
      resolve(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const { width, height } = img;
        if (width <= maxDim && height <= maxDim) {
          resolve(file);
          return;
        }
        const scale = Math.min(maxDim / width, maxDim / height);
        const targetW = Math.max(1, Math.round(width * scale));
        const targetH = Math.max(1, Math.round(height * scale));
        try {
          const canvas = document.createElement("canvas");
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, targetW, targetH);
          canvas.toBlob((blob) => {
            if (!blob) { resolve(file); return; }
            const baseName = file.name.replace(/\.(png|jpe?g|webp|gif|bmp)$/i, "");
            resolve(new File([blob], `${baseName}.jpg`, { type: "image/jpeg" }));
          }, "image/jpeg", quality);
        } catch {
          resolve(file);
        }
      };
      img.onerror = () => resolve(file);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}

async function uploadMedia(file, folder) {
  // The downloadable design file is a real deliverable asset (not necessarily
  // an image), so it is uploaded as-is and never compressed.
  const uploadFile = folder === "downloads"
    ? file
    : await compressImageFile(file, getCompressionSettingsForFolder(folder));

  const ext = (uploadFile.name.split(".").pop() || "jpg").toLowerCase();
  const filePath = `${currentSessionUser.id}/${folder}/${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;
  const { error } = await sb.storage.from(BUCKET_NAME).upload(filePath, uploadFile);
  if (error) throw error;
  const { data } = sb.storage.from(BUCKET_NAME).getPublicUrl(filePath);
  return data.publicUrl;
}

async function uploadMultipleMedia(files, folder) {
  const urls = [];
  for (const file of Array.from(files || [])) {
    const url = await uploadMedia(file, folder);
    urls.push(url);
  }
  return urls;
}

function updateStudioProfileUI() {
  const badge = currentProfile?.badge || (isAdminUser() ? "Founder" : "None");
  const uid = currentSessionUser?.id || "";

  document.getElementById("mnfNameInput").value = currentProfile?.display_name || "";
  document.getElementById("discordInput").value = currentProfile?.contact || "";

  const cardBox = document.getElementById("studioCreatorCardBox");
  if (cardBox) {
    cardBox.className = `${getCreatorCardGlowClass(badge, uid)} rounded-xl p-4 flex items-center gap-4`;
  }

  const nameEl = document.getElementById("studioInGameNameDisplay");
  nameEl.textContent = currentProfile?.display_name || "Not Set";
  nameEl.className = `font-bold text-sm md:text-base ${getEffectiveNeonClass(badge, uid)} truncate`;

  document.getElementById("studioBadgeText").innerHTML = renderTitleGlowText(currentProfile || badge);
  document.getElementById("studioDiscordDisplay").textContent = currentProfile?.contact
    ? `Discord: ${currentProfile.contact}`
    : "Discord: Not Set";

  if (currentProfile?.avatar_url) {
    document.getElementById("studioAvatarImg").src = currentProfile.avatar_url;
  }
  setHtml("studioRoleFrame", renderRoleFrameOverlay(currentProfile || {}));
}

async function loadUserProfile() {
  const { data, error } = await sb.from("profiles").select("*").eq("id", currentSessionUser.id).single();
  if (!error && data) {
    currentProfile = data;
    profilesMap[data.id] = data;
    updateStudioProfileUI();
  }
  renderNavControls();
}

async function saveDesignerProfile(e) {
  e.preventDefault();
  if (!currentSessionUser) return;

  const btn = document.getElementById("saveProfileBtn");
  const msg = document.getElementById("profileStatusMsg");
  btn.disabled = true;
  msg.textContent = "Saving...";

  try {
    let avatarUrl = currentProfile?.avatar_url || "";
    const file = document.getElementById("avatarFileInput").files[0];
    if (file) {
      avatarUrl = await uploadMedia(file, "avatars");
    }

    const displayName = document.getElementById("mnfNameInput").value.trim();
    const contact = document.getElementById("discordInput").value.trim();

    if (profileCardMandatory && (!displayName || !contact || !avatarUrl)) {
      throw new Error("Name, Discord Username, and a Creator Avatar image are all required to continue.");
    }

    const resolvedBadge = isAdminUser()
      ? (currentProfile?.badge || "Founder")
      : (currentProfile?.badge || "None");

    const payload = {
      id: currentSessionUser.id,
      email: currentSessionUser.email || "",
      display_name: displayName,
      contact: contact,
      avatar_url: avatarUrl,
      badge: resolvedBadge,
      updated_at: new Date().toISOString()
    };

    const { error } = await sb.from("profiles").upsert(payload);
    if (error) throw error;

    currentProfile = payload;
    profilesMap[currentSessionUser.id] = payload;
    updateStudioProfileUI();

    msg.textContent = "Profile saved!";
    renderNavControls();
    await fetchShowcaseData();

    if (profileCardMandatory && isProfileComplete()) {
      profileCardMandatory = false;
      showEl("profileCardGateNotice", false);
      showEl("profileCardCloseBtn", true);
      const action = pendingGateAction;
      pendingGateAction = null;
      closePanels();
      if (action) action();
    }
  } catch (err) {
    msg.textContent = err.message || "Failed to save profile.";
  } finally {
    btn.disabled = false;
  }
}

async function publishDesign(e) {
  e.preventDefault();
  if (!currentSessionUser) return;

  if (!currentProfile?.display_name) {
    alert("Please save your Creator Name and Profile Card first!");
    openPanel("profileCardPanel");
    return;
  }

  const btn = document.getElementById("publishBtn");
  const msg = document.getElementById("uploadStatusMsg");
  const imgFiles = document.getElementById("designImageInput").files;

  if (!imgFiles || imgFiles.length === 0) {
    msg.textContent = "Please choose at least one design image.";
    return;
  }

  const durationUnit = document.getElementById("designDurationUnit")?.value || "permanent";
  const durationVal = Math.max(1, Number(document.getElementById("designDurationValue")?.value || 1));
  let expiresAtIso = null;
  if (durationUnit === "hours") {
    expiresAtIso = new Date(Date.now() + durationVal * 3600 * 1000).toISOString();
  } else if (durationUnit === "days") {
    expiresAtIso = new Date(Date.now() + durationVal * 86400 * 1000).toISOString();
  }

  btn.disabled = true;
  msg.textContent = `Uploading ${imgFiles.length} image(s)...`;

  try {
    const imageUrls = await uploadMultipleMedia(imgFiles, "designs");
    msg.textContent = `Generating lightweight thumbnails...`;
    const thumbUrls = await uploadMultipleMedia(imgFiles, "design-thumbs");

    let downloadFileUrl = null;
    const dlCheck = elById("designDownloadCheck");
    const dlFile = elById("designDownloadFile")?.files?.[0];
    if (dlCheck?.checked && dlFile) {
      msg.textContent = "Uploading download file...";
      downloadFileUrl = await uploadMedia(dlFile, "downloads");
    }

    const creatorBadge = currentProfile?.badge || "None";
    const initialStatus = (requireAdminApproval && !hasBypassApproval(creatorBadge))
      ? "pending"
      : "approved";

    const basePayload = {
      user_id: currentSessionUser.id,
      title: document.getElementById("designTitleInput").value.trim(),
      price: document.getElementById("designPriceInput").value.trim(),
      category: document.getElementById("designCategorySelect").value,
      description: document.getElementById("designDescInput").value.trim(),
      thumb_url: thumbUrls[0] || imageUrls[0],
      full_url: imageUrls[0],
      status: initialStatus,
      is_featured: false,
      stars: 0
    };

    let insertRes = await sb.from("designs").insert({
      ...basePayload,
      gallery_urls: imageUrls,
      gallery_thumb_urls: thumbUrls,
      expires_at: expiresAtIso
    }).select();

    if (insertRes.error) {
      insertRes = await sb.from("designs").insert({
        ...basePayload,
        gallery_urls: imageUrls,
        expires_at: expiresAtIso
      }).select();
    }

    if (insertRes.error) {
      insertRes = await sb.from("designs").insert({
        ...basePayload,
        gallery_urls: imageUrls
      }).select();
      if (insertRes.error) {
        insertRes = await sb.from("designs").insert({
          user_id: basePayload.user_id,
          title: basePayload.title,
          price: basePayload.price,
          category: basePayload.category,
          description: basePayload.description,
          thumb_url: basePayload.thumb_url,
          full_url: basePayload.full_url,
          status: basePayload.status,
          is_featured: basePayload.is_featured
        }).select();
        if (insertRes.error) throw insertRes.error;
      }
    }

    const insertedRow = Array.isArray(insertRes.data) ? insertRes.data[0] : insertRes.data;
    if (insertedRow && insertedRow.id) {
      saveLocalGallery(insertedRow.id, imageUrls);
      saveLocalThumbGallery(insertedRow.id, thumbUrls);
      setDesignStarsLocal(insertedRow.id, 0);
      if (expiresAtIso) {
        setDesignTimerMeta(insertedRow.id, { listingExpiresAt: expiresAtIso });
      }
      if (downloadFileUrl) {
        setDesignDownloadUrl(insertedRow.id, downloadFileUrl);
      }
    }

    document.getElementById("uploadDesignForm").reset();
    toggleDurationValueInput();
    toggleDownloadFileInput();

    const timerNote = expiresAtIso ? ` • Active for ${durationVal} ${durationUnit}` : "";
    msg.textContent = initialStatus === "pending"
      ? `Submitted (${imageUrls.length} photo(s))${timerNote}! Waiting for Admin approval.`
      : `Design published with ${imageUrls.length} photo(s)${timerNote}!`;
    await fetchShowcaseData();
  } catch (err) {
    msg.textContent = err.message || "Failed to publish design.";
  } finally {
    btn.disabled = false;
  }
}

async function fetchShowcaseData() {
  const [profilesRes, designsRes, expRes] = await Promise.all([
    sb.from("profiles").select("*"),
    sb.from("designs").select("*").order("created_at", { ascending: false }),
    sb.from("exp_services").select("*").order("created_at", { ascending: false }).then(r => r).catch(() => ({ data: [] }))
  ]);

  profilesMap = {};
  if (profilesRes.data) {
    profilesRes.data.forEach(p => { profilesMap[p.id] = p; });
  }

  allDesigns = designsRes.data || [];
  allExpServices = (expRes && expRes.data) || [];
  renderNavControls();
  renderShowcase();
  renderExpServicesGrid();
  renderArticlesPublic();
  if (activePortfolioCreatorId) renderCreatorPortfolio();
  if (isAdminUser() && !document.getElementById("adminPageView").classList.contains("hidden")) {
    renderAdminDashboard();
  }
}

function renderCategoryFilters() {
  const bar = document.getElementById("categoryFilterBar");
  bar.innerHTML = "";

  const allBtn = document.createElement("button");
  allBtn.textContent = "All Categories";
  allBtn.className = `px-4 py-1.5 rounded-full font-mono text-xs transition ${activeFilter === "ALL" ? "bg-secondary text-on-secondary font-bold" : "bg-surface-container border border-white/10 text-on-surface-variant hover:border-secondary/40"}`;
  allBtn.onclick = () => { activeFilter = "ALL"; renderShowcase(); renderCategoryFilters(); };
  bar.appendChild(allBtn);

  CATEGORIES.forEach(cat => {
    const btn = document.createElement("button");
    btn.textContent = cat;
    btn.className = `px-4 py-1.5 rounded-full font-mono text-xs transition ${activeFilter === cat ? "bg-secondary text-on-secondary font-bold" : "bg-surface-container border border-white/10 text-on-surface-variant hover:border-secondary/40"}`;
    btn.onclick = () => { activeFilter = cat; renderShowcase(); renderCategoryFilters(); };
    bar.appendChild(btn);
  });
}

function flipCardPhoto(event, designId, delta) {
  event.stopPropagation();
  const item = allDesigns.find(d => String(d.id) === String(designId));
  if (!item) return;
  const imgs = getDesignCardThumbs(item);
  if (imgs.length <= 1) return;
  const current = cardSlideIndexes[designId] || 0;
  const next = (current + delta + imgs.length) % imgs.length;
  cardSlideIndexes[designId] = next;
  updateCardImageInPlace(designId, imgs, next);
}

function setCardPhotoIndex(event, designId, idx) {
  event.stopPropagation();
  const item = allDesigns.find(d => String(d.id) === String(designId));
  if (!item) return;
  const imgs = getDesignCardThumbs(item);
  cardSlideIndexes[designId] = idx;
  updateCardImageInPlace(designId, imgs, idx);
}

function updateCardImageInPlace(designId, imgs, activeIdx) {
  const cards = document.querySelectorAll(`[data-design-id="${designId}"]`);
  cards.forEach(card => {
    const img = card.querySelector('.card-slide-img');
    if (img) {
      img.src = imgs[activeIdx] || '';
    }
    const dots = card.querySelectorAll('.card-dot');
    dots.forEach((dot, i) => {
      dot.className = `card-dot w-2 h-2 rounded-full transition ${i === activeIdx ? "bg-secondary scale-110" : "bg-white/40 hover:bg-white/75"}`;
    });
  });
  preloadAdjacentImages(imgs, activeIdx);
}

function preloadAdjacentImages(imgs, currentIdx) {
  if (imgs.length <= 1) return;
  const prevIdx = (currentIdx - 1 + imgs.length) % imgs.length;
  const nextIdx = (currentIdx + 1) % imgs.length;
  [prevIdx, nextIdx].forEach(i => {
    if (!preloadCache[imgs[i]]) {
      const img = new Image();
      img.decoding = 'async';
      img.src = imgs[i];
      preloadCache[imgs[i]] = true;
    }
  });
}

const preloadCache = {};

function compareDesignsByStarsAndAlphabet(a, b) {
  const prioA = isDesignPriorityActive(a) ? 1 : 0;
  const prioB = isDesignPriorityActive(b) ? 1 : 0;
  if (prioB !== prioA) return prioB - prioA;
  const clickDiff = getDesignClickCount(b) - getDesignClickCount(a);
  if (clickDiff !== 0) return clickDiff;
  const starsDiff = getDesignStarsCount(b) - getDesignStarsCount(a);
  if (starsDiff !== 0) return starsDiff;
  const titleA = (a.title || "").trim().toLowerCase();
  const titleB = (b.title || "").trim().toLowerCase();
  return titleA.localeCompare(titleB, undefined, { sensitivity: "base" });
}

function buildDesignCardElement(item, creator, options = {}) {
  const { forceGold = false, showExpiryBadge = false } = options;
  const extras = getCreatorExtras(item.user_id);
  const badge = creator.badge || "None";
  const styledTitle = toStylishDesignTitle(item.title);
  const styledDesc = toSansBold(item.description);
  const isPriority = isDesignPriorityActive(item);
  const priorityUntil = getEffectivePriorityUntil(item);
  const starsCount = getDesignStarsCount(item);
  const isStarred = hasUserStarredDesign(item.id);
  // Cards browse lightweight thumbnails; the full-resolution gallery only
  // loads once the design is opened in the detail modal.
  const imgs = getDesignCardThumbs(item);
  const activeIdx = Math.min(cardSlideIndexes[item.id] || 0, Math.max(imgs.length - 1, 0));
  const currentImg = imgs[activeIdx] || item.thumb_url || item.full_url;

  const neonGlowClass = getCardNeonGlowClass(getPrimaryBadge(creator));
  const card = document.createElement("div");
  card.className = `glass-card rounded-xl overflow-hidden cursor-pointer flex flex-col justify-between ${(isPriority || forceGold) ? "featured-card" : neonGlowClass}`;
  card.setAttribute('data-design-id', item.id);
  card.onclick = () => { incrementDesignClick(item.id); openInspectorModal(item, creator, activeIdx); };

  const adminTimeStr = (isAdminUser() && priorityUntil !== Infinity) ? ` • ${formatRemainingTime(priorityUntil)}` : "";
  const priorityTagHtml = isPriority
    ? `<div class="absolute top-2 left-2 z-10 luxury-promoted-badge flex items-center gap-1">
         <span>👑</span><span>PROMOTED${adminTimeStr}</span>
       </div>`
    : "";

  const galleryControlsHtml = imgs.length > 1
    ? `
      <button type="button" onclick="flipCardPhoto(event, '${item.id}', -1)" title="Previous photo"
        class="absolute left-1.5 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-black/70 hover:bg-black/95 border border-white/20 text-white flex items-center justify-center transition">
        <span class="material-symbols-outlined text-base">chevron_left</span>
      </button>
      <button type="button" onclick="flipCardPhoto(event, '${item.id}', 1)" title="Next photo"
        class="absolute right-1.5 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-black/70 hover:bg-black/95 border border-white/20 text-white flex items-center justify-center transition">
        <span class="material-symbols-outlined text-base">chevron_right</span>
      </button>
      <div class="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 bg-black/65 px-2 py-1 rounded-full">
        ${imgs.map((_, dotIdx) => `
          <button type="button" onclick="setCardPhotoIndex(event, '${item.id}', ${dotIdx})"
            class="card-dot w-2 h-2 rounded-full transition ${dotIdx === activeIdx ? "bg-secondary scale-110" : "bg-white/40 hover:bg-white/75"}"></button>
        `).join("")}
      </div>
    `
    : "";

  const starBtnClass = isStarred
    ? "bg-yellow-400 text-slate-950 border-yellow-300 shadow-sm shadow-yellow-400/40"
    : "bg-surface-container-high text-yellow-300 border-yellow-400/30 hover:border-yellow-300";

  const downloadUrl = getDesignDownloadUrl(item);
  const downloadBtnHtml = downloadUrl
    ? `<a href="${downloadUrl}" target="_blank" onclick="requireProfileBeforeDownload(event, '${downloadUrl}', { type: 'download', url: '${downloadUrl}' })" class="download-card-btn inline-flex items-center gap-1 mt-1"><span class="material-symbols-outlined text-xs">download</span>Download</a>`
    : "";

  card.innerHTML = `
    <div>
      <div class="relative h-44 bg-black/40 overflow-hidden ${getImgBannerFrameClass(extras.banner)}">
        <img src="${currentImg}" alt="${item.title}" loading="lazy" decoding="async" class="card-slide-img w-full h-full object-cover transition duration-300 hover:scale-105" />
        ${priorityTagHtml}
        ${galleryControlsHtml}
        ${renderCardPriceBadgeHtml(item)}
      </div>

      <div class="p-4 space-y-1.5">
        <div class="flex items-start justify-between gap-2">
          <div class="font-bold text-lg truncate ${getDesignTitleRankClass(badge, item.user_id)}">${styledTitle}</div>
          <button type="button" onclick="toggleDesignStar(event, '${item.id}')" title="Star design to boost rank"
            class="px-2 py-0.5 rounded-lg border font-mono text-xs font-black transition shrink-0 flex items-center gap-1 ${starBtnClass}">
            <span>★</span>
            <span>${starsCount}</span>
          </button>
        </div>
        <div class="text-xs text-on-surface-variant line-clamp-2">${styledDesc}</div>
        ${downloadBtnHtml}
      </div>
    </div>

    <div class="p-3 border-t border-white/10 flex items-center gap-2.5 ${getCreatorCardGlowClass(badge, item.user_id)}">
      <img src="${creator.avatar_url || 'logo.jpg'}" alt="${creator.display_name}" class="w-8 h-8 rounded-lg object-cover border border-white/30 shrink-0 bg-black/40" />
      <div class="overflow-hidden space-y-0.5">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="font-bold text-xs ${getEffectiveNeonClass(badge, item.user_id)} truncate">${creator.display_name}</span>
          ${renderTitleGlowText(creator)}
        </div>
        <div class="text-[10px] font-mono text-sky-300 truncate">Discord: ${creator.contact || 'N/A'}</div>
      </div>
    </div>
  `;
  return card;
}

function renderRecentActivity() {
  const grid = elById("recentActivityGrid");
  if (!grid) return;

  const recentItems = allDesigns
    .filter(d => (d.status || "approved") === "approved")
    .filter(d => !isDesignExpiredForPublic(d))
    .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
    .slice(0, 8);

  if (recentItems.length === 0) {
    grid.innerHTML = `<div class="glass-card rounded-xl p-5 text-sm text-on-surface-variant col-span-full">No designs published yet. Check back soon!</div>`;
    return;
  }

  grid.innerHTML = "";
  recentItems.forEach(item => {
    const creator = profilesMap[item.user_id] || { display_name: "MNF Designer", contact: "N/A", avatar_url: "logo.jpg", badge: "None" };
    grid.appendChild(buildDesignCardElement(item, creator, { showExpiryBadge: true }));
  });
}

function renderShowcase() {
  const searchTerm = (document.getElementById("showcaseSearchInput")?.value || "").trim().toLowerCase();

  renderRecentActivity();

  const publicApprovedDesigns = allDesigns
    .filter(d => (d.status || "approved") === "approved")
    .filter(d => !isDesignExpiredForPublic(d))
    .filter(d => {
      if (!searchTerm) return true;
      const creator = profilesMap[d.user_id] || {};
      const designTitle = (d.title || "").toLowerCase();
      const creatorName = (creator.display_name || "").toLowerCase();
      const categoryName = (d.category || "").toLowerCase();
      return designTitle.includes(searchTerm) || creatorName.includes(searchTerm) || categoryName.includes(searchTerm);
    })
    .sort(compareDesignsByStarsAndAlphabet);

  // Render Dedicated Gold Priority List right above Design Categories
  const prioritySection = document.getElementById("priorityGoldSection");
  const priorityGrid = document.getElementById("priorityGoldGrid");
  const priorityLabel = document.getElementById("priorityCountLabel");

  const activePriorityItems = publicApprovedDesigns.filter(d => isDesignPriorityActive(d));
  if (activePriorityItems.length > 0) {
    prioritySection.classList.remove("hidden");
    priorityLabel.textContent = `${activePriorityItems.length} Active`;
    priorityGrid.innerHTML = "";
    activePriorityItems.forEach(item => {
      const creator = profilesMap[item.user_id] || { display_name: "MNF Designer", contact: "N/A", avatar_url: "logo.jpg", badge: "None" };
      priorityGrid.appendChild(buildDesignCardElement(item, creator, { forceGold: true, showExpiryBadge: true }));
    });
  } else {
    prioritySection.classList.add("hidden");
    priorityGrid.innerHTML = "";
  }

  // Render Design Categories sorted by Stars & Alphabetically (A-Z)
  const container = document.getElementById("categoryGroups");
  container.innerHTML = "";

  const categoriesToRender = activeFilter === "ALL" ? CATEGORIES : CATEGORIES.filter(c => c === activeFilter);

  categoriesToRender.forEach(category => {
    const items = publicApprovedDesigns
      .filter(d => d.category === category)
      .sort(compareDesignsByStarsAndAlphabet);

    const section = document.createElement("div");
    section.className = "space-y-4";

    const headerHtml = `
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <h3 class="text-xl font-bold text-on-surface">${category}</h3>
        <span class="font-mono text-xs text-on-surface-variant">${items.length} ${items.length === 1 ? 'Design' : 'Designs'}</span>
      </div>
    `;

    const grid = document.createElement("div");
    grid.className = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6";

    if (items.length === 0) {
      grid.className = "glass-card rounded-xl p-5 text-sm text-on-surface-variant";
      grid.textContent = searchTerm
        ? `No matching designs in "${category}" for "${searchTerm}".`
        : `No designs published in "${category}" yet.`;
    } else {
      items.forEach(item => {
        const creator = profilesMap[item.user_id] || { display_name: "MNF Designer", contact: "N/A", avatar_url: "logo.jpg", badge: "None" };
        grid.appendChild(buildDesignCardElement(item, creator, { showExpiryBadge: true }));
      });
    }

    section.innerHTML = headerHtml;
    section.appendChild(grid);
    container.appendChild(section);
  });
}

function updateApprovalModeUI() {
  const desc = document.getElementById("approvalModeDesc");
  const btn = document.getElementById("toggleApprovalModeBtn");
  if (!desc || !btn) return;

  if (requireAdminApproval) {
    desc.textContent = "Currently: Review Queue ON (Founder, Designer & Exper auto-publish; others wait for approval).";
    btn.textContent = "Switch to Instant Publish";
  } else {
    desc.textContent = "Currently: Instant Publish ON (designs appear immediately).";
    btn.textContent = "Switch to Review Queue";
  }
}

function toggleApprovalMode() {
  requireAdminApproval = !requireAdminApproval;
  localStorage.setItem("mnf_require_approval", String(requireAdminApproval));
  updateApprovalModeUI();
}

function toggleAdminSection(sectionKey) {
  adminSectionsOpen[sectionKey] = !adminSectionsOpen[sectionKey];
  syncAdminSectionsVisibility();
}

function syncAdminSectionsVisibility() {
  const sections = {
    stars: ["adminStarsSection", "starsToggleState"],
    designs: ["adminDesignsSection", "designsToggleState"],
    discount: ["adminDiscountSection", "discountToggleState"],
    creators: ["adminCreatorsSection", "creatorsToggleState"],
    chatMonitor: ["adminChatMonitorSection", "chatMonitorToggleState"],
    expServices: ["adminExpServicesSection", "expServicesToggleState"],
    coins: ["adminCoinsSection", "coinsToggleState"]
  };
  Object.entries(sections).forEach(([key, [secId, stateId]]) => {
    const sec = document.getElementById(secId);
    const state = document.getElementById(stateId);
    if (sec) sec.classList.toggle("hidden", !adminSectionsOpen[key]);
    if (state) state.textContent = adminSectionsOpen[key] ? "[Hide]" : "[Expand]";
  });
}


function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}


async function adminAdjustStars(designId, delta) {
  if (!isAdminUser()) return;
  const item = allDesigns.find(d => String(d.id) === String(designId));
  if (!item) return;
  const current = getDesignStarsCount(item);
  const next = Math.max(0, current + Number(delta || 0));
  setDesignStarsLocal(designId, next);
  await persistDesignStars(designId, next);
  renderShowcase();
  renderAdminDashboard();
}

async function adminSetExactStars(designId) {
  if (!isAdminUser()) return;
  const inputEl = document.getElementById(`exactStars_${designId}`);
  if (!inputEl) return;
  const next = Math.max(0, Number(inputEl.value || 0));
  setDesignStarsLocal(designId, next);
  await persistDesignStars(designId, next);
  renderShowcase();
  renderAdminDashboard();
}

function renderAdminDashboard() {
  if (!isAdminUser()) return;

  syncAdminSectionsVisibility();

  const pendingItems = allDesigns.filter(d => d.status === "pending");
  const starsQuery = (document.getElementById("adminStarsSearchInput")?.value || "").trim().toLowerCase();
  const discountQuery = (document.getElementById("adminDiscountSearchInput")?.value || "").trim().toLowerCase();
  const creatorsQuery = (document.getElementById("adminCreatorsSearchInput")?.value || "").trim().toLowerCase();
  const designsQuery = (document.getElementById("adminDesignsSearchInput")?.value || "").trim().toLowerCase();

  const creatorsList = Object.values(profilesMap).filter(p => {
    if (!creatorsQuery) return true;
    return (p.display_name || "").toLowerCase().includes(creatorsQuery)
      || (p.email || "").toLowerCase().includes(creatorsQuery)
      || (p.contact || "").toLowerCase().includes(creatorsQuery)
      || (p.badge || "").toLowerCase().includes(creatorsQuery);
  });

  const filteredDesigns = allDesigns.filter(item => {
    if (!designsQuery) return true;
    const creator = profilesMap[item.user_id] || {};
    return (item.title || "").toLowerCase().includes(designsQuery)
      || (item.category || "").toLowerCase().includes(designsQuery)
      || (creator.display_name || "").toLowerCase().includes(designsQuery)
      || (creator.email || "").toLowerCase().includes(designsQuery);
  });

  // Active discounted designs appear first in row
  const discountDesigns = [...allDesigns]
    .filter(item => {
      if (!discountQuery) return true;
      const creator = profilesMap[item.user_id] || {};
      return (item.title || "").toLowerCase().includes(discountQuery)
        || (item.category || "").toLowerCase().includes(discountQuery)
        || (creator.display_name || "").toLowerCase().includes(discountQuery);
    })
    .sort((a, b) => {
      const discA = getDesignDiscountPercent(a) > 0 ? 1 : 0;
      const discB = getDesignDiscountPercent(b) > 0 ? 1 : 0;
      if (discB !== discA) return discB - discA;
      return compareDesignsByStarsAndAlphabet(a, b);
    });

  const starsDesigns = [...allDesigns]
    .filter(item => {
      if (!starsQuery) return true;
      const creator = profilesMap[item.user_id] || {};
      return (item.title || "").toLowerCase().includes(starsQuery)
        || (item.category || "").toLowerCase().includes(starsQuery)
        || (creator.display_name || "").toLowerCase().includes(starsQuery);
    })
    .sort(compareDesignsByStarsAndAlphabet);

  const totalStarsSum = allDesigns.reduce((acc, d) => acc + getDesignStarsCount(d), 0);
  const activeDiscountsCount = allDesigns.filter(d => getDesignDiscountPercent(d) > 0).length;
  document.getElementById("starsTotalBadge").textContent = `${totalStarsSum} ★`;
  document.getElementById("discountActiveBadge").textContent = `${activeDiscountsCount} Active`;
  document.getElementById("pendingCountBadge").textContent = `${pendingItems.length} Pending`;
  document.getElementById("creatorsCountBadge").textContent = `${creatorsList.length} Creators`;
  document.getElementById("allDesignsCountBadge").textContent = `${filteredDesigns.length} / ${allDesigns.length}`;

  // Creators, Emails, Titles & Image Banners (multi-badge toggle + click-to-edit)
  const creatorsContainer = document.getElementById("adminCreatorsList");
  creatorsContainer.innerHTML = creatorsList.map(p => {
    const primaryBadge = getPrimaryBadge(p);
    const profileBadges = getProfileBadges(p);
    const extras = getCreatorExtras(p.id);
    const activeBanner = extras.banner || "";
    const activeNeon = extras.neon || "none";
    const coinsBalance = getMnfCoins(p);
    const banned = isUserBanned(p);

    return `
      <div class="border rounded-xl p-4 space-y-3 ${getCreatorCardGlowClass(primaryBadge, p.id)} ${banned ? "opacity-60" : ""}">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3 min-w-0">
            <div class="role-frame-wrap shrink-0">
              <img src="${p.avatar_url || 'logo.jpg'}" alt="${p.display_name}"
                class="w-11 h-11 rounded-xl object-cover cursor-pointer hover:ring-2 hover:ring-secondary transition ${getImgBannerFrameClass(activeBanner)}"
                onclick="adminOpenCreatorProfile('${p.id}')" title="Click to view profile" />
              <div>${renderRoleFrameOverlay(p)}</div>
            </div>
            <div class="min-w-0 space-y-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-bold text-sm ${getEffectiveNeonClass(primaryBadge, p.id)} truncate cursor-pointer hover:underline" onclick="adminEditCreatorName('${p.id}')" title="Click to edit name">${p.display_name || "No Name"}</span>
                ${renderTitleGlowText(p)}
                ${banned ? `<span class="px-2 py-0.5 rounded-full bg-red-950/60 border border-red-500/50 text-red-300 text-[10px] font-black">BANNED</span>` : ""}
              </div>
              <div class="text-xs font-mono text-tertiary truncate">Email: ${p.email || "Not recorded yet"}</div>
              <div class="text-[11px] font-mono text-sky-300 truncate">Discord: ${p.contact || "N/A"}</div>
              <div class="text-[11px] font-mono text-amber-300 font-bold">💰 ${coinsBalance.toLocaleString()} MNF Coins</div>
              <div class="flex items-center gap-1.5 flex-wrap pt-0.5">
                <button type="button" onclick="event.stopPropagation(); requireProfileBeforeMessage(() => openDirectMessage('${p.id}'))"
                  class="px-2.5 py-1 rounded-lg bg-gradient-to-r from-sky-400 to-blue-500 text-slate-950 font-mono text-[11px] font-black hover:brightness-110 transition shadow-sm cursor-pointer inline-flex items-center gap-1">
                  <span class="material-symbols-outlined text-xs">chat</span> Message
                </button>
                <button type="button" onclick="adminToggleBan('${p.id}')"
                  class="px-2.5 py-1 rounded-lg font-mono text-[11px] font-black transition inline-flex items-center gap-1 ${banned ? "bg-emerald-600 hover:bg-emerald-500 text-white" : "bg-red-950/60 border border-red-500/40 text-red-300 hover:bg-red-900/60"}">
                  ${banned ? "Unban" : "Ban"}
                </button>
                <button type="button" onclick="adminDeleteUser('${p.id}')"
                  class="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white font-mono text-[11px] font-black transition">
                  Delete
                </button>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-1.5 flex-wrap">
            ${BADGES.filter(b => b !== "None").map(b => {
              const isActive = profileBadges.includes(b);
              return `
                <button type="button" onclick="adminToggleCreatorBadge('${p.id}', '${b}')"
                  class="px-3 py-1 rounded-lg font-mono text-xs font-bold transition ${isActive ? "bg-secondary text-on-secondary ring-1 ring-secondary" : "bg-surface-container-high border border-white/15 text-on-surface hover:border-secondary"}">
                  ${b}${isActive ? " ✓" : ""}
                </button>
              `;
            }).join("")}
            <button type="button" onclick="adminToggleCreatorBadge('${p.id}', 'None')"
              class="px-3 py-1 rounded-lg font-mono text-xs font-bold transition ${profileBadges.length === 0 ? "bg-secondary text-on-secondary" : "bg-surface-container-high border border-white/15 text-on-surface hover:border-secondary"}">
              None
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10 text-[11px] font-mono">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-on-surface-variant">Image Banner:</span>
            <button type="button" onclick="adminSetCreatorBanner('${p.id}', '')"
              class="px-2 py-0.5 rounded transition ${activeBanner === "" ? "bg-white text-slate-950 font-bold" : "bg-surface-container-high text-on-surface-variant hover:text-on-surface"}">
              auto
            </button>
            ${IMG_BANNERS.map(bn => `
              <button type="button" onclick="adminSetCreatorBanner('${p.id}', '${bn}')"
                class="px-2 py-0.5 rounded transition ${activeBanner === bn ? "bg-amber-400 text-slate-950 font-bold" : "bg-surface-container-high text-on-surface-variant hover:text-on-surface"}">
                ${bn}
              </button>
            `).join("")}
          </div>

          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-on-surface-variant">Name Neon:</span>
            ${NEON_STYLES.map(nn => `
              <button type="button" onclick="adminSetCreatorNeon('${p.id}', '${nn}')"
                class="px-2 py-0.5 rounded transition ${activeNeon === nn ? "bg-secondary text-on-secondary font-bold" : "bg-surface-container-high text-on-surface-variant hover:text-on-surface"}">
                ${nn}
              </button>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  }).join("");

  // Collapsible Grant / Manage MNF Coins Section
  const coinsQuery = (document.getElementById("adminCoinsSearchInput")?.value || "").trim().toLowerCase();
  const coinsCreatorsList = Object.values(profilesMap).filter(p => {
    if (!coinsQuery) return true;
    return (p.display_name || "").toLowerCase().includes(coinsQuery)
      || (p.email || "").toLowerCase().includes(coinsQuery);
  });
  const coinsContainer = document.getElementById("adminCoinsList");
  if (coinsContainer) {
    if (coinsCreatorsList.length === 0) {
      coinsContainer.innerHTML = `<div class="text-xs text-on-surface-variant font-mono p-4 bg-surface-container-low rounded-xl">No users found.</div>`;
    } else {
      coinsContainer.innerHTML = coinsCreatorsList.map(p => {
        const balance = getMnfCoins(p);
        return `
          <div class="bg-surface-container-low border border-amber-400/25 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <img src="${p.avatar_url || 'logo.jpg'}" alt="${p.display_name}" class="w-10 h-10 rounded-lg object-cover border border-amber-400/30 shrink-0 bg-black/40" />
              <div class="min-w-0">
                <div class="font-bold text-sm text-on-surface truncate">${p.display_name || "No Name"}</div>
                <div class="text-[11px] font-mono text-amber-300 font-bold">💰 ${balance.toLocaleString()} MNF Coins</div>
              </div>
            </div>
            <div class="flex items-center gap-1.5 flex-wrap">
              <button type="button" onclick="adminGrantCoins('${p.id}', 1000)"
                class="px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-400/40 text-amber-200 font-mono text-xs font-bold hover:bg-amber-400/30 transition">
                +1,000
              </button>
              <button type="button" onclick="adminGrantCoins('${p.id}', -1000)"
                class="px-2.5 py-1 rounded-lg bg-red-950/50 border border-red-500/35 text-red-300 font-mono text-xs font-bold hover:bg-red-900/50 transition">
                -1,000
              </button>
              <input id="coinsAmount_${p.id}" type="number" min="0" value="${balance}"
                class="w-24 rounded-lg bg-surface-container border border-white/15 px-2 py-1 text-xs font-mono text-on-surface focus:border-amber-400 focus:ring-0 outline-none" />
              <button type="button" onclick="adminSetExactCoins('${p.id}')"
                class="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-mono text-xs font-black hover:bg-amber-300 transition">
                Set Balance
              </button>
            </div>
          </div>
        `;
      }).join("");
    }
  }

  // Collapsible Discount Section (1% - 100%) with active discounts first
  const discountContainer = document.getElementById("adminDiscountList");
  if (discountDesigns.length === 0) {
    discountContainer.innerHTML = `<div class="text-xs text-on-surface-variant font-mono p-4 bg-surface-container-low rounded-xl">No designs found for discount.</div>`;
  } else {
    discountContainer.innerHTML = discountDesigns.map(item => {
      const creator = profilesMap[item.user_id] || { display_name: "Creator" };
      const orig = Math.max(0, Number(item.price) || 0);
      const pct = getDesignDiscountPercent(item);
      const finalPrice = computeDiscountedPrice(orig, pct);
      return `
        <div class="bg-surface-container-low border ${pct > 0 ? "border-emerald-400/60" : "border-emerald-400/20"} rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <img src="${item.thumb_url}" alt="${item.title}" class="w-12 h-12 rounded-lg object-cover border border-emerald-400/30 shrink-0 bg-black/40" />
            <div class="min-w-0 space-y-0.5">
              <div class="font-bold text-sm text-on-surface truncate">${item.title} <span class="text-xs font-mono text-secondary">(${item.category})</span></div>
              <div class="text-[11px] font-mono text-on-surface-variant truncate">Creator: ${creator.display_name} • Original: ${orig.toLocaleString()}</div>
              ${pct > 0 ? `<div class="text-xs font-mono flex items-center gap-1.5"><span class="font-black text-white">${finalPrice.toLocaleString()}</span><span class="line-through text-on-surface-variant">${orig.toLocaleString()}</span><span class="font-black text-emerald-400">${pct}%</span></div>` : `<div class="text-[11px] font-mono text-on-surface-variant">No discount</div>`}
            </div>
          </div>

          <div class="flex items-center gap-1.5 flex-wrap">
            <input id="discountPct_${item.id}" type="number" min="1" max="100" value="${pct || 50}" placeholder="1-100"
              class="w-20 rounded-lg bg-surface-container border border-white/15 px-2.5 py-1 text-xs font-mono text-on-surface focus:border-emerald-400 focus:ring-0 outline-none" />
            <span class="font-mono text-xs text-emerald-300 font-bold">%</span>
            <button type="button" onclick="applyDesignDiscount('${item.id}', document.getElementById('discountPct_${item.id}').value)"
              class="px-3 py-1 rounded-lg bg-emerald-400 text-slate-950 font-mono text-xs font-black hover:bg-emerald-300 transition">
              Apply
            </button>
            ${pct > 0 ? `<button type="button" onclick="clearDesignDiscount('${item.id}')" class="px-2.5 py-1 rounded-lg bg-red-950/60 border border-red-500/40 text-red-300 font-mono text-xs font-bold">Remove</button>` : ""}
          </div>
        </div>
      `;
    }).join("");
  }

  // Collapsible Stars Management Section
  const starsContainer = document.getElementById("adminStarsList");
  if (starsDesigns.length === 0) {
    starsContainer.innerHTML = `<div class="text-xs text-on-surface-variant font-mono p-4 bg-surface-container-low rounded-xl">No designs found for stars management.</div>`;
  } else {
    starsContainer.innerHTML = starsDesigns.map(item => {
      const creator = profilesMap[item.user_id] || { display_name: "Creator" };
      const stars = getDesignStarsCount(item);
      return `
        <div class="bg-surface-container-low border border-yellow-400/20 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <img src="${item.thumb_url}" alt="${item.title}" class="w-12 h-12 rounded-lg object-cover border border-yellow-400/30 shrink-0 bg-black/40" />
            <div class="min-w-0">
              <div class="font-bold text-sm text-on-surface truncate">${item.title} <span class="text-xs font-mono text-secondary">(${item.category})</span></div>
              <div class="text-[11px] font-mono text-on-surface-variant truncate">Creator: ${creator.display_name} • Current: <span class="text-yellow-300 font-bold">★ ${stars}</span></div>
            </div>
          </div>

          <div class="flex items-center gap-1.5 flex-wrap">
            <button type="button" onclick="adminAdjustStars('${item.id}', 1)"
              class="px-2.5 py-1 rounded-lg bg-yellow-400/20 border border-yellow-400/40 text-yellow-200 font-mono text-xs font-bold hover:bg-yellow-400/30 transition">
              +1 ★
            </button>
            <button type="button" onclick="adminAdjustStars('${item.id}', 5)"
              class="px-2.5 py-1 rounded-lg bg-yellow-400/20 border border-yellow-400/40 text-yellow-200 font-mono text-xs font-bold hover:bg-yellow-400/30 transition">
              +5 ★
            </button>
            <button type="button" onclick="adminAdjustStars('${item.id}', 10)"
              class="px-2.5 py-1 rounded-lg bg-yellow-400/20 border border-yellow-400/40 text-yellow-200 font-mono text-xs font-bold hover:bg-yellow-400/30 transition">
              +10 ★
            </button>
            <input id="exactStars_${item.id}" type="number" min="0" value="${stars}"
              class="w-20 rounded-lg bg-surface-container border border-white/15 px-2 py-1 text-xs font-mono text-on-surface focus:border-yellow-400 focus:ring-0 outline-none" />
            <button type="button" onclick="adminSetExactStars('${item.id}')"
              class="px-3 py-1 rounded-lg bg-yellow-400 text-slate-950 font-mono text-xs font-black hover:bg-yellow-300 transition">
              Set ★
            </button>
          </div>
        </div>
      `;
    }).join("");
  }

  // Collapsible All Designs & Priority Subscription
  const allContainer = document.getElementById("adminAllDesignsList");
  allContainer.innerHTML = filteredDesigns.map(item => {
    const creator = profilesMap[item.user_id] || { display_name: "Creator", email: "N/A" };
    const extras = getCreatorExtras(item.user_id);
    const isFeat = isDesignPriorityActive(item);
    const priorityUntil = getEffectivePriorityUntil(item);
    const stars = getDesignStarsCount(item);
    const needsThumb = designNeedsThumbnailUpgrade(item);

    return `
      <div class="bg-surface-container-low border ${isFeat ? "border-amber-400/70" : "border-white/10"} rounded-xl p-4 flex flex-col justify-between gap-3">
        <div class="space-y-2">
          <div class="relative rounded-lg overflow-hidden ${getImgBannerFrameClass(extras.banner)}">
            <img src="${item.thumb_url}" alt="${item.title}" class="w-full h-32 object-cover bg-black/40" />
            ${renderLuxuryBannerTag(extras.banner)}
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="font-bold text-sm text-on-surface truncate">${item.title}</span>
            <span class="font-mono text-xs text-yellow-300 font-bold shrink-0">★ ${stars}</span>
          </div>
          <div class="text-xs font-mono text-secondary">${Number(item.price).toLocaleString()} cash mnfclub • ${item.category}</div>
          <div class="text-[11px] font-mono text-on-surface-variant truncate">${creator.display_name} (${creator.email || "N/A"})</div>
          ${isFeat ? `<div class="text-[11px] font-mono text-amber-300">👑 Promoted${priorityUntil !== Infinity ? ` (${formatRemainingTime(priorityUntil)})` : ""}</div>` : ""}
          ${needsThumb ? `<div class="text-[10px] font-mono text-sky-300">No lightweight thumbnail yet — uses full image in grids.</div>` : ""}
        </div>

        <div class="space-y-2 pt-2 border-t border-white/5">
          <div class="flex items-center gap-1.5">
            <input id="prioVal_${item.id}" type="number" min="1" max="365" value="24"
              class="w-16 rounded-lg bg-surface-container border border-white/15 px-2 py-1 text-xs font-mono text-on-surface focus:border-amber-400 focus:ring-0 outline-none" />
            <select id="prioUnit_${item.id}"
              class="rounded-lg bg-surface-container border border-white/15 px-2 py-1 text-xs font-mono text-on-surface focus:border-amber-400 focus:ring-0 outline-none">
              <option value="hours">Hours</option>
              <option value="days" selected>Days</option>
            </select>
            <button type="button" onclick="adminGrantPrioritySubscription('${item.id}')"
              class="flex-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-mono text-xs font-black hover:brightness-110 transition">
              👑 Set Priority
            </button>
          </div>

          <div class="flex items-center gap-1.5 flex-wrap">
            ${isFeat ? `
              <button type="button" onclick="adminClearPriority('${item.id}')"
                class="px-2.5 py-1 rounded-lg bg-surface-container-high border border-amber-400/35 text-amber-300 font-mono text-xs font-bold">
                Stop Priority
              </button>
            ` : ""}
            ${needsThumb ? `
              <button type="button" onclick="adminRegenerateThumbnail('${item.id}')"
                class="px-2.5 py-1 rounded-lg bg-sky-400/20 border border-sky-400/40 text-sky-300 text-xs font-bold">
                Generate Thumbnail
              </button>
            ` : ""}
            <button type="button" onclick="openInspectorModalById('${item.id}')"
              class="px-2.5 py-1 rounded-lg bg-tertiary/20 border border-tertiary/40 text-tertiary text-xs font-bold">
              Inspect / Edit
            </button>
            <button type="button" onclick="adminDeleteDesign('${item.id}')"
              class="px-2.5 py-1 rounded-lg bg-red-950/60 border border-red-500/40 text-red-300 text-xs font-bold">
              Remove
            </button>
          </div>
        </div>
      </div>
    `;
  }).join("");

  // Pending Queue
  const pendingContainer = document.getElementById("adminPendingList");
  if (pendingItems.length === 0) {
    pendingContainer.innerHTML = `<div class="text-xs text-on-surface-variant font-mono p-4 bg-surface-container-low rounded-xl">No pending designs right now.</div>`;
  } else {
    pendingContainer.innerHTML = pendingItems.map(item => {
      const creator = profilesMap[item.user_id] || { display_name: "Unknown", email: "N/A", contact: "N/A" };
      return `
        <div class="bg-surface-container-low border border-amber-400/30 rounded-xl p-4 space-y-3">
          <div onclick="openInspectorModalById('${item.id}')" class="cursor-pointer space-y-1.5 group">
            <img src="${item.thumb_url}" alt="${item.title}" class="w-full h-36 object-cover rounded-lg bg-black/40 group-hover:opacity-90 transition" />
            <div class="font-bold text-sm text-on-surface group-hover:text-amber-300 transition">${item.title} <span class="text-xs font-mono text-secondary">(${item.category})</span></div>
            <div class="text-xs font-mono text-sky-300 truncate">Creator: ${creator.display_name} • ${creator.email || "No Email"}</div>
            <div class="text-[10px] font-mono text-on-surface-variant">Click design to inspect or edit before approving</div>
          </div>
          <div class="flex items-center gap-2 pt-1">
            <button type="button" onclick="adminApproveDesign('${item.id}')"
              class="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition">
              Approve
            </button>
            <button type="button" onclick="adminDeleteDesign('${item.id}')"
              class="flex-1 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition">
              Reject &amp; Delete
            </button>
          </div>
        </div>
      `;
    }).join("");
  }

  // Admin Chat Monitor & EXP Services & Articles
  fetchAllUserMessagesAdmin().then(() => renderAdminUserChatsMonitor());
  renderAdminExpServices();
  renderAdminArticles();
}

function openInspectorModalById(designId) {
  const item = allDesigns.find(d => String(d.id) === String(designId));
  if (!item) return;
  const creator = profilesMap[item.user_id] || { display_name: "MNF Designer", contact: "N/A", avatar_url: "logo.jpg", badge: "None" };
  showShowcaseView();
  openInspectorModal(item, creator, cardSlideIndexes[item.id] || 0);
}

async function adminApproveDesign(designId) {
  if (!isAdminUser()) return;
  const { error } = await sb.from("designs").update({ status: "approved" }).eq("id", designId);
  if (!error) await fetchShowcaseData();
}

async function adminApproveInspectedDesign() {
  if (!isAdminUser() || !activeInspectedDesign) return;
  await adminApproveDesign(activeInspectedDesign.id);
  closeInspectorModal();
}

async function applyDesignPriorityMs(designId, ms, ownerOnly) {
  const untilIso = new Date(Date.now() + ms).toISOString();
  setDesignTimerMeta(designId, { priorityUntil: untilIso, priorityCleared: false });

  let query = sb.from("designs").update({ is_featured: true, priority_until: untilIso }).eq("id", designId);
  if (ownerOnly && currentSessionUser) query = query.eq("user_id", currentSessionUser.id);
  let res = await query;

  if (res.error) {
    let fallbackQuery = sb.from("designs").update({ is_featured: true }).eq("id", designId);
    if (ownerOnly && currentSessionUser) fallbackQuery = fallbackQuery.eq("user_id", currentSessionUser.id);
    res = await fallbackQuery;
  }

  await fetchShowcaseData();
  return !res.error;
}

async function adminGrantPrioritySubscription(designId) {
  if (!isAdminUser()) return;
  const val = Math.max(1, Number(document.getElementById(`prioVal_${designId}`)?.value || 1));
  const unit = document.getElementById(`prioUnit_${designId}`)?.value || "days";
  const ms = unit === "hours" ? val * 3600 * 1000 : val * 86400 * 1000;
  await applyDesignPriorityMs(designId, ms, false);
}

// ==================== Self-Service Promotion with MNF Coins ====================
const PROMOTE_PACKAGES = [
  { days: 3, cost: 1000, label: "3 Days Promo" },
  { days: 15, cost: 12000, label: "15 Days Promo" },
  { days: 30, cost: 20000, label: "30 Days Promo" }
];

function canPromoteActiveDesign() {
  if (!activeInspectedDesign || !currentSessionUser) return false;
  if (isAdminUser()) return true;
  const isOwner = String(currentSessionUser.id) === String(activeInspectedDesign.user_id);
  return isOwner && isProfileComplete() && !isDesignPriorityActive(activeInspectedDesign);
}

function updatePromoteButtonVisibility() {
  const btn = elById("modalPromoteBtn");
  if (!btn) return;
  btn.classList.toggle("hidden", !canPromoteActiveDesign());
}

function openPromoteDesignModal() {
  if (!activeInspectedDesign || !currentSessionUser) return;
  if (!isAdminUser() && !canPromoteActiveDesign()) return;

  const balance = getMnfCoins(currentProfile || { id: currentSessionUser.id });
  const balanceNote = elById("promoteDesignBalanceNote");
  if (balanceNote) {
    balanceNote.textContent = isAdminUser()
      ? "Admin Override — promote any design for free."
      : `Your balance: 💰 ${balance.toLocaleString()} MNF Coins`;
  }

  const packagesEl = elById("promoteDesignPackages");
  if (packagesEl) {
    packagesEl.innerHTML = PROMOTE_PACKAGES.map(pkg => `
      <div class="promo-package-card rounded-xl p-4 text-center space-y-1.5" onclick="confirmPromoteDesign(${pkg.days}, ${pkg.cost})">
        <div class="text-sm font-black text-amber-300">${pkg.label}</div>
        <div class="font-mono text-xs text-on-surface-variant">${isAdminUser() ? "Free (Admin)" : `${pkg.cost.toLocaleString()} MNF Coins`}</div>
      </div>
    `).join("");
  }

  setText("promoteDesignStatusMsg", "");
  const modal = elById("promoteDesignModal");
  if (modal) { modal.classList.remove("hidden"); modal.classList.add("flex"); }
}

function closePromoteDesignModal(e) {
  if (!e || e.target.id === "promoteDesignModal") {
    const modal = elById("promoteDesignModal");
    if (modal) { modal.classList.add("hidden"); modal.classList.remove("flex"); }
  }
}

async function confirmPromoteDesign(days, cost) {
  if (!activeInspectedDesign || !currentSessionUser) return;
  const designId = activeInspectedDesign.id;
  const msg = elById("promoteDesignStatusMsg");
  const ms = days * 86400 * 1000;

  if (isAdminUser()) {
    if (msg) msg.textContent = "Promoting...";
    const ok = await applyDesignPriorityMs(designId, ms, false);
    if (msg) msg.textContent = ok ? "Design promoted!" : "Failed to promote design.";
    if (ok) {
      setTimeout(() => {
        closePromoteDesignModal();
        if (activeInspectedDesign) openInspectorModal(activeInspectedDesign, activeInspectedCreator, modalSlideIndex);
      }, 600);
    }
    return;
  }

  if (!canPromoteActiveDesign()) return;
  const balance = getMnfCoins(currentProfile);
  if (balance < cost) {
    if (msg) msg.textContent = `Not enough MNF Coins. You need ${cost.toLocaleString()}, you have ${balance.toLocaleString()}.`;
    return;
  }

  if (msg) msg.textContent = "Promoting...";
  const deducted = await persistMnfCoins(currentSessionUser.id, balance - cost);
  if (!deducted) {
    if (msg) msg.textContent = "Failed to deduct coins.";
    return;
  }

  const ok = await applyDesignPriorityMs(designId, ms, true);
  renderNavControls();
  if (msg) msg.textContent = ok ? "Design promoted!" : "Coins deducted, but failed to activate promotion — contact Admin.";
  if (ok) {
    setTimeout(() => {
      closePromoteDesignModal();
      if (activeInspectedDesign) openInspectorModal(activeInspectedDesign, activeInspectedCreator, modalSlideIndex);
    }, 600);
  }
}

async function adminClearPriority(designId) {
  if (!isAdminUser()) return;
  setDesignTimerMeta(designId, { priorityUntil: null, priorityCleared: true });

  let res = await sb.from("designs").update({
    is_featured: false,
    priority_until: null
  }).eq("id", designId);

  if (res.error) {
    await sb.from("designs").update({ is_featured: false }).eq("id", designId);
  }

  await fetchShowcaseData();
}

async function adminDeleteDesign(designId) {
  if (!isAdminUser()) return;
  const { error } = await sb.from("designs").delete().eq("id", designId);
  if (!error) await fetchShowcaseData();
}

async function adminSetCreatorBadge(profileId, badge) {
  if (!isAdminUser() || !BADGES.includes(badge)) return;
  const { error } = await sb.from("profiles").update({ badge }).eq("id", profileId);
  if (!error) {
    if (currentProfile && currentProfile.id === profileId) {
      currentProfile.badge = badge;
      updateStudioProfileUI();
    }
    await fetchShowcaseData();
    renderNavControls();
  }
}

function adminSetCreatorBanner(profileId, banner) {
  if (!isAdminUser()) return;
  setCreatorExtras(profileId, { banner });
  if (currentSessionUser && currentSessionUser.id === profileId) updateStudioProfileUI();
  renderShowcase();
  renderAdminDashboard();
}

function adminSetCreatorNeon(profileId, neon) {
  if (!isAdminUser() || !NEON_STYLES.includes(neon)) return;
  setCreatorExtras(profileId, { neon });
  if (currentSessionUser && currentSessionUser.id === profileId) updateStudioProfileUI();
  renderShowcase();
  renderAdminDashboard();
}

function updateOwnerActionsVisibility() {
  const editBtn = document.getElementById("modalEditBtn");
  const removeBtn = document.getElementById("modalRemoveBtn");
  const approveBtn = document.getElementById("modalApproveBtn");
  if (!editBtn || !removeBtn || !approveBtn) return;

  const canManage = Boolean(
    currentSessionUser &&
    activeInspectedDesign &&
    (String(currentSessionUser.id) === String(activeInspectedDesign.user_id) || isAdminUser())
  );

  const canApprove = Boolean(
    isAdminUser() &&
    activeInspectedDesign &&
    activeInspectedDesign.status === "pending"
  );

  editBtn.classList.toggle("hidden", !canManage);
  removeBtn.classList.toggle("hidden", !canManage);
  approveBtn.classList.toggle("hidden", !canApprove);
}

function renderModalGallery() {
  const fullImgEl = elById("modalFullImage");
  const prevBtn = elById("modalPrevSlideBtn");
  const nextBtn = elById("modalNextSlideBtn");
  const dotsEl = elById("modalGalleryDots");
  const counterEl = elById("modalPhotoCounter");

  if (!modalImages.length) {
    if (fullImgEl) fullImgEl.removeAttribute("src");
    if (counterEl) counterEl.textContent = "0 / 0";
    if (prevBtn) prevBtn.classList.add("hidden");
    if (nextBtn) nextBtn.classList.add("hidden");
    if (dotsEl) { dotsEl.classList.add("hidden"); dotsEl.classList.remove("flex"); dotsEl.innerHTML = ""; }
    return;
  }

  modalSlideIndex = Math.min(Math.max(modalSlideIndex, 0), modalImages.length - 1);
  if (fullImgEl) fullImgEl.src = modalImages[modalSlideIndex];

  const hasMulti = modalImages.length > 1;
  if (prevBtn) prevBtn.classList.toggle("hidden", !hasMulti);
  if (nextBtn) nextBtn.classList.toggle("hidden", !hasMulti);
  if (dotsEl) {
    dotsEl.classList.toggle("hidden", !hasMulti);
    dotsEl.classList.toggle("flex", hasMulti);
    dotsEl.innerHTML = modalImages.map((_, idx) => `
      <button type="button" onclick="selectModalSlide(${idx})"
        class="w-2.5 h-2.5 rounded-full transition ${idx === modalSlideIndex ? "bg-secondary scale-110" : "bg-white/35 hover:bg-white/75"}"></button>
    `).join("");
  }
  if (counterEl) counterEl.textContent = `${modalSlideIndex + 1} / ${modalImages.length}`;
}

function stepModalSlide(delta) {
  if (modalImages.length <= 1) return;
  modalSlideIndex = (modalSlideIndex + delta + modalImages.length) % modalImages.length;
  resetZoom();
  renderModalGallery();
}

function selectModalSlide(idx) {
  if (idx < 0 || idx >= modalImages.length) return;
  modalSlideIndex = idx;
  resetZoom();
  renderModalGallery();
}

function openInspectorModal(item, creator, startIndex = 0) {
  if (!item) return;
  creator = creator || profilesMap[item.user_id] || { display_name: "MNF Creator", contact: "N/A", avatar_url: "logo.jpg", badge: "None" };

  activeInspectedDesign = item;
  activeInspectedCreator = creator;
  modalImages = getDesignImages(item);
  modalSlideIndex = Math.min(Math.max(startIndex || 0, 0), Math.max(modalImages.length - 1, 0));

  resetZoom();
  resetSubModes();

  const badge = creator.badge || "None";
  const extras = getCreatorExtras(item.user_id);
  const isPriority = isDesignPriorityActive(item);

  setClass("modalFullImage", `max-w-full max-h-[58vh] object-contain rounded-lg transition-transform duration-200 select-none ${getImgBannerFrameClass(extras.banner)}`);
  renderModalGallery();

  setText("modalCategoryBadge", item.category || "");
  setText("modalDesignTitle", toStylishDesignTitle(item.title || ""));
  setClass("modalDesignTitle", `text-2xl font-bold tracking-wide ${getDesignTitleRankClass(badge, item.user_id)}`);

  renderModalPriceBlock(item);
  setText("modalDesignDesc", toSansBold(item.description || ""));
  updateModalStarUI(item);

  showEl("modalPendingBadge", item.status === "pending");
  showEl("modalFeaturedBadge", isPriority);

  setClass("modalCreatorCardBox", `${getCreatorCardGlowClass(badge, item.user_id)} rounded-xl p-4 space-y-2.5`);
  setText("modalDesignerName", creator.display_name || "MNF Creator");
  setClass("modalDesignerName", `font-bold text-sm ${getEffectiveNeonClass(badge, item.user_id)} truncate`);
  setHtml("modalDesignerBadgeText", renderTitleGlowText(creator));
  setText("modalDesignerDiscord", creator.contact ? `Discord: ${creator.contact}` : "Discord: Not Listed");
  setSrc("modalDesignerAvatar", creator.avatar_url || "logo.jpg");
  setHtml("modalDesignerRoleFrame", renderRoleFrameOverlay(creator));

  updateOwnerActionsVisibility();
  updatePromoteButtonVisibility();

  const msgBtn = elById("creatorMessageBtn");
  if (msgBtn) {
    msgBtn.classList.remove("hidden");
  }

  const dlUrl = getDesignDownloadUrl(item);
  const dlWrap = elById("modalDownloadWrap");
  const dlLink = elById("modalDownloadLink");
  if (dlWrap) dlWrap.classList.toggle("hidden", !dlUrl);
  if (dlLink && dlUrl) dlLink.href = dlUrl;

  const modal = elById("inspectorModal");
  if (!modal) return;
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  setSiteFooterVisible(false);
}

function resetSubModes() {
  showEl("modalEditForm", false);
  showEl("modalDeleteConfirm", false);
  showEl("modalViewMode", true);
  setText("editStatusMsg", "");
  setText("deleteStatusMsg", "");
}

function openEditDesignMode() {
  if (!activeInspectedDesign) return;
  resetSubModes();
  document.getElementById("editDesignTitle").value = activeInspectedDesign.title || "";
  document.getElementById("editDesignPrice").value = activeInspectedDesign.price || "";
  document.getElementById("editDesignCategory").value = activeInspectedDesign.category || CATEGORIES[0];
  document.getElementById("editDesignDesc").value = activeInspectedDesign.description || "";
  document.getElementById("editDesignImage").value = "";

  const saveBtn = document.getElementById("saveEditBtn");
  saveBtn.textContent = (isAdminUser() && activeInspectedDesign.status === "pending")
    ? "Save & Approve Design"
    : "Save Changes";

  document.getElementById("modalViewMode").classList.add("hidden");
  document.getElementById("modalEditForm").classList.remove("hidden");
}

function cancelEditDesignMode() {
  resetSubModes();
}

function openDeleteConfirmMode() {
  if (!activeInspectedDesign) return;
  resetSubModes();
  document.getElementById("modalViewMode").classList.add("hidden");
  document.getElementById("modalDeleteConfirm").classList.remove("hidden");
}

function cancelDeleteConfirmMode() {
  resetSubModes();
}

async function confirmRemoveDesign() {
  if (!currentSessionUser || !activeInspectedDesign) return;

  const btn = document.getElementById("confirmRemoveBtn");
  const msg = document.getElementById("deleteStatusMsg");
  btn.disabled = true;
  msg.textContent = "Removing...";

  try {
    let query = sb.from("designs").delete().eq("id", activeInspectedDesign.id);
    if (!isAdminUser()) {
      query = query.eq("user_id", currentSessionUser.id);
    }

    const { error } = await query;
    if (error) throw error;

    await fetchShowcaseData();
    closeInspectorModal();
  } catch (err) {
    msg.textContent = err.message || "Failed to remove design.";
  } finally {
    btn.disabled = false;
  }
}

async function saveEditedDesign(e) {
  e.preventDefault();
  if (!currentSessionUser || !activeInspectedDesign) return;

  const btn = document.getElementById("saveEditBtn");
  const msg = document.getElementById("editStatusMsg");
  btn.disabled = true;
  msg.textContent = "Saving changes...";

  try {
    const existingImgs = getDesignImages(activeInspectedDesign);
    let finalImgs = existingImgs.length ? existingImgs : [activeInspectedDesign.thumb_url || activeInspectedDesign.full_url];
    let finalThumbs = getDesignCardThumbs(activeInspectedDesign);
    const newFiles = document.getElementById("editDesignImage").files;
    if (newFiles && newFiles.length > 0) {
      msg.textContent = "Uploading new images...";
      finalImgs = await uploadMultipleMedia(newFiles, "designs");
      msg.textContent = "Generating lightweight thumbnails...";
      finalThumbs = await uploadMultipleMedia(newFiles, "design-thumbs");
    }

    const updatedFields = {
      title: document.getElementById("editDesignTitle").value.trim(),
      price: document.getElementById("editDesignPrice").value.trim(),
      category: document.getElementById("editDesignCategory").value,
      description: document.getElementById("editDesignDesc").value.trim(),
      thumb_url: finalThumbs[0] || finalImgs[0],
      full_url: finalImgs[0],
      gallery_urls: finalImgs,
      gallery_thumb_urls: finalThumbs
    };

    if (isAdminUser() && activeInspectedDesign.status === "pending") {
      updatedFields.status = "approved";
    }

    let query = sb.from("designs").update(updatedFields).eq("id", activeInspectedDesign.id);
    if (!isAdminUser()) {
      query = query.eq("user_id", currentSessionUser.id);
    }

    let updateRes = await query;
    if (updateRes.error) {
      const fallbackFields = { ...updatedFields };
      delete fallbackFields.gallery_urls;
      delete fallbackFields.gallery_thumb_urls;
      let fallbackQuery = sb.from("designs").update(fallbackFields).eq("id", activeInspectedDesign.id);
      if (!isAdminUser()) {
        fallbackQuery = fallbackQuery.eq("user_id", currentSessionUser.id);
      }
      const retryRes = await fallbackQuery;
      if (retryRes.error) throw retryRes.error;
    }

    saveLocalGallery(activeInspectedDesign.id, finalImgs);
    saveLocalThumbGallery(activeInspectedDesign.id, finalThumbs);
    activeInspectedDesign = { ...activeInspectedDesign, ...updatedFields };
    await fetchShowcaseData();
    openInspectorModal(activeInspectedDesign, activeInspectedCreator, 0);
  } catch (err) {
    msg.textContent = err.message || "Failed to update design.";
  } finally {
    btn.disabled = false;
  }
}

function closeInspectorModal(e) {
  if (!e || e.target.id === "inspectorModal") {
    resetSubModes();
    activeInspectedDesign = null;
    modalImages = [];
    modalSlideIndex = 0;
    const modal = elById("inspectorModal");
    if (modal) {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }
    setSiteFooterVisible(true);
  }
}

function changeZoom(delta) {
  zoomLevel = Math.min(2.5, Math.max(0.75, +(zoomLevel + delta).toFixed(2)));
  const img = elById("modalFullImage");
  if (img) img.style.transform = `scale(${zoomLevel})`;
  setText("zoomLevelDisplay", `${Math.round(zoomLevel * 100)}%`);
}

function resetZoom() {
  zoomLevel = 1;
  const img = elById("modalFullImage");
  if (img) img.style.transform = "scale(1)";
  setText("zoomLevelDisplay", "100%");
}

// ==================== Promoted Designs Modal ====================
// ==================== Buy MNF Coins ====================
function getAdminProfileId() {
  const admin = Object.values(profilesMap).find(p => (p.email || "").toLowerCase() === ADMIN_EMAIL.toLowerCase());
  return admin ? admin.id : null;
}

function openBuyCoinsModal() {
  if (!currentSessionUser) {
    signInWithGoogle();
    return;
  }
  const modal = elById("buyCoinsModal");
  if (modal) { modal.classList.remove("hidden"); modal.classList.add("flex"); }
}

function closeBuyCoinsModal(e) {
  if (!e || e.target.id === "buyCoinsModal") {
    const modal = elById("buyCoinsModal");
    if (modal) { modal.classList.add("hidden"); modal.classList.remove("flex"); }
  }
}

function messageAdminForCoins() {
  const adminId = getAdminProfileId();
  if (!adminId) {
    showToast("Admin profile not found yet. Try again shortly.", 2500);
    return;
  }
  closeBuyCoinsModal();
  requireProfileBeforeMessage(() => openDirectMessage(adminId), { type: "message", recipientId: adminId });
}

// ==================== EXP SERVICES ====================
function showExpServicesSection() {
  const expSec = elById("expServicesSection");
  const catSec = elById("categoriesSection");
  const prioSec = elById("priorityGoldSection");
  const recentSec = elById("recentActivitySection");
  if (expSec) expSec.classList.remove("hidden");
  if (catSec) catSec.classList.add("hidden");
  if (prioSec) prioSec.classList.add("hidden");
  if (recentSec) recentSec.classList.add("hidden");
  renderExpServicesGrid();
}

function hideExpServicesSection() {
  const expSec = elById("expServicesSection");
  const catSec = elById("categoriesSection");
  const recentSec = elById("recentActivitySection");
  if (expSec) expSec.classList.add("hidden");
  if (catSec) catSec.classList.remove("hidden");
  if (recentSec) recentSec.classList.remove("hidden");
  renderShowcase();
}

function getExpServiceStars(item) {
  if (!item) return 0;
  const localMap = getDesignStarsMap();
  const key = `exp_${item.id}`;
  const dbStars = Number(item.stars ?? 0);
  if (localMap[key] !== undefined) return Math.max(dbStars, Number(localMap[key]) || 0);
  return Math.max(0, dbStars);
}

function isExpPriorityActive(item) {
  if (!item) return false;
  if (item.is_featured && !item.priority_until) return true;
  if (item.priority_until) return new Date(item.priority_until).getTime() > Date.now();
  return false;
}

function renderExpServicesGrid() {
  const grid = elById("expServicesGrid");
  if (!grid) return;

  const approved = allExpServices.filter(s => (s.status || "approved") === "approved");
  const sorted = approved.sort((a, b) => {
    const pa = isExpPriorityActive(a) ? 1 : 0;
    const pb = isExpPriorityActive(b) ? 1 : 0;
    if (pb !== pa) return pb - pa;
    return getExpServiceStars(b) - getExpServiceStars(a);
  });

  if (sorted.length === 0) {
    grid.innerHTML = `<div class="glass-card rounded-xl p-6 text-sm text-on-surface-variant col-span-full">No EXP service providers yet. Users with Exper role can post here.</div>`;
    return;
  }

  grid.innerHTML = sorted.map(item => {
    const creator = profilesMap[item.user_id] || { display_name: "Exper", avatar_url: "logo.jpg", badge: "Exper", contact: "N/A" };
    const badge = getPrimaryBadge(creator);
    const stars = getExpServiceStars(item);
    const isPriority = isExpPriorityActive(item);

    return `
      <div class="exp-service-card rounded-xl overflow-hidden p-5 space-y-3 ${isPriority ? "featured-card" : ""}">
        ${isPriority ? `<div class="luxury-promoted-badge inline-flex items-center gap-1">👑 PROMOTED</div>` : ""}
        <div class="flex items-center gap-3">
          <img src="${creator.avatar_url || 'logo.jpg'}" alt="${creator.display_name}" class="w-12 h-12 rounded-xl object-cover border border-emerald-400/50 shrink-0 bg-black/40" />
          <div class="min-w-0 space-y-0.5">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-bold text-sm ${getEffectiveNeonClass(badge, item.user_id)} truncate">${creator.display_name}</span>
              ${renderTitleGlowText(creator)}
            </div>
            <div class="text-[11px] font-mono text-sky-300 truncate">Discord: ${creator.contact || "N/A"}</div>
          </div>
        </div>
        <div class="flex items-center gap-3 text-sm">
          <span class="px-2.5 py-1 rounded-lg bg-emerald-400/15 border border-emerald-400/30 font-mono text-xs font-bold text-emerald-200">${escapeHtml(item.bio || "1 Round")}</span>
          <span class="font-mono font-black text-emerald-300">${Number(item.price || 0).toLocaleString()}</span>
          <span class="font-mono text-xs text-on-surface-variant">cash mnfclub</span>
        </div>
        <div class="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
          <span class="font-mono text-xs text-yellow-300 font-bold">★ ${stars}</span>
          <button type="button" onclick="event.stopPropagation(); requireProfileBeforeMessage(() => openDirectMessage('${item.user_id}'), { type: 'message', recipientId: '${item.user_id}' })" class="px-3 py-1 rounded-lg bg-sky-400 text-slate-950 font-mono text-xs font-black hover:bg-sky-300 transition">Message</button>
        </div>
      </div>
    `;
  }).join("");
}

async function copyExpServiceLink(userId) {
  const expItem = allExpServices.find(s => String(s.user_id) === String(userId));
  const link = generateExpServiceShortLink(expItem || { user_id: userId });
  await copyToClipboardWithToast(link, "Short Link Copied!");
}

function openExperPanel() {
  showShowcaseView();
  closePanels();
  const panel = elById("experPublishPanel");
  if (panel) {
    panel.classList.remove("hidden");
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function closeExperPanel() {
  const panel = elById("experPublishPanel");
  if (panel) panel.classList.add("hidden");
}

async function publishExpService(e) {
  e.preventDefault();
  if (!currentSessionUser) return;

  const btn = elById("experPublishBtn");
  const msg = elById("experPublishMsg");
  btn.disabled = true;
  msg.textContent = "Publishing...";

  try {
    const rounds = Number(elById("experRoundsInput")?.value || 1);
    const payload = {
      user_id: currentSessionUser.id,
      bio: `${rounds} Round${rounds > 1 ? "s" : ""}`,
      price: elById("experPriceInput").value.trim(),
      status: "approved",
      stars: 0,
      is_featured: false
    };

    const { error } = await sb.from("exp_services").upsert(payload, { onConflict: "user_id" });
    if (error) throw error;

    elById("experPublishForm").reset();
    msg.textContent = "EXP Service posted!";
    await fetchShowcaseData();
  } catch (err) {
    msg.textContent = err.message || "Failed to publish.";
  } finally {
    btn.disabled = false;
  }
}

// ==================== User-to-User Direct Messaging ====================
async function fetchUserMessages() {
  if (!currentSessionUser) return;
  try {
    const { data, error } = await sb
      .from("user_messages")
      .select("*")
      .or(`sender_id.eq.${currentSessionUser.id},receiver_id.eq.${currentSessionUser.id}`)
      .order("created_at", { ascending: true });
    if (!error && data) {
      allUserMessages = data;
    }
  } catch {}
}

function hasUnreadCustomerMessages() {
  if (!currentSessionUser) return false;
  const myId = currentSessionUser.id;
  const received = allUserMessages.filter(m => m.receiver_id === myId);
  if (received.length === 0) return false;
  try {
    const seenMap = JSON.parse(localStorage.getItem("mnf_dm_seen") || "{}");
    const lastReceived = received[received.length - 1];
    return seenMap[myId] !== lastReceived.id;
  } catch { return false; }
}

function markDmSeen() {
  if (!currentSessionUser) return;
  const myId = currentSessionUser.id;
  const received = allUserMessages.filter(m => m.receiver_id === myId);
  if (received.length === 0) return;
  try {
    const seenMap = JSON.parse(localStorage.getItem("mnf_dm_seen") || "{}");
    seenMap[myId] = received[received.length - 1].id;
    localStorage.setItem("mnf_dm_seen", JSON.stringify(seenMap));
  } catch {}
}

function openDirectMessageFromInspector() {
  if (!activeInspectedDesign) return;
  const creatorId = activeInspectedDesign.user_id;
  requireProfileBeforeMessage(() => {
    closeInspectorModal();
    openDirectMessage(creatorId);
  }, { type: "message", recipientId: creatorId });
}

function openDirectMessageFromPortfolio() {
  if (!activePortfolioCreatorId) return;
  const creatorId = activePortfolioCreatorId;
  requireProfileBeforeMessage(() => {
    openDirectMessage(creatorId);
  }, { type: "message", recipientId: creatorId });
}

async function openDirectMessage(recipientId) {
  if (!currentSessionUser || !recipientId) return;
  activeDmRecipientId = String(recipientId);
  dmPendingImageFile = null;
  showEl("dmImagePreviewWrap", false);

  const profile = profilesMap[recipientId] || { display_name: "User" };
  setText("dmChatTitle", `Chat with ${profile.display_name || "User"}`);
  setText("dmChatSubtitle", profile.contact ? `Discord: ${profile.contact}` : "Direct Message");

  const input = elById("dmChatInput");
  if (input) input.value = "";

  const modal = elById("directMessageModal");
  if (modal) { modal.classList.remove("hidden"); modal.classList.add("flex"); }

  await fetchUserMessages();
  renderDmMessages();
}

function renderDmMessages() {
  const box = elById("dmMessagesBox");
  if (!box || !activeDmRecipientId || !currentSessionUser) return;

  const myId = currentSessionUser.id;
  const otherId = activeDmRecipientId;
  const threadMsgs = allUserMessages.filter(m =>
    (m.sender_id === myId && m.receiver_id === otherId) ||
    (m.sender_id === otherId && m.receiver_id === myId)
  );

  if (threadMsgs.length === 0) {
    box.innerHTML = `<div class="text-xs font-mono text-on-surface-variant text-center py-8">No messages yet. Start the conversation!</div>`;
    return;
  }

  box.innerHTML = threadMsgs.map(m => {
    const isMine = m.sender_id === myId;
    const senderName = isMine ? "You" : (profilesMap[m.sender_id]?.display_name || "User");
    const imgHtml = m.image_url ? `<img src="${m.image_url}" class="chat-img-preview mt-1" onclick="window.open(this.src, '_blank')" />` : "";
    return `
      <div class="flex flex-col ${isMine ? "items-end" : "items-start"}">
        <div class="max-w-[82%] rounded-2xl px-3.5 py-2 text-xs ${isMine ? "bg-sky-400/20 border border-sky-400/50 text-sky-100" : "bg-surface-container-high border border-white/10 text-on-surface"}">
          <div class="font-mono text-[10px] mb-0.5 ${isMine ? "text-sky-300 font-bold" : "text-emerald-300"}">${senderName}</div>
          ${m.message ? `<div class="leading-relaxed break-words">${escapeHtml(m.message)}</div>` : ""}
          ${imgHtml}
        </div>
      </div>
    `;
  }).join("");

  box.scrollTop = box.scrollHeight;
}

async function sendDirectMessage(e) {
  e.preventDefault();
  if (!currentSessionUser || !activeDmRecipientId) return;

  const input = elById("dmChatInput");
  const btn = elById("sendDmBtn");
  const text = (input?.value || "").trim();

  if (!text && !dmPendingImageFile) return;

  btn.disabled = true;
  try {
    let imageUrl = null;
    if (dmPendingImageFile) {
      imageUrl = await uploadMedia(dmPendingImageFile, "chat-images");
      dmPendingImageFile = null;
      showEl("dmImagePreviewWrap", false);
    }

    const { error } = await sb.from("user_messages").insert({
      sender_id: currentSessionUser.id,
      receiver_id: activeDmRecipientId,
      message: text || null,
      image_url: imageUrl
    });
    if (error) throw error;

    if (input) input.value = "";
    await fetchUserMessages();
    renderDmMessages();
  } catch (err) {
    alert(err.message || "Failed to send message.");
  } finally {
    btn.disabled = false;
  }
}

function handleDmImageSelect(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) { alert("Please select an image file."); return; }
  if (file.size > 5 * 1024 * 1024) { alert("Image must be under 5MB."); return; }
  dmPendingImageFile = file;
  const preview = elById("dmImagePreview");
  if (preview) preview.src = URL.createObjectURL(file);
  showEl("dmImagePreviewWrap", true);
}

function clearDmImagePreview() {
  dmPendingImageFile = null;
  showEl("dmImagePreviewWrap", false);
  const input = elById("dmImageInput");
  if (input) input.value = "";
}

function handleClipboardPaste(e) {
  const dmModal = elById("directMessageModal");
  if (!dmModal || dmModal.classList.contains("hidden")) return;

  const items = e.clipboardData?.items;
  if (!items) return;

  for (const item of items) {
    if (item.type.startsWith("image/")) {
      e.preventDefault();
      const file = item.getAsFile();
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) { alert("Pasted image must be under 5MB."); return; }
      dmPendingImageFile = file;
      const preview = elById("dmImagePreview");
      if (preview) preview.src = URL.createObjectURL(file);
      showEl("dmImagePreviewWrap", true);
      return;
    }
  }
}

function closeDirectMessageModal(e) {
  if (!e || e.target.id === "directMessageModal") {
    activeDmRecipientId = null;
    dmPendingImageFile = null;
    const modal = elById("directMessageModal");
    if (modal) { modal.classList.add("hidden"); modal.classList.remove("flex"); }
  }
}

// ==================== Customer Inbox (All Users) ====================
function isUserOnline(userId) {
  const recentCutoff = Date.now() - 15 * 60 * 1000;
  return allUserMessages.some(m =>
    (m.sender_id === userId) &&
    new Date(m.created_at).getTime() > recentCutoff
  );
}

function getUnreadCountFrom(senderId) {
  if (!currentSessionUser) return 0;
  const myId = currentSessionUser.id;
  const received = allUserMessages.filter(m => m.sender_id === senderId && m.receiver_id === myId);
  if (received.length === 0) return 0;
  try {
    const seenMap = JSON.parse(localStorage.getItem("mnf_dm_thread_seen") || "{}");
    const lastSeenId = seenMap[`${myId}_${senderId}`];
    if (!lastSeenId) return received.length;
    const idx = received.findIndex(m => m.id === lastSeenId);
    if (idx < 0) return received.length;
    return received.length - idx - 1;
  } catch { return 0; }
}

function markThreadSeen(otherId) {
  if (!currentSessionUser) return;
  const myId = currentSessionUser.id;
  const received = allUserMessages.filter(m => m.sender_id === otherId && m.receiver_id === myId);
  if (received.length === 0) return;
  try {
    const seenMap = JSON.parse(localStorage.getItem("mnf_dm_thread_seen") || "{}");
    seenMap[`${myId}_${otherId}`] = received[received.length - 1].id;
    localStorage.setItem("mnf_dm_thread_seen", JSON.stringify(seenMap));
  } catch {}
}

function openCustomerInbox() {
  if (!currentSessionUser) return;
  markDmSeen();
  updateChatFabVisibility();

  const myId = currentSessionUser.id;
  const allUserIds = Object.keys(profilesMap).filter(uid => uid !== myId);

  const withMessages = new Set();
  allUserMessages.forEach(m => {
    if (m.sender_id === myId) withMessages.add(m.receiver_id);
    if (m.receiver_id === myId) withMessages.add(m.sender_id);
  });

  const sorted = allUserIds.sort((a, b) => {
    const hasA = withMessages.has(a) ? 1 : 0;
    const hasB = withMessages.has(b) ? 1 : 0;
    if (hasB !== hasA) return hasB - hasA;

    const threadA = allUserMessages.filter(m =>
      (m.sender_id === a && m.receiver_id === myId) || (m.sender_id === myId && m.receiver_id === a)
    );
    const threadB = allUserMessages.filter(m =>
      (m.sender_id === b && m.receiver_id === myId) || (m.sender_id === myId && m.receiver_id === b)
    );
    const lastA = threadA.length ? new Date(threadA[threadA.length - 1].created_at).getTime() : 0;
    const lastB = threadB.length ? new Date(threadB[threadB.length - 1].created_at).getTime() : 0;
    if (lastB !== lastA) return lastB - lastA;

    return (profilesMap[a]?.display_name || "").localeCompare(profilesMap[b]?.display_name || "");
  });

  const listEl = elById("customerInboxList");
  if (!listEl) return;

  if (sorted.length === 0) {
    listEl.innerHTML = `<div class="text-xs font-mono text-on-surface-variant text-center py-8">No registered users yet.</div>`;
  } else {
    listEl.innerHTML = sorted.map(uid => {
      const profile = profilesMap[uid] || { display_name: "User", avatar_url: "logo.jpg" };
      const online = isUserOnline(uid);
      const unread = getUnreadCountFrom(uid);

      const threadMsgs = allUserMessages.filter(m =>
        (m.sender_id === uid && m.receiver_id === myId) ||
        (m.sender_id === myId && m.receiver_id === uid)
      );
      const lastMsg = threadMsgs[threadMsgs.length - 1];
      const lastMsgText = lastMsg ? escapeHtml(lastMsg.message || "(image)") : "No messages yet";

      return `
        <div onclick="closeCustomerInbox(); markThreadSeen('${uid}'); requireProfileBeforeMessage(() => openDirectMessage('${uid}'))"
          class="bg-surface-container-low border ${unread > 0 ? "border-sky-400/60" : "border-emerald-400/30"} hover:border-emerald-300 rounded-xl p-3.5 flex items-center gap-3 cursor-pointer transition">
          <div class="relative shrink-0">
            <img src="${profile.avatar_url || 'logo.jpg'}" alt="${profile.display_name}" class="w-10 h-10 rounded-lg object-cover border border-emerald-400/40" />
            <span class="status-dot ${online ? "online" : "offline"} absolute -bottom-0.5 -right-0.5 ring-2 ring-surface-container-low"></span>
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <span class="font-bold text-sm text-on-surface truncate">${profile.display_name || "User"}</span>
              ${unread > 0 ? `<span class="w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">${unread}</span>` : ""}
            </div>
            <div class="text-xs text-on-surface-variant truncate">${lastMsgText}</div>
          </div>
          <span class="text-[10px] font-mono ${online ? "text-emerald-300" : "text-on-surface-variant"} shrink-0">${online ? "Online" : "Offline"}</span>
        </div>
      `;
    }).join("");
  }

  const modal = elById("customerInboxModal");
  if (modal) { modal.classList.remove("hidden"); modal.classList.add("flex"); }
}

function closeCustomerInbox(e) {
  if (!e || e.target.id === "customerInboxModal") {
    const modal = elById("customerInboxModal");
    if (modal) { modal.classList.add("hidden"); modal.classList.remove("flex"); }
  }
}

// ==================== Notification Bar ====================
function updateNotificationBar() {
  const bar = elById("bottomNotificationBar");
  const text = elById("notifBarText");
  if (!bar || !text || !currentSessionUser) {
    if (bar) bar.classList.add("hidden");
    return;
  }

  const hasCustomerMsg = hasUnreadCustomerMessages();

  if (hasCustomerMsg) {
    text.textContent = "New message received";
    bar.classList.remove("hidden");
  } else {
    bar.classList.add("hidden");
  }
}

function dismissNotificationBar() {
  const bar = elById("bottomNotificationBar");
  if (bar) bar.classList.add("hidden");
}

// ==================== Admin Chat Monitor ====================
function renderAdminUserChatsMonitor() {
  const container = elById("adminUserChatsList");
  const badge = elById("adminUserChatsCountBadge");
  if (!container) return;

  const threadMap = {};
  allUserMessages.forEach(m => {
    const key = [m.sender_id, m.receiver_id].sort().join("_");
    if (!threadMap[key]) threadMap[key] = [];
    threadMap[key].push(m);
  });

  const threads = Object.entries(threadMap).sort((a, b) => {
    const lastA = a[1][a[1].length - 1]?.created_at || "";
    const lastB = b[1][b[1].length - 1]?.created_at || "";
    return new Date(lastB) - new Date(lastA);
  });

  if (badge) badge.textContent = `${threads.length} Threads`;

  if (threads.length === 0) {
    container.innerHTML = `<div class="text-xs text-on-surface-variant font-mono p-4 bg-surface-container-low rounded-xl">No user-to-user chats found.</div>`;
    return;
  }

  container.innerHTML = threads.map(([key, msgs]) => {
    const ids = key.split("_");
    const p1 = profilesMap[ids[0]] || { display_name: "User 1", avatar_url: "logo.jpg" };
    const p2 = profilesMap[ids[1]] || { display_name: "User 2", avatar_url: "logo.jpg" };
    const lastMsg = msgs[msgs.length - 1];
    return `
      <div ondblclick="openAdminChatViewer('${key}')"
        class="bg-surface-container-low border border-orange-400/30 hover:border-orange-300 rounded-xl p-4 space-y-2 cursor-pointer select-none transition">
        <div class="flex items-center gap-2">
          <img src="${p1.avatar_url || 'logo.jpg'}" class="w-8 h-8 rounded-lg object-cover border border-orange-400/30 shrink-0" />
          <span class="text-xs font-bold text-on-surface truncate">${p1.display_name}</span>
          <span class="text-xs text-on-surface-variant">↔</span>
          <img src="${p2.avatar_url || 'logo.jpg'}" class="w-8 h-8 rounded-lg object-cover border border-orange-400/30 shrink-0" />
          <span class="text-xs font-bold text-on-surface truncate">${p2.display_name}</span>
        </div>
        <div class="text-xs text-on-surface-variant line-clamp-1 bg-black/25 rounded-lg p-2">
          ${escapeHtml(lastMsg?.message || "(image)")}
        </div>
        <div class="flex items-center justify-between gap-2">
          <span class="text-[10px] font-mono text-orange-300/80">${msgs.length} messages • Double-click to view</span>
          <button type="button" onclick="event.stopPropagation(); adminDeleteThread('${key}')"
            class="px-2 py-0.5 rounded-lg bg-red-950/60 border border-red-500/40 text-red-300 font-mono text-[10px] font-bold hover:bg-red-900/50 transition">
            Delete Thread
          </button>
        </div>
      </div>
    `;
  }).join("");
}

function openAdminChatViewer(threadKey) {
  if (!isAdminUser()) return;
  const ids = threadKey.split("_");
  const p1 = profilesMap[ids[0]] || { display_name: "User 1" };
  const p2 = profilesMap[ids[1]] || { display_name: "User 2" };

  setText("adminChatViewerTitle", `${p1.display_name} ↔ ${p2.display_name}`);
  setText("adminChatViewerSubtitle", "Admin read-only view of this conversation");

  const msgs = allUserMessages.filter(m => {
    const key = [m.sender_id, m.receiver_id].sort().join("_");
    return key === threadKey;
  });

  const box = elById("adminChatViewerMessages");
  if (box) {
    const threadKey = [ids[0], ids[1]].sort().join("_");
    box.innerHTML = msgs.map(m => {
      const sender = profilesMap[m.sender_id] || { display_name: "User" };
      const imgHtml = m.image_url ? `<img src="${m.image_url}" class="chat-img-preview mt-1" />` : "";
      return `
        <div class="flex flex-col items-start group">
          <div class="max-w-[85%] rounded-2xl px-3.5 py-2 text-xs bg-surface-container-high border border-white/10 text-on-surface relative">
            <div class="font-mono text-[10px] mb-0.5 text-orange-300 font-bold">${sender.display_name}</div>
            ${m.message ? `<div class="leading-relaxed break-words">${escapeHtml(m.message)}</div>` : ""}
            ${imgHtml}
            <button type="button" onclick="adminDeleteSingleMessage('${m.id}'); this.closest('.group').remove();"
              class="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] items-center justify-center hidden group-hover:flex transition" title="Delete message">✕</button>
          </div>
        </div>
      `;
    }).join("");
    box.scrollTop = box.scrollHeight;
  }

  const modal = elById("adminChatViewerModal");
  if (modal) { modal.classList.remove("hidden"); modal.classList.add("flex"); }
}

function closeAdminChatViewer(e) {
  if (!e || e.target.id === "adminChatViewerModal") {
    const modal = elById("adminChatViewerModal");
    if (modal) { modal.classList.add("hidden"); modal.classList.remove("flex"); }
  }
}

// ==================== Monthly Cleanup ====================
async function confirmMonthlyCleanup(type) {
  if (!isAdminUser()) return;
  if (!confirm("Delete all user chat logs older than 30 days? This cannot be undone.")) return;

  const cutoff = new Date(Date.now() - 30 * 86400 * 1000).toISOString();

  try {
    const { error } = await sb.from("user_messages").delete().lt("created_at", cutoff);
    if (error) throw error;
    showToast("Cleaned up user chats older than 30 days.");
    await fetchAllUserMessagesAdmin();
    renderAdminUserChatsMonitor();
  } catch (err) {
    showToast(err.message || "Cleanup failed.", 3000);
  }
}

async function adminDeleteThread(threadKey) {
  if (!isAdminUser()) return;
  if (!confirm("Delete this entire conversation thread? This cannot be undone.")) return;
  const ids = threadKey.split("_");
  try {
    const msgs = allUserMessages.filter(m => {
      const key = [m.sender_id, m.receiver_id].sort().join("_");
      return key === threadKey;
    });
    for (const m of msgs) {
      await sb.from("user_messages").delete().eq("id", m.id);
    }
    showToast(`Deleted ${msgs.length} messages from thread.`);
    await fetchAllUserMessagesAdmin();
    renderAdminUserChatsMonitor();
  } catch (err) {
    showToast(err.message || "Failed to delete thread.", 3000);
  }
}

async function adminDeleteSingleMessage(msgId) {
  if (!isAdminUser()) return;
  try {
    const { error } = await sb.from("user_messages").delete().eq("id", msgId);
    if (error) throw error;
    allUserMessages = allUserMessages.filter(m => m.id !== msgId);
    showToast("Message deleted.");
  } catch (err) {
    showToast(err.message || "Failed to delete message.", 3000);
  }
}

// ==================== Admin: Click-to-Edit Creator Profile ====================
function adminOpenCreatorProfile(profileId) {
  if (!isAdminUser() || !profileId) return;
  showShowcaseView();
  openCreatorPortfolio(profileId, true);
}

async function adminEditCreatorName(profileId) {
  if (!isAdminUser()) return;
  const profile = profilesMap[profileId];
  if (!profile) return;

  const newName = prompt("Edit creator display name:", profile.display_name || "");
  if (newName === null || newName.trim() === "") return;

  const { error } = await sb.from("profiles").update({ display_name: newName.trim() }).eq("id", profileId);
  if (!error) {
    profilesMap[profileId].display_name = newName.trim();
    if (currentProfile && currentProfile.id === profileId) {
      currentProfile.display_name = newName.trim();
      updateStudioProfileUI();
    }
    renderAdminDashboard();
    renderShowcase();
  }
}

// ==================== Admin: Multi-Badge Toggle ====================
async function adminToggleCreatorBadge(profileId, badge) {
  if (!isAdminUser() || !BADGES.includes(badge)) return;
  const profile = profilesMap[profileId];
  if (!profile) return;

  const currentBadges = getProfileBadges(profile);

  if (badge === "None") {
    await sb.from("profiles").update({ badge: "None" }).eq("id", profileId);
    profilesMap[profileId].badge = "None";
  } else {
    const idx = currentBadges.indexOf(badge);
    if (idx >= 0) {
      currentBadges.splice(idx, 1);
    } else {
      currentBadges.push(badge);
    }
    const newBadge = currentBadges.length > 0 ? currentBadges.join(",") : "None";
    await sb.from("profiles").update({ badge: newBadge }).eq("id", profileId);
    profilesMap[profileId].badge = newBadge;
  }

  if (currentProfile && currentProfile.id === profileId) {
    currentProfile.badge = profilesMap[profileId].badge;
    updateStudioProfileUI();
  }
  await fetchShowcaseData();
  renderNavControls();
}

// ==================== Admin: Fetch All User Messages for Monitor ====================
async function fetchAllUserMessagesAdmin() {
  if (!isAdminUser()) return;
  try {
    const { data, error } = await sb.from("user_messages").select("*").order("created_at", { ascending: true });
    if (!error && data) allUserMessages = data;
  } catch {}
}

// ==================== Admin: EXP Services Management ====================
function renderAdminExpServices() {
  const container = elById("adminExpServicesList");
  const badge = elById("adminExpCountBadge");
  const query = (elById("adminExpSearchInput")?.value || "").trim().toLowerCase();
  if (!container) return;

  const filtered = allExpServices.filter(s => {
    if (!query) return true;
    const creator = profilesMap[s.user_id] || {};
    return (s.bio || "").toLowerCase().includes(query)
      || (creator.display_name || "").toLowerCase().includes(query);
  });

  if (badge) badge.textContent = `${filtered.length} Services`;

  if (filtered.length === 0) {
    container.innerHTML = `<div class="text-xs text-on-surface-variant font-mono p-4 bg-surface-container-low rounded-xl">No EXP services found.</div>`;
    return;
  }

  container.innerHTML = filtered.map(item => {
    const creator = profilesMap[item.user_id] || { display_name: "Exper", email: "N/A" };
    const stars = getExpServiceStars(item);
    const isFeat = isExpPriorityActive(item);

    return `
      <div class="bg-surface-container-low border ${isFeat ? "border-amber-400/70" : "border-emerald-400/30"} rounded-xl p-4 space-y-3">
        <div class="flex items-center gap-3">
          <img src="${creator.avatar_url || 'logo.jpg'}" class="w-10 h-10 rounded-lg object-cover border border-emerald-400/40 shrink-0" />
          <div class="min-w-0">
            <div class="font-bold text-sm text-on-surface truncate">${creator.display_name}</div>
            <div class="text-[11px] font-mono text-on-surface-variant">${Number(item.price || 0).toLocaleString()} cash mnfclub • ★ ${stars}</div>
            <div class="text-[11px] font-mono text-emerald-300">${escapeHtml(item.bio || "1 Round")}</div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 flex-wrap pt-2 border-t border-white/5">
          <input id="expPrioVal_${item.id}" type="number" min="1" max="365" value="3"
            class="w-14 rounded-lg bg-surface-container border border-white/15 px-2 py-1 text-xs font-mono text-on-surface focus:border-emerald-400 focus:ring-0 outline-none" />
          <select id="expPrioUnit_${item.id}"
            class="rounded-lg bg-surface-container border border-white/15 px-2 py-1 text-xs font-mono text-on-surface focus:border-emerald-400 focus:ring-0 outline-none">
            <option value="hours">Hours</option>
            <option value="days" selected>Days</option>
          </select>
          <button type="button" onclick="adminGrantExpPriority('${item.id}')"
            class="px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 font-mono text-xs font-black hover:brightness-110 transition">
            👑 Priority
          </button>
          ${isFeat ? `<button type="button" onclick="adminClearExpPriority('${item.id}')" class="px-2 py-1 rounded-lg bg-surface-container-high border border-amber-400/35 text-amber-300 font-mono text-xs font-bold">Stop</button>` : ""}
          <button type="button" onclick="adminDeleteExpService('${item.id}')"
            class="px-2 py-1 rounded-lg bg-red-950/60 border border-red-500/40 text-red-300 text-xs font-bold">
            Remove
          </button>
        </div>
        <div class="flex items-center gap-1.5 flex-wrap">
          <button type="button" onclick="adminAdjustExpStars('${item.id}', 1)" class="px-2 py-0.5 rounded bg-yellow-400/20 border border-yellow-400/30 text-yellow-200 font-mono text-[11px] font-bold">+1★</button>
          <button type="button" onclick="adminAdjustExpStars('${item.id}', 5)" class="px-2 py-0.5 rounded bg-yellow-400/20 border border-yellow-400/30 text-yellow-200 font-mono text-[11px] font-bold">+5★</button>
          <input id="expExactStars_${item.id}" type="number" min="0" value="${stars}"
            class="w-16 rounded bg-surface-container border border-white/15 px-2 py-0.5 text-[11px] font-mono text-on-surface focus:border-yellow-400 focus:ring-0 outline-none" />
          <button type="button" onclick="adminSetExpExactStars('${item.id}')" class="px-2 py-0.5 rounded bg-yellow-400 text-slate-950 font-mono text-[11px] font-black">Set★</button>
        </div>
      </div>
    `;
  }).join("");
}

async function adminGrantExpPriority(expId) {
  if (!isAdminUser()) return;
  const val = Math.max(1, Number(elById(`expPrioVal_${expId}`)?.value || 1));
  const unit = elById(`expPrioUnit_${expId}`)?.value || "days";
  const ms = unit === "hours" ? val * 3600 * 1000 : val * 86400 * 1000;
  const untilIso = new Date(Date.now() + ms).toISOString();
  await sb.from("exp_services").update({ is_featured: true, priority_until: untilIso }).eq("id", expId);
  await fetchShowcaseData();
}

async function adminClearExpPriority(expId) {
  if (!isAdminUser()) return;
  await sb.from("exp_services").update({ is_featured: false, priority_until: null }).eq("id", expId);
  await fetchShowcaseData();
}

async function adminDeleteExpService(expId) {
  if (!isAdminUser()) return;
  await sb.from("exp_services").delete().eq("id", expId);
  await fetchShowcaseData();
}

async function adminAdjustExpStars(expId, delta) {
  if (!isAdminUser()) return;
  const item = allExpServices.find(s => String(s.id) === String(expId));
  if (!item) return;
  const current = getExpServiceStars(item);
  const next = Math.max(0, current + Number(delta || 0));
  try {
    const map = getDesignStarsMap();
    map[`exp_${expId}`] = next;
    localStorage.setItem("mnf_design_stars", JSON.stringify(map));
  } catch {}
  await sb.from("exp_services").update({ stars: next }).eq("id", expId);
  await fetchShowcaseData();
}

async function adminSetExpExactStars(expId) {
  if (!isAdminUser()) return;
  const input = elById(`expExactStars_${expId}`);
  if (!input) return;
  const next = Math.max(0, Number(input.value || 0));
  try {
    const map = getDesignStarsMap();
    map[`exp_${expId}`] = next;
    localStorage.setItem("mnf_design_stars", JSON.stringify(map));
  } catch {}
  await sb.from("exp_services").update({ stars: next }).eq("id", expId);
  await fetchShowcaseData();
}

// ==================== Admin Articles / News ====================
function getArticles() {
  try { return JSON.parse(localStorage.getItem("mnf_articles") || "[]"); } catch { return []; }
}

function saveArticles(articles) {
  localStorage.setItem("mnf_articles", JSON.stringify(articles));
}

function getVisibleArticles() {
  const now = Date.now();
  return getArticles().filter(a => {
    if (a.expiresAt && new Date(a.expiresAt).getTime() <= now) return false;
    return true;
  });
}

function publishArticle(headline, body, imageUrl, mode, durationHours) {
  if (!isAdminUser()) return;
  const articles = getArticles();
  const article = {
    id: `art_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    headline: headline.trim(),
    body: body.trim(),
    imageUrl: imageUrl || "",
    mode,
    expiresAt: mode === "timed" && durationHours > 0 ? new Date(Date.now() + durationHours * 3600 * 1000).toISOString() : null,
    createdAt: new Date().toISOString()
  };
  articles.unshift(article);
  saveArticles(articles);
  renderArticlesPublic();
  renderAdminArticles();
}

function deleteArticle(articleId) {
  if (!isAdminUser()) return;
  const articles = getArticles().filter(a => a.id !== articleId);
  saveArticles(articles);
  renderArticlesPublic();
  renderAdminArticles();
}

function renderArticlesPublic() {
  const container = elById("articlesSection");
  if (!container) return;
  const visible = getVisibleArticles();
  if (visible.length === 0) {
    container.classList.add("hidden");
    container.innerHTML = "";
    return;
  }
  container.classList.remove("hidden");
  container.innerHTML = `
    <div class="max-w-7xl mx-auto px-4 md:px-8 space-y-6">
      <div class="flex items-center gap-2 border-b border-secondary/20 pb-3">
        <span class="material-symbols-outlined text-secondary text-xl">newspaper</span>
        <h2 class="text-2xl font-black text-secondary">News &amp; Updates</h2>
      </div>
      ${visible.map(a => `
        <article class="glass-card rounded-2xl overflow-hidden border border-secondary/25">
          ${a.imageUrl ? `<img src="${a.imageUrl}" alt="${escapeHtml(a.headline)}" class="w-full h-48 md:h-64 object-cover" loading="lazy" decoding="async" />` : ""}
          <div class="p-6 space-y-2">
            <h3 class="text-xl md:text-2xl font-black text-on-surface">${escapeHtml(a.headline)}</h3>
            <time class="text-xs font-mono text-on-surface-variant block">${new Date(a.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</time>
            <div class="text-sm text-on-surface-variant leading-relaxed whitespace-pre-line">${escapeHtml(a.body)}</div>
            ${a.expiresAt ? `<div class="text-[11px] font-mono text-tertiary">Expires: ${formatRemainingTime(new Date(a.expiresAt).getTime())}</div>` : ""}
          </div>
        </article>
      `).join("")}
    </div>
  `;
}

function renderAdminArticles() {
  const container = elById("adminArticlesList");
  if (!container) return;
  const articles = getArticles();
  const badge = elById("adminArticlesCountBadge");
  if (badge) badge.textContent = `${articles.length} Articles`;

  if (articles.length === 0) {
    container.innerHTML = `<div class="text-xs text-on-surface-variant font-mono p-4 bg-surface-container-low rounded-xl">No articles published yet.</div>`;
    return;
  }
  container.innerHTML = articles.map(a => {
    const isExpired = a.expiresAt && new Date(a.expiresAt).getTime() <= Date.now();
    return `
      <div class="bg-surface-container-low border ${isExpired ? "border-red-500/30" : "border-secondary/30"} rounded-xl p-4 space-y-2">
        ${a.imageUrl ? `<img src="${a.imageUrl}" class="w-full h-24 object-cover rounded-lg" />` : ""}
        <div class="font-bold text-sm text-on-surface">${escapeHtml(a.headline)}</div>
        <div class="text-xs text-on-surface-variant line-clamp-2">${escapeHtml(a.body)}</div>
        <div class="flex items-center justify-between gap-2 pt-1 border-t border-white/5">
          <span class="text-[10px] font-mono text-on-surface-variant">${a.mode === "timed" ? (isExpired ? "Expired" : formatRemainingTime(new Date(a.expiresAt).getTime())) : "Permanent"}</span>
          <button type="button" onclick="deleteArticle('${a.id}')"
            class="px-2.5 py-1 rounded-lg bg-red-950/60 border border-red-500/40 text-red-300 font-mono text-xs font-bold hover:bg-red-900/50 transition">
            Delete
          </button>
        </div>
      </div>
    `;
  }).join("");
}

function handleArticlePublish(e) {
  e.preventDefault();
  const headline = elById("articleHeadlineInput")?.value || "";
  const body = elById("articleBodyInput")?.value || "";
  const imageUrl = elById("articleImageUrlInput")?.value || "";
  const mode = elById("articleModeSelect")?.value || "permanent";
  const hours = Number(elById("articleDurationInput")?.value || 24);

  if (!headline.trim()) { showToast("Headline is required."); return; }
  if (!body.trim()) { showToast("Body is required."); return; }

  publishArticle(headline, body, imageUrl, mode, hours);
  showToast("Article published!");
  elById("adminArticleForm")?.reset();
  toggleArticleDurationInput();
}

function toggleArticleDurationInput() {
  const mode = elById("articleModeSelect")?.value || "permanent";
  const wrap = elById("articleDurationWrap");
  if (wrap) wrap.classList.toggle("hidden", mode !== "timed");
}

// ==================== Bulk Category Discount ====================
function renderBulkDiscountPanel() {
  const container = elById("bulkDiscountCreatorsList");
  const cat = elById("bulkDiscountCategorySelect")?.value;
  if (!container || !cat) return;

  const designsInCat = allDesigns.filter(d => d.category === cat);
  const creatorIds = [...new Set(designsInCat.map(d => d.user_id))];

  if (creatorIds.length === 0) {
    container.innerHTML = `<div class="text-xs text-on-surface-variant font-mono p-3">No creators found in "${cat}".</div>`;
    return;
  }

  container.innerHTML = creatorIds.map(uid => {
    const p = profilesMap[uid] || { display_name: "Creator", avatar_url: "logo.jpg" };
    const count = designsInCat.filter(d => d.user_id === uid).length;
    return `
      <label class="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer transition">
        <input type="checkbox" class="bulk-discount-check w-4 h-4 rounded bg-surface-container-low border border-white/15 text-emerald-400 focus:ring-0 cursor-pointer" value="${uid}" checked />
        <img src="${p.avatar_url || 'logo.jpg'}" class="w-8 h-8 rounded-lg object-cover border border-emerald-400/30 shrink-0" />
        <div class="min-w-0">
          <div class="font-bold text-xs text-on-surface truncate">${p.display_name}</div>
          <div class="text-[10px] font-mono text-on-surface-variant">${count} design${count !== 1 ? "s" : ""} in ${cat}</div>
        </div>
      </label>
    `;
  }).join("");
}

async function applyBulkCategoryDiscount() {
  if (!isAdminUser()) return;
  const cat = elById("bulkDiscountCategorySelect")?.value;
  const pct = Math.min(100, Math.max(1, Math.round(Number(elById("bulkDiscountPctInput")?.value || 0))));
  if (!cat || !pct) { showToast("Select category and enter percentage."); return; }

  const checked = document.querySelectorAll(".bulk-discount-check:checked");
  const selectedIds = new Set(Array.from(checked).map(cb => cb.value));
  if (selectedIds.size === 0) { showToast("Select at least one creator."); return; }

  const designsToDiscount = allDesigns.filter(d => d.category === cat && selectedIds.has(d.user_id));
  let count = 0;
  for (const d of designsToDiscount) {
    await applyDesignDiscount(d.id, pct);
    count++;
  }
  showToast(`Applied ${pct}% discount to ${count} designs in ${cat}!`);
}

async function clearBulkCategoryDiscount() {
  if (!isAdminUser()) return;
  const cat = elById("bulkDiscountCategorySelect")?.value;
  if (!cat) { showToast("Select a category."); return; }

  const checked = document.querySelectorAll(".bulk-discount-check:checked");
  const selectedIds = new Set(Array.from(checked).map(cb => cb.value));

  const designsToClear = allDesigns.filter(d => d.category === cat && selectedIds.has(d.user_id) && getDesignDiscountPercent(d) > 0);
  for (const d of designsToClear) {
    await clearDesignDiscount(d.id);
  }
  showToast(`Removed discounts from ${designsToClear.length} designs in ${cat}.`);
}

init();
