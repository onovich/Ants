import { PHEROMONE_TOGGLE_LABEL, TOOL_DEFINITIONS } from '../../data/simulationConfig.js';

export function Toolbar({ activeTool, onToolChange, onTogglePheromones, showPheromones }) {
  return (
    <div className="bottom-panel">
      <div className="toolbar">
        {TOOL_DEFINITIONS.map((tool) => (
          <button
            key={tool.id}
            type="button"
            className={`tool-button${activeTool === tool.id ? ' active' : ''}`}
            aria-pressed={activeTool === tool.id}
            onClick={() => onToolChange(tool.id)}
          >
            {tool.label}
          </button>
        ))}
        <button
          type="button"
          className={`tool-button${showPheromones ? ' active' : ''}`}
          aria-pressed={showPheromones}
          onClick={onTogglePheromones}
        >
          {PHEROMONE_TOGGLE_LABEL}
        </button>
      </div>
    </div>
  );
}
