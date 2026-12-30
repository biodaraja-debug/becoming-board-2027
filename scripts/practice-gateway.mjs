// One address (localhost:54321) in front of the practice login and database servers.
import http from "node:http";
import { readFile } from "node:fs/promises";
const routes = [["/auth/v1", 9999], ["/rest/v1", 54330]];
http.createServer(async (req, res) => {
  const cors = {
    "access-control-allow-origin": req.headers.origin ?? "*",
    "access-control-allow-headers": req.headers["access-control-request-headers"] ?? "*",
    "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  };
  if (req.method === "OPTIONS") return res.writeHead(204, cors).end();
  if (req.url === "/templates/magic_link.html")
    return res.end(await readFile(new URL("../supabase/templates/magic_link.html", import.meta.url)));
  const route = routes.find(([p]) => req.url.startsWith(p));
  if (!route) return res.writeHead(404, cors).end();
  const headers = { ...req.headers };
  // Like the real service: the public key is not a login token.
  if (headers.authorization === `Bearer ${headers.apikey}`) delete headers.authorization;
  const up = http.request({ port: route[1], path: req.url.slice(route[0].length) || "/", method: req.method, headers }, (r) => {
    const h = Object.fromEntries(Object.entries(r.headers).filter(([k]) => !k.startsWith("access-control")));
    res.writeHead(r.statusCode, { ...h, ...cors });
    r.pipe(res);
  });
  up.on("error", () => res.writeHead(502, cors).end());
  req.pipe(up);
}).listen(54321, () => console.log("Practice Supabase on http://localhost:54321"));
