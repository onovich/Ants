import { getSurfaceGridY, SIMULATION_CONFIG } from '../../data/simulationConfig.js';

export function createAntSimulationRenderer(mainCanvas, terrainCanvas, config = SIMULATION_CONFIG) {
  const context = mainCanvas.getContext('2d');
  const terrainContext = terrainCanvas.getContext('2d');

  const resize = (width, height) => {
    mainCanvas.width = width;
    mainCanvas.height = height;
    terrainCanvas.width = width;
    terrainCanvas.height = height;
  };

  const drawCell = (engine, x, y) => {
    if (!engine.isInBounds(x, y)) {
      return;
    }

    const cellSize = engine.config.cellSize;
    const cellIndex = engine.index(x, y);
    const type = engine.grid[cellIndex];
    const food = engine.foodGrid[cellIndex];
    const pixelX = x * cellSize;
    const pixelY = y * cellSize;

    terrainContext.clearRect(pixelX, pixelY, cellSize, cellSize);

    if (food > 0) {
      terrainContext.fillStyle = '#66bb6a';
      terrainContext.fillRect(pixelX, pixelY, cellSize, cellSize);
      return;
    }

    if (type === engine.config.dirtType) {
      const darkness = Math.sin(x * 12.3 + y * 67.8) * 0.1 + 0.9;
      const depthFactor = Math.min(1, y / engine.rows);
      const red = Math.floor(100 * darkness * (1 - depthFactor * 0.3));
      const green = Math.floor(65 * darkness * (1 - depthFactor * 0.5));
      const blue = Math.floor(45 * darkness * (1 - depthFactor * 0.5));
      terrainContext.fillStyle = `rgb(${red},${green},${blue})`;
      terrainContext.fillRect(pixelX, pixelY, cellSize, cellSize);
      return;
    }

    if (y > getSurfaceGridY(x, engine.rows, config)) {
      const depth = y / engine.rows;
      terrainContext.fillStyle = `rgba(20, 15, 10, ${0.15 + depth * 0.8})`;
      terrainContext.fillRect(pixelX, pixelY, cellSize, cellSize);
    }
  };

  const redrawTerrain = (engine) => {
    terrainContext.fillStyle = '#87ceeb';
    terrainContext.fillRect(0, 0, engine.width, engine.height);

    for (let y = 0; y < engine.rows; y += 1) {
      for (let x = 0; x < engine.cols; x += 1) {
        drawCell(engine, x, y);
      }
    }
  };

  const drawFrame = (engine) => {
    context.drawImage(terrainCanvas, 0, 0);

    if (engine.showPheromones) {
      context.fillStyle = 'rgba(255, 80, 0, 0.4)';
      for (let y = 0; y < engine.rows; y += 1) {
        for (let x = 0; x < engine.cols; x += 1) {
          const value = engine.pheroFood[engine.index(x, y)];
          if (value > 2) {
            context.fillRect(x * engine.config.cellSize, y * engine.config.cellSize, engine.config.cellSize, engine.config.cellSize);
          }
        }
      }
    }

    context.save();
    context.translate(engine.queen.x, engine.queen.y);
    context.rotate(engine.queen.angle);
    context.fillStyle = '#422';
    context.beginPath();
    context.arc(engine.queen.size / 2, 0, engine.queen.size * 0.4, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(-engine.queen.size / 4, 0, engine.queen.size * 0.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#211';
    context.beginPath();
    context.arc(-engine.queen.size * 1.3, 0, engine.queen.size, 0, Math.PI * 2);
    context.fill();
    context.restore();

    for (let index = 0; index < engine.ants.length; index += 1) {
      const ant = engine.ants[index];
      context.save();
      context.translate(ant.x, ant.y);
      context.rotate(ant.angle + Math.sin(ant.wiggle) * 0.15);
      context.fillStyle = '#111';
      context.fillRect(-3, -1, 4, 2);
      context.fillRect(1, -1, 2, 2);

      if (ant.hasFood) {
        context.fillStyle = '#66bb6a';
        context.fillRect(3, -1, 2, 2);
      }

      context.restore();
    }

    if (engine.touchX > 0 && engine.touchY > 0 && engine.isDrawing) {
      context.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      context.lineWidth = 2;
      const radius = engine.currentTool === 'ant' ? engine.config.interactionAntFeedbackRadius : engine.config.interactionFeedBackRadius;
      context.beginPath();
      context.arc(engine.touchX, engine.touchY, radius, 0, Math.PI * 2);
      context.stroke();
    }
  };

  return {
    resize,
    drawCell,
    redrawTerrain,
    drawFrame,
  };
}
