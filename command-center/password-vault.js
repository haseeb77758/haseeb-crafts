/* Command Center Password Manager — private encrypted vault.
   Entries AES-GCM encrypted client-side with Abdul's master passphrase
   (PBKDF2-SHA256, 310k iterations). Passphrase/key never leave browser.
   Encrypted blob stored in private bucket hc-private-files at
   <userId>/hc-vault-v1.json (existing admin+owner RLS). */
(() => { "use strict";
const $ = id => document.getElementById(id);
let token = "", userId = "", key = null, salt = null, entries = [], editingId = null, blobExists = false;
const cfg = () => window.HC_STUDIO_CONFIG;
const msg = t => { const el = $("vault-message"); if (el) el.textContent = t; };
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const path = () => userId + "/hc-vault-v1.json";

async function derive(pass, saltBytes) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: saltBytes, iterations: 310000, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function encryptJSON(obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key,
    new TextEncoder().encode(JSON.stringify(obj)));
  return { v: 1, salt: b64(salt), iv: b64(iv), data: b64(ct) };
}
async function decryptJSON(blob, pass) {
  salt = unb64(blob.salt);
  const k = await derive(pass, salt);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(blob.iv) }, k, unb64(blob.data));
  key = k;
  return JSON.parse(new TextDecoder().decode(pt));
}
async function fetchBlob() {
  const r = await fetch(cfg().url + "/storage/v1/object/hc-private-files/" + path(),
    { cache: "no-store", headers: { apikey: cfg().publishableKey, Authorization: "Bearer " + token } });
  if (r.status === 404 || r.status === 400) {
    const err = await r.json().catch(() => ({}));
    if (err.code === "NoSuchKey" || /^object not found$/i.test(err.message || "")) return null;
  }
  if (!r.ok) throw Error("Vault load nahi hua (" + r.status + ")");
  return r.json();
}
async function saveBlob(createOnly = false) {
  const blob = await encryptJSON({ entries });
  const r = await fetch(cfg().url + "/storage/v1/object/hc-private-files/" + path(), {
    method: "POST", cache: "no-store",
    headers: { apikey: cfg().publishableKey, Authorization: "Bearer " + token,
      "Content-Type": "application/json", "x-upsert": createOnly ? "false" : "true" },
    body: JSON.stringify(blob) });
  if (!r.ok) { let m = ""; try { m = (await r.json()).message || "" } catch {} throw Error(m || "Save nahi hua (" + r.status + ")"); }
  blobExists = true;
}
function lock() {
  $("vault-form").reset(); $("vault-search").value = ""; $("vault-form-title").textContent = "Add password";
  key = null; entries = []; editingId = null;
  $("vault-main").hidden = true; $("vault-lock").hidden = false;
  $("vault-pass").value = ""; $("vault-list").replaceChildren(); msg("Vault lock ho gaya.");
}
function render() {
  const q = ($("vault-search").value || "").toLowerCase();
  const list = entries.filter(e => (e.site + " " + e.username).toLowerCase().includes(q));
  $("vault-count").textContent = list.length + " passwords · encrypted";
  const root = $("vault-list"); root.replaceChildren();
  for (const e of list) {
    const card = document.createElement("article"); card.className = "gallery-card";
    const body = document.createElement("div"); body.className = "gallery-card-body";
    const h = document.createElement("h3"); h.textContent = e.site;
    const u = document.createElement("small"); u.textContent = e.username || "";
    const p = document.createElement("small"); p.textContent = "••••••••••";
    const n = document.createElement("small"); n.textContent = e.notes || "";
    const acts = document.createElement("div"); acts.className = "gallery-actions";
    const show = document.createElement("button"); show.type = "button"; show.textContent = "Show";
    show.onclick = () => { const on = p.textContent.startsWith("•"); p.textContent = on ? e.password : "••••••••••"; show.textContent = on ? "Hide" : "Show"; };
    const copy = document.createElement("button"); copy.type = "button"; copy.textContent = "Copy password";
    copy.onclick = async () => { try { await navigator.clipboard.writeText(e.password); msg(e.site + " ka password copy ho gaya."); } catch { msg("Copy nahi hua, Show karke manually copy karo."); } };
    const edit = document.createElement("button"); edit.type = "button"; edit.textContent = "Edit";
    edit.onclick = () => { editingId = e.id; const f = $("vault-form");
      f.elements.namedItem("site").value = e.site; f.elements.namedItem("username").value = e.username; f.elements.namedItem("password").value = e.password; f.elements.namedItem("notes").value = e.notes || "";
      $("vault-form-title").textContent = "Edit password — " + e.site; f.elements.namedItem("site").focus(); };
    const del = document.createElement("button"); del.type = "button"; del.textContent = "Delete";
    del.onclick = async () => { if (!confirm(e.site + " ka password delete kar dun?")) return;
      entries = entries.filter(x => x.id !== e.id);
      try { await saveBlob(); render(); msg("Delete ho gaya."); } catch (err) { msg(err.message); } };
    acts.append(show, copy, edit, del); body.append(h, u, p, n, acts); card.append(body); root.append(card);
  }
}
async function unlock() {
  if (!token || !userId) { msg("Pehle Command Center mein login karo."); return; }
  const pass = $("vault-pass").value;
  if (pass.length < 8) { msg("Master passphrase kam se kam 8 characters ka rakho."); return; }
  msg("Vault khul raha hai…");
  try {
    const blob = await fetchBlob();
    if (!blob) {
      salt = crypto.getRandomValues(new Uint8Array(16));
      key = await derive(pass, salt); entries = [];
      await saveBlob(true);
      msg("Naya vault ban gaya. Master passphrase yaad rakhna — bhool gaye to passwords wapas nahi milenge.");
    } else {
      blobExists = true;
      const data = await decryptJSON(blob, pass).catch(() => { throw Error("Master passphrase ghalat hai."); });
      entries = Array.isArray(data.entries) ? data.entries : [];
      msg("Vault khul gaya.");
    }
    $("vault-lock").hidden = true; $("vault-main").hidden = false; $("vault-pass").value = "";
    render();
  } catch (err) { key = null; msg(err.message); }
}
function generate() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*";
  const rnd = crypto.getRandomValues(new Uint8Array(20));
  $("vault-entry-pass").value = [...rnd].map(b => chars[b % chars.length]).join("");
}
function init() {
  if (!$("vault-unlock")) return;
  $("vault-unlock").addEventListener("click", unlock);
  $("vault-pass").addEventListener("keydown", e => { if (e.key === "Enter") unlock(); });
  $("vault-lock-btn").addEventListener("click", lock);
  $("vault-search").addEventListener("input", render);
  $("vault-generate").addEventListener("click", generate);
  $("vault-reset").addEventListener("click", () => { editingId = null; $("vault-form").reset(); $("vault-form-title").textContent = "Add password"; });
  $("vault-form").addEventListener("submit", async e => {
    e.preventDefault(); if (!key) { msg("Pehle vault unlock karo."); return; }
    const f = e.target;
    const entry = { id: editingId || Date.now().toString(36), site: f.elements.namedItem("site").value.trim(),
      username: f.elements.namedItem("username").value.trim(), password: f.elements.namedItem("password").value, notes: f.elements.namedItem("notes").value.trim() };
    if (editingId) entries = entries.map(x => x.id === editingId ? entry : x); else entries.unshift(entry);
    try { await saveBlob(); editingId = null; f.reset(); $("vault-form-title").textContent = "Add password";
      render(); msg(entry.site + " save ho gaya (encrypted)."); }
    catch (err) { msg(err.message); }
  });
}
window.addEventListener("hc-admin-session", e => { token = e.detail?.token || ""; userId = e.detail?.userId || ""; });
window.addEventListener("hc-admin-signout", () => { token = ""; userId = ""; lock(); });
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
