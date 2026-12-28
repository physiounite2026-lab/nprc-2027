"use strict";

/* Optional: paste your own OAuth Web Client ID here (see README.txt). Never paste a client secret. */
const GOOGLE_CLIENT_ID = "";

const $ = (id) => document.getElementById(id);
const regForm = $("regForm"), signupForm = $("signupForm"), loginForm = $("loginForm");

/* Only "who's signed in" lives in this browser tab. Registrations and account
   passwords are sent to /api/* and stored server-side (see README.txt). */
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

function setUser(label) {
  save("user", label);
  $("userName").textContent = label ? "Signed in: " + label : "";
  $("userBar").hidden = !label;
}
setUser(load("user", ""));
$("signOut").addEventListener("click", () => setUser(""));

/* Posts JSON to a same-origin API route and always returns a parsed body,
   even on a network failure or a non-JSON error page, so callers never throw. */
async function postJSON(url, payload) {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    return { ...data, ok: response.ok && data.ok !== false };
  } catch {
    return { ok: false, error: "Could not reach the server. Check your connection and try again." };
  }
}

function setBusy(form, busy) {
  form.querySelectorAll("button").forEach((b) => (b.disabled = busy));
}

signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = signupForm.querySelector(".msg");
  const { email, password, confirm } = Object.fromEntries(new FormData(signupForm));
  if (password !== confirm) { msg.textContent = "Passwords do not match."; return; }
  setBusy(signupForm, true);
  msg.textContent = "Creating account…";
  const result = await postJSON("/api/signup", { email, password });
  setBusy(signupForm, false);
  if (result.ok) {
    signupForm.reset();
    setUser(result.email);
    msg.textContent = "Account created.";
  } else {
    msg.textContent = result.error || "Could not create the account.";
  }
});

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = loginForm.querySelector(".msg");
  const { email, password } = Object.fromEntries(new FormData(loginForm));
  setBusy(loginForm, true);
  msg.textContent = "Signing in…";
  const result = await postJSON("/api/login", { email, password });
  setBusy(loginForm, false);
  loginForm.reset();
  if (result.ok) {
    setUser(result.email);
    msg.textContent = "Signed in.";
  } else {
    msg.textContent = result.error || "Incorrect email or password.";
  }
});

/* Registration */
$("sample").addEventListener("click", () => {
  const sample = { fullName: "Demo Student", email: "student@example.com", mobile: "9000000000", college: "Example College of Physiotherapy", city: "Sample City", state: "Maharashtra", category: "UG student", participation: "E-poster", mode: "Online", certificate: "E-certificate" };
  for (const [name, value] of Object.entries(sample)) regForm.elements[name].value = value;
});

const LABELS = { fullName: "Name", email: "Email", mobile: "Mobile", college: "College", city: "City", state: "State", category: "Category", participation: "Participation", mode: "Mode", certificate: "Certificate" };

regForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = regForm.querySelector(".msg");
  const data = Object.fromEntries(new FormData(regForm));
  setBusy(regForm, true);
  msg.textContent = "Submitting…";
  const result = await postJSON("/api/register", data);
  setBusy(regForm, false);
  if (!result.ok) {
    msg.textContent = result.error || "Could not submit the registration. Please try again.";
    return;
  }
  msg.textContent = "";
  $("refNo").textContent = result.ref;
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
  /* Clears only what this browser tab shows (who's signed in, the form).
     The registration and account rows already saved to the sheet are not
     deleted from here — that's managed wherever the organiser's sheet lives. */
  try { sessionStorage.clear(); } catch { /* storage blocked */ }
  $("summary").replaceChildren();
  setUser("");
  showMain();
  window.scrollTo({ top: 0, behavior: "instant" });
});

/* Google Sign-In using Google's official Identity Services library. Needs http(s), not file:// */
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
