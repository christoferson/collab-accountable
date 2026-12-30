// Stands in for Accountable. POST /control?up=false makes its API fail.
import { createServer } from "node:http";

let up = true;

createServer((request, response) => {
  const url = new URL(request.url, "http://stand-in");
  if (url.pathname === "/control" && request.method === "POST") {
    up = url.searchParams.get("up") === "true";
    response.writeHead(204).end();
  } else if (url.pathname === "/api/meta") {
    response.writeHead(up ? 401 : 503).end();
  } else {
    response.writeHead(200, { "content-type": "text/plain" }).end("stand-in page");
  }
}).listen(8799, "127.0.0.1");
