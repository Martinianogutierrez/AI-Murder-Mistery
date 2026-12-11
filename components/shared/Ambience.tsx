'use client';
import { useEffect, useRef } from 'react';

// Dust in the light, lamp flicker and vignette. Purely decorative.
export default function Ambience() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const context = canvas.getContext('2d');
    if (!context || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const motes = Array.from({ length: 45 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 0.6 + Math.random() * 1.6,
      speed: 0.004 + Math.random() * 0.01,
      phase: Math.random() * 6.28,
    }));
    const resize = () => {
      canvas.width = innerWidth;
      canvas.height = innerHeight;
    };
    resize();
    addEventListener('resize', resize);

    let frame = 0;
    const draw = (ms: number) => {
      const t = ms / 1000;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#f3d9a4';
      for (const m of motes) {
        const y = (((m.y - t * m.speed) % 1) + 1) % 1;
        const x = m.x + Math.sin(t * 0.25 + m.phase) * 0.02;
        context.globalAlpha = 0.12 + 0.22 * (0.5 + 0.5 * Math.sin(t * 0.7 + m.phase));
        context.beginPath();
        context.arc(x * canvas.width, y * canvas.height, m.size, 0, 6.29);
        context.fill();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="ambience" aria-hidden>
      <div className="flicker" />
      <canvas ref={ref} />
      <div className="vignette" />
    </div>
  );
}
