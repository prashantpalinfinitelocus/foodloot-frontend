// Container entry point. Normally it just runs the Next.js standalone server. With WAF_SAFE_PROXY=true it runs Next.js on a
// loopback port and puts the base64 decoding proxy (waf-safe-proxy.cjs) on the public port.
import { spawn } from "node:child_process";

// First, so every server this process creates (the decoding proxy, or Next itself when it runs in-process) refuses
// methods the site never uses (TRACE...) with 405 instead of a 500.
import "./method-guard.mjs";
import { startProxy, waitForPort } from "./waf-safe-proxy.mjs";

if (process.env.WAF_SAFE_PROXY !== "true") {
  await import("./server.js");
} else {
  const publicPort = Number(process.env.PORT || 3000);
  const internalPort = Number(process.env.WAF_SAFE_INTERNAL_PORT || 3001);
  // The child is a separate process, so it preloads the guard too.
  const guard = new URL("./method-guard.mjs", import.meta.url).href;
  const child = spawn(process.execPath, ["--import", guard, "server.js"], {
    stdio: "inherit",
    env: { ...process.env, PORT: String(internalPort), HOSTNAME: "127.0.0.1" },
  });
  child.on("exit", (code) => process.exit(code ?? 1));
  for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => child.kill(signal));

  waitForPort(internalPort, 60_000)
    .then(() => startProxy({ port: publicPort, targetPort: internalPort }))
    .then(() => console.log(`waf-safe proxy on :${publicPort} -> next on :${internalPort}`))
    .catch((error) => {
      console.error(error);
      child.kill("SIGTERM");
      process.exit(1);
    });
}
