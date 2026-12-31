const test = require('node:test');
const assert = require('node:assert/strict');
const logic = require('../logic.js');

test('initialer Spielstand enthält ein leeres Campusgelände', () => {
  const state = logic.createInitialState();

  assert.equal(state.day, 1);
  assert.equal(state.budget, logic.START_BUDGET);
  assert.equal(state.plots.length, logic.PLOT_COUNT);
  assert.equal(state.lastRunDay, 0);
  assert.equal(logic.getTotalStudents(state), 0);
  assert.equal(logic.getProgress(state).built, 0);
  assert.equal(logic.isValidState(state), true);
});

test('Fachbereich bauen verändert Budget, Ruf und Grundstück', () => {
  const initial = logic.createInitialState();
  const state = logic.buildDepartment(initial, 0, 'holz');

  assert.equal(state.budget, logic.START_BUDGET - 900);
  assert.equal(state.reputation, 49);
  assert.deepEqual(state.plots[0], { departmentId: 'holz', level: 1, students: 4, paidCost: 900 });
  assert.equal(logic.getTotalStudents(state), 4);
  assert.equal(initial.plots[0], null);
});

test('derselbe Fachbereich kann nicht zweimal gebaut werden', () => {
  let state = logic.buildDepartment(logic.createInitialState(), 0, 'holz');

  assert.throws(() => logic.buildDepartment(state, 1, 'holz'), /bereits gebaut/);
});

test('belegtes Grundstück und unzureichendes Budget werden abgelehnt', () => {
  let state = logic.buildDepartment(logic.createInitialState(), 0, 'holz');

  assert.throws(() => logic.buildDepartment(state, 0, 'metall'), /bereits ein Fachbereich/);
  state.budget = 0;
  assert.throws(() => logic.buildDepartment(state, 1, 'metall'), /Budget/);
});

test('Tagesabschluss berechnet Wachstum, Einnahmen und Betriebskosten', () => {
  const built = logic.buildDepartment(logic.createInitialState(), 0, 'holz');
  const state = logic.advanceDay(built, () => 0);

  assert.equal(state.day, 2);
  assert.equal(state.plots[0].students, 6);
  assert.equal(state.budget, 5682);
  assert.equal(state.reputation, 50);
});

test('Zufallsereignis wird an einem Ereignis-Tag angewendet', () => {
  const initial = logic.createInitialState();
  initial.day = 3;
  initial.budget = 1000;
  initial.reputation = 50;

  const state = logic.advanceDay(initial, () => 0);

  assert.equal(state.day, 4);
  assert.equal(state.budget, 1500);
  assert.equal(state.reputation, 48);
  assert.match(state.log[0].text, /Fördermittel/);
});

test('Upgrades erhöhen Stufe, Kapazität und Kosten', () => {
  let state = logic.buildDepartment(logic.createInitialState(), 0, 'holz');
  state.budget = 5000;

  assert.equal(logic.getUpgradeCost(state.plots[0]), 650);
  state = logic.upgradeDepartment(state, 0);

  assert.equal(state.plots[0].level, 2);
  assert.equal(logic.getCapacity(state.plots[0]), 20);
  assert.equal(state.budget, 4350);
  assert.equal(state.reputation, 51);
  assert.equal(logic.getUpgradeCost(state.plots[0]), 1300);
});

test('Abriss gibt 30 Prozent der Baukosten zurück', () => {
  let state = logic.buildDepartment(logic.createInitialState(), 0, 'holz');
  const budgetBeforeDemolition = state.budget;

  state = logic.demolishDepartment(state, 0);

  assert.equal(state.plots[0], null);
  assert.equal(state.budget, budgetBeforeDemolition + 270);
  assert.equal(state.reputation, 44);
  assert.equal(logic.getTotalStudents(state), 0);
});

test('alle Fachbereiche, genügend Schüler und Ruf führen zum Sieg', () => {
  const state = logic.createInitialState();
  state.plots = Array(logic.PLOT_COUNT).fill(null);
  logic.DEPARTMENTS.slice(0, 5).forEach((definition, index) => {
    state.plots[index] = {
      departmentId: definition.id,
      level: 2,
      students: 16
    };
  });
  state.reputation = 75;
  state.budget = 10000;

  const wonState = logic.buildDepartment(state, 5, 'küche');

  assert.equal(wonState.won, true);
  assert.equal(logic.getProgress(wonState).built, 6);
  assert.ok(logic.getTotalStudents(wonState) >= logic.WIN_STUDENTS);
});

test('zu hohe Schulden beenden das Spiel', () => {
  const state = logic.createInitialState();
  state.budget = logic.DEBT_LIMIT - 1;

  const endedState = logic.advanceDay(state, () => 0);

  assert.equal(endedState.gameOver, true);
  assert.throws(() => logic.advanceDay(endedState), /bereits beendet/);
});

test('Baukosten steigen mit jedem gewarteten Tag um 10 Prozent', () => {
  const state = logic.createInitialState();

  assert.equal(logic.getBuildCost(state, 'holz'), 900);
  state.day = 2;
  assert.equal(logic.getBuildCost(state, 'holz'), 990);
  state.day = 3;
  assert.equal(logic.getBuildCost(state, 'holz'), 1080);

  const built = logic.buildDepartment(state, 0, 'holz');
  assert.equal(built.budget, logic.START_BUDGET - 1080);
  assert.equal(built.plots[0].paidCost, 1080);
});

test('Jump-&-Run zahlt einmal pro Tag und ein neuer Tag erlaubt einen neuen Lauf', () => {
  let state = logic.createInitialState();

  assert.equal(logic.canStartRun(state), true);
  state = logic.completeRun(state, { coins: 3, materials: 2 });
  assert.equal(state.budget, logic.START_BUDGET + 140);
  assert.equal(state.lastRunDay, 1);
  assert.equal(logic.canStartRun(state), false);
  assert.throws(() => logic.completeRun(state, { coins: 1, materials: 0 }), /bereits/);

  state = logic.advanceDay(state, () => 0);
  assert.equal(logic.canStartRun(state), true);
});

test('ungültige Lauf-Ergebnisse werden abgelehnt', () => {
  const state = logic.createInitialState();

  assert.throws(() => logic.completeRun(state, { coins: -1, materials: 0 }), /ungültig/);
  assert.throws(() => logic.completeRun(state, { coins: 1.5, materials: 0 }), /ungültig/);
});
