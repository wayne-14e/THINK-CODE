'use client';

import React, { useEffect, useRef, useState } from 'react';
import Snowfall from 'react-snowfall';
import confetti from 'canvas-confetti';
import { Snowflake } from 'lucide-react';
import { useIsClient } from '@/hooks/use-is-client';
import { useI18n } from '@/lib/i18n';
import {
  setNewYearEffectsEnabled,
  useNewYearEffectsEnabled,
  usePrefersReducedMotion,
} from '@/lib/new-year';

const EASTER_EGG_STORAGE_KEY = 'thinkcode_snowball_easter_egg';
const BRAND_CLICKS_TO_TRIGGER = 3;
const BRAND_CLICK_WINDOW_MS = 3500;
const PUFF_INTERVAL_MS = 140;
const MAX_TRAIL_PARTICLES = 40;

type TrailParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
};

const SNOW_COLORS = ['#ffffff', '#dbe2ff', '#8b95ff', '#35ed7e'];

function getSnowflakeCount() {
  if (typeof window === 'undefined') return 0;
  if (window.innerWidth < 640) return 45;
  if (window.innerWidth < 1024) return 80;
  return 125;
}

export function NewYearEffects() {
  const { t } = useI18n();
  const mounted = useIsClient();
  const enabled = useNewYearEffectsEnabled();
  const prefersReducedMotion = usePrefersReducedMotion();
  const active = mounted && enabled && !prefersReducedMotion;

  const [snowflakeCount, setSnowflakeCount] = useState(0);
  const [eggVisible, setEggVisible] = useState(false);

  const trailCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const confettiRef = useRef<ReturnType<typeof confetti.create> | null>(null);
  const brandClicksRef = useRef<number[]>([]);
  const eggTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Resize the snow count so phones are not asked to render a desktop blizzard.
  useEffect(() => {
    if (!mounted) return;

    const update = () => setSnowflakeCount(getSnowflakeCount());
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [mounted]);

  // Snowflake cursor trail on a single capped-DPR canvas.
  useEffect(() => {
    if (!active) return;

    const canvas = trailCanvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let frame = 0;
    let lastFrame = 0;
    let lastX = Number.NEGATIVE_INFINITY;
    let lastY = Number.NEGATIVE_INFINITY;
    const particles: TrailParticle[] = [];

    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const render = (time: number) => {
      const delta = lastFrame === 0 ? 16 : Math.min(time - lastFrame, 32);
      lastFrame = time;

      context.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let index = particles.length - 1; index >= 0; index -= 1) {
        const particle = particles[index];
        particle.life -= delta;

        if (particle.life <= 0) {
          particles.splice(index, 1);
          continue;
        }

        particle.x += particle.vx * delta * 0.06;
        particle.y += particle.vy * delta * 0.06;
        particle.vy += 0.0009 * delta;

        const progress = particle.life / particle.maxLife;
        context.globalAlpha = progress * 0.8;
        context.fillStyle = particle.color;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        context.fill();
      }

      context.globalAlpha = 1;

      if (particles.length > 0) {
        frame = requestAnimationFrame(render);
      } else {
        frame = 0;
      }
    };

    const spawn = (x: number, y: number) => {
      if (particles.length >= MAX_TRAIL_PARTICLES) return;

      const life = 500 + Math.random() * 450;
      const tint = Math.random();

      particles.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 0.7,
        vy: 0.15 + Math.random() * 0.45,
        size: 0.8 + Math.random() * 1.9,
        life,
        maxLife: life,
        color: tint > 0.88 ? '#8b95ff' : tint > 0.76 ? '#35ed7e' : '#eef2ff',
      });

      if (frame === 0) {
        lastFrame = 0;
        frame = requestAnimationFrame(render);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;

      const distance = Math.hypot(event.clientX - lastX, event.clientY - lastY);
      if (distance < 14) return;

      lastX = event.clientX;
      lastY = event.clientY;

      spawn(event.clientX, event.clientY);
      if (distance > 70) spawn(event.clientX, event.clientY);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [active]);

  // Click puff plus a persistent confetti instance used by the logo easter egg.
  useEffect(() => {
    if (!active) return;

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:46;';
    document.body.appendChild(canvas);

    const fire = confetti.create(canvas, {
      resize: true,
      useWorker: true,
      disableForReducedMotion: true,
    });
    confettiRef.current = fire;

    let lastPuff = 0;
    const onClick = (event: MouseEvent) => {
      const now = Date.now();
      if (now - lastPuff < PUFF_INTERVAL_MS) return;
      lastPuff = now;

      void fire({
        particleCount: 9,
        spread: 58,
        startVelocity: 7,
        gravity: 0.28,
        decay: 0.92,
        ticks: 70,
        scalar: 0.65,
        flat: true,
        colors: SNOW_COLORS,
        origin: {
          x: event.clientX / window.innerWidth,
          y: event.clientY / window.innerHeight,
        },
      });
    };

    window.addEventListener('click', onClick);

    return () => {
      window.removeEventListener('click', onClick);
      confettiRef.current = null;
      fire.reset();
      canvas.remove();
    };
  }, [active]);

  // Click the brand mark a few times for a one-per-session snowball.
  useEffect(() => {
    if (!active) return;

    const onBrandClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const brand = target?.closest<HTMLElement>('[data-brand-logo]');
      if (!brand) return;

      const now = Date.now();
      brandClicksRef.current = [
        ...brandClicksRef.current.filter((clickedAt) => now - clickedAt < BRAND_CLICK_WINDOW_MS),
        now,
      ];

      if (brandClicksRef.current.length < BRAND_CLICKS_TO_TRIGGER) return;
      brandClicksRef.current = [];

      try {
        if (window.sessionStorage.getItem(EASTER_EGG_STORAGE_KEY) === '1') return;
        window.sessionStorage.setItem(EASTER_EGG_STORAGE_KEY, '1');
      } catch {
        // Session storage can be unavailable; the visual still works once per mount.
      }

      const rect = brand.getBoundingClientRect();
      const fire = confettiRef.current;

      if (fire) {
        void fire({
          particleCount: 70,
          spread: 360,
          startVelocity: 26,
          gravity: 0.7,
          decay: 0.9,
          ticks: 130,
          scalar: 0.9,
          colors: SNOW_COLORS,
          origin: {
            x: (rect.left + rect.width / 2) / window.innerWidth,
            y: (rect.top + rect.height / 2) / window.innerHeight,
          },
        });
      }

      setEggVisible(true);
      if (eggTimerRef.current) clearTimeout(eggTimerRef.current);
      eggTimerRef.current = setTimeout(() => setEggVisible(false), 5200);
    };

    document.addEventListener('click', onBrandClick);

    return () => {
      document.removeEventListener('click', onBrandClick);
      if (eggTimerRef.current) {
        clearTimeout(eggTimerRef.current);
        eggTimerRef.current = null;
      }
      setEggVisible(false);
    };
  }, [active]);

  const label = prefersReducedMotion
    ? t('Snow is off because your device prefers reduced motion.')
    : enabled
      ? t('Snow is on. Turn New Year effects off.')
      : t('Snow is off. Turn New Year effects on.');

  return (
    <>
      {active && (
        <Snowfall
          color="#e9edff"
          snowflakeCount={snowflakeCount}
          speed={[0.6, 1.8]}
          wind={[-0.4, 1.2]}
          radius={[0.6, 2.4]}
          changeFrequency={220}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            pointerEvents: 'none',
            zIndex: 44,
          }}
        />
      )}

      {active && (
        <canvas
          ref={trailCanvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[45] h-full w-full"
        />
      )}

      <button
        type="button"
        onClick={() => setNewYearEffectsEnabled(!enabled)}
        disabled={!mounted || prefersReducedMotion}
        aria-pressed={enabled}
        aria-label={label}
        title={label}
        className={`fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-6 lg:right-6 z-40 inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3 py-2 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-cyan)] focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
          enabled
            ? 'border-[var(--brand-primary)]/50 bg-[var(--surface-raised)]/90 text-[var(--brand-primary)] hover:bg-[var(--surface-overlay)]/90'
            : 'border-[var(--surface-border)] bg-[var(--surface-raised)]/90 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-overlay)]/90'
        }`}
      >
        <Snowflake className="h-4 w-4 shrink-0" />
        <span className="hidden sm:inline">{enabled ? t('Snow on') : t('Snow off')}</span>
      </button>

      {eggVisible && (
        <div
          role="status"
          aria-live="polite"
          className="new-year-toast pointer-events-none fixed left-1/2 top-20 z-50 w-[min(22rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl border border-[var(--brand-primary)]/40 bg-[var(--surface-raised)]/95 px-5 py-4 text-center shadow-[0_18px_60px_rgba(53,237,126,0.18)] backdrop-blur-md"
        >
          <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-[var(--brand-primary)]">
            {t('Snowball deployed')}
          </p>
          <p className="mt-1.5 text-sm text-[var(--text-primary)]">
            {t('No algorithms were harmed. Back to thinking.')}
          </p>
        </div>
      )}
    </>
  );
}
