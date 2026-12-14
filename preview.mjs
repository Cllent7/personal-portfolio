import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";

const port = Number(process.env.PORT ?? 4173);
const hostname = "127.0.0.1";
const origin = "http://" + hostname + ":" + port;
const dist = new URL("./dist/", import.meta.url);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".pdf": "application/pdf",
  ".png": "image/png"
};

const mobile = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width, initial-scale=1">' +
  '<title>Cllent · 手机预览</title><style>' +
  'body{margin:0;background:#171a22;color:#eaeef5;font:14px system-ui,sans-serif}' +
  'header{width:min(390px,100%);margin:auto;display:flex;justify-content:space-between;padding:10px 14px;box-sizing:border-box}' +
  'a{color:#a1f6d0}iframe{width:min(390px,100%);height:calc(100dvh - 42px);display:block;margin:auto;border:0}' +
  '</style></head><body><header><strong>手机预览 · 390 px</strong><a href="/">打开全尺寸</a></header>' +
  '<iframe src="/" title="Cllent 作品集手机版"></iframe></body></html>';

const site = createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  const route = new URL(request.url, origin).pathname;
  const name = route === "/" || route === "/favicon.ico" ? "/index.html" : route;
  if (route === "/favicon.ico") {
    response.writeHead(204).end();
    return;
  }
  try {
    const isMobile = route === "/preview/mobile.html";
    if (!isMobile && !/^\/(?:[a-z0-9-]+\.(?:html|css|js|pdf)|assets\/images\/optimized\/[a-z0-9-]+\.(?:webp|jpg|png))$/.test(name)) {
      response.writeHead(404).end();
      return;
    }
    const body = isMobile ? mobile : await readFile(new URL("." + name, dist));
    response.writeHead(200, { "Content-Type": types[extname(name)], "Cache-Control": "no-store" });
    response.end(request.method === "HEAD" ? undefined : body);
  } catch (error) {
    response.writeHead(error.code === "ENOENT" ? 404 : 500).end();
  }
});

site.listen(port, hostname, () => console.log(origin + "/"));
