/* Proxy gratuito (Cloudflare Workers) para o N34 conseguir ler o HISTÓRICO do canal do Discord.
   O navegador bloqueia a API do Discord (CORS); este mini servidor repassa só o necessário e libera o acesso.
   O token do bot NÃO fica guardado aqui: ele passa direto no cabeçalho de cada pedido, vindo do seu N34.
   Opcional: crie a variável ORIGEM (ex.: https://seunome.github.io) para só o seu site poder usar este proxy. */
export default {
  async fetch(req, env) {
    const cors = {
      "Access-Control-Allow-Origin": env.ORIGEM || "*",
      "Access-Control-Allow-Headers": "Authorization",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Expose-Headers": "Retry-After",
      "Access-Control-Max-Age": "86400"
    };
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "GET") return new Response("método não permitido", { status: 405, headers: cors });
    const u = new URL(req.url);
    let alvo;
    if (/^\/api\/v10\/channels\/\d+(\/messages)?$/.test(u.pathname)) alvo = "https://discord.com" + u.pathname + u.search;   // canal e mensagens
    else if (u.pathname === "/img") {                                                                                         // imagem do CDN do Discord
      let x; try { x = new URL(u.searchParams.get("u") || ""); } catch { return new Response("endereço inválido", { status: 400, headers: cors }); }
      if (x.protocol !== "https:" || !/^(cdn\.discordapp\.com|media\.discordapp\.net|images-ext-\d+\.discordapp\.net)$/.test(x.hostname))
        return new Response("endereço não permitido", { status: 400, headers: cors });
      alvo = x.href;
    } else return new Response("rota não permitida", { status: 404, headers: cors });
    const r = await fetch(alvo, { headers: { Authorization: req.headers.get("Authorization") || "", "User-Agent": "DiscordBot (n34, 1.0)" } });
    const h = new Headers(r.headers); for (const k in cors) h.set(k, cors[k]);
    return new Response(r.body, { status: r.status, headers: h });
  }
};
