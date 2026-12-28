'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

export function ChristmasEffects() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [snowing, setSnowing] = useState(true);
  const [bulbCount, setBulbCount] = useState(28);

  const isAdmin = pathname?.startsWith('/admin');

  useEffect(() => {
    if (isAdmin) return;
    function updateBulbs() {
      setBulbCount(Math.max(18, Math.floor(window.innerWidth / 48)));
    }
    updateBulbs();
    window.addEventListener('resize', updateBulbs, { passive: true });
    return () => window.removeEventListener('resize', updateBulbs);
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let running = false;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let particles: Array<{
      x: number;
      y: number;
      radius: number;
      speed: number;
      drift: number;
      opacity: number;
      type: 'circle' | 'snow';
    }> = [];

    function resizeSnow() {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const total = width < 768 ? 18 : 42;
      particles = Array.from({ length: total }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 2.5 + 0.7,
        speed: Math.random() * 1 + 0.3,
        drift: Math.random() * 0.8 - 0.4,
        opacity: Math.random() * 0.6 + 0.2,
        type: Math.random() > 0.5 ? 'circle' : 'snow',
      }));
    }

    function drawSnow() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      if (!snowing) return;

      for (const p of particles) {
        p.y += p.speed;
        p.x += p.drift;

        if (p.y > height + 5) {
          p.y = -5;
          p.x = Math.random() * width;
        }
        if (p.x > width + 5) p.x = -5;
        if (p.x < -5) p.x = width + 5;

        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = '#ffffff';

        if (p.type === 'circle') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.font = `${p.radius * 4}px Arial`;
          ctx.fillText('❄', p.x, p.y);
        }
      }
      ctx.globalAlpha = 1;
    }

    function animate() {
      if (!running) return;
      drawSnow();
      animationFrame = requestAnimationFrame(animate);
    }

    function start() {
      if (running || reducedMotion) return;
      running = true;
      animate();
    }

    function stop() {
      running = false;
      cancelAnimationFrame(animationFrame);
    }

    resizeSnow();

    let deferTimer: ReturnType<typeof setTimeout> | undefined;

    if (reducedMotion || !snowing) {
      drawSnow();
    } else {
      // Defer continuous animation until after initial LCP/paint window
      deferTimer = setTimeout(() => {
        start();
      }, 2400);
    }

    function handleVisibility() {
      if (document.hidden) stop();
      else if (snowing) start();
    }

    window.addEventListener('resize', resizeSnow, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (deferTimer) clearTimeout(deferTimer);
      stop();
      window.removeEventListener('resize', resizeSnow);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isAdmin, snowing]);

  if (isAdmin) return null;

  return (
    <>
      {/* 1. Top Fairy Lights */}
      <div id="xmas-lights" aria-hidden="true">
        {Array.from({ length: bulbCount }, (_, i) => (
          <span key={i} className="xmas-bulb" />
        ))}
      </div>

      {/* 2. Falling Snowfall Canvas */}
      <canvas ref={canvasRef} id="xmas3-snowfall" aria-hidden="true" />

      {/* 3. Snow Toggle Pill */}
      <button
        id="xmas-snow-toggle"
        type="button"
        onClick={() => setSnowing((s) => !s)}
      >
        {snowing ? '❄ Snowing' : '❄ Snow Off'}
      </button>

      {/* 4. Floating Animated Santa Claus */}
      <div id="xmas3-floating-santa" aria-hidden="true">
        <span className="xmas3-sparkle xmas3-sparkle-one">✦</span>
        <span className="xmas3-sparkle xmas3-sparkle-two">✧</span>
        <span className="xmas3-sparkle xmas3-sparkle-three">✦</span>

        <svg viewBox="0 0 180 200" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="santaNewRed" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ff5555" />
              <stop offset="100%" stopColor="#a90020" />
            </linearGradient>
            <linearGradient id="santaNewWhite" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#dce4eb" />
            </linearGradient>
            <linearGradient id="santaNewSkin" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffd1ae" />
              <stop offset="100%" stopColor="#e69b77" />
            </linearGradient>
          </defs>

          <ellipse cx="88" cy="192" rx="45" ry="5" fill="#000" opacity=".13" />

          <path d="M56 153 L52 181 Q43 190 30 186 Q24 182 34 174 L43 151 Z" fill="#a80d24" />
          <path d="M105 153 L112 179 Q122 188 136 182 Q144 176 130 171 L122 148 Z" fill="#a80d24" />

          <path d="M32 174 Q43 171 55 181 L61 190 Q42 198 25 190 Q21 183 32 174 Z" fill="#252525" />
          <path d="M112 177 Q126 169 137 180 Q150 188 137 193 L116 191 Z" fill="#252525" />

          <path d="M43 101 Q52 80 87 82 Q124 79 137 105 L133 163 Q88 180 42 163 Z" fill="url(#santaNewRed)" />
          <path d="M42 157 Q87 170 134 157 L135 171 Q88 186 41 171 Z" fill="url(#santaNewWhite)" />

          <rect x="43" y="132" width="91" height="12" rx="4" fill="#27211d" />
          <rect x="79" y="128" width="20" height="20" rx="3" fill="#eac15f" />
          <rect x="84" y="133" width="10" height="10" rx="1" fill="#32271c" />

          <path d="M48 108 Q24 103 17 75" fill="none" stroke="url(#santaNewRed)" strokeWidth="20" strokeLinecap="round" />
          <path d="M9 70 Q0 58 8 49 Q16 40 25 49 L31 65 Q30 78 18 80 Z" fill="url(#santaNewWhite)" />
          <path d="M13 55 Q9 43 17 39 Q24 36 28 45 L29 57" fill="url(#santaNewSkin)" stroke="#e5a17d" strokeWidth="1" />

          <path d="M129 108 Q147 116 148 135" fill="none" stroke="url(#santaNewRed)" strokeWidth="20" strokeLinecap="round" />
          <ellipse cx="148" cy="141" rx="12" ry="10" fill="url(#santaNewWhite)" />

          <rect x="74" y="77" width="27" height="20" rx="9" fill="url(#santaNewSkin)" />
          <ellipse cx="87" cy="61" rx="38" ry="39" fill="url(#santaNewSkin)" />
          <circle cx="50" cy="65" r="8" fill="#eaa27f" />
          <circle cx="124" cy="65" r="8" fill="#eaa27f" />

          <path d="M49 42 Q55 3 99 9 Q129 14 138 48 Q91 38 49 52 Z" fill="url(#santaNewRed)" />
          <path d="M47 43 Q91 32 138 46 Q147 54 137 61 Q89 49 48 60 Q38 53 47 43 Z" fill="url(#santaNewWhite)" />
          <circle cx="135" cy="17" r="12" fill="url(#santaNewWhite)" />

          <path d="M64 51 Q74 44 82 51" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" />
          <path d="M94 51 Q104 44 112 51" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" />

          <ellipse cx="74" cy="63" rx="3" ry="4" fill="#34241f" />
          <ellipse cx="102" cy="63" rx="3" ry="4" fill="#34241f" />
          <ellipse cx="88" cy="75" rx="8" ry="6" fill="#e9957d" />

          <path d="M52 80 Q43 100 58 123 Q68 145 88 150 Q109 145 119 123 Q133 100 121 80 Q104 96 88 94 Q67 96 52 80 Z" fill="url(#santaNewWhite)" />
          <path d="M86 83 Q68 73 60 86 Q56 100 83 102 Q91 97 86 83 Z" fill="#ffffff" />
          <path d="M91 83 Q108 73 116 86 Q120 100 93 102 Q85 97 91 83 Z" fill="#ffffff" />
          <path d="M79 110 Q88 117 98 110" fill="none" stroke="#b96d58" strokeWidth="2.5" strokeLinecap="round" />

          <circle cx="88" cy="119" r="3" fill="#e9c36b" />
          <circle cx="69" cy="29" r="3" fill="#e8c36e" />

          <path d="M153 81 L153 111 Q153 125 165 125 Q176 125 176 113 L176 104" fill="none" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" />
          <path d="M153 81 L153 111 Q153 125 165 125 Q176 125 176 113 L176 104" fill="none" stroke="#e22c36" strokeWidth="3" strokeDasharray="9 8" strokeLinecap="round" />
        </svg>
      </div>
    </>
  );
}
