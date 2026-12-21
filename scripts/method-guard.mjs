// Node preload: answers an HTTP method nothing here uses (TRACE, TRACK, anything made up) with 405 before it reaches Next.js,
// which would answer those with a 500. Patching Server.prototype.emit covers every http server in the process, including the
// decoding proxy. PUT, PATCH and DELETE still pass: src/proxy.ts answers those itself. Dependency-free on purpose.
import http from "node:http";

const ALLOWED_METHODS = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);
/** What the pages answer (src/lib/security/request-guard.ts); advertised on a refusal. */
const ALLOW_HEADER = "GET, HEAD, POST, OPTIONS";
const PATCHED = Symbol.for("foodloot.methodGuard");

function refuse(res) {
  res.writeHead(405, { Allow: ALLOW_HEADER, "Cache-Control": "no-store", "Content-Length": "0" });
  res.end();
}

if (!http.Server.prototype[PATCHED]) {
  const emit = http.Server.prototype.emit;
  http.Server.prototype.emit = function guardedEmit(event, req, res, ...rest) {
    if (event === "request" && !ALLOWED_METHODS.has(req.method)) {
      refuse(res);
      return true;
    }
    if (event === "connect") {
      // CONNECT (a tunnel request) has no handler here: refuse it instead of leaving the socket hanging.
      const socket = res;
      socket.end(`HTTP/1.1 405 Method Not Allowed\r\nAllow: ${ALLOW_HEADER}\r\nCache-Control: no-store\r\nContent-Length: 0\r\nConnection: close\r\n\r\n`);
      return true;
    }
    return emit.call(this, event, req, res, ...rest);
  };
  Object.defineProperty(http.Server.prototype, PATCHED, { value: true });
}

export { ALLOWED_METHODS };
