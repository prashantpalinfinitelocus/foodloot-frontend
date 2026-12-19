"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { useAssets } from "@/components/common/assets-provider";
import { cn } from "@/lib/utils/cn";

export interface UniqueCodeBannerProps {
  className?: string;
  label?: string;
}

/**
 * Dark card that shows where the code is: the label animation from the media library, played once and left on its last
 * picture. Without it (not uploaded, can't load or play) a bottle is drawn with its label unfurling instead.
 */
export function UniqueCodeBanner({ className, label = "Your unique code" }: UniqueCodeBannerProps) {
  const { labelVideo } = useAssets().code;
  const [failed, setFailed] = useState(false);
  if (labelVideo && !failed) {
    return <LabelVideo src={labelVideo.src} label={label} onFail={() => setFailed(true)} className={className} />;
  }
  return <DrawnLabel className={className} label={label} />;
}

// Figma's card: 180x157 on a phone, 467x406 on desktop. The caller gives it its width.
const CARD = "@container relative aspect-[467/406] w-full overflow-hidden rounded-2xl md:rounded-[20px]";

interface LabelVideoProps {
  src: string;
  /** Read out in place of the words in the video. */
  label: string;
  onFail: () => void;
  className?: string;
}

function LabelVideo({ src, label, onFail, className }: LabelVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const onFailRef = useRef(onFail);
  useEffect(() => {
    onFailRef.current = onFail;
  });

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      // No movement: straight to the last picture, the label open.
      const showEnd = () => {
        video.currentTime = video.duration;
      };
      if (video.readyState >= 1) showEnd();
      else video.addEventListener("loadedmetadata", showEnd, { once: true });
      return () => video.removeEventListener("loadedmetadata", showEnd);
    }
    // Started here, not with autoPlay, to learn when the browser won't play it (a phone saving power).
    let left = false;
    video.play().catch(() => {
      if (!left) onFailRef.current();
    });
    return () => {
      left = true;
    };
  }, [src]);

  return (
    // The card is the video's own background grey, so the video's arrival doesn't show.
    <div className={cn(CARD, "bg-[#2c2c2c]", className)}>
      <video
        ref={ref}
        src={src}
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        onError={onFail}
        // Figma's crop of the 16:9 video: 62% of its width and 96% of its height, the whole bottle and its open label.
        className="absolute bottom-0 left-[-33.72%] h-[103.75%] w-[160.83%] max-w-none object-cover"
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}

function DrawnLabel({ className, label }: { className?: string; label: string }) {
  // Peeled bottle photo (with its drop shadow), from the media library.
  const { labelBottle } = useAssets().code;
  return (
    <div
      className={cn(
        CARD,
        "flex items-center justify-center bg-[#212121] md:bg-charcoal",
        className,
      )}
    >
      <div className="relative flex items-start pl-[22px] @min-[260px]:pl-6 @min-[380px]:scale-[1.4]">
        {labelBottle && (
          <Image
            src={labelBottle.src}
            width={labelBottle.width}
            height={labelBottle.height}
            alt=""
            preload
            className="absolute top-[-4px] left-[-4px] z-10 h-20 w-[30px] max-w-none @min-[260px]:top-0 @min-[260px]:left-0 @min-[260px]:h-[90px] @min-[260px]:w-[28px]"
          />
        )}
        <span
          className="mt-4 -ml-[3px] flex h-8 w-[130px] animate-label-unfurl items-center justify-center border-y-4 border-brand bg-white text-[9px] leading-[1.5] font-semibold tracking-[0.04em] text-brand uppercase shadow-[0_2px_6px_rgb(0_0_0/0.3)] @min-[260px]:mt-5 @min-[260px]:ml-0 @min-[260px]:h-10 @min-[260px]:w-[225px] @min-[260px]:border-y-[5px] @min-[260px]:text-sm @min-[260px]:shadow-[0_5px_7.5px_rgb(64_0_0/0.4)]"
          style={{ transformOrigin: "left center" }}
        >
          {label}
        </span>
        <span aria-hidden="true" className="h-[72px] w-0 @min-[260px]:h-[90px]" />
      </div>
    </div>
  );
}
