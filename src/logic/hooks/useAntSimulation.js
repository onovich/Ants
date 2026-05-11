import { startTransition, useEffect, useRef, useState } from 'react';
import { INITIAL_HUD } from '../../data/simulationConfig.js';
import { AntSimulationEngine } from '../engine/antSimulationEngine.js';
import { createAntSimulationRenderer } from '../engine/antSimulationRenderer.js';

function isSameHud(previousHud, nextHud) {
  return (
    previousHud.ants === nextHud.ants &&
    previousHud.food === nextHud.food &&
    previousHud.queenStatus === nextHud.queenStatus &&
    previousHud.queenColor === nextHud.queenColor
  );
}

export function useAntSimulation() {
  const mainCanvasRef = useRef(null);
  const terrainCanvasRef = useRef(null);
  const engineRef = useRef(null);
  const animationFrameRef = useRef(0);
  const hudRef = useRef(INITIAL_HUD);
  const syncHudRef = useRef(() => {});

  const [hud, setHud] = useState(INITIAL_HUD);
  const [activeTool, setActiveTool] = useState('food');
  const [showPheromones, setShowPheromones] = useState(false);

  useEffect(() => {
    const mainCanvas = mainCanvasRef.current;
    const terrainCanvas = terrainCanvasRef.current;

    if (!mainCanvas || !terrainCanvas) {
      return undefined;
    }

    const engine = new AntSimulationEngine();
    const renderer = createAntSimulationRenderer(mainCanvas, terrainCanvas);
    engine.attachRenderer(renderer);
    engine.resize(window.innerWidth, window.innerHeight);
    engineRef.current = engine;

    const syncHud = () => {
      const nextHud = engine.getHudStats();
      if (isSameHud(hudRef.current, nextHud)) {
        return;
      }

      hudRef.current = nextHud;
      startTransition(() => {
        setHud(nextHud);
      });
    };

    syncHudRef.current = syncHud;
    syncHud();

    const animate = (time) => {
      engine.step(time);
      renderer.drawFrame(engine);
      syncHud();
      animationFrameRef.current = window.requestAnimationFrame(animate);
    };

    animationFrameRef.current = window.requestAnimationFrame(animate);

    let resizeTimer = 0;
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        engine.resize(window.innerWidth, window.innerHeight);
        syncHud();
      }, 300);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.cancelAnimationFrame(animationFrameRef.current);
      window.removeEventListener('resize', handleResize);
      window.clearTimeout(resizeTimer);
      syncHudRef.current = () => {};
      engineRef.current = null;
    };
  }, []);

  const toCanvasPoint = (event) => {
    const canvasRect = mainCanvasRef.current?.getBoundingClientRect();
    if (!canvasRect) {
      return { x: 0, y: 0 };
    }

    return {
      x: event.clientX - canvasRect.left,
      y: event.clientY - canvasRect.top,
    };
  };

  const handleToolChange = (tool) => {
    engineRef.current?.setTool(tool);
    setActiveTool(tool);
  };

  const handleTogglePheromones = () => {
    const nextValue = engineRef.current?.togglePheromones() ?? false;
    setShowPheromones(nextValue);
  };

  const handlePointerDown = (event) => {
    event.preventDefault();
    mainCanvasRef.current?.setPointerCapture?.(event.pointerId);

    const point = toCanvasPoint(event);
    engineRef.current?.beginInteraction(point.x, point.y);
    syncHudRef.current();
  };

  const handlePointerMove = (event) => {
    if (!engineRef.current?.isDrawing) {
      return;
    }

    event.preventDefault();
    const point = toCanvasPoint(event);
    engineRef.current.moveInteraction(point.x, point.y);
  };

  const finishInteraction = (event) => {
    const canvas = mainCanvasRef.current;
    if (canvas?.hasPointerCapture?.(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }

    engineRef.current?.endInteraction();
  };

  return {
    mainCanvasRef,
    terrainCanvasRef,
    hud,
    activeTool,
    showPheromones,
    handleToolChange,
    handleTogglePheromones,
    canvasHandlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: finishInteraction,
      onPointerCancel: finishInteraction,
      onPointerLeave: finishInteraction,
      onContextMenu: (event) => event.preventDefault(),
    },
  };
}
