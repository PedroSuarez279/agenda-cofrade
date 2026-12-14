export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/") {
      return new Response("Agenda Cofrade - Servidor activo");
    }
    if (request.method !== "POST" || url.pathname !== "/setup") return new Response("Not found", {status:404});
    if (!env.SETUP_TOKEN || request.headers.get("Authorization") !== "Bearer " + env.SETUP_TOKEN) return new Response("No autorizado",{status:401});
    if (!env.AGENDA_KV) return new Response("KV no configurado",{status:503});
    const existing = await env.AGENDA_KV.get("vapid","json");
    if (existing) return Response.json({publicKey:existing.publicKey});
    const keys = await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},true,["sign","verify"]);
    const raw = await crypto.subtle.exportKey("raw",keys.publicKey);
    const publicKey = btoa(String.fromCharCode(...new Uint8Array(raw))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
    const privateKey = await crypto.subtle.exportKey("jwk",keys.privateKey);
    await env.AGENDA_KV.put("vapid",JSON.stringify({publicKey,privateKey}));
    return Response.json({publicKey});
  }
};
