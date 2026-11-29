import React from "react";

const GAP_REM = 1;

/**
 * Named heights, expressed as the total aspect ratio of a full-width row that
 * would be this tall. Because they're ratios, they scale with screen width.
 *  - medium: as tall as a row of two portrait (3:4) photos side by side
 *  - small:  a bit shorter, for asides
 */
const SIZES = { medium: 1.5, small: 1.8 } as const;

type PhotoRowProps = {
  children: React.ReactNode;
  /** Caption under the whole row (per-image captions go on <Image caption>). */
  caption?: React.ReactNode;
  /**
   * Make the row shorter than full width, centered. "medium" matches a row of
   * two portrait photos; "small" is a little shorter. Scales on every screen.
   */
  size?: keyof typeof SIZES;
  /** Alternative to `size`: cap the row's height in px. */
  maxHeight?: number;
  /** Stack the images vertically on small screens instead of keeping a row. */
  stackOnMobile?: boolean;
};

/**
 * Lays images out in a single row where every image has the same height,
 * whatever their aspect ratios. Each child is an <Image> with width/height.
 *
 *   <PhotoRow size="small">
 *     <Image src="a.jpg" width={1024} height={768} alt="..." caption="..." />
 *     <Image src="b.jpg" width={768} height={1024} alt="..." />
 *   </PhotoRow>
 */
export default function PhotoRow({
  children,
  caption,
  size,
  maxHeight,
  stackOnMobile = false,
}: PhotoRowProps) {
  const items = React.Children.toArray(children).filter(
    React.isValidElement
  ) as React.ReactElement<any>[];

  const ratios = items.map((child) => {
    const w = Number(child.props.width);
    const h = Number(child.props.height);
    return w > 0 && h > 0 ? w / h : 1;
  });
  const total = ratios.reduce((a, b) => a + b, 0) || 1;
  const gaps = GAP_REM * (items.length - 1);

  let maxWidth: string | undefined;
  let widthFraction = 1; // share of the content column this row spans
  if (size) {
    // Same height as a full-width two-image row whose total aspect is SIZES[size].
    const fraction = total / SIZES[size];
    if (fraction < 1) widthFraction = fraction;
    if (fraction < 1)
      maxWidth = `calc((100% - ${GAP_REM}rem) * ${fraction.toFixed(4)} + ${gaps}rem)`;
  } else if (maxHeight) {
    maxWidth = `calc(${(maxHeight * total).toFixed(1)}px + ${gaps}rem)`;
  }

  // flex-grow = each image's share of the row => equal heights. Shares sum to
  // 1, so the row always fills its width (a sum below 1 would leave a gap).
  const itemFlex = stackOnMobile
    ? // On phones, stacked images are capped at 20rem tall and centered.
      "w-full max-w-[calc(var(--ar)*20rem)] mx-auto sm:max-w-none sm:mx-0 sm:w-auto sm:[flex:var(--grow)_1_0%]"
    : "[flex:var(--grow)_1_0%]";

  return (
    <figure className="my-6">
      <div
        className={`mx-auto flex ${stackOnMobile ? "flex-col sm:flex-row" : "flex-row"} items-start`}
        style={{ gap: `${GAP_REM}rem`, maxWidth }}
      >
        {items.map((child, i) => {
          const { className = "", ...rest } = child.props;
          // Fraction of the content column this image spans, for `sizes`.
          const share = (ratios[i] / total) * widthFraction;
          const sizes = stackOnMobile
            ? `(min-width: 640px) ${Math.ceil(576 * share)}px, 100vw`
            : `(min-width: 640px) ${Math.ceil(576 * share)}px, ${Math.ceil(100 * share)}vw`;
          return (
            <div
              key={i}
              className={`min-w-0 ${itemFlex}`}
              style={
                { "--ar": ratios[i], "--grow": ratios[i] / total } as React.CSSProperties
              }
            >
              {React.createElement(child.type, {
                ...rest,
                sizes: rest.sizes ?? sizes,
                figureClassName: "m-0",
                className: `block w-full h-auto ${className}`,
              })}
            </div>
          );
        })}
      </div>
      {caption && (
        <figcaption className="text-center text-sm text-gray-500 my-2! italic">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
