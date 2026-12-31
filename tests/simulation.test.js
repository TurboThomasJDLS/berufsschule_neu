const test = require('node:test');
const assert = require('node:assert/strict');
const logic = require('../logic.js');

test('das Spiel ist über reguläre Bau- und Verwaltungsaktionen gewinnbar', () => {
  let state = logic.createInitialState();

  logic.DEPARTMENTS.forEach((definition, index) => {
    state = logic.buildDepartment(state, index, definition.id);
  });

  let upgrades = 0;
  for (let turn = 0; turn < 80 && !state.won && !state.gameOver; turn += 1) {
    state = logic.advanceDay(state, () => 0.4);

    for (let index = 0; index < state.plots.length; index += 1) {
      const plot = state.plots[index];
      if (!plot) {
        continue;
      }
      const cost = logic.getUpgradeCost(plot);
      if (cost && state.budget - cost >= 500) {
        state = logic.upgradeDepartment(state, index);
        upgrades += 1;
      }
    }
  }

  assert.equal(state.gameOver, false);
  assert.equal(state.won, true);
  assert.equal(logic.getBuiltDepartments(state).length, logic.DEPARTMENTS.length);
  assert.ok(logic.getTotalStudents(state) >= logic.WIN_STUDENTS);
  assert.ok(state.reputation >= logic.WIN_REPUTATION);
  assert.ok(upgrades > 0);
});
