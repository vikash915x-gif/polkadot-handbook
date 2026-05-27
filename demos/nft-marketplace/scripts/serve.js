import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const appDir = path.join(process.cwd(), "app");
const port = Number(process.env.PORT ?? 5173);
const contentTypes = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript"
};

const server = http.createServer((request, response) => {
  const requestPath = request.url === "/" ? "/index.html" : request.url ?? "/index.html";
  const safePath = path.normalize(requestPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(appDir, safePath);

  if (!filePath.startsWith(appDir)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }

    response.writeHead(200, {
      "content-type": contentTypes[path.extname(filePath)] ?? "application/octet-stream"
    });
    response.end(data);
  });
});

server.listen(port, () => {
  console.log(`NFT marketplace demo running at http://localhost:${port}`);
});
