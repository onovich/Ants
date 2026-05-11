import { TopBar } from '../components/TopBar.jsx';
import { Toolbar } from '../components/Toolbar.jsx';

export function SimulationScreen({
  mainCanvasRef,
  terrainCanvasRef,
  hud,
  activeTool,
  showPheromones,
  handleToolChange,
  handleTogglePheromones,
  canvasHandlers,
}) {
  return (
    <section className="simulation-screen">
      <canvas ref={mainCanvasRef} className="game-canvas" {...canvasHandlers} />
      <canvas ref={terrainCanvasRef} className="terrain-canvas" aria-hidden="true" />
      <TopBar hud={hud} />
      <Toolbar
        activeTool={activeTool}
        onToolChange={handleToolChange}
        onTogglePheromones={handleTogglePheromones}
        showPheromones={showPheromones}
      />
    </section>
  );
}
