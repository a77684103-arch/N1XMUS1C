import { useEffect, useRef } from 'react';
import { audioEngine } from '../audio/AudioEngine';

interface WaveCanvasProps {
  isPlaying: boolean;
  accentColor: string;
  intensity?: 'hero' | 'fullscreen';
  className?: string;
}

export function WaveCanvas({
  isPlaying,
  accentColor,
  intensity = 'hero',
  className = '',
}: WaveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const freqData = new Uint8Array(128);
    let rafId = 0;
    let phase = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      let bassEnergy = 0;
      let midEnergy = 0;
      let highEnergy = 0;

      const hasAudio = audioEngine.getFrequencyData(freqData);
      if (hasAudio) {
        for (let i = 0; i < 12; i++) bassEnergy += freqData[i];
        for (let i = 12; i < 48; i++) midEnergy += freqData[i];
        for (let i = 48; i < 96; i++) highEnergy += freqData[i];
        bassEnergy /= 12 * 255;
        midEnergy /= 36 * 255;
        highEnergy /= 48 * 255;
      } else if (isPlaying) {
        bassEnergy = 0.25 + 0.1 * Math.sin(phase * 2.1);
        midEnergy = 0.2 + 0.08 * Math.cos(phase * 1.4);
        highEnergy = 0.14;
      } else {
        bassEnergy = 0.06;
        midEnergy = 0.04;
        highEnergy = 0.03;
      }

      const cx = intensity === 'fullscreen' ? w * 0.5 : w * 0.72;
      const cy = h * 0.5;
      const baseRadius = Math.min(w, h) * (intensity === 'fullscreen' ? 0.28 : 0.36);

      // Ambient radial aura
      const auraRadius = baseRadius * (1.7 + bassEnergy * 0.75);
      const grad = ctx.createRadialGradient(cx, cy, baseRadius * 0.1, cx, cy, auraRadius);
      grad.addColorStop(0, `${accentColor}45`);
      grad.addColorStop(0.45, `${accentColor}1A`);
      grad.addColorStop(1, 'rgba(11, 12, 16, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, auraRadius, 0, Math.PI * 2);
      ctx.fill();

      // Organic layered frequency rings (Yandex My Wave inspired)
      const rings = 3;
      for (let r = 0; r < rings; r++) {
        ctx.beginPath();
        const points = 72;
        const ringScale = 0.8 + r * 0.22 + bassEnergy * 0.28;
        for (let i = 0; i <= points; i++) {
          const angle = (i / points) * Math.PI * 2;
          const binIdx = Math.floor((i / points) * 48) % 64;
          const binVal = hasAudio ? freqData[binIdx] / 255 : 0;

          const harmonic1 = Math.sin(angle * (3 + r) + phase * (1.1 + r * 0.35)) * (8 + midEnergy * 24);
          const harmonic2 = Math.cos(angle * (5 - r) - phase * 0.8) * (4 + highEnergy * 16);
          const audioPush = binVal * (intensity === 'fullscreen' ? 38 : 26);

          const rad = baseRadius * ringScale + harmonic1 + harmonic2 + audioPush;
          const x = cx + Math.cos(angle) * rad;
          const y = cy + Math.sin(angle) * rad;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle =
          r === 0
            ? `${accentColor}CC`
            : r === 1
              ? `${accentColor}66`
              : 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = r === 0 ? 2 : 1.25;
        ctx.stroke();
      }

      // Subtle spectrum bars at bottom of canvas when audio plays
      if (intensity === 'hero' && hasAudio) {
        const barCount = 44;
        const barW = 3;
        const gap = 5;
        const startX = 28;
        const baseY = h - 18;
        for (let i = 0; i < barCount; i++) {
          const val = freqData[i + 2] / 255;
          const barH = Math.max(3, val * 36);
          ctx.fillStyle = val > 0.55 ? `${accentColor}CC` : 'rgba(255, 255, 255, 0.18)';
          ctx.fillRect(startX + i * (barW + gap), baseY - barH, barW, barH);
        }
      }

      if (!prefersReduced) {
        phase += isPlaying ? 0.028 : 0.008;
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [isPlaying, accentColor, intensity]);

  return <canvas ref={canvasRef} className={`pointer-events-none block h-full w-full ${className}`} />;
}
