// Shared logic for login/signup pages
const API_BASE =
  window.API_BASE ||
  (location.port === "5500" || location.port === "5501"
    ? "http://localhost:3000"
    : "");

async function fetchJSON(url, opts) {
  const fullUrl = url.startsWith("http") ? url : `${API_BASE}${url}`;
  const res = await fetch(fullUrl, opts);
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = data?.error || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data;
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text || "";
}

function setDisabled(form, disabled) {
  for (const el of form.querySelectorAll("input, button")) el.disabled = disabled;
}

function saveAuth(token, user) {
  localStorage.setItem("auth_token", token);
  localStorage.setItem("auth_user", JSON.stringify(user || null));
}

function readAuth() {
  const token = localStorage.getItem("auth_token");
  const user = localStorage.getItem("auth_user");
  return { token, user: user ? JSON.parse(user) : null };
}

function getNextPath() {
  const next = new URLSearchParams(location.search).get("next");
  if (!next) return "/";
  // Only allow same-origin relative paths to prevent open redirects
  if (next.startsWith("/") && !next.startsWith("//")) return next;
  return "/";
}

async function wireAuthForm({ formId, mode }) {
  const form = document.getElementById(formId);
  if (!form) return;

  const existing = readAuth();
  if (existing.token) {
    setText("formHint", "You are already logged in. You can continue.");
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    setText("formError", "");
    setText("formHint", "");

    const email = document.getElementById("email")?.value || "";
    const password = document.getElementById("password")?.value || "";

    setDisabled(form, true);
    try {
      const path = mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const res = await fetchJSON(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      saveAuth(res.token, res.user);
      window.location.href = getNextPath();
    } catch (err) {
      setText("formError", err?.message || "Request failed");
    } finally {
      setDisabled(form, false);
    }
  });
}

window.AuthUI = { wireAuthForm };

