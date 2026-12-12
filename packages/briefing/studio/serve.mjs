import { createServer } from "node:http";
import { readFileSync } from "node:fs";

const page = readFileSync("dist/studio.html");
const server = createServer((request, response) => {
  if (request.method !== "GET" || request.url !== "/") return response.writeHead(404).end();
  response.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'",
  }).end(page);
});
server.listen(0, "127.0.0.1", () => console.log(`http://127.0.0.1:${server.address().port}/`));
