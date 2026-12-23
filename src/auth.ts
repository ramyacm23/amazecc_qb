/**
 * Amaze ID sign-in (OIDC authorization code + PKCE + DPoP), ported from AmazeCC
 * `src/lib/oauth2.ts` and `src/lib/dpop.ts`. Only needed to submit papers.
 *
 * This app is a separate public OAuth client: its redirect URI (the app's own
 * URL) must be registered on auth.amazecc.com — see README "Upload sign-in".
 */
const AUTH_BASE = (import.meta.env.VITE_AUTH_URL as string | undefined) ?? "https://auth.amazecc.com";
export const CLIENT_ID = (import.meta.env.VITE_OIDC_CLIENT_ID as string | undefined) ?? "amazecc-qbank";

const EP = {
  authorize: `${AUTH_BASE}/api/auth/oauth2/authorize`,
  token: `${AUTH_BASE}/api/auth/oauth2/token`,
  userinfo: `${AUTH_BASE}/api/auth/oauth2/userinfo`,
  revoke: `${AUTH_BASE}/api/auth/oauth2/revoke`,
};

/** The app root with a trailing slash — GitHub Pages drops the query on the no-slash redirect. */
export const redirectUri = () => new URL("./", location.origin + location.pathname).href;

const K = {
  access: "qb_oidc_access",
  refresh: "qb_oidc_refresh",
  exp: "qb_oidc_exp",
  user: "qb_oidc_user",
  verifier: "qb_oidc_verifier",
  state: "qb_oidc_state",
  returnTo: "qb_oidc_return",
};

export interface AmazeUser {
  sub: string;
  name: string;
  email: string;
  role: string;
}

/* ─── DPoP (RFC 9449): non-extractable P-256 key in IndexedDB ─── */

let keys: CryptoKeyPair | null = null;

function idb<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => {
    const open = indexedDB.open("qbank-dpop", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("keys", { keyPath: "id" });
    open.onerror = () => rej(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("keys", mode);
      const r = fn(tx.objectStore("keys"));
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
      tx.oncomplete = () => open.result.close();
    };
  });
}

async function getKeys(): Promise<CryptoKeyPair> {
  if (keys) return keys;
  const stored = await idb<{ publicKey: CryptoKey; privateKey: CryptoKey } | undefined>("readonly", (s) => s.get("default"));
  if (stored) return (keys = { publicKey: stored.publicKey, privateKey: stored.privateKey });
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]);
  await idb("readwrite", (s) => s.put({ id: "default", publicKey: pair.publicKey, privateKey: pair.privateKey }));
  return (keys = pair);
}

const b64u = (bytes: ArrayBuffer | Uint8Array) => {
  const a = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = "";
  for (const b of a) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const b64uStr = (s: string) => b64u(new TextEncoder().encode(s));
const sha256 = (s: string) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
const random = (n = 48) => b64u(crypto.getRandomValues(new Uint8Array(n)));

async function thumbprint(): Promise<string> {
  const pub = (await crypto.subtle.exportKey("jwk", (await getKeys()).publicKey)) as JsonWebKey;
  return b64u(await sha256(JSON.stringify({ crv: pub.crv, kty: pub.kty, x: pub.x, y: pub.y })));
}

export async function dpopProof(method: string, url: string, accessToken?: string): Promise<string> {
  const pair = await getKeys();
  const pub = (await crypto.subtle.exportKey("jwk", pair.publicKey)) as JsonWebKey;
  const jwk = { crv: pub.crv, kty: pub.kty, x: pub.x, y: pub.y };
  const payload: Record<string, string | number> = { jti: random(16), htm: method.toUpperCase(), htu: url, iat: Math.floor(Date.now() / 1000) };
  if (accessToken) payload.ath = b64u(await sha256(accessToken));
  const input = `${b64uStr(JSON.stringify({ typ: "dpop+jwt", alg: "ES256", jwk }))}.${b64uStr(JSON.stringify(payload))}`;
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, pair.privateKey, new TextEncoder().encode(input));
  return `${input}.${b64u(sig)}`;
}

/* ─── Tokens ─── */

function store(d: { access_token: string; expires_in?: number; refresh_token?: string }) {
  localStorage.setItem(K.access, d.access_token);
  localStorage.setItem(K.exp, String(Date.now() + Math.max((d.expires_in ?? 3600) - 30, 60) * 1000));
  if (d.refresh_token) localStorage.setItem(K.refresh, d.refresh_token);
}

function clear() {
  for (const k of [K.access, K.refresh, K.exp, K.user]) localStorage.removeItem(k);
}

export function getUser(): AmazeUser | null {
  try {
    return JSON.parse(localStorage.getItem(K.user) ?? "null");
  } catch {
    return null;
  }
}

async function postForm(url: string, body: Record<string, string>) {
  return fetch(url, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", dpop: await dpopProof("POST", url) },
    body: new URLSearchParams(body).toString(),
  });
}

export async function getAccessToken(): Promise<string | null> {
  const t = localStorage.getItem(K.access);
  if (t && Date.now() < Number(localStorage.getItem(K.exp) ?? 0)) return t;
  const refresh = localStorage.getItem(K.refresh);
  if (!refresh) return null;
  try {
    const res = await postForm(EP.token, { grant_type: "refresh_token", refresh_token: refresh, client_id: CLIENT_ID });
    const body = await res.json().catch(() => null);
    if (!res.ok || typeof body?.access_token !== "string") {
      clear();
      return null;
    }
    store(body);
    return body.access_token;
  } catch {
    return null;
  }
}

async function fetchUser(token: string): Promise<AmazeUser | null> {
  const res = await fetch(EP.userinfo, { headers: { authorization: `DPoP ${token}`, dpop: await dpopProof("GET", EP.userinfo, token) } });
  if (!res.ok) return null;
  const b = await res.json();
  const user: AmazeUser = { sub: String(b.sub ?? ""), name: b.name ?? b.email ?? "", email: b.email ?? "", role: b.role ?? "user" };
  localStorage.setItem(K.user, JSON.stringify(user));
  return user;
}

/** Redirect to Amaze ID. `returnTo` is restored after the callback. */
export async function signIn(returnTo = location.search) {
  const verifier = random();
  const state = random(24);
  sessionStorage.setItem(K.verifier, verifier);
  sessionStorage.setItem(K.state, state);
  sessionStorage.setItem(K.returnTo, returnTo);
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: "openid profile email offline_access",
    code_challenge: b64u(await sha256(verifier)),
    code_challenge_method: "S256",
    state,
    dpop_jkt: await thumbprint(),
  });
  location.assign(`${EP.authorize}?${params}`);
}

/**
 * If the URL is an OIDC callback, finish it. Returns null when it isn't one,
 * otherwise the outcome plus the query string to restore.
 */
export async function completeSignInFromUrl(): Promise<{ ok: boolean; error?: string; returnTo: string } | null> {
  const p = new URLSearchParams(location.search);
  if (!p.has("state") || !(p.has("code") || p.has("error"))) return null;
  const returnTo = sessionStorage.getItem(K.returnTo) ?? "";
  const done = (r: { ok: boolean; error?: string }) => {
    for (const k of [K.verifier, K.state, K.returnTo]) sessionStorage.removeItem(k);
    return { ...r, returnTo };
  };
  if (p.get("error")) return done({ ok: false, error: p.get("error_description") ?? p.get("error")! });
  const verifier = sessionStorage.getItem(K.verifier);
  if (p.get("state") !== sessionStorage.getItem(K.state) || !verifier) return done({ ok: false, error: "The sign-in response didn't match this browser. Please try again." });
  try {
    const res = await postForm(EP.token, { grant_type: "authorization_code", code: p.get("code")!, redirect_uri: redirectUri(), client_id: CLIENT_ID, code_verifier: verifier });
    const body = await res.json().catch(() => null);
    if (!res.ok || typeof body?.access_token !== "string") return done({ ok: false, error: body?.error_description ?? "Token exchange failed." });
    store(body);
    await fetchUser(body.access_token);
    return done({ ok: true });
  } catch (e) {
    return done({ ok: false, error: e instanceof Error ? e.message : "Sign-in failed." });
  }
}

export async function signOut() {
  const tokens: Array<[string | null, string]> = [
    [localStorage.getItem(K.access), "access_token"],
    [localStorage.getItem(K.refresh), "refresh_token"],
  ];
  clear();
  await Promise.all(
    tokens
      .filter(([t]) => t)
      .map(([token, hint]) =>
        fetch(EP.revoke, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: token!, client_id: CLIENT_ID, token_type_hint: hint }) }).catch(() => null),
      ),
  );
}

/** fetch with `Authorization: DPoP` + a proof bound to this request. */
export async function authedFetch(url: string, init: RequestInit & { method: string }): Promise<Response> {
  const token = await getAccessToken();
  if (!token) throw new Error("Please sign in with Amaze ID first.");
  return fetch(url, { ...init, headers: { ...(init.headers as Record<string, string>), authorization: `DPoP ${token}`, dpop: await dpopProof(init.method, url, token) } });
}
