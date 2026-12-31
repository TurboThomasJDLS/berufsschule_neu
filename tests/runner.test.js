const test = require('node:test');
const assert = require('node:assert/strict');
const runner = require('../runner.js');

test('ein neuer Lauf startet mit Zeit, Leben und Sprungfähigkeit', () => {
  const state = runner.createRunState();

  assert.equal(state.running, true);
  assert.equal(state.timeLeft, runner.RUN_DURATION);
  assert.equal(state.hearts, 3);
  runner.jump(state);
  assert.equal(state.player.onGround, false);
  assert.equal(state.player.vy, runner.JUMP_VELOCITY);
});

test('Tageszeit und Welt bewegen sich während des Laufs', () => {
  const state = runner.createRunState();
  state.obstacleTimer = 999;
  state.collectibleTimer = 999;
  state.obstacles.push({ x: 500, y: 222, width: 38, height: 48 });

  runner.updateRun(state, 0.5, () => 0.5);

  assert.equal(state.timeLeft, 19.5);
  assert.equal(state.obstacles[0].x, 370);
});

test('Geld und gute Argumente werden bei Kollision eingesammelt', () => {
  const state = runner.createRunState();
  state.obstacleTimer = 999;
  state.collectibleTimer = 999;
  state.collectibles.push(
    { x: state.player.x, y: state.player.y, width: 24, height: 24, material: false },
    { x: state.player.x, y: state.player.y, width: 24, height: 24, material: true }
  );

  runner.updateRun(state, 0, () => 0.5);

  assert.equal(state.coins, 1);
  assert.equal(state.materials, 1);
  assert.equal(state.collectibles.length, 0);
});

test('Hindernisse kosten Leben und drei Treffer beenden den Lauf', () => {
  const state = runner.createRunState();
  state.obstacleTimer = 999;
  state.collectibleTimer = 999;

  for (let hit = 1; hit <= 3; hit += 1) {
    state.obstacles.push({ x: state.player.x, y: state.player.y, width: 38, height: 48 });
    runner.updateRun(state, 0, () => 0.5);
    assert.equal(state.hearts, 3 - hit);
  }

  assert.equal(state.finished, true);
  assert.equal(state.running, false);
});

test('abgelaufene Zeit beendet den Lauf', () => {
  const state = runner.createRunState();
  state.obstacleTimer = 999;
  state.collectibleTimer = 999;
  state.timeLeft = 0.1;

  runner.updateRun(state, 0.2, () => 0.5);

  assert.equal(state.timeLeft, 0);
  assert.equal(state.finished, true);
  assert.equal(state.running, false);
});
