// Servicios de avisos admitidos: Apple, Google (Android/Chrome), Firefox y Windows.
const servicioValido = (h) =>
  h === "fcm.googleapis.com" ||
  [".push.apple.com", ".push.services.mozilla.com", ".notify.windows.com"].some((s) => h.endsWith(s));
async function sendPush(vapid, { endpoint, keys }, message) {
  let stage = "";
  const dest = new URL(endpoint);
  if (
    dest.protocol !== "https:" ||
    !servicioValido(dest.hostname) ||
    dest.username ||
    dest.password ||
    dest.port
  )
    throw Error("Suscripción no válida");
  const enc = (v) =>
    btoa(String.fromCharCode(...v))
      .split("+")
      .join("-")
      .split("/")
      .join("_")
      .replace(/=+$/, "");
  const utf = new TextEncoder();
  const jwt =
    enc(utf.encode(JSON.stringify({ typ: "JWT", alg: "ES256" }))) +
    "." +
    enc(
      utf.encode(
        JSON.stringify({
          aud: dest.origin,
          exp: Math.floor(Date.now() / 1000) + 3600,
          sub: "https://pedrosuarez279.github.io/agenda-cofrade/",
        }),
      ),
    );
  stage = "importación de clave";
  const key = await crypto.subtle.importKey(
    "jwk",
    { ...vapid.privateKey, key_ops: ["sign"], ext: true },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  stage = "firma VAPID";
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, utf.encode(jwt));
  stage = "cifrado Web Push";
  const dec = (s) =>
    Uint8Array.from(
      atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4)),
      (c) => c.charCodeAt(0),
    );
  const cat = (...a) => {
    const b = new Uint8Array(a.reduce((n, x) => n + x.length, 0));
    let i = 0;
    for (const x of a) {
      b.set(x, i);
      i += x.length;
    }
    return b;
  };
  const client = dec(keys.p256dh),
    auth = dec(keys.auth);
  const pair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const pub = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const peer = await crypto.subtle.importKey("raw", client, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = await crypto.subtle.deriveBits({ name: "ECDH", public: peer }, pair.privateKey, 256);
  const hk = async (ikm, salt, info, n) =>
    new Uint8Array(
      await crypto.subtle.deriveBits(
        { name: "HKDF", hash: "SHA-256", salt, info },
        await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]),
        n * 8,
      ),
    );
  const ikm = await hk(shared, auth, cat(utf.encode("WebPush: info"), new Uint8Array([0]), client, pub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hk(ikm, salt, cat(utf.encode("Content-Encoding: aes128gcm"), new Uint8Array([0])), 16);
  const nonce = await hk(ikm, salt, cat(utf.encode("Content-Encoding: nonce"), new Uint8Array([0])), 12);
  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce },
      aes,
      cat(utf.encode(JSON.stringify(message)), new Uint8Array([2])),
    ),
  );
  const body = cat(salt, new Uint8Array([0, 0, 16, 0, pub.length]), pub, encrypted);
  stage = "conexión con el servicio de avisos";
  const result = await fetch(dest.href, {
    method: "POST",
    body,
    redirect: "manual",
    headers: {
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      Authorization: "vapid t=" + jwt + "." + enc(new Uint8Array(sig)) + ", k=" + vapid.publicKey,
      TTL: "3600",
      Urgency: "high",
    },
  });

  return result;
}
// Los avisos programados antes de esta fecha no se envían (las pruebas sí).
const AVISOS_DESDE = Date.parse("2027-01-08T00:00:00+01:00");
export default {
  async scheduled(event, env) {
    const kv = env.AGENDA_KV,
      vapid = await kv.get("vapid", "json");
    if (!vapid) return;
    const list = await kv.list({ prefix: "device:", limit: 20 });
    let budget = 6;
    for (const item of list.keys) {
      if (budget <= 0) break;
      const d = await kv.get(item.name, "json");
      if (!d?.subscription) continue;
      const now = Date.now(),
        due = (d.jobs || [])
          .filter((j) => (j.test || j.at >= AVISOS_DESDE) && j.at <= now && now - j.at <= 3600000)
          .sort((a, b) => a.at - b.at);
      const finished = new Set(
        (d.jobs || []).filter((j) => now - j.at > 3600000).map((j) => j.id + ":" + j.at),
      );
      for (const j of due) {
        if (budget <= 0) break;
        budget--;
        const key = j.id + ":" + j.at,
          receipt = "sent:" + item.name + ":" + key;
        try {
          if (await kv.get(receipt)) {
            finished.add(key);
            continue;
          }
          const result = await sendPush(vapid, d.subscription, j);
          if (result.ok) {
            await kv.put(receipt, "1", { expirationTtl: 604800 });
            finished.add(key);
            try {
              await kv.put(
                "history:" + item.name + ":" + String(now) + ":" + j.id,
                JSON.stringify({ title: j.title, body: j.body, at: j.at, acceptedAt: now }),
                { expirationTtl: 2592000 },
              );
            } catch {}
          } else if (result.status === 404 || result.status === 410) finished.add(key);
        } catch {}
      }
      if (finished.size) {
        const latest = await kv.get(item.name, "json");
        if (latest && latest.updatedAt === d.updatedAt)
          await kv.put(
            item.name,
            JSON.stringify({
              ...latest,
              jobs: (latest.jobs || []).filter((j) => !finished.has(j.id + ":" + j.at)),
            }),
          );
      }
    }
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = "https://pedrosuarez279.github.io";
    const cors = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Cache-Control": "no-store",
    };
    if (["/pair", "/sync", "/off", "/later", "/status"].includes(url.pathname)) {
      const reply = (body, status = 200) => Response.json(body, { status, headers: cors });
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
      if (request.method !== "POST") return reply({ error: "Método no permitido" }, 405);
      const token = (request.headers.get("Authorization") || "").slice(7);
      const hash = async (t) =>
        Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))), (b) =>
          b.toString(16).padStart(2, "0"),
        ).join("");
      if (url.pathname === "/pair") {
        if (!env.SETUP_TOKEN || token !== env.SETUP_TOKEN)
          return reply({ error: "Contraseña incorrecta" }, 401);
        const device = crypto.randomUUID() + crypto.randomUUID();
        await env.AGENDA_KV.put("device:" + (await hash(device)), JSON.stringify({ jobs: [] }));
        return reply({ token: device });
      }
      if (token.length !== 72) return reply({ error: "No autorizado" }, 401);
      const id = "device:" + (await hash(token)),
        old = await env.AGENDA_KV.get(id, "json");
      if (!old) return reply({ error: "No autorizado" }, 401);
      if (url.pathname === "/status") {
        const h = await env.AGENDA_KV.list({ prefix: "history:" + id + ":", limit: 100 });
        const history = (await Promise.all(h.keys.slice(-30).map((k) => env.AGENDA_KV.get(k.name, "json"))))
          .filter(Boolean)
          .sort((a, b) => b.acceptedAt - a.acceptedAt);
        return reply({
          ok: true,
          count: (old.jobs || []).length,
          jobs: old.jobs || [],
          updatedAt: old.updatedAt || null,
          history,
        });
      }
      if (url.pathname === "/off") {
        await env.AGENDA_KV.delete(id);
        return reply({ ok: true });
      }
      try {
        const input = await request.json(),
          sub = input.subscription;
        const dest = new URL(sub.endpoint);
        if (
          dest.protocol !== "https:" ||
          !servicioValido(dest.hostname) ||
          dest.username ||
          dest.password ||
          dest.port ||
          !sub.keys?.auth ||
          !sub.keys?.p256dh
        )
          return reply({ error: "Suscripción inválida" }, 400);
        const now = Date.now();
        const jobs =
          url.pathname === "/later"
            ? [
                ...(old.jobs || []),
                {
                  id: "test-" + Math.floor(now / 120000),
                  test: true,
                  at: now + 120000,
                  title: "Agenda Cofrade",
                  body: "Prueba automática con la aplicación cerrada",
                },
              ]
            : [...(input.jobs || []), ...(old.jobs || []).filter((j) => j.test && j.at > now)];
        if (!Array.isArray(jobs) || jobs.length > 1500) return reply({ error: "Demasiados avisos" }, 400);
        const clean = jobs
          .filter(
            (j) =>
              Number.isFinite(j.at) && j.at > now && j.at < now + 370 * 86400000 && typeof j.id === "string",
          )
          .map((j) => ({
            id: j.id.slice(0, 200),
            at: j.at,
            title: String(j.title).slice(0, 100),
            body: String(j.body).slice(0, 250),
            test: !!j.test,
          }));
        const unique = [...new Map(clean.map((j) => [j.id + ":" + j.at, j])).values()];
        await env.AGENDA_KV.put(id, JSON.stringify({ subscription: sub, jobs: unique, updatedAt: now }));
        return reply({ ok: true, count: unique.length, updatedAt: now, jobs: unique });
      } catch {
        return reply({ error: "Datos inválidos" }, 400);
      }
    }
    if (url.pathname === "/public-key" || url.pathname === "/test") {
      const reply = (body, status = 200) => Response.json(body, { status, headers: cors });
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
      const vapid = await env.AGENDA_KV.get("vapid", "json");
      if (!vapid) return reply({ error: "Claves no disponibles" }, 503);
      if (url.pathname === "/public-key" && request.method === "GET")
        return reply({ publicKey: vapid.publicKey });
      if (url.pathname !== "/test" || request.method !== "POST")
        return reply({ error: "Método no permitido" }, 405);
      if (!env.SETUP_TOKEN || request.headers.get("Authorization") !== "Bearer " + env.SETUP_TOKEN)
        return reply({ error: "Contraseña incorrecta" }, 401);
      let stage = "lectura";
      try {
        const { endpoint, keys } = await request.json();
        const result = await sendPush(
          vapid,
          { endpoint, keys },
          { title: "Agenda Cofrade", body: "Notificación de prueba de Agenda Cofrade" },
        );
        return reply({ accepted: result.ok, status: result.status }, result.ok ? 200 : 502);
      } catch (e) {
        return reply(
          {
            error:
              "Fallo en " +
              stage +
              " (" +
              (e.name || "Error") +
              ")" +
              (stage === "conexión con el servicio de avisos"
                ? " — " +
                  String(e.message)
                    .replace(/https?:\/\/\S+/g, "[URL]")
                    .slice(0, 150)
                : ""),
          },
          500,
        );
      }
    }

    if (request.method === "GET" && url.pathname === "/activate")
      return new Response(
        '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Activar Agenda Cofrade</title><body style="font:17px system-ui;max-width:480px;margin:40px auto;padding:20px"><h1>Activar notificaciones</h1><form id="f"><label>SETUP_TOKEN <input id="token" type="password" required autocomplete="off"></label><p><button>Generar claves</button></p></form><pre id="out" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre><script>document.getElementById(\'f\').onsubmit=async e=>{e.preventDefault();const t=document.getElementById(\'token\'),o=document.getElementById(\'out\');try{const r=await fetch(\'/setup\',{method:\'POST\',headers:{Authorization:\'Bearer \'+t.value}});t.value=\'\';o.textContent=r.ok?\'Claves generadas correctamente. Clave pública: \'+(await r.json()).publicKey:\'Error: \'+r.status;}catch(e){o.textContent=\'Error de conexión\';}};</script></body></html>',
        {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer",
            "X-Frame-Options": "DENY",
          },
        },
      );
    if (request.method === "GET" && url.pathname === "/") {
      return new Response("Agenda Cofrade - Servidor activo");
    }
    if (request.method !== "POST" || url.pathname !== "/setup")
      return new Response("Not found", { status: 404 });
    if (!env.SETUP_TOKEN || request.headers.get("Authorization") !== "Bearer " + env.SETUP_TOKEN)
      return new Response("No autorizado", { status: 401 });
    if (!env.AGENDA_KV) return new Response("KV no configurado", { status: 503 });
    const existing = await env.AGENDA_KV.get("vapid", "json");
    if (existing) return Response.json({ publicKey: existing.publicKey });
    const keys = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
      "sign",
      "verify",
    ]);
    const raw = await crypto.subtle.exportKey("raw", keys.publicKey);
    const publicKey = btoa(String.fromCharCode(...new Uint8Array(raw)))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    const privateKey = await crypto.subtle.exportKey("jwk", keys.privateKey);
    await env.AGENDA_KV.put("vapid", JSON.stringify({ publicKey, privateKey }));
    return Response.json({ publicKey });
  },
};
