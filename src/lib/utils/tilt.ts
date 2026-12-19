import { gravityFromOrientation, type Vector } from "./food-physics";

interface PermissionRequesting {
  requestPermission?: () => Promise<"granted" | "denied">;
}

/**
 * iOS only reports the phone's tilt after the user allows "Motion & Orientation Access", and the prompt can only
 * be opened from a tap. Call this synchronously inside the tap's handler (e.g. Submit on the code form); elsewhere
 * it does nothing. Never throws.
 */
export function requestTiltPermission(): void {
  if (typeof window === "undefined" || typeof DeviceOrientationEvent === "undefined") return;
  const request = (DeviceOrientationEvent as unknown as PermissionRequesting).requestPermission;
  if (typeof request !== "function") return;
  request.call(DeviceOrientationEvent).catch(() => {});
}

function screenAngle(): number {
  if (typeof screen !== "undefined" && screen.orientation) return screen.orientation.angle;
  return 0;
}

/**
 * Calls `onGravity` with the screen-space direction of gravity whenever the phone tilts or turns. Returns the
 * unsubscribe. Devices without a tilt sensor (desktops) never call back, so callers keep gravity pointing down.
 */
export function subscribeTilt(onGravity: (gravity: Vector) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handle = (event: DeviceOrientationEvent) => {
    if (event.beta === null || event.gamma === null) return;
    onGravity(gravityFromOrientation(event.beta, event.gamma, screenAngle()));
  };
  window.addEventListener("deviceorientation", handle);
  return () => window.removeEventListener("deviceorientation", handle);
}
