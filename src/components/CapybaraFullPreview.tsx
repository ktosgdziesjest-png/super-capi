import { useEffect, useRef } from 'react';
import { drawCapybaraSprite } from '../game/renderer';
import { SkinId } from '../game/types';

interface CapybaraFullPreviewProps {
  skin: SkinId;
  width?: number;
  height?: number;
  scale?: number;
  locked?: boolean;
}

export function CapybaraFullPreview({
  skin,
  width = 160,
  height = 128,
  scale = 1.9,
  locked = false,
}: CapybaraFullPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    let raf = 0;
    let lastDraw = 0;
    const start = performance.now();

    const draw = (now: number) => {
      if (lastDraw === 0 || now - lastDraw >= 32) {
        lastDraw = now;
        const t = (now - start) / 1000;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        // Soft ground shadow oval under full-body capybara
        ctx.fillStyle = 'rgba(44, 26, 18, 0.14)';
        ctx.beginPath();
        ctx.ellipse(width * 0.5, height - 16, 42, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        drawCapybaraSprite(ctx, skin, {
          x: width * 0.49,
          y: height - 16,
          scale,
          facing: 1,
          walkPhase: locked ? 0 : t * 4.5,
          time: locked ? 0 : t,
          isTitle: true,
        });
      }

      if (!locked) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [skin, width, height, scale, locked]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: `${width}px`, height: `${height}px` }}
      className={`block ${locked ? 'grayscale opacity-55' : ''}`}
      aria-hidden="true"
    />
  );
}
