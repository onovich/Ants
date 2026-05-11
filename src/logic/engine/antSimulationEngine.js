import { getQueenStatus, getSurfaceGridY, SIMULATION_CONFIG } from '../../data/simulationConfig.js';

export class AntSimulationEngine {
  constructor(config = SIMULATION_CONFIG) {
    this.config = config;
    this.renderer = null;
    this.width = 0;
    this.height = 0;
    this.cols = 0;
    this.rows = 0;
    this.grid = new Uint8Array(0);
    this.foodGrid = new Uint8Array(0);
    this.pheroFood = new Float32Array(0);
    this.pheroNext = new Float32Array(0);
    this.homeDist = new Int32Array(0);
    this.ants = [];
    this.queen = this.createQueen();
    this.currentTool = 'food';
    this.showPheromones = false;
    this.isDrawing = false;
    this.touchX = -1;
    this.touchY = -1;
    this.lastStatsTick = 0;
    this.frameSkip = 0;
  }

  createQueen() {
    return {
      x: 0,
      y: 0,
      food: this.config.initialQueenFood,
      size: this.config.queenSize,
      angle: Math.PI / 2,
    };
  }

  attachRenderer(renderer) {
    this.renderer = renderer;

    if (this.width > 0 && this.height > 0) {
      this.renderer.resize(this.width, this.height);
      this.renderer.redrawTerrain(this);
    }
  }

  resize(width, height) {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    this.cols = Math.max(1, Math.floor(this.width / this.config.cellSize));
    this.rows = Math.max(1, Math.floor(this.height / this.config.cellSize));

    this.grid = new Uint8Array(this.cols * this.rows);
    this.foodGrid = new Uint8Array(this.cols * this.rows);
    this.pheroFood = new Float32Array(this.cols * this.rows);
    this.pheroNext = new Float32Array(this.cols * this.rows);
    this.homeDist = new Int32Array(this.cols * this.rows);
    this.ants = [];
    this.queen = this.createQueen();
    this.touchX = -1;
    this.touchY = -1;
    this.isDrawing = false;
    this.lastStatsTick = 0;
    this.frameSkip = 0;

    if (this.renderer) {
      this.renderer.resize(this.width, this.height);
    }

    this.initWorld();
  }

  initWorld() {
    for (let y = 0; y < this.rows; y += 1) {
      for (let x = 0; x < this.cols; x += 1) {
        const index = this.index(x, y);
        const surfaceY = getSurfaceGridY(x, this.rows, this.config);
        this.grid[index] = y > surfaceY ? this.config.dirtType : this.config.airType;
      }
    }

    const queenGridX = Math.floor(this.cols / 2);
    const queenSurfaceY = getSurfaceGridY(queenGridX, this.rows, this.config);
    const queenGridY = Math.min(this.rows - 8, queenSurfaceY + Math.floor(this.rows * 0.15));
    this.queen.x = queenGridX * this.config.cellSize;
    this.queen.y = queenGridY * this.config.cellSize;

    for (let y = queenSurfaceY; y <= queenGridY; y += 1) {
      for (let x = queenGridX - 1; x <= queenGridX + 1; x += 1) {
        this.setCell(x, y, this.config.airType, false);
      }
    }

    for (let y = queenGridY - this.config.queenRoomRadius; y <= queenGridY + this.config.queenRoomRadius; y += 1) {
      for (let x = queenGridX - this.config.queenRoomRadius; x <= queenGridX + this.config.queenRoomRadius; x += 1) {
        const distanceSq = (x - queenGridX) * (x - queenGridX) + (y - queenGridY) * (y - queenGridY);
        if (distanceSq <= this.config.queenRoomRadius * this.config.queenRoomRadius) {
          this.setCell(x, y, this.config.airType, false);
        }
      }
    }

    this.updateHomeBFS();

    for (let index = 0; index < this.config.initialAntCount; index += 1) {
      this.spawnAnt();
    }

    for (let index = 0; index < this.config.initialFoodClusters; index += 1) {
      const foodX = Math.floor(Math.random() * this.cols);
      const foodY = Math.max(0, getSurfaceGridY(foodX, this.rows, this.config) - 2 - Math.floor(Math.random() * 4));
      this.setFood(foodX, foodY, this.config.initialFoodAmount, false);
      this.setFood(foodX + 1, foodY, this.config.initialFoodAmount, false);
      this.setFood(foodX, foodY + 1, this.config.initialFoodAmount, false);
      this.setFood(foodX + 1, foodY + 1, this.config.initialFoodAmount, false);
    }

    this.renderer?.redrawTerrain(this);
  }

  index(x, y) {
    return y * this.cols + x;
  }

  setCell(x, y, type, shouldRedraw = true) {
    if (!this.isInBounds(x, y)) {
      return;
    }

    const index = this.index(x, y);
    if (this.grid[index] === type) {
      return;
    }

    this.grid[index] = type;

    if (shouldRedraw) {
      this.renderer?.drawCell(this, x, y);
    }
  }

  setFood(x, y, amount, shouldRedraw = true) {
    if (!this.isInBounds(x, y)) {
      return;
    }

    const index = this.index(x, y);
    if (this.grid[index] === this.config.dirtType) {
      return;
    }

    this.foodGrid[index] = amount;

    if (shouldRedraw) {
      this.renderer?.drawCell(this, x, y);
    }
  }

  isInBounds(x, y) {
    return x >= 0 && x < this.cols && y >= 0 && y < this.rows;
  }

  readGridValue(array, xPixels, yPixels, fallback = 0) {
    const x = Math.floor(xPixels / this.config.cellSize);
    const y = Math.floor(yPixels / this.config.cellSize);

    if (!this.isInBounds(x, y)) {
      return fallback;
    }

    return array[this.index(x, y)];
  }

  updateHomeBFS() {
    this.homeDist.fill(999999);
    const queueX = [];
    const queueY = [];
    const queenGridX = Math.floor(this.queen.x / this.config.cellSize);
    const queenGridY = Math.floor(this.queen.y / this.config.cellSize);

    queueX.push(queenGridX);
    queueY.push(queenGridY);
    this.homeDist[this.index(queenGridX, queenGridY)] = 0;

    const deltaX = [0, 1, 0, -1, 1, 1, -1, -1];
    const deltaY = [-1, 0, 1, 0, -1, 1, -1, 1];
    let head = 0;

    while (head < queueX.length) {
      const currentX = queueX[head];
      const currentY = queueY[head];
      head += 1;
      const currentDistance = this.homeDist[this.index(currentX, currentY)];

      for (let direction = 0; direction < deltaX.length; direction += 1) {
        const nextX = currentX + deltaX[direction];
        const nextY = currentY + deltaY[direction];

        if (!this.isInBounds(nextX, nextY)) {
          continue;
        }

        const nextIndex = this.index(nextX, nextY);
        if (this.grid[nextIndex] === this.config.airType && this.homeDist[nextIndex] > currentDistance + 1) {
          this.homeDist[nextIndex] = currentDistance + 1;
          queueX.push(nextX);
          queueY.push(nextY);
        }
      }
    }
  }

  spawnAnt(position = null) {
    if (this.ants.length >= this.config.maxAnts) {
      return false;
    }

    this.ants.push({
      x: position?.x ?? this.queen.x + (Math.random() - 0.5) * 8,
      y: position?.y ?? this.queen.y + (Math.random() - 0.5) * 8,
      angle: Math.random() * Math.PI * 2,
      hasFood: false,
      wiggle: 0,
    });

    return true;
  }

  spawnAntAtCursor() {
    if (this.touchX < 0 || this.touchY < 0) {
      return false;
    }

    return this.spawnAnt({ x: this.touchX, y: this.touchY });
  }

  updateAnts() {
    let dugThisFrame = false;

    for (let antIndex = 0; antIndex < this.ants.length; antIndex += 1) {
      const ant = this.ants[antIndex];
      const forwardX = ant.x + Math.cos(ant.angle) * this.config.sensorDist;
      const forwardY = ant.y + Math.sin(ant.angle) * this.config.sensorDist;
      const leftX = ant.x + Math.cos(ant.angle - this.config.sensorAngle) * this.config.sensorDist;
      const leftY = ant.y + Math.sin(ant.angle - this.config.sensorAngle) * this.config.sensorDist;
      const rightX = ant.x + Math.cos(ant.angle + this.config.sensorAngle) * this.config.sensorDist;
      const rightY = ant.y + Math.sin(ant.angle + this.config.sensorAngle) * this.config.sensorDist;

      const gridX = Math.floor(ant.x / this.config.cellSize);
      const gridY = Math.floor(ant.y / this.config.cellSize);
      const antGridIndex = this.index(gridX, gridY);

      if (ant.hasFood) {
        if (this.isInBounds(gridX, gridY)) {
          this.pheroFood[antGridIndex] = Math.min(255, this.pheroFood[antGridIndex] + 60);
        }

        const distanceForward = this.readGridValue(this.homeDist, forwardX, forwardY, 999999);
        const distanceLeft = this.readGridValue(this.homeDist, leftX, leftY, 999999);
        const distanceRight = this.readGridValue(this.homeDist, rightX, rightY, 999999);

        if (distanceForward <= distanceLeft && distanceForward <= distanceRight) {
          // noop
        } else if (distanceLeft < distanceRight) {
          ant.angle -= this.config.turnSpeed;
        } else if (distanceRight < distanceLeft) {
          ant.angle += this.config.turnSpeed;
        } else {
          ant.angle += (Math.random() - 0.5) * this.config.wanderStrength;
        }

        const distanceToQueen = Math.abs(ant.x - this.queen.x) + Math.abs(ant.y - this.queen.y);
        if (distanceToQueen < 20) {
          ant.hasFood = false;
          ant.angle += Math.PI;
          this.queen.food += 1;
        }
      } else {
        const pheromoneForward = this.readGridValue(this.pheroFood, forwardX, forwardY, 0);
        const pheromoneLeft = this.readGridValue(this.pheroFood, leftX, leftY, 0);
        const pheromoneRight = this.readGridValue(this.pheroFood, rightX, rightY, 0);

        if (pheromoneForward === 0 && pheromoneLeft === 0 && pheromoneRight === 0) {
          ant.angle += (Math.random() - 0.5) * this.config.wanderStrength;
        } else if (pheromoneForward >= pheromoneLeft && pheromoneForward >= pheromoneRight) {
          // noop
        } else if (pheromoneLeft > pheromoneRight) {
          ant.angle -= this.config.turnSpeed;
        } else {
          ant.angle += this.config.turnSpeed;
        }

        const foodAmount = this.readGridValue(this.foodGrid, ant.x, ant.y, 0);
        if (foodAmount > 0 && this.isInBounds(gridX, gridY)) {
          ant.hasFood = true;
          ant.angle += Math.PI;
          this.foodGrid[antGridIndex] = Math.max(0, this.foodGrid[antGridIndex] - 15);
          this.renderer?.drawCell(this, gridX, gridY);
        }
      }

      const nextX = ant.x + Math.cos(ant.angle) * this.config.antSpeed;
      const nextY = ant.y + Math.sin(ant.angle) * this.config.antSpeed;
      const nextGridX = Math.floor(nextX / this.config.cellSize);
      const nextGridY = Math.floor(nextY / this.config.cellSize);

      if (nextGridX <= 1 || nextGridX >= this.cols - 2 || nextGridY <= 1 || nextGridY >= this.rows - 2) {
        ant.angle += Math.PI;
        continue;
      }

      const nextType = this.grid[this.index(nextGridX, nextGridY)];
      if (nextType === this.config.dirtType) {
        if (!ant.hasFood && Math.random() < 0.015) {
          this.setCell(nextGridX, nextGridY, this.config.airType);
          this.setCell(nextGridX + 1, nextGridY, this.config.airType);
          this.setCell(nextGridX - 1, nextGridY, this.config.airType);
          this.setCell(nextGridX, nextGridY + 1, this.config.airType);
          dugThisFrame = true;
          ant.angle += Math.PI;
        } else {
          ant.angle += (Math.random() > 0.5 ? 1 : -1) * (Math.PI / 2 + Math.random() * 0.5);
        }
      } else {
        ant.x = nextX;
        ant.y = nextY;
      }

      ant.wiggle += 0.6;
    }

    if (dugThisFrame) {
      this.updateHomeBFS();
    }
  }

  updatePheromones() {
    this.frameSkip = (this.frameSkip + 1) % 2;
    if (this.frameSkip !== 0) {
      return;
    }

    for (let y = 1; y < this.rows - 1; y += 1) {
      for (let x = 1; x < this.cols - 1; x += 1) {
        const currentIndex = this.index(x, y);

        if (this.grid[currentIndex] === this.config.dirtType) {
          this.pheroNext[currentIndex] = 0;
          continue;
        }

        const sum =
          this.pheroFood[currentIndex] * 0.4 +
          this.pheroFood[currentIndex - 1] * 0.15 +
          this.pheroFood[currentIndex + 1] * 0.15 +
          this.pheroFood[currentIndex - this.cols] * 0.15 +
          this.pheroFood[currentIndex + this.cols] * 0.15;

        this.pheroNext[currentIndex] = sum * this.config.pheromoneEvaporation;
        if (this.pheroNext[currentIndex] < 0.5) {
          this.pheroNext[currentIndex] = 0;
        }
      }
    }

    const swapBuffer = this.pheroFood;
    this.pheroFood = this.pheroNext;
    this.pheroNext = swapBuffer;
  }

  progressColony() {
    if (this.queen.food >= 12 && this.ants.length < this.config.maxAnts) {
      this.queen.food -= 10;
      this.spawnAnt();
      this.spawnAnt();
    }
  }

  step(time) {
    if (this.grid.length === 0) {
      return;
    }

    if (this.lastStatsTick === 0) {
      this.lastStatsTick = time;
    }

    if (time - this.lastStatsTick >= this.config.statsIntervalMs) {
      this.lastStatsTick = time;
      this.progressColony();
    }

    this.updatePheromones();
    this.updateAnts();
    this.handleInteraction();
  }

  beginInteraction(x, y) {
    this.isDrawing = true;
    this.touchX = x;
    this.touchY = y;

    if (this.currentTool === 'ant') {
      this.spawnAntAtCursor();
    }
  }

  moveInteraction(x, y) {
    if (!this.isDrawing) {
      return;
    }

    this.touchX = x;
    this.touchY = y;
  }

  endInteraction() {
    this.isDrawing = false;
    this.touchX = -1;
    this.touchY = -1;
  }

  handleInteraction() {
    if (!this.isDrawing || this.touchX < 0 || this.touchY < 0) {
      return;
    }

    const gridX = Math.floor(this.touchX / this.config.cellSize);
    const gridY = Math.floor(this.touchY / this.config.cellSize);
    let changedGrid = false;

    for (let y = gridY - this.config.interactionRadius; y <= gridY + this.config.interactionRadius; y += 1) {
      for (let x = gridX - this.config.interactionRadius; x <= gridX + this.config.interactionRadius; x += 1) {
        const distanceSq = (x - gridX) * (x - gridX) + (y - gridY) * (y - gridY);
        if (distanceSq > this.config.interactionRadius * this.config.interactionRadius) {
          continue;
        }

        if (this.currentTool === 'food') {
          this.setFood(x, y, this.config.initialFoodAmount);
        } else if (this.currentTool === 'dig') {
          if (this.readGridValue(this.grid, x * this.config.cellSize, y * this.config.cellSize, this.config.airType) === this.config.dirtType) {
            this.setCell(x, y, this.config.airType);
            changedGrid = true;
          }
        } else if (this.currentTool === 'dirt') {
          const distanceToQueen = Math.abs(x * this.config.cellSize - this.queen.x) + Math.abs(y * this.config.cellSize - this.queen.y);
          if (distanceToQueen > this.config.queenSafeDistance) {
            this.setCell(x, y, this.config.dirtType);
            if (this.isInBounds(x, y)) {
              const cellIndex = this.index(x, y);
              this.foodGrid[cellIndex] = 0;
              this.pheroFood[cellIndex] = 0;
              this.pheroNext[cellIndex] = 0;
              this.renderer?.drawCell(this, x, y);
            }
            changedGrid = true;
          }
        }
      }
    }

    if (changedGrid) {
      this.updateHomeBFS();
    }
  }

  setTool(tool) {
    this.currentTool = tool;
  }

  togglePheromones() {
    this.showPheromones = !this.showPheromones;
    return this.showPheromones;
  }

  getHudStats() {
    const queenStatus = getQueenStatus(this.queen.food);

    return {
      ants: `${this.ants.length}${this.ants.length >= this.config.maxAnts ? '(满)' : ''}`,
      food: this.queen.food,
      queenStatus: queenStatus.label,
      queenColor: queenStatus.color,
    };
  }
}
