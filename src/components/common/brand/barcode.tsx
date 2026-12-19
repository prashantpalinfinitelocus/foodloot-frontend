import { cn } from "@/lib/utils/cn";

export interface BarcodeProps {
  value: string;
  className?: string;
}

export function Barcode({ value, className }: BarcodeProps) {
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  const pattern = `${value}${value.split("").reverse().join("")}`;
  for (let i = 0; i < pattern.length * 3; i++) {
    const code = pattern.charCodeAt(i % pattern.length) + i * 7;
    const width = (code % 3) + 1;
    const gap = ((code >> 2) % 2) + 1;
    bars.push({ x, w: width });
    x += width + gap;
  }

  return (
    <svg
      viewBox={`0 0 ${x} 40`}
      preserveAspectRatio="none"
      role="img"
      aria-label={`Barcode for ${value}`}
      className={cn("h-16 w-full", className)}
    >
      {bars.map((bar, index) => (
        <rect key={index} x={bar.x} y={0} width={bar.w} height={40} fill="currentColor" />
      ))}
    </svg>
  );
}
