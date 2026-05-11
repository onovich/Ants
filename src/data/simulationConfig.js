export const TOOL_DEFINITIONS = [
  { id: 'food', label: '🍎 投放食物' },
  { id: 'dig', label: '⛏️ 挖掘泥土' },
  { id: 'dirt', label: '🪨 填埋泥土' },
  { id: 'ant', label: '➕ 孵化蚂蚁' },
];

export const PHEROMONE_TOGGLE_LABEL = '👁️ 显隐信息素';

export const SIMULATION_CONFIG = {
  cellSize: 4,
  airType: 0,
  dirtType: 1,
  antSpeed: 1,
  turnSpeed: 0.25,
  sensorDist: 10,
  sensorAngle: 0.6,
  wanderStrength: 0.3,
  pheromoneEvaporation: 0.985,
  maxAnts: 350,
  initialQueenFood: 30,
  initialAntCount: 20,
  initialFoodClusters: 30,
  initialFoodAmount: 255,
  queenSize: 8,
  statsIntervalMs: 1000,
  interactionRadius: 4,
  interactionFeedBackRadius: 25,
  interactionAntFeedbackRadius: 10,
  queenSafeDistance: 30,
  queenRoomRadius: 5,
  surfaceBaseRatio: 0.2,
  surfaceSmallWaveAmplitude: 2,
  surfaceSmallWaveFrequency: 0.2,
  surfaceLargeWaveAmplitude: 4,
  surfaceLargeWaveFrequency: 0.05,
};

export const INITIAL_HUD = {
  ants: '0',
  food: 0,
  queenStatus: '正常',
  queenColor: '#ffb74d',
};

export function getSurfaceGridY(x, rows, config = SIMULATION_CONFIG) {
  return Math.floor(
    rows * config.surfaceBaseRatio +
      Math.sin(x * config.surfaceSmallWaveFrequency) * config.surfaceSmallWaveAmplitude +
      Math.sin(x * config.surfaceLargeWaveFrequency) * config.surfaceLargeWaveAmplitude,
  );
}

export function getQueenStatus(food) {
  if (food > 15) {
    return { label: '产卵中', color: '#4dd0e1' };
  }

  if (food > 0) {
    return { label: '正常', color: '#fff' };
  }

  return { label: '饥饿', color: '#ffb74d' };
}
