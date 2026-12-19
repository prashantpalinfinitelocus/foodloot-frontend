import { PUSH_SERVICE_WORKER } from "@/lib/push/service-worker";

export const dynamic = "force-static";

/** Served at the site root so the worker can control every page (a worker's scope is its own folder). */
export function GET(): Response {
  return new Response(PUSH_SERVICE_WORKER, {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "no-cache",
      "Service-Worker-Allowed": "/",
    },
  });
}
