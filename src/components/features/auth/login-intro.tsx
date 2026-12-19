"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";

import { useAssets } from "@/components/common/assets-provider";
import { LegalFooter } from "@/components/common/legal-footer";
import { AUTH_COPY } from "@/constants/auth";
import { trackEvent } from "@/lib/analytics/gtag";
import { isSvgImage } from "@/lib/media/image-format";
import { cn } from "@/lib/utils/cn";

/** A box on screen: where the pop-up's bottle was when the log-in went through. */
export interface IntroOrigin {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface LoginIntroProps {
  onDone: () => void;
  origin?: IntroOrigin | null;
}

// Figma: "Bottle zoom · match cut" Smart animates for 1s on cubic-bezier(0.9, 0, 0.65, 0.9), waits 50ms,
// then dissolves into the login animation over 400ms, ease-in-out.
const ZOOM_MS = 1000;
const HOLD_MS = 50;
const SAFETY_MS = 10000;
const NO_VIDEO_MS = 2500;

/**
 * Where the bottle stands in the video's first frame, so the pop-up's bottle can land exactly on it. Measured on
 * `foodLoot.mp4` (1080 × 1920) and `straightBottle` by lining up their labels, as fractions of the frame and of the
 * bottle image. Measure again if either file is replaced by different art.
 */
const VIDEO = { w: 1080, h: 1920, labelX: 0.503, labelY: 0.529 };
const BOTTLE = { labelX: 0.494, labelY: 0.436, heightInFrame: 1.02 };

/**
 * How the bottle's file is asked for, in the pop-up and here alike. It has to be the same file, full-screen size from
 * the start: one the browser still had to fetch would arrive after the zoom is over.
 */
export function introBottleSource(src: string): Pick<ImageProps, "sizes" | "unoptimized"> {
  // Vectors are sent as they are: the image optimizer doesn't rasterise SVG.
  return { sizes: "100vw", unoptimized: isSvgImage(src) };
}

type Phase = "zoom" | "video";

/**
 * The pop-up bottle's box once it covers the one in the phone video, which is as tall as the screen and centred: on
 * most phones its sides run a little off the screen.
 */
function landingBox(ratio: number): IntroOrigin {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const k = vh / VIDEO.h;
  const height = VIDEO.h * k * BOTTLE.heightInFrame;
  const width = height * ratio;
  return {
    left: vw / 2 + (VIDEO.labelX - 0.5) * VIDEO.w * k - BOTTLE.labelX * width,
    top: vh / 2 + (VIDEO.labelY - 0.5) * VIDEO.h * k - BOTTLE.labelY * height,
    width,
    height,
  };
}

/**
 * After the log-in: the pop-up's own bottle grows until it covers the bottle the video opens on, then dissolves into
 * the video, so it reads as one bottle from the pop-up to the animation. Desktop has its own, landscape video.
 */
export function LoginIntro({ onDone, origin }: LoginIntroProps) {
  const assets = useAssets();
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const done = useRef(false);
  // Only ever mounted in the browser, after the OTP, so the screen can be read straight away.
  const [desktop] = useState(() => window.matchMedia("(min-width: 768px)").matches);
  const video = desktop ? assets.introVideoDesktop : assets.introVideo;
  // Desktop without its own video yet goes straight on to the app.
  const skipped = desktop && !video;
  // The bottle zoom is measured on the phone video; desktop starts on its video directly.
  const [phase, setPhase] = useState<Phase>(desktop ? "video" : "zoom");
  const [zoomed, setZoomed] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  // Laid out at its final size and scaled down to the pop-up's bottle to start with, so it stays sharp as it grows.
  const [landing] = useState(() =>
    origin && origin.height > 0 ? landingBox(origin.width / origin.height) : null,
  );

  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDoneRef.current();
  };
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });

  useEffect(() => {
    if (skipped || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishRef.current();
      return;
    }

    // Focus the overlay, not Skip: focusing Skip right after the OTP was typed draws its keyboard focus ring
    // as a second border. Tab still reaches Skip.
    overlayRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finishRef.current();
    };
    window.addEventListener("keydown", onKey);

    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setZoomed(true));
    });
    const cut = window.setTimeout(() => setPhase("video"), ZOOM_MS + HOLD_MS);
    const safety = window.setTimeout(() => finishRef.current(), SAFETY_MS);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(cut);
      window.clearTimeout(safety);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [skipped]);

  useEffect(() => {
    if (phase !== "video" || skipped) return;
    let fallback: number | undefined;
    const player = videoRef.current;
    if (!player) {
      fallback = window.setTimeout(() => finishRef.current(), NO_VIDEO_MS);
    } else {
      player.play().catch(() => {
        fallback = window.setTimeout(() => finishRef.current(), NO_VIDEO_MS);
      });
    }
    return () => {
      if (fallback) window.clearTimeout(fallback);
    };
  }, [phase, skipped]);

  return (
    <div
      ref={overlayRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={AUTH_COPY.intro.label}
      className="fixed inset-0 z-[100] overflow-hidden outline-none"
    >
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 bg-[#15100b] transition-opacity duration-300 ease-out",
          zoomed || skipped ? "opacity-100" : "opacity-0",
        )}
      />

      {!desktop && assets.bottle && origin && landing && (
        <Image
          src={assets.bottle.src}
          width={assets.bottle.width}
          height={assets.bottle.height}
          alt=""
          aria-hidden="true"
          data-testid="intro-bottle"
          {...introBottleSource(assets.bottle.src)}
          loading="eager"
          decoding="sync"
          className="absolute max-w-none origin-top-left ease-[cubic-bezier(0.9,0,0.65,0.9)]"
          style={{
            ...landing,
            transform: zoomed
              ? "none"
              : `translate(${origin.left - landing.left}px, ${origin.top - landing.top}px) scale(${origin.height / landing.height})`,
            transitionProperty: "transform",
            transitionDuration: `${ZOOM_MS}ms`,
          }}
        />
      )}

      {video && (
      <video
        ref={videoRef}
        src={video.src}
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        // Dissolves in once there is a picture to show: until then the bottle stays.
        onPlaying={() => setVideoPlaying(true)}
        onEnded={finish}
        onError={finish}
        className={cn(
          "absolute object-cover transition-opacity duration-400 ease-in-out",
          desktop
            ? "inset-0 size-full"
            : // Wider than the video (an unfolded phone): its sides fade into the dark page.
              "top-0 left-1/2 aspect-[9/16] h-full max-w-none -translate-x-1/2 [@media(min-aspect-ratio:3/5)]:[mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]",
          videoPlaying ? "opacity-100" : "opacity-0",
        )}
      />
      )}

      {!desktop && (
        <div className="absolute inset-x-0 bottom-0">
          {phase === "video" && (
            <p className="pointer-events-none pb-6 text-center text-[42px] leading-[1.2] font-bold whitespace-nowrap text-white uppercase drop-shadow-[0_2px_10px_rgb(0_0_0/0.45)] animate-dissolve">
              {AUTH_COPY.intro.title}
            </p>
          )}
          <LegalFooter className="pb-[calc(1px+var(--safe-bottom))]" />
        </div>
      )}

      {!skipped && <button
        type="button"
        onClick={() => {
          trackEvent("login_animation_skipped", {});
          finish();
        }}
        className="absolute top-[calc(0.5rem+env(safe-area-inset-top,0px))] right-4 grid h-9 w-18 cursor-pointer place-items-center rounded-lg border-2 border-white/80 text-xs leading-[1.5] tracking-[0.06em] text-white uppercase transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:top-6 sm:right-6 md:top-10 md:right-12 md:h-[54px] md:w-[108px] md:rounded-xl md:border-[3px] md:text-base"
      >
        {AUTH_COPY.intro.skip}
      </button>}
    </div>
  );
}
