import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Background hexagonal animado — replica do `<div class="hexagon-bg">` da
 * Agenda T.I (sobre.html / app.html).
 *
 * Renderizado via React Portal direto no `document.body` para escapar de
 * qualquer stacking context criado por componentes pais (ex: motion.div do
 * framer-motion aplica transform e cria stacking context que prendia o
 * `z-index: -3` localmente, fazendo o conteúdo ficar visualmente "na frente").
 *
 * Camadas:
 *  - .hexagon-grid : malha hexagonal SVG tile que desliza lentamente
 *  - .hex-center   : hexágono dourado central com blur (pulsa)
 *  - 12 .hex       : hexágonos flutuantes (alguns com glow dourado)
 *  - 9 .hex-particle: partículas douradas subindo pela tela
 *  - body::before/::after (em index.css): radial gradients + vignette
 */
export const HexagonBackground: React.FC = () => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div className="hexagon-bg" aria-hidden="true">
      <div className="hexagon-grid" />
      <div className="hexagon-container">
        <div className="hex" />
        <div className="hex" />
        <div className="hex glow" />
        <div className="hex" />
        <div className="hex" />
        <div className="hex glow" />
        <div className="hex" />
        <div className="hex" />
        <div className="hex glow" />
        <div className="hex" />
        <div className="hex" />
        <div className="hex" />
        <div className="hex-center" />
        <div className="hex-particle" />
        <div className="hex-particle" />
        <div className="hex-particle" />
        <div className="hex-particle" />
        <div className="hex-particle" />
        <div className="hex-particle" />
        <div className="hex-particle" />
        <div className="hex-particle" />
        <div className="hex-particle" />
      </div>
    </div>,
    document.body
  );
};
