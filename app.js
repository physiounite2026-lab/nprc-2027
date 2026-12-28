"use strict";

/* Optional: paste your own OAuth Web Client ID here (see README.txt). Never paste a client secret. */
const GOOGLE_CLIENT_ID = "";

const $ = (id) => document.getElementById(id);
const regForm = $("regForm"), signupForm = $("signupForm"), loginForm = $("loginForm");

/* sessionStorage is cleared when the tab is closed. Nothing is sent to a server. */
const load = (key, fallback) => {
  try { return JSON.parse(sessionStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const save = (key, value) => {
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked */ }
};

["Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal","Andaman and Nicobar Islands","Chandigarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Jammu and Kashmir","Ladakh","Lakshadweep","Puducherry"]
  .forEach((s) => $("state").add(new Option(s)));

/* Mobile menu */
$("menuBtn").addEventListener("click", () => {
  const open = $("nav").classList.toggle("open");
  $("menuBtn").setAttribute("aria-expanded", open);
});
$("nav").addEventListener("click", (e) => {
  if (e.target.tagName !== "A") return;
  showMain();
  $("nav").classList.remove("open");
  $("menuBtn").setAttribute("aria-expanded", "false");
});

/* Password hashing: PBKDF2-SHA-256 with a random salt. The password itself is never stored. */
const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (hex) => new Uint8Array(hex.match(/../g).map((h) => parseInt(h, 16)));
async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 }, key, 256);
  return toHex(new Uint8Array(bits));
}

function setUser(label) {
  save("user", label);
  $("userName").textContent = label ? "Signed in: " + label : "";
  $("userBar").hidden = !label;
}
setUser(load("user", ""));
$("signOut").addEventListener("click", () => setUser(""));

signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = signupForm.querySelector(".msg");
  const { email, password, confirm } = Object.fromEntries(new FormData(signupForm));
  if (password !== confirm) { msg.textContent = "Passwords do not match."; return; }
  const id = email.trim().toLowerCase();
  const accounts = load("accounts", {});
  if (Object.hasOwn(accounts, id)) { msg.textContent = "A demo account with this email already exists."; return; }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  accounts[id] = { salt: toHex(salt), hash: await hashPassword(password, salt) };
  save("accounts", accounts);
  signupForm.reset();
  setUser(id);
  msg.textContent = "Demo account created.";
});

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = loginForm.querySelector(".msg");
  const { email, password } = Object.fromEntries(new FormData(loginForm));
  const id = email.trim().toLowerCase();
  const account = load("accounts", {})[id];
  const ok = account && (await hashPassword(password, fromHex(account.salt))) === account.hash;
  loginForm.reset();
  if (ok) setUser(id);
  msg.textContent = ok ? "Signed in." : "Incorrect email or password.";
});

/* Registration */
$("sample").addEventListener("click", () => {
  const sample = { fullName: "Demo Student", email: "student@example.com", mobile: "9000000000", college: "Example College of Physiotherapy", city: "Sample City", state: "Maharashtra", category: "UG student", participation: "E-poster", mode: "Online", certificate: "E-certificate" };
  for (const [name, value] of Object.entries(sample)) regForm.elements[name].value = value;
});

const LABELS = { fullName: "Name", email: "Email", mobile: "Mobile", college: "College", city: "City", state: "State", category: "Category", participation: "Participation", mode: "Mode", certificate: "Certificate" };

regForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(regForm));
  const ref = "DEMO-NPRC27-" + toHex(crypto.getRandomValues(new Uint8Array(3))).toUpperCase();
  save("registration", { ref, ...data });
  $("refNo").textContent = ref;
  $("summary").replaceChildren();
  for (const [key, label] of Object.entries(LABELS)) {
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = label;
    dd.textContent = data[key]; /* textContent prevents script injection */
    $("summary").append(dt, dd);
  }
  regForm.reset();
  $("mainView").hidden = true;
  $("confirmView").hidden = false;
  window.scrollTo({ top: 0, behavior: "instant" });
  $("confirmTitle").focus();
});

function showMain() {
  $("mainView").hidden = false;
  $("confirmView").hidden = true;
}
$("back").addEventListener("click", () => { showMain(); window.scrollTo({ top: 0, behavior: "instant" }); });
$("print").addEventListener("click", () => window.print());
$("erase").addEventListener("click", () => {
  try { sessionStorage.clear(); } catch { /* storage blocked */ }
  $("summary").replaceChildren();
  setUser("");
  showMain();
  window.scrollTo({ top: 0, behavior: "instant" });
});

/* Google Sign-In using Google's official Identity Services library. Needs http://localhost, not file:// */
function startGoogle() {
  if (!GOOGLE_CLIENT_ID) return;
  if (location.protocol === "file:") {
    $("googleMsg").textContent = "Google Sign-In needs the local server method in README.txt.";
    return;
  }
  const script = document.createElement("script");
  script.src = "https://accounts.google.com/gsi/client";
  script.onload = () => {
    google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: ({ credential }) => {
        /* Display only. A real site must verify this token on its server. */
        const part = credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const bytes = Uint8Array.from(atob(part), (c) => c.charCodeAt(0));
        const profile = JSON.parse(new TextDecoder().decode(bytes));
        setUser(profile.name + " (Google, demo only)");
      }
    });
    google.accounts.id.renderButton($("googleBtn"), { theme: "outline", size: "large" });
    $("googleMsg").textContent = "Google handles your password. This site never sees it.";
  };
  script.onerror = () => { $("googleMsg").textContent = "Could not load Google Sign-In."; };
  document.head.append(script);
}
startGoogle();
