"use client";

import createGlobe from "cobe";
import { useEffect, useRef } from "react";

/** Dot globe centred on Nigeria (cobe, MIT). Pauses off-screen; static for reduced motion. */
export function Globe({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let phi = 4.6; // Lagos facing the viewer
    let width = el.offsetWidth;
    let visible = true;
    const onResize = () => (width = el.offsetWidth);
    window.addEventListener("resize", onResize);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    const cities: [number, number][] = [
      [6.52, 3.38], // Lagos
      [9.07, 7.4], // Abuja
      [4.82, 7.03], // Port Harcourt
      [12.0, 8.52], // Kano
      [7.38, 3.94], // Ibadan
      [6.46, 7.55], // Enugu
      [6.34, 5.62], // Benin City
    ];

    const globe = createGlobe(el, {
      devicePixelRatio: 2,
      width: width * 2,
      height: width * 2,
      phi,
      theta: 0.25,
      dark: 1,
      diffuse: 1.2,
      mapSamples: 14000,
      mapBrightness: 5,
      baseColor: [0.16, 0.24, 0.41],
      markerColor: [1, 0.42, 0.36],
      glowColor: [0.12, 0.18, 0.32],
      markers: cities.map((location) => ({ location, size: 0.06 })),
    });

    // cobe v2 is driven through update(); our own loop lets us pause off-screen and for reduced motion.
    let raf = 0;
    const tick = () => {
      if (visible) {
        if (!reduce) phi += 0.003;
        globe.update({ phi, width: width * 2, height: width * 2 });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      globe.destroy();
      io.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={canvas} aria-hidden="true" className={className} style={{ width: "100%", aspectRatio: "1" }} />;
}
