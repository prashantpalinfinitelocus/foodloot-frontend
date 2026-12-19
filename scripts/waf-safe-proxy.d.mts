import type { RequestListener, Server } from "node:http";

export function createHandler(targetPort: number): RequestListener;
export function restoreHeaders(headers: Record<string, string | string[] | undefined>, decodedLength: number): Record<string, string | string[] | undefined>;
export function decodeBase64Url(text: string): Buffer;
export function startProxy(options: { port: number; targetPort: number }): Promise<Server>;
export function waitForPort(port: number, timeoutMs: number): Promise<void>;
