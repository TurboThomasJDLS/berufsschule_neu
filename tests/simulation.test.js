const test = require('node:test');
const assert = require('node:assert/strict');
const logic = require('../logic.js');

test('das Spiel ist mit 21 Millionen Startbudget und Standortkonflikt gewinnbar', () => {
  let state = logic.createInitialState();
  let upgrades = 0;

  for (let turn = 0; turn < 120 && !state.won && !state.gameOver; turn += 1) {
    if (state.pendingEvent) {
      const choice = state.pendingEvent.id === 'blechhalle' ? 'reject' : 'accept';
      state = logic.resolvePendingEvent(state, choice);
    }

    if (state.locationEvent) {
      const choice = state.budget >= logic.LOCATION_SECURE_COST ? 'secure' : 'negotiate';
      state = logic.resolveLocationEvent(state, choice);
    }

    if (logic.canStartRun(state)) {
      state = logic.completeRun(state, { coins: 4, materials: 3 });
    }

    let built = true;
    while (built) {
      built = false;
      const candidates = logic.DEPARTMENTS
        .filter((definition) => !state.plots.some((plot) => plot && plot.departmentId === definition.id))
        .map((definition) => ({ definition, cost: logic.getBuildCost(state, definition.id) }))
        .filter((candidate) => candidate.cost <= state.budget)
        .sort((a, b) => b.cost - a.cost);

      if (candidates.length) {
        const index = state.plots.findIndex((plot) => !plot);
        state = logic.buildDepartment(state, index, candidates[0].definition.id);
        built = true;
      }
    }

    if (logic.getBuiltDepartments(state).length === logic.DEPARTMENTS.length) {
      const upgrade = state.plots
        .map((plot, index) => ({ plot, index, cost: logic.getUpgradeCost(plot) }))
        .filter((entry) => entry.cost && entry.cost <= state.budget)
        .sort((a, b) => a.cost - b.cost)[0];

      if (upgrade) {
        state = logic.upgradeDepartment(state, upgrade.index);
        upgrades += 1;
      }
    }

    state = logic.advanceDay(state, () => 0.4);
  }

  assert.equal(state.gameOver, false);
  assert.equal(state.won, true);
  assert.equal(logic.getBuiltDepartments(state).length, logic.DEPARTMENTS.length);
  assert.ok(logic.getTotalStudents(state) >= logic.WIN_STUDENTS);
  assert.ok(state.reputation >= logic.WIN_REPUTATION);
  assert.ok(upgrades > 0);
  assert.equal(state.locationResolved, true);
});
