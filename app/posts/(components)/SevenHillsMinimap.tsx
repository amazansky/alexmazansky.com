"use client";

import { useEffect, useRef, useState } from "react";
import route from "./seven-hills-route.json";

/**
 * Minimap for the seven hills post, fixed in the right margin on screens
 * 880px and wider (layout and sizing live in global.css, .route-minimap).
 * Lines (--color-minimap-line): SF outline and the smoothed Strava route.
 * Blue: the seven stops.
 * Red: where you are in the story, driven by scroll position.
 *
 * Markers in the post drive the red dot:
 *   <RouteStop n={k} />        arrive at stop k (put it before stop k's heading)
 *   <RouteStop n={k} leave />  start walking on from stop k
 * When a marker crosses the reading line (35% down the screen) the dot is at
 * that stop. Between an arrive and its leave marker the dot waits at the stop;
 * between a leave and the next arrive it moves along the route with scroll.
 */

const STOP_ATTR = "data-route-stop";
const READING_LINE = 0.35;

export function RouteStop({ n, leave = false }: { n: number; leave?: boolean }) {
  return (
    <span
      aria-hidden
      {...{ [STOP_ATTR]: n }}
      data-route-leave={leave ? "" : undefined}
      className="block h-0"
    />
  );
}

export default function SevenHillsMinimap() {
  const pathRef = useRef<SVGPathElement>(null);
  const [dot, setDot] = useState<{ x: number; y: number }>({
    x: route.stops[0].x,
    y: route.stops[0].y,
  });
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const path = pathRef.current;
      if (!path) return;

      // Document y of each marker, in page order.
      const markers = Array.from(
        document.querySelectorAll<HTMLElement>(`[${STOP_ATTR}]`)
      )
        .map((el) => ({
          n: Number(el.getAttribute(STOP_ATTR)),
          y: el.getBoundingClientRect().top + window.scrollY,
        }))
        .filter((m) => route.stops[m.n]);
      if (!markers.length) return;

      const probe = window.scrollY + window.innerHeight * READING_LINE;
      let length: number;
      let reached: number;

      const next = markers.findIndex((m) => m.y > probe);
      if (next === 0) {
        reached = markers[0].n;
        length = route.stops[reached].at;
      } else if (next === -1) {
        reached = markers[markers.length - 1].n;
        length = route.stops[reached].at;
      } else {
        const a = markers[next - 1];
        const b = markers[next];
        const t = (probe - a.y) / (b.y - a.y || 1);
        const la = route.stops[a.n].at;
        const lb = route.stops[b.n].at;
        length = la + (lb - la) * t;
        reached = a.n;
      }

      const p = path.getPointAtLength(
        Math.min(length, path.getTotalLength())
      );
      setDot({ x: p.x, y: p.y });
      setCurrent(reached);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Images load lazily and shift markers; re-measure when layout changes.
    const ro = new ResizeObserver(schedule);
    ro.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      ro.disconnect();
    };
  }, []);

  const [, , w, h] = route.viewBox;

  return (
    <aside
      aria-hidden
      data-route-minimap=""
      className="route-minimap fixed top-8 z-10 rounded-xl bg-minimap p-3 shadow-lg"
    >
      <svg viewBox={`0 0 ${w} ${h}`} className="block w-full h-auto">
        {/* Non-scaling strokes: widths are screen pixels at any map size. */}
        <path
          d={route.outline}
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
          className="fill-none stroke-minimap-line/55 stroke-1"
        />
        <path
          ref={pathRef}
          d={route.route}
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
          strokeLinecap="round"
          className="fill-none stroke-minimap-line stroke-[2.5]"
        />
        {route.stops.map((s, i) => (
          <circle
            key={s.name}
            cx={s.x}
            cy={s.y}
            r={i === current ? 26 : 20}
            className="fill-solarized-blue transition-[r] duration-300"
          >
            <title>{`${i + 1}. ${s.name}`}</title>
          </circle>
        ))}
        <circle
          cx={dot.x}
          cy={dot.y}
          r={28}
          strokeWidth={6}
          className="fill-solarized-red stroke-white"
        />
      </svg>
      <div className="mt-2 text-center text-xs text-caption">
        {current + 1}. {route.stops[current].name}
      </div>
    </aside>
  );
}
