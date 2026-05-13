import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

interface Star {
  x: number;
  y: number;
  z: number;
  size: number;
  baseOpacity: number;
  twinklePhase: number;
  twinkleSpeed: number;
  color: string;
}

interface ConstellationStar {
  x: number; // normalized 0-1
  y: number;
  size: number; // magnitude
  name?: string;
}

interface ConstellationDef {
  name: string;
  stars: ConstellationStar[];
  lines: [number, number][];
  centerX: number;
  centerY: number;
  scale: number;
  rotation: number;
}

interface Comet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
}

interface DustParticle {
  x: number;
  y: number;
  size: number;
  opacity: number;
  drift: { x: number; y: number };
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

interface Pulsar {
  x: number;
  y: number;
  color: string;
  phase: number;
  speed: number;
  size: number;
}

interface DistantGalaxy {
  x: number;
  y: number;
  rotation: number;
  size: number;
  color: { r: number; g: number; b: number };
  rotationSpeed: number;
}

// Real constellation patterns (normalized coordinates)
const CONSTELLATION_PATTERNS: Omit<ConstellationDef, 'centerX' | 'centerY' | 'scale' | 'rotation'>[] = [
  {
    name: 'Orion',
    stars: [
      { x: 0.0, y: 0.0, size: 2.2 },   // Betelgeuse (shoulder)
      { x: 0.4, y: 0.05, size: 2.0 },  // Bellatrix (shoulder)
      { x: 0.15, y: 0.4, size: 1.8 },  // Alnitak (belt)
      { x: 0.25, y: 0.42, size: 1.8 }, // Alnilam (belt)
      { x: 0.35, y: 0.44, size: 1.8 }, // Mintaka (belt)
      { x: 0.05, y: 0.85, size: 2.3 }, // Rigel (foot)
      { x: 0.5, y: 0.85, size: 1.6 },  // Saiph (foot)
      { x: 0.22, y: 0.55, size: 1.4 }, // Sword
      { x: 0.25, y: 0.65, size: 1.3 },
    ],
    lines: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6], [3, 7], [7, 8]],
  },
  {
    name: 'Ursa Major',
    stars: [
      { x: 0.0, y: 0.2, size: 1.9 },
      { x: 0.15, y: 0.15, size: 1.8 },
      { x: 0.3, y: 0.2, size: 1.7 },
      { x: 0.45, y: 0.3, size: 1.8 },
      { x: 0.55, y: 0.5, size: 1.7 },
      { x: 0.75, y: 0.55, size: 1.9 },
      { x: 0.95, y: 0.4, size: 2.0 },
    ],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]],
  },
  {
    name: 'Cassiopeia',
    stars: [
      { x: 0.0, y: 0.3, size: 1.8 },
      { x: 0.25, y: 0.0, size: 2.0 },
      { x: 0.5, y: 0.35, size: 1.9 },
      { x: 0.75, y: 0.05, size: 1.8 },
      { x: 1.0, y: 0.4, size: 1.7 },
    ],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
  {
    name: 'Crux',
    stars: [
      { x: 0.5, y: 0.0, size: 1.9 },
      { x: 0.5, y: 1.0, size: 2.1 },
      { x: 0.0, y: 0.5, size: 1.8 },
      { x: 1.0, y: 0.45, size: 1.9 },
    ],
    lines: [[0, 1], [2, 3]],
  },
  {
    name: 'Lyra',
    stars: [
      { x: 0.5, y: 0.0, size: 2.3 }, // Vega
      { x: 0.3, y: 0.4, size: 1.5 },
      { x: 0.7, y: 0.4, size: 1.5 },
      { x: 0.25, y: 0.85, size: 1.4 },
      { x: 0.75, y: 0.85, size: 1.4 },
    ],
    lines: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4]],
  },
  {
    name: 'Scorpius',
    stars: [
      { x: 0.0, y: 0.1, size: 1.8 },
      { x: 0.15, y: 0.05, size: 1.7 },
      { x: 0.3, y: 0.0, size: 2.2 }, // Antares
      { x: 0.45, y: 0.15, size: 1.8 },
      { x: 0.55, y: 0.35, size: 1.7 },
      { x: 0.6, y: 0.55, size: 1.6 },
      { x: 0.55, y: 0.75, size: 1.7 },
      { x: 0.4, y: 0.9, size: 1.8 },
      { x: 0.25, y: 0.95, size: 1.5 },
    ],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]],
  },
];

export const SpaceBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const starsRef = useRef<Star[]>([]);
  const constellationsRef = useRef<ConstellationDef[]>([]);
  const cometsRef = useRef<Comet[]>([]);
  const dustRef = useRef<DustParticle[]>([]);
  const shootingStarsRef = useRef<ShootingStar[]>([]);
  const pulsarsRef = useRef<Pulsar[]>([]);
  const galaxiesRef = useRef<DistantGalaxy[]>([]);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const animationRef = useRef<number>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      generateAll(canvas.width, canvas.height);
    };

    const generateStars = (W: number, H: number) => {
      const starCount = Math.floor((W * H) / 1200);
      starsRef.current = [];
      
      for (let i = 0; i < starCount; i++) {
        const rand = Math.random();
        let color = '#ffffff';
        
        if (rand > 0.92) color = '#ffe4b5';
        else if (rand > 0.84) color = '#fff4e0';
        else if (rand > 0.76) color = '#e6f3ff';
        else if (rand > 0.68) color = '#ffd4a3';
        else if (rand > 0.6) color = '#d4e5ff';
        
        const z = Math.random();
        
        starsRef.current.push({
          x: Math.random() * W,
          y: Math.random() * H,
          z,
          size: (Math.random() * 1.8 + 0.3) * (0.5 + z * 0.5),
          baseOpacity: Math.random() * 0.6 + 0.4,
          twinklePhase: Math.random() * Math.PI * 2,
          twinkleSpeed: Math.random() * 1.5 + 0.5,
          color
        });
      }
    };

    const generateConstellations = (W: number, H: number) => {
      constellationsRef.current = [];
      // Place constellations in different screen regions
      const placements = [
        { x: 0.15, y: 0.2, scale: 180 },
        { x: 0.8, y: 0.25, scale: 200 },
        { x: 0.1, y: 0.7, scale: 160 },
        { x: 0.85, y: 0.75, scale: 170 },
        { x: 0.5, y: 0.1, scale: 150 },
        { x: 0.5, y: 0.85, scale: 190 },
      ];
      
      const shuffled = [...CONSTELLATION_PATTERNS].sort(() => Math.random() - 0.5);
      
      placements.forEach((place, idx) => {
        const pattern = shuffled[idx % shuffled.length];
        constellationsRef.current.push({
          ...pattern,
          centerX: place.x * W,
          centerY: place.y * H,
          scale: place.scale,
          rotation: Math.random() * Math.PI * 2,
        });
      });
    };

    const generateDust = (W: number, H: number) => {
      dustRef.current = [];
      for (let i = 0; i < 100; i++) {
        dustRef.current.push({
          x: Math.random() * W,
          y: Math.random() * H,
          size: Math.random() * 1.2 + 0.3,
          opacity: Math.random() * 0.3 + 0.1,
          drift: {
            x: (Math.random() - 0.5) * 0.2,
            y: (Math.random() - 0.5) * 0.2
          }
        });
      }
    };

    const generatePulsars = (W: number, H: number) => {
      pulsarsRef.current = [];
      const colors = ['#80c8ff', '#ff80c0', '#80ffc0', '#ffc080', '#c080ff'];
      for (let i = 0; i < 5; i++) {
        pulsarsRef.current.push({
          x: Math.random() * W,
          y: Math.random() * H,
          color: colors[i],
          phase: Math.random() * Math.PI * 2,
          speed: 0.5 + Math.random() * 1.5,
          size: 2 + Math.random() * 2,
        });
      }
    };

    const generateGalaxies = (W: number, H: number) => {
      galaxiesRef.current = [];
      for (let i = 0; i < 3; i++) {
        galaxiesRef.current.push({
          x: Math.random() * W,
          y: Math.random() * H,
          rotation: Math.random() * Math.PI * 2,
          size: 60 + Math.random() * 60,
          color: i === 0 
            ? { r: 200, g: 180, b: 255 } 
            : i === 1 
              ? { r: 255, g: 200, b: 180 } 
              : { r: 180, g: 220, b: 255 },
          rotationSpeed: 0.0002 + Math.random() * 0.0003,
        });
      }
    };

    const generateAll = (W: number, H: number) => {
      generateStars(W, H);
      generateConstellations(W, H);
      generateDust(W, H);
      generatePulsars(W, H);
      generateGalaxies(W, H);
    };

    const spawnComet = (W: number, H: number) => {
      const side = Math.floor(Math.random() * 4);
      let x = 0, y = 0, vx = 0, vy = 0;
      const speed = 2 + Math.random() * 2;
      
      switch (side) {
        case 0: x = Math.random() * W; y = -50; vx = (Math.random() - 0.5) * speed; vy = speed; break;
        case 1: x = W + 50; y = Math.random() * H; vx = -speed; vy = (Math.random() - 0.5) * speed; break;
        case 2: x = Math.random() * W; y = H + 50; vx = (Math.random() - 0.5) * speed; vy = -speed; break;
        case 3: x = -50; y = Math.random() * H; vx = speed; vy = (Math.random() - 0.5) * speed; break;
      }
      
      cometsRef.current.push({ x, y, vx, vy, length: 80 + Math.random() * 100, life: 0, maxLife: 200 });
    };

    const spawnShootingStar = (W: number, H: number) => {
      const angle = Math.random() * Math.PI * 0.4 + Math.PI * 0.1;
      const speed = 8 + Math.random() * 6;
      shootingStarsRef.current.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 60,
        size: 1.5 + Math.random() * 1.5,
      });
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.targetX = (e.clientX / window.innerWidth - 0.5) * 30;
      mouseRef.current.targetY = (e.clientY / window.innerHeight - 0.5) * 30;
    };
    window.addEventListener('mousemove', handleMouseMove);

    let time = 0;
    let lastCometSpawn = 0;
    let lastShootingStar = 0;

    const animate = () => {
      time += 0.016;
      
      // Smoother mouse parallax
      mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.03;
      mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.03;
      
      const W = canvas.width;
      const H = canvas.height;
      
      ctx.clearRect(0, 0, W, H);

      // 1. Deep Space Base Gradient with Vignette
      const hueShift = Math.sin(time * 0.04) * 5;
      const bgGradient = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H));
      bgGradient.addColorStop(0, `hsl(${230 + hueShift}, 40%, 4%)`);
      bgGradient.addColorStop(0.5, `hsl(${235 + hueShift}, 45%, 2%)`);
      bgGradient.addColorStop(0.8, '#08080c');
      bgGradient.addColorStop(1, '#000000'); // Deep black vignette at edges
      ctx.fillStyle = bgGradient;
      ctx.fillRect(0, 0, W, H);

      // Subtle ambient dust scattering
      ctx.globalCompositeOperation = 'screen';
      const dustGrad = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W);
      dustGrad.addColorStop(0, 'rgba(255, 180, 100, 0.02)');
      dustGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = dustGrad;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';

      // 2. Volumetric Nebulae (Deep Layer)
      drawNebulas(ctx, W, H, time, 0.4); // Far layer

      // 3. Background Stars (Static/Very slow)
      drawStars(ctx, 0.1, time);

      // 4. Milky Way & Aurora (Mid Layer)
      drawAurora(ctx, W, H, time);
      drawMilkyWay(ctx, W, H, time);

      // 5. Midground Stars (Medium Parallax)
      drawStars(ctx, 0.4, time);

      // 6. Volumetric Nebulae (Closer Layer)
      drawNebulas(ctx, W, H, time, 0.8);

      // 7. Foreground Stars (Strong Parallax)
      drawStars(ctx, 0.9, time);

      // 8. Distant Galaxies & Pulsars
      drawGalaxies(ctx, time);
      drawPulsars(ctx, time);
      
      // 9. Interactive Elements
      drawDust(ctx, W, H);
      drawConstellations(ctx, time);
      
      if (time - lastCometSpawn > 10 + Math.random() * 15) {
        spawnComet(W, H);
        lastCometSpawn = time;
      }
      drawComets(ctx, W, H);
      
      if (time - lastShootingStar > 5 + Math.random() * 10) {
        spawnShootingStar(W, H);
        lastShootingStar = time;
      }
      drawShootingStars(ctx);

      animationRef.current = requestAnimationFrame(animate);
    };

    const drawStars = (ctx: CanvasRenderingContext2D, zLayer: number, time: number) => {
      starsRef.current.forEach(star => {
        // Only draw stars in this Z-range for multi-pass parallax
        if (Math.abs(star.z - zLayer) > 0.2) return;

        const parallaxX = mouseRef.current.x * star.z * 2;
        const parallaxY = mouseRef.current.y * star.z * 2;
        const x = star.x + parallaxX;
        const y = star.y + parallaxY;
        
        const twinkle = Math.sin(time * star.twinkleSpeed + star.twinklePhase) * 0.4;
        const opacity = Math.max(0.1, Math.min(1, star.baseOpacity + twinkle));
        
        // Sphere look for larger stars
        if (star.size > 1.4) {
          const haloGrad = ctx.createRadialGradient(x, y, 0, x, y, star.size * 6);
          haloGrad.addColorStop(0, star.color + '60');
          haloGrad.addColorStop(0.4, star.color + '10');
          haloGrad.addColorStop(1, 'transparent');
          ctx.fillStyle = haloGrad;
          ctx.globalAlpha = opacity * 0.5;
          ctx.beginPath();
          ctx.arc(x, y, star.size * 6, 0, Math.PI * 2);
          ctx.fill();
        }
        
        ctx.beginPath();
        ctx.arc(x, y, star.size, 0, Math.PI * 2);
        ctx.fillStyle = star.color;
        ctx.globalAlpha = opacity;
        ctx.fill();
        
        ctx.globalAlpha = 1;
      });
    };

    const drawAurora = (ctx: CanvasRenderingContext2D, W: number, H: number, time: number) => {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      
      for (let i = 0; i < 3; i++) {
        const offset = i * 2;
        const yPos = H * (0.3 + i * 0.2) + Math.sin(time * 0.3 + offset) * 50;
        
        const grad = ctx.createLinearGradient(0, yPos - 100, 0, yPos + 100);
        const hue1 = 180 + i * 60 + Math.sin(time * 0.1) * 20;
        const hue2 = 260 + i * 30 + Math.cos(time * 0.15) * 20;
        
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.5, `hsla(${hue1}, 70%, 50%, 0.04)`);
        grad.addColorStop(1, `hsla(${hue2}, 60%, 40%, 0)`);
        
        ctx.fillStyle = grad;
        ctx.filter = 'blur(40px)';
        
        ctx.beginPath();
        ctx.moveTo(0, yPos);
        for (let x = 0; x <= W; x += 20) {
          const wave = Math.sin(x * 0.005 + time * 0.5 + i) * 30 +
                      Math.sin(x * 0.01 + time * 0.3 + i * 2) * 20;
          ctx.lineTo(x, yPos + wave);
        }
        ctx.lineTo(W, yPos + 200);
        ctx.lineTo(0, yPos + 200);
        ctx.closePath();
        ctx.fill();
      }
      
      ctx.filter = 'none';
      ctx.restore();
    };

    const drawMilkyWay = (ctx: CanvasRenderingContext2D, W: number, H: number, time: number) => {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-Math.PI / 5 + Math.sin(time * 0.02) * 0.02);
      
      const drift = Math.sin(time * 0.02) * 20;
      
      const milkyGrad = ctx.createLinearGradient(-W, drift, W, drift);
      milkyGrad.addColorStop(0, 'transparent');
      milkyGrad.addColorStop(0.3, 'rgba(150, 130, 200, 0.05)');
      milkyGrad.addColorStop(0.5, 'rgba(180, 160, 220, 0.12)');
      milkyGrad.addColorStop(0.7, 'rgba(150, 130, 200, 0.05)');
      milkyGrad.addColorStop(1, 'transparent');
      
      ctx.fillStyle = milkyGrad;
      ctx.filter = 'blur(40px)';
      ctx.fillRect(-W, drift - 200, W * 2, 400);
      
      const coreGrad = ctx.createLinearGradient(-W, drift, W, drift);
      coreGrad.addColorStop(0, 'transparent');
      coreGrad.addColorStop(0.45, 'rgba(255, 220, 180, 0.07)');
      coreGrad.addColorStop(0.5, 'rgba(255, 230, 200, 0.15)');
      coreGrad.addColorStop(0.55, 'rgba(255, 220, 180, 0.07)');
      coreGrad.addColorStop(1, 'transparent');
      
      ctx.fillStyle = coreGrad;
      ctx.filter = 'blur(20px)';
      ctx.fillRect(-W, drift - 80, W * 2, 160);
      
      ctx.filter = 'none';
      ctx.restore();
    };

    const drawNebulas = (ctx: CanvasRenderingContext2D, W: number, H: number, time: number, depth: number = 1) => {
      const nebulas = [
        { baseX: W * 0.25, baseY: H * 0.35, color: { r: 100, g: 60, b: 180 }, size: 380, dx: Math.sin(time * 0.05) * 60, dy: Math.cos(time * 0.04) * 40 },
        { baseX: W * 0.75, baseY: H * 0.65, color: { r: 60, g: 120, b: 200 }, size: 320, dx: Math.cos(time * 0.06) * 50, dy: Math.sin(time * 0.05) * 35 },
        { baseX: W * 0.5, baseY: H * 0.15, color: { r: 200, g: 80, b: 120 }, size: 300, dx: Math.sin(time * 0.07) * 40, dy: Math.cos(time * 0.06) * 30 },
        { baseX: W * 0.15, baseY: H * 0.85, color: { r: 60, g: 180, b: 160 }, size: 420, dx: Math.cos(time * 0.04) * 70, dy: Math.sin(time * 0.03) * 50 },
        { baseX: W * 0.85, baseY: H * 0.2, color: { r: 220, g: 140, b: 60 }, size: 280, dx: Math.sin(time * 0.08) * 30, dy: Math.cos(time * 0.07) * 25 },
      ];

      nebulas.forEach((neb, idx) => {
        // Only draw half of nebulas in background pass, half in foreground pass
        if (depth < 0.6 && idx % 2 === 0) return;
        if (depth > 0.6 && idx % 2 !== 0) return;

        const parallaxX = mouseRef.current.x * depth * 3;
        const parallaxY = mouseRef.current.y * depth * 3;
        const x = neb.baseX + neb.dx + parallaxX;
        const y = neb.baseY + neb.dy + parallaxY;
        
        const pulse = 1 + Math.sin(time * 0.3 + neb.baseX * 0.01) * 0.1;
        const size = neb.size * pulse;
        
        const grad = ctx.createRadialGradient(x, y, 0, x, y, size);
        grad.addColorStop(0, `rgba(${neb.color.r}, ${neb.color.g}, ${neb.color.b}, ${0.15 * depth})`);
        grad.addColorStop(0.4, `rgba(${neb.color.r}, ${neb.color.g}, ${neb.color.b}, ${0.05 * depth})`);
        grad.addColorStop(1, 'transparent');
        
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      });
    };

    const drawGalaxies = (ctx: CanvasRenderingContext2D, time: number) => {
      galaxiesRef.current.forEach((gal) => {
        gal.rotation += gal.rotationSpeed;
        
        ctx.save();
        ctx.translate(gal.x, gal.y);
        ctx.rotate(gal.rotation);
        
        // Spiral arms
        const armCount = 2;
        for (let arm = 0; arm < armCount; arm++) {
          ctx.rotate((Math.PI * 2) / armCount);
          
          for (let r = 5; r < gal.size; r += 2) {
            const angle = (r / gal.size) * Math.PI * 2.5;
            const px = Math.cos(angle) * r;
            const py = Math.sin(angle) * r * 0.4; // Flatten for perspective
            
            const alpha = (1 - r / gal.size) * 0.15;
            ctx.fillStyle = `rgba(${gal.color.r}, ${gal.color.g}, ${gal.color.b}, ${alpha})`;
            ctx.beginPath();
            ctx.arc(px, py, 2 + Math.random() * 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        
        // Bright core
        const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, gal.size * 0.3);
        coreGrad.addColorStop(0, `rgba(${gal.color.r}, ${gal.color.g}, ${gal.color.b}, 0.4)`);
        coreGrad.addColorStop(0.5, `rgba(${gal.color.r}, ${gal.color.g}, ${gal.color.b}, 0.15)`);
        coreGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(0, 0, gal.size * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
      });
    };

    const drawDust = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
      dustRef.current.forEach(dust => {
        dust.x += dust.drift.x;
        dust.y += dust.drift.y;
        
        if (dust.x < 0) dust.x = W;
        if (dust.x > W) dust.x = 0;
        if (dust.y < 0) dust.y = H;
        if (dust.y > H) dust.y = 0;
        
        ctx.beginPath();
        ctx.arc(dust.x, dust.y, dust.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200, 200, 220, ${dust.opacity})`;
        ctx.fill();
      });
    };

    const drawPulsars = (ctx: CanvasRenderingContext2D, time: number) => {
      pulsarsRef.current.forEach(pulsar => {
        const pulse = Math.sin(time * pulsar.speed + pulsar.phase);
        const intensity = (pulse + 1) / 2; // 0-1
        
        // Gentle breathing glow instead of expanding rings
        const breathSize = pulsar.size * (3 + intensity * 2);
        const coreGrad = ctx.createRadialGradient(pulsar.x, pulsar.y, 0, pulsar.x, pulsar.y, breathSize);
        coreGrad.addColorStop(0, pulsar.color);
        coreGrad.addColorStop(0.25, pulsar.color + '60');
        coreGrad.addColorStop(0.6, pulsar.color + '15');
        coreGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = coreGrad;
        ctx.globalAlpha = 0.35 + intensity * 0.35;
        ctx.beginPath();
        ctx.arc(pulsar.x, pulsar.y, breathSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Tiny bright core with lens flare effect
        const flareLen = pulsar.size * (4 + intensity * 3);
        ctx.strokeStyle = pulsar.color;
        ctx.globalAlpha = intensity * 0.25;
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(pulsar.x - flareLen, pulsar.y);
        ctx.lineTo(pulsar.x + flareLen, pulsar.y);
        ctx.moveTo(pulsar.x, pulsar.y - flareLen);
        ctx.lineTo(pulsar.x, pulsar.y + flareLen);
        ctx.stroke();
        
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.6 + intensity * 0.3;
        ctx.beginPath();
        ctx.arc(pulsar.x, pulsar.y, pulsar.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.globalAlpha = 1;
      });
    };

    const drawConstellations = (ctx: CanvasRenderingContext2D, time: number) => {
      constellationsRef.current.forEach((constellation, idx) => {
        const pulse = Math.sin(time * 0.5 + idx) * 0.06;
        const baseOpacity = 0.18 + pulse;
        
        const transformedStars = constellation.stars.map(star => {
          const cx = (star.x - 0.5) * constellation.scale;
          const cy = (star.y - 0.5) * constellation.scale;
          // Apply rotation
          const rx = cx * Math.cos(constellation.rotation) - cy * Math.sin(constellation.rotation);
          const ry = cx * Math.sin(constellation.rotation) + cy * Math.cos(constellation.rotation);
          return {
            x: constellation.centerX + rx,
            y: constellation.centerY + ry,
            size: star.size,
          };
        });
        
        // Soft glow lines
        ctx.strokeStyle = `rgba(180, 210, 255, ${baseOpacity * 0.4})`;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        constellation.lines.forEach(([a, b]) => {
          const s1 = transformedStars[a];
          const s2 = transformedStars[b];
          if (s1 && s2) {
            ctx.moveTo(s1.x, s1.y);
            ctx.lineTo(s2.x, s2.y);
          }
        });
        ctx.stroke();
        
        // Sharp lines
        ctx.strokeStyle = `rgba(200, 220, 255, ${baseOpacity})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        constellation.lines.forEach(([a, b]) => {
          const s1 = transformedStars[a];
          const s2 = transformedStars[b];
          if (s1 && s2) {
            ctx.moveTo(s1.x, s1.y);
            ctx.lineTo(s2.x, s2.y);
          }
        });
        ctx.stroke();
        
        // Constellation stars - bright with halo
        transformedStars.forEach(star => {
          const twinkle = Math.sin(time * 1.2 + star.x * 0.01) * 0.2;
          const opacity = 0.7 + twinkle;
          
          // Halo
          const haloGrad = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, star.size * 5);
          haloGrad.addColorStop(0, `rgba(220, 230, 255, ${opacity * 0.6})`);
          haloGrad.addColorStop(0.4, `rgba(180, 200, 255, ${opacity * 0.2})`);
          haloGrad.addColorStop(1, 'transparent');
          ctx.fillStyle = haloGrad;
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.size * 5, 0, Math.PI * 2);
          ctx.fill();
          
          // Core
          ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.size * 1.2, 0, Math.PI * 2);
          ctx.fill();
          
          // Cross flare
          ctx.strokeStyle = `rgba(255, 255, 255, ${opacity * 0.4})`;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          const flare = star.size * 6;
          ctx.moveTo(star.x - flare, star.y);
          ctx.lineTo(star.x + flare, star.y);
          ctx.moveTo(star.x, star.y - flare);
          ctx.lineTo(star.x, star.y + flare);
          ctx.stroke();
        });
        
        // Constellation name removed for cleaner aesthetic
      });
    };

    const drawComets = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
      cometsRef.current = cometsRef.current.filter(comet => {
        comet.x += comet.vx;
        comet.y += comet.vy;
        comet.life++;
        
        if (comet.x < -100 || comet.x > W + 100 || comet.y < -100 || comet.y > H + 100) return false;
        
        const fadeIn = Math.min(1, comet.life / 30);
        const fadeOut = comet.life > comet.maxLife - 30 ? Math.max(0, (comet.maxLife - comet.life) / 30) : 1;
        const alpha = fadeIn * fadeOut;
        
        const len = Math.sqrt(comet.vx * comet.vx + comet.vy * comet.vy);
        const tailX = comet.x - (comet.vx / len) * comet.length;
        const tailY = comet.y - (comet.vy / len) * comet.length;
        
        const tailGrad = ctx.createLinearGradient(comet.x, comet.y, tailX, tailY);
        tailGrad.addColorStop(0, `rgba(220, 240, 255, ${alpha * 0.9})`);
        tailGrad.addColorStop(0.3, `rgba(180, 210, 255, ${alpha * 0.5})`);
        tailGrad.addColorStop(1, 'rgba(150, 200, 255, 0)');
        
        ctx.strokeStyle = tailGrad;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(comet.x, comet.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
        
        const headGrad = ctx.createRadialGradient(comet.x, comet.y, 0, comet.x, comet.y, 8);
        headGrad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        headGrad.addColorStop(0.5, `rgba(200, 230, 255, ${alpha * 0.6})`);
        headGrad.addColorStop(1, 'rgba(150, 200, 255, 0)');
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.arc(comet.x, comet.y, 8, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(comet.x, comet.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
        
        return comet.life < comet.maxLife;
      });
    };

    const drawShootingStars = (ctx: CanvasRenderingContext2D) => {
      shootingStarsRef.current = shootingStarsRef.current.filter(star => {
        star.x += star.vx;
        star.y += star.vy;
        star.life++;
        
        const alpha = Math.max(0, 1 - star.life / star.maxLife);
        const len = Math.sqrt(star.vx * star.vx + star.vy * star.vy);
        const trailLength = 60;
        const tailX = star.x - (star.vx / len) * trailLength;
        const tailY = star.y - (star.vy / len) * trailLength;
        
        const grad = ctx.createLinearGradient(star.x, star.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        
        ctx.strokeStyle = grad;
        ctx.lineWidth = star.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(star.x, star.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
        
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
        
        return star.life < star.maxLife;
      });
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('mousemove', handleMouseMove);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  return createPortal(
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full"
      style={{ zIndex: -3, pointerEvents: 'none' }}
    />,
    document.body
  );
};

export default SpaceBackground;
