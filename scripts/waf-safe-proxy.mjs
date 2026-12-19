// Decodes base64url Server Action bodies (see src/lib/waf-safe/codec.ts) and forwards everything to the Next.js server on
// a loopback port. Plain requests are streamed through untouched. Dependency-free on purpose: it runs in the slim image.
import http from "node:http";
import net from "node:net";

const ENCODED_HEADER = "x-fl-b64";
const CONTENT_TYPE_HEADER = "x-fl-ct";
const MAX_ENCODED_BYTES = 2 * 1024 * 1024; // Server Action bodies are small; this stops abuse of the decoder.

/** Headers for the upstream request: the original Content-Type back, our markers gone, length matching the decoded body. */
function restoreHeaders(headers, decodedLength) {
  const out = { ...headers };
  out["content-type"] = headers[CONTENT_TYPE_HEADER] || "text/plain;charset=UTF-8";
  delete out[ENCODED_HEADER];
  delete out[CONTENT_TYPE_HEADER];
  delete out["transfer-encoding"];
  out["content-length"] = String(decodedLength);
  return out;
}

function decodeBase64Url(text) {
  return Buffer.from(text.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

function forward(targetPort, req, res, headers, body) {
  const upstream = http.request({ host: "127.0.0.1", port: targetPort, method: req.method, path: req.url, headers }, (up) => {
    res.writeHead(up.statusCode || 502, up.statusMessage, up.headers);
    up.pipe(res);
  });
  upstream.on("error", () => {
    if (!res.headersSent) res.writeHead(502, { "content-type": "text/plain" });
    res.end("Bad gateway");
  });
  if (body) upstream.end(body);
  else req.pipe(upstream);
}

function createHandler(targetPort) {
  return (req, res) => {
    if (req.headers[ENCODED_HEADER] !== "1") return forward(targetPort, req, res, req.headers, null);

    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_ENCODED_BYTES) {
        res.writeHead(413, { "content-type": "text/plain" });
        res.end("Payload too large");
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (res.writableEnded) return;
      const body = decodeBase64Url(Buffer.concat(chunks).toString("ascii"));
      forward(targetPort, req, res, restoreHeaders(req.headers, body.length), body);
    });
  };
}

/** Resolves once something accepts connections on the port, so the public port opens only when Next.js is ready. */
function waitForPort(port, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const socket = net.connect(port, "127.0.0.1");
      socket.once("connect", () => { socket.destroy(); resolve(); });
      socket.once("error", () => {
        socket.destroy();
        if (Date.now() > deadline) reject(new Error(`nothing listening on ${port}`));
        else setTimeout(attempt, 200);
      });
    };
    attempt();
  });
}

function startProxy({ port, targetPort }) {
  const server = http.createServer(createHandler(targetPort));
  server.keepAliveTimeout = 620_000; // longer than the load balancer's idle timeout
  server.headersTimeout = 625_000;
  return new Promise((resolve) => server.listen(port, "0.0.0.0", () => resolve(server)));
}

export { createHandler, restoreHeaders, decodeBase64Url, startProxy, waitForPort };
