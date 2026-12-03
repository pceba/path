// A tiny stand-in for Supabase's PostgREST, for e2e only (CI has no database rows).
//
// It serves `GET /rest/v1/postings` from e2e/fixtures/postings.json (fictional rows with every
// database column) and behaves like PostgREST where the site depends on it: `select` projects
// columns (so a column the site forgets to select is missing, as in production), `eq.` filters,
// `order` on posted_at and `limit`. playwright.config.ts starts it and points a second
// `next start` at it through the server-only E2E_POSTGREST_URL.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const port = Number(process.env.MOCK_POSTGREST_PORT ?? 3259);
const rows = JSON.parse(readFileSync(new URL("./fixtures/postings.json", import.meta.url), "utf8"));
const SAFE_METRIC_KEY_RE = /^(page|tool|campaign):[a-z0-9/_-]{1,80}$/;
const metrics = [];

function matches(row, column, condition) {
  if (!condition.startsWith("eq.")) return true;
  return String(row[column]) === condition.slice(3);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://127.0.0.1:${port}`);
  if (url.pathname === "/" || url.pathname === "/health") {
    res.writeHead(200, { "content-type": "text/plain" }).end("ok");
    return;
  }
  if (url.pathname === "/__metrics" && req.method === "GET") {
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(metrics));
    return;
  }
  if (url.pathname === "/__metrics" && req.method === "DELETE") {
    metrics.length = 0;
    res.writeHead(204).end();
    return;
  }
  if (url.pathname === "/rest/v1/rpc/bump_metric" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const key = body?.p_key;
      if (typeof key !== "string" || !SAFE_METRIC_KEY_RE.test(key)) {
        res
          .writeHead(400, { "content-type": "application/json" })
          .end('{"code":"22023","message":"invalid metric key"}');
        return;
      }
      metrics.push(key);
      res.writeHead(204).end();
    } catch {
      res.writeHead(400, { "content-type": "application/json" }).end('{"message":"invalid json"}');
    }
    return;
  }
  if (req.method !== "GET" || url.pathname !== "/rest/v1/postings") {
    res.writeHead(404, { "content-type": "application/json" }).end('{"message":"not mocked"}');
    return;
  }
  const params = url.searchParams;
  const reserved = new Set(["select", "order", "limit", "or"]);
  let result = rows.filter((row) =>
    [...params].every(([key, value]) => reserved.has(key) || matches(row, key, value)),
  );
  if (params.get("order")?.startsWith("posted_at.desc")) {
    result = [...result].sort((a, b) => (b.posted_at ?? "").localeCompare(a.posted_at ?? ""));
  }
  const limit = Number(params.get("limit") ?? result.length);
  result = result.slice(0, limit);
  const select = params.get("select");
  if (select && select !== "*") {
    const columns = select.split(",");
    result = result.map((row) => Object.fromEntries(columns.map((c) => [c, row[c]])));
  }
  res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(result));
});

server.listen(port, "127.0.0.1");
