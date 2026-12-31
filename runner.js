(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.BerufsschulRunner = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const WIDTH = 960;
  const HEIGHT = 320;
  const GROUND_Y = 270;
  const RUN_DURATION = 20;
  const GRAVITY = 1500;
  const JUMP_VELOCITY = -620;
  const RUN_SPEED = 260;

  function createRunState() {
    return {
      width: WIDTH,
      height: HEIGHT,
      groundY: GROUND_Y,
      player: {
        x: 70,
        y: GROUND_Y - 52,
        width: 42,
        height: 52,
        vy: 0,
        onGround: true
      },
      obstacles: [],
      collectibles: [],
      coins: 0,
      materials: 0,
      hearts: 3,
      timeLeft: RUN_DURATION,
      obstacleTimer: 1.1,
      collectibleTimer: 0.4,
      running: true,
      finished: false
    };
  }

  function jump(state) {
    if (state.running && state.player.onGround) {
      state.player.vy = JUMP_VELOCITY;
      state.player.onGround = false;
    }
    return state;
  }

  function intersects(first, second) {
    return (
      first.x < second.x + second.width &&
      first.x + first.width > second.x &&
      first.y < second.y + second.height &&
      first.y + first.height > second.y
    );
  }

  function spawnObstacle(state) {
    state.obstacles.push({
      x: state.width + 40,
      y: state.groundY - 48,
      width: 38,
      height: 48
    });
  }

  function spawnCollectible(state, randomValue) {
    const material = randomValue() < 0.25;
    const heightOffset = 70 + Math.floor(randomValue() * 3) * 35;
    state.collectibles.push({
      x: state.width + 40,
      y: state.groundY - heightOffset,
      width: 24,
      height: 24,
      material
    });
  }

  function finish(state) {
    state.running = false;
    state.finished = true;
  }

  function updateRun(state, deltaSeconds, random) {
    if (!state.running) {
      return state;
    }
    const delta = Number.isFinite(deltaSeconds) ? Math.max(0, deltaSeconds) : 0;
    const randomValue = random || Math.random;
    const player = state.player;

    state.timeLeft = Math.max(0, state.timeLeft - delta);
    player.vy += GRAVITY * delta;
    player.y += player.vy * delta;
    if (player.vy >= 0 && player.y >= state.groundY - player.height) {
      player.y = state.groundY - player.height;
      player.vy = 0;
      player.onGround = true;
    }

    const movement = RUN_SPEED * delta;
    state.obstacles.forEach((obstacle) => {
      obstacle.x -= movement;
    });
    state.collectibles.forEach((collectible) => {
      collectible.x -= movement;
    });

    state.obstacleTimer -= delta;
    state.collectibleTimer -= delta;
    if (state.obstacleTimer <= 0) {
      spawnObstacle(state);
      state.obstacleTimer = 0.9 + randomValue() * 0.8;
    }
    if (state.collectibleTimer <= 0) {
      spawnCollectible(state, randomValue);
      state.collectibleTimer = 0.55 + randomValue() * 0.45;
    }

    state.obstacles = state.obstacles.filter((obstacle) => obstacle.x + obstacle.width > 0);
    state.collectibles = state.collectibles.filter((collectible) => collectible.x + collectible.width > 0);

    const remainingCollectibles = [];
    state.collectibles.forEach((collectible) => {
      if (intersects(player, collectible)) {
        if (collectible.material) {
          state.materials += 1;
        } else {
          state.coins += 1;
        }
      } else {
        remainingCollectibles.push(collectible);
      }
    });
    state.collectibles = remainingCollectibles;

    const remainingObstacles = [];
    state.obstacles.forEach((obstacle) => {
      if (intersects(player, obstacle)) {
        state.hearts = Math.max(0, state.hearts - 1);
      } else {
        remainingObstacles.push(obstacle);
      }
    });
    state.obstacles = remainingObstacles;

    if (state.timeLeft <= 0 || state.hearts <= 0) {
      finish(state);
    }
    return state;
  }

  return {
    WIDTH,
    HEIGHT,
    GROUND_Y,
    RUN_DURATION,
    GRAVITY,
    JUMP_VELOCITY,
    RUN_SPEED,
    createRunState,
    jump,
    updateRun,
    intersects
  };
});
