import { readFile } from "node:fs/promises";
import { createServer } from "node:http";

const origin = "http://127.0.0.1:4173";
const projectPath = "/assesment-annet-studio/";
const routes = new Map([
  [projectPath, ["index.html", "text/html"]],
  [projectPath + "app.js", ["app.js", "text/javascript"]],
  [projectPath + "styles.css", ["styles.css", "text/css"]],
]);

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, origin);
  if (pathname === "/") {
    response.writeHead(302, { Location: projectPath }).end();
    return;
  }

  const route = routes.get(pathname);
  if (!route) {
    response.writeHead(404).end();
    return;
  }

  const [file, contentType] = route;
  try {
    const body = await readFile(new URL(`../${file}`, import.meta.url));
    response.writeHead(200, { "Content-Type": `${contentType}; charset=utf-8` }).end(body);
  } catch {
    response.writeHead(500).end("Не удалось прочитать файл.");
  }
});

server.listen(4173, "127.0.0.1", () => console.log(origin + projectPath));
