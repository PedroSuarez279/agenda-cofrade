export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/activate") return new Response("<!doctype html><html lang=\"es\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Activar Agenda Cofrade</title><body style=\"font:17px system-ui;max-width:480px;margin:40px auto;padding:20px\"><h1>Activar notificaciones</h1><form id=\"f\"><label>SETUP_TOKEN <input id=\"token\" type=\"password\" required autocomplete=\"off\"></label><p><button>Generar claves</button></p></form><pre id=\"out\" style=\"white-space:pre-wrap;overflow-wrap:anywhere\"></pre><script>document.getElementById('f').onsubmit=async e=>{e.preventDefault();const t=document.getElementById('token'),o=document.getElementById('out');try{const r=await fetch('/setup',{method:'POST',headers:{Authorization:'Bearer '+t.value}});t.value='';o.textContent=r.ok?'Claves generadas correctamente. Clave pública: '+(await r.json()).publicKey:'Error: '+r.status;}catch(e){o.textContent='Error de conexión';}};</script></body></html>",{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY"}});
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
