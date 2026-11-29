"use client";

import Image, { type ImageProps } from "next/image";
import type { ReactNode } from "react";
import { OPEN_LIGHTBOX_EVENT } from "./lightbox";

type ZoomableImageProps = ImageProps & {
  /** Shown under the image and in the full-page viewer. */
  caption?: ReactNode;
  /** Classes for the <figure> wrapper used when there's a caption. */
  figureClassName?: string;
};

const captionClass =
  "text-center text-xs sm:text-sm text-gray-500 my-2! italic";

/**
 * Drop-in replacement for next/image that opens the site-wide <Lightbox />
 * when clicked (or activated with Enter/Space). Without a caption, no wrapper
 * is added, so layout is identical to a plain next/image. With a caption, the
 * image and caption are wrapped in a <figure>, and the caption also shows in
 * the viewer.
 */
export default function ZoomableImage({
  className = "",
  caption,
  figureClassName = "my-6",
  ...props
}: ZoomableImageProps) {
  const src =
    typeof props.src === "string"
      ? props.src
      : "src" in props.src
        ? props.src.src
        : props.src.default.src;

  const open = (el: HTMLElement) =>
    window.dispatchEvent(new CustomEvent(OPEN_LIGHTBOX_EVENT, { detail: el }));

  const image = (
    <Image
      {...props}
      className={`cursor-zoom-in ${className}`}
      data-lightbox=""
      data-lightbox-src={src}
      data-lightbox-width={props.width}
      data-lightbox-height={props.height}
      role="button"
      tabIndex={0}
      onClick={(e) => {
        props.onClick?.(e);
        open(e.currentTarget);
      }}
      onKeyDown={(e) => {
        props.onKeyDown?.(e);
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open(e.currentTarget);
        }
      }}
    />
  );

  if (!caption) return image;

  return (
    <figure className={figureClassName} data-lightbox-item="">
      {image}
      <figcaption className={captionClass} data-lightbox-caption="">
        {caption}
      </figcaption>
    </figure>
  );
}
