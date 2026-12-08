const ROUTES = {
  "01": "https://s.shopee.vn/3B9awKfyON",
  "02": "https://s.shopee.vn/8fUXUVFMag",
  "03": "https://s.shopee.vn/7VIa6Q4iN1",
  "04": "https://s.shopee.vn/8pnxgxxQBQ",
  "05": "https://s.shopee.vn/8fUXUhnlmI"
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const parts = url.pathname.replace(/^\/+|\/+$/g, "").split("/");
    if (parts[0] === "go" && parts[1]) {
      const code = parts[1].replace(/^#/, "").toLowerCase().padStart(2, "0");
      const target = ROUTES[code];
      if (target) {
        const slug = url.searchParams.get("utm_content") || code;
        const src = url.searchParams.get("utm_source") || "direct";
        if (env && env.CLICKS_KV) {
          const codeKey = "code:" + code;
          const slugKey = "slug:" + slug + ":" + code + ":" + src;
          await env.CLICKS_KV.put(codeKey, String(Number((await env.CLICKS_KV.get(codeKey)) || 0) + 1));
          await env.CLICKS_KV.put(slugKey, String(Number((await env.CLICKS_KV.get(slugKey)) || 0) + 1));
        }
        const dest = new URL(target);
        for (const [k, v] of url.searchParams.entries()) dest.searchParams.set(k, v);
        return Response.redirect(dest.toString(), 302);
      }
    }
    if (parts[0] === "stats") {
      if (env && env.STATS_TOKEN) {
        const auth = request.headers.get("Authorization") || "";
        if (auth !== "Bearer " + env.STATS_TOKEN) return new Response("Unauthorized", { status: 401 });
      }
      const items = [];
      if (env && env.CLICKS_KV) {
        const list = await env.CLICKS_KV.list({ prefix: "slug:" });
        for (const k of list.keys) {
          const [, slug, code, src] = k.name.split(":");
          const clicks = Number((await env.CLICKS_KV.get(k.name)) || 0);
          items.push({ post_slug: slug, product_code: code || "", utm_source: src || "direct", clicks });
        }
      }
      return new Response(JSON.stringify({ items }), { headers: { "Content-Type": "application/json" } });
    }
    if (env && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Not found", { status: 404 });
  }
};
