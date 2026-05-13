import React, { useMemo } from 'react';

interface RealisticPlanetProps {
  name: string;
  color: string;
  size?: number;
  positionX?: number;
  positionY?: number;
  children?: React.ReactNode;
}

// Solar System Scope textures (downloaded locally to /public/planets/)
const PLANETS = {
  earth:   { name: 'Earth',   image: '/planets/earth.jpg',   hasRings: false },
  mars:    { name: 'Mars',    image: '/planets/mars.jpg',    hasRings: false },
  jupiter: { name: 'Jupiter', image: '/planets/jupiter.jpg', hasRings: false },
  saturn:  { name: 'Saturn',  image: '/planets/saturn.jpg',  hasRings: true  },
  uranus:  { name: 'Uranus',  image: '/planets/uranus.jpg',  hasRings: true  },
  neptune: { name: 'Neptune', image: '/planets/neptune.jpg', hasRings: false },
  mercury: { name: 'Mercury', image: '/planets/mercury.jpg', hasRings: false },
  venus:   { name: 'Venus',   image: '/planets/venus.jpg',   hasRings: false },
};

// Semantic mapping by keyword: each department gets a planet that fits its meaning
// Matching is case-insensitive, ignores accents, and uses substring match
const DEPT_KEYWORDS: Array<[string[], keyof typeof PLANETS]> = [
  [['marketing'],            'venus'],    // Venus = beauty, communication
  [['financeiro', 'financ'], 'earth'],    // Earth = stability, growth
  [['operacional', 'operac'],'mars'],     // Mars = action, workforce
  [['tecnologia', 'tecno', 'ti'], 'jupiter'], // Jupiter = power, scale
  [['juridico', 'juríd'],    'saturn'],   // Saturn = authoritative, grandeur
  [['licitac', 'licit', 'contrat'], 'uranus'], // Uranus = structure, thin rings
  [['rancho', 'praia'],      'neptune'],  // Neptune = water, ocean
  [['recursos humanos', 'rh', 'humanos'], 'mercury'], // Mercury = communication
];

const PLANET_LIST = Object.values(PLANETS);

const normalize = (s: string): string =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export const RealisticPlanet: React.FC<RealisticPlanetProps> = ({
  name,
  color,
  size = 140,
  positionX = 0,
  positionY = 0,
  children,
}) => {
  const planet = useMemo(() => {
    const norm = normalize(name);
    // Try keyword matching
    for (const [keywords, planetKey] of DEPT_KEYWORDS) {
      if (keywords.some(k => norm.includes(normalize(k)))) {
        return PLANETS[planetKey];
      }
    }
    // Fallback: hash
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = ((hash << 5) - hash) + name.charCodeAt(i) * (i + 1);
      hash |= 0;
    }
    return PLANET_LIST[Math.abs(hash) % PLANET_LIST.length];
  }, [name]);

  // Light direction: from sun (center)
  const angleToCenter = Math.atan2(-positionY, -positionX);
  const lightX = 50 + Math.cos(angleToCenter) * 30;
  const lightY = 50 + Math.sin(angleToCenter) * 30;
  const shadowX = 50 - Math.cos(angleToCenter) * 35;
  const shadowY = 50 - Math.sin(angleToCenter) * 35;

  // Unique animation delay per planet to vary rotation
  const rotationDelay = useMemo(() => {
    const hash = name.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    return -(hash % 90); // 0-90s offset
  }, [name]);

  const isUranus = planet.name === 'Uranus';
  // Saturn: classic horizontal rings, large
  // Uranus: tilted ~98° (rotates on its side), thin dark rings
  const ringTransform = isUranus
    ? 'translate(-50%, -50%) rotateZ(98deg) rotateX(72deg)'
    : 'translate(-50%, -50%) rotateX(75deg) rotateZ(-20deg)';
  const ringSize = isUranus ? size * 1.5 : size * 1.6; // Reduced from 1.7/1.8

  return (
    <div
      className="relative planet-hover-container"
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      {/* Rings BEHIND planet (back half - top portion) */}
      {planet.hasRings && (
        <div
          className="absolute top-1/2 left-1/2 pointer-events-none planet-rings-img"
          style={{
            width: `${ringSize}px`,
            height: `${ringSize}px`,
            transform: ringTransform,
            zIndex: 0,
            clipPath: 'polygon(0 0, 100% 0, 100% 50%, 0 50%)',
          }}
        >
          {isUranus ? (
            <svg viewBox="0 0 200 200" width="100%" height="100%" style={{ overflow: 'visible' }}>
              {/* Uranus has 13 narrow dark rings - showing the 5 brightest */}
              <ellipse cx="100" cy="100" rx="82" ry="82" fill="none" stroke="rgba(100,140,180,0.3)" strokeWidth="0.8" />
              <ellipse cx="100" cy="100" rx="86" ry="86" fill="none" stroke="rgba(120,160,200,0.4)" strokeWidth="1" />
              <ellipse cx="100" cy="100" rx="90" ry="90" fill="none" stroke="rgba(140,180,220,0.5)" strokeWidth="1.2" />
              <ellipse cx="100" cy="100" rx="94" ry="94" fill="none" stroke="rgba(120,160,200,0.4)" strokeWidth="0.9" />
              <ellipse cx="100" cy="100" rx="98" ry="98" fill="none" stroke="rgba(160,200,240,0.6)" strokeWidth="1.5" />
            </svg>
          ) : (
            <svg viewBox="0 0 200 200" width="100%" height="100%" style={{ overflow: 'visible' }}>
              <ellipse cx="100" cy="100" rx="58" ry="58" fill="none" stroke="rgba(255,220,180,0.15)" strokeWidth="4" />
              <ellipse cx="100" cy="100" rx="66" ry="66" fill="none" stroke="rgba(255,200,150,0.25)" strokeWidth="6" />
              <ellipse cx="100" cy="100" rx="74" ry="74" fill="none" stroke="rgba(255,230,180,0.4)" strokeWidth="8" />
              <ellipse cx="100" cy="100" rx="82" ry="82" fill="none" stroke="rgba(255,245,210,0.6)" strokeWidth="10" />
              <ellipse cx="100" cy="100" rx="88" ry="88" fill="none" stroke="rgba(0,0,0,0.4)" strokeWidth="3" />
              <ellipse cx="100" cy="100" rx="93" ry="93" fill="none" stroke="rgba(255,220,160,0.5)" strokeWidth="6" />
              <ellipse cx="100" cy="100" rx="97" ry="97" fill="none" stroke="rgba(0,0,0,0.3)" strokeWidth="1.5" />
              <ellipse cx="100" cy="100" rx="100" ry="100" fill="none" stroke="rgba(255,210,140,0.4)" strokeWidth="4" />
              <ellipse cx="100" cy="100" rx="104" ry="104" fill="none" stroke="rgba(255,180,120,0.2)" strokeWidth="2" />
            </svg>
          )}
        </div>
      )}

      {/* Atmospheric glow (department color) */}
      <div
        className="absolute -inset-5 rounded-full pointer-events-none planet-atm-glow"
        style={{
          background: `radial-gradient(circle, ${color}50 0%, ${color}20 45%, transparent 75%)`,
          filter: 'blur(14px)',
          zIndex: 1,
        }}
      />

      {/* Planet sphere - texture wraps as bg, animated to simulate rotation */}
      <div
        className="absolute inset-0 rounded-full overflow-hidden planet-sphere-tex"
        style={{
          backgroundImage: `url(${planet.image})`,
          backgroundSize: '210% 100%',
          backgroundRepeat: 'repeat-x',
          backgroundPosition: '0% center',
          boxShadow: `
            0 0 45px ${color}80,
            0 0 90px ${color}40,
            inset 0 0 60px rgba(0,0,0,0.9),
            inset 0 0 20px ${color}30
          `,
          zIndex: 2,
          animationDelay: `${rotationDelay}s`,
          filter: 'brightness(1.1) saturate(1.2) contrast(1.1)',
          transform: `
            rotateZ(5deg) 
            rotateY(${-positionX * 0.02}deg) 
            rotateX(${positionY * 0.02}deg)
          `, // Dynamic 3D tilt based on position
          transition: 'transform 0.5s ease-out',
        }}
      >
        {/* Sphere illusion - Fresnel effect (light catching the edges) */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            boxShadow: `
              inset 0 0 25px rgba(255,255,255,0.2),
              inset 0 0 60px rgba(0,0,0,0.4),
              inset -10px -10px 40px rgba(0,0,0,0.7)
            `,
            background: `radial-gradient(circle at ${lightX}% ${lightY}%, 
              rgba(255,255,255,0.15) 0%, 
              transparent 60%)`,
          }}
        />

        {/* Atmospheric rim (bright edge near sun) */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            background: `radial-gradient(circle at ${lightX}% ${lightY}%,
              transparent 70%,
              rgba(255,255,255,0.4) 92%,
              rgba(255,255,255,0.7) 98%,
              transparent 100%)`,
            mixBlendMode: 'screen',
            filter: 'blur(1px)',
          }}
        />

        {/* Phase shadow - night side (dramatic) */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            background: `radial-gradient(circle at ${shadowX}% ${shadowY}%,
              rgba(0,0,0,0.95) 0%,
              rgba(0,0,0,0.75) 30%,
              rgba(0,0,0,0.4) 60%,
              transparent 90%)`,
          }}
        />

        {/* Specular highlight near sun */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            background: `radial-gradient(circle at ${lightX}% ${lightY}%,
              rgba(255,255,255,0.35) 0%,
              rgba(255,255,255,0.1) 15%,
              transparent 35%)`,
            mixBlendMode: 'screen',
            filter: 'blur(2px)',
          }}
        />

        {/* Backlight / Rim light (reflected from the nebula/stars) */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            background: `radial-gradient(circle at ${shadowX}% ${shadowY}%,
              transparent 85%,
              ${color}40 95%,
              ${color}20 100%)`,
            mixBlendMode: 'screen',
          }}
        />
      </div>

      {/* Rings FRONT (over planet - bottom portion) */}
      {planet.hasRings && (
        <div
          className="absolute top-1/2 left-1/2 pointer-events-none planet-rings-img"
          style={{
            width: `${ringSize}px`,
            height: `${ringSize}px`,
            transform: ringTransform,
            zIndex: 3,
            clipPath: 'polygon(0 50%, 100% 50%, 100% 100%, 0 100%)',
          }}
        >
          {isUranus ? (
            <svg viewBox="0 0 200 200" width="100%" height="100%" style={{ overflow: 'visible' }}>
              <ellipse cx="100" cy="100" rx="82" ry="82" fill="none" stroke="rgba(100,140,180,0.3)" strokeWidth="0.8" />
              <ellipse cx="100" cy="100" rx="86" ry="86" fill="none" stroke="rgba(120,160,200,0.4)" strokeWidth="1" />
              <ellipse cx="100" cy="100" rx="90" ry="90" fill="none" stroke="rgba(140,180,220,0.5)" strokeWidth="1.2" />
              <ellipse cx="100" cy="100" rx="94" ry="94" fill="none" stroke="rgba(120,160,200,0.4)" strokeWidth="0.9" />
              <ellipse cx="100" cy="100" rx="98" ry="98" fill="none" stroke="rgba(160,200,240,0.6)" strokeWidth="1.5" />
            </svg>
          ) : (
            <svg viewBox="0 0 200 200" width="100%" height="100%" style={{ overflow: 'visible' }}>
              <ellipse cx="100" cy="100" rx="58" ry="58" fill="none" stroke="rgba(255,220,180,0.15)" strokeWidth="4" />
              <ellipse cx="100" cy="100" rx="66" ry="66" fill="none" stroke="rgba(255,200,150,0.25)" strokeWidth="6" />
              <ellipse cx="100" cy="100" rx="74" ry="74" fill="none" stroke="rgba(255,230,180,0.4)" strokeWidth="8" />
              <ellipse cx="100" cy="100" rx="82" ry="82" fill="none" stroke="rgba(255,245,210,0.6)" strokeWidth="10" />
              <ellipse cx="100" cy="100" rx="88" ry="88" fill="none" stroke="rgba(0,0,0,0.4)" strokeWidth="3" />
              <ellipse cx="100" cy="100" rx="93" ry="93" fill="none" stroke="rgba(255,220,160,0.5)" strokeWidth="6" />
              <ellipse cx="100" cy="100" rx="97" ry="97" fill="none" stroke="rgba(0,0,0,0.3)" strokeWidth="1.5" />
              <ellipse cx="100" cy="100" rx="100" ry="100" fill="none" stroke="rgba(255,210,140,0.4)" strokeWidth="4" />
              <ellipse cx="100" cy="100" rx="104" ry="104" fill="none" stroke="rgba(255,180,120,0.2)" strokeWidth="2" />
            </svg>
          )}
          {/* Shadow of planet cast on front rings */}
          <div className="absolute inset-0 pointer-events-none" style={{
            background: 'radial-gradient(ellipse 18% 8% at 50% 0%, rgba(0,0,0,0.55) 0%, transparent 70%)',
          }} />
        </div>
      )}

      {/* Label */}
      <div
        className="absolute left-1/2 flex items-center justify-center pointer-events-none"
        style={{ 
          zIndex: 4, 
          bottom: '-40px', 
          transform: 'translateX(-50%)',
          width: 'max-content'
        }}
      >
        {children}
      </div>
    </div>
  );
};

export default RealisticPlanet;
