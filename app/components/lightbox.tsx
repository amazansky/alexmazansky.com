"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export const OPEN_LIGHTBOX_EVENT = "lightbox:open";

const ZOOM = 2.5;

type Item = {
  src: string;
  alt: string;
  /** HTML of the image's own <figcaption>, if it has one. */
  captionHtml: string;
  width: number;
  height: number;
};

function readItem(el: HTMLImageElement): Item {
  return {
    src: el.dataset.lightboxSrc || el.currentSrc || el.src,
    alt: el.alt || "",
    captionHtml:
      el
        .closest("[data-lightbox-item]")
        ?.querySelector("[data-lightbox-caption]")?.innerHTML ?? "",
    width: Number(el.dataset.lightboxWidth) || el.naturalWidth || 1600,
    height: Number(el.dataset.lightboxHeight) || el.naturalHeight || 1200,
  };
}

const clamp = (n: number) => Math.min(100, Math.max(0, n));

/**
 * Full-page image viewer, mounted once in the root layout. Any element rendered
 * by <ZoomableImage /> opens it. Images on the page become a gallery in DOM
 * order, browsable with arrows, swipes, keys, or the thumbnail strip. Clicking
 * the image zooms in where you clicked; moving the mouse (or dragging on touch)
 * pans, like a product photo viewer in an online store.
 */
export default function Lightbox() {
  const [items, setItems] = useState<Item[]>([]);
  const [index, setIndex] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });

  const closeRef = useRef<HTMLButtonElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const gesture = useRef<{
    x: number;
    y: number;
    origin: { x: number; y: number };
    moved: boolean;
    type: string;
  } | null>(null);

  const isOpen = index !== null;
  const count = items.length;

  const close = useCallback(() => {
    setIndex(null);
    setZoomed(false);
    returnFocusRef.current?.focus({ preventScroll: true });
  }, []);

  const go = useCallback(
    (delta: number) => {
      if (count < 2) return;
      setZoomed(false);
      setIndex((i) => (i === null ? i : (i + delta + count) % count));
    },
    [count]
  );

  // Open requests from <ZoomableImage />
  useEffect(() => {
    const onOpen = (e: Event) => {
      const el = (e as CustomEvent<HTMLImageElement>).detail;
      const all = Array.from(
        document.querySelectorAll<HTMLImageElement>("img[data-lightbox]")
      );
      const i = Math.max(0, all.indexOf(el));
      returnFocusRef.current = el;
      setItems(all.length ? all.map(readItem) : [readItem(el)]);
      setZoomed(false);
      setOrigin({ x: 50, y: 50 });
      setIndex(i);
    };
    window.addEventListener(OPEN_LIGHTBOX_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_LIGHTBOX_EVENT, onOpen);
  }, []);

  // Keyboard, scroll lock, initial focus
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, close, go]);

  // Keep the active thumbnail in view
  useEffect(() => {
    if (index === null) return;
    const thumb = thumbsRef.current?.children[index] as HTMLElement | undefined;
    thumb?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [index]);

  if (!isOpen || typeof document === "undefined") return null;
  const item = items[index];
  if (!item) return null;

  const originFromPoint = (el: HTMLElement, clientX: number, clientY: number) => {
    const r = el.getBoundingClientRect();
    return {
      x: clamp(((clientX - r.left) / r.width) * 100),
      y: clamp(((clientY - r.top) / r.height) * 100),
    };
  };

  // --- Pointer handling on the image: tap/click toggles zoom, mouse move or
  // touch drag pans while zoomed, horizontal swipe navigates while not zoomed.
  const onPointerDown = (e: React.PointerEvent<HTMLImageElement>) => {
    gesture.current = {
      x: e.clientX,
      y: e.clientY,
      origin,
      moved: false,
      type: e.pointerType,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLImageElement>) => {
    const g = gesture.current;
    if (zoomed && e.pointerType === "mouse") {
      // Desktop: the zoomed view follows the cursor
      setOrigin(originFromPoint(e.currentTarget, e.clientX, e.clientY));
      return;
    }
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) g.moved = true;
    if (zoomed) {
      // Touch: drag the picture around
      const r = e.currentTarget.getBoundingClientRect();
      const k = ZOOM / (ZOOM - 1);
      setOrigin({
        x: clamp(g.origin.x - (dx / r.width) * 100 * k),
        y: clamp(g.origin.y - (dy / r.height) * 100 * k),
      });
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLImageElement>) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.moved) {
      // Tap / click
      if (zoomed) setZoomed(false);
      else {
        setOrigin(originFromPoint(e.currentTarget, e.clientX, e.clientY));
        setZoomed(true);
      }
    } else if (!zoomed && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? 1 : -1);
    }
  };

  const navButton =
    "absolute top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-black/50 text-white text-2xl hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-white";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
      className="fixed inset-0 z-[100] flex flex-col bg-neutral-950 text-white"
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 text-sm">
        <span className="tabular-nums text-white/70">
          {count > 1 ? `${index + 1} / ${count}` : ""}
        </span>
        <div className="flex items-center gap-4">
          <button
            ref={closeRef}
            onClick={close}
            aria-label="Close image viewer"
            className="flex h-9 w-9 items-center justify-center rounded-full text-2xl leading-none hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
          >
            ×
          </button>
        </div>
      </div>

      {/* Stage */}
      <div
        className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden px-2 sm:px-16"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        {count > 1 && (
          <button
            onClick={() => go(-1)}
            aria-label="Previous image"
            className={`${navButton} left-2 sm:left-4`}
          >
            ‹
          </button>
        )}
        <Image
          key={item.src}
          src={item.src}
          alt={item.alt}
          width={item.width}
          height={item.height}
          sizes="100vw"
          quality={90}
          priority
          draggable={false}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (gesture.current = null)}
          className={`max-h-full max-w-full w-auto h-auto object-contain select-none transition-transform duration-200 ease-out ${
            zoomed ? "cursor-zoom-out touch-none" : "cursor-zoom-in"
          }`}
          style={{
            transform: zoomed ? `scale(${ZOOM})` : "none",
            transformOrigin: `${origin.x}% ${origin.y}%`,
          }}
        />
        {count > 1 && (
          <button
            onClick={() => go(1)}
            aria-label="Next image"
            className={`${navButton} right-2 sm:right-4`}
          >
            ›
          </button>
        )}
      </div>

      {/* Caption + thumbnails */}
      <div className="px-4 pt-3 pb-4 space-y-3">
        {item.captionHtml && (
          <p
            className="mx-auto max-w-2xl text-center text-sm text-white/80 [&_a]:underline"
            // Copied from the post's own rendered caption, so links etc. survive.
            dangerouslySetInnerHTML={{ __html: item.captionHtml }}
          />
        )}
        {count > 1 && (
          <div
            ref={thumbsRef}
            className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]"
          >
            {items.map((t, i) => (
              <button
                key={`${t.src}-${i}`}
                onClick={() => {
                  setZoomed(false);
                  setIndex(i);
                }}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === index}
                className={`relative h-12 w-12 sm:h-14 sm:w-14 shrink-0 first:ml-auto last:mr-auto overflow-hidden rounded-md transition-opacity ${
                  i === index
                    ? "opacity-100 ring-2 ring-white"
                    : "opacity-50 hover:opacity-90"
                }`}
              >
                <Image
                  src={t.src}
                  alt=""
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
