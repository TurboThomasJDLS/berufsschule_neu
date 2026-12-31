const test = require('node:test');
const assert = require('node:assert/strict');
const logic = require('../logic.js');

function randomForEvent(eventId) {
  const index = logic.EVENTS.findIndex((event) => event.id === eventId);
  return () => (index + 0.1) / logic.EVENTS.length;
}

test('initialer Spielstand enthält ein leeres Campusgelände', () => {
  const state = logic.createInitialState();

  assert.equal(state.day, 1);
  assert.equal(state.budget, logic.START_BUDGET);
  assert.equal(logic.PLOT_COUNT, 6);
  assert.equal(state.plots.length, 6);
  assert.equal(state.lastRunDay, 0);
  assert.equal(state.locationEvent, null);
  assert.equal(state.locationResolved, false);
  assert.equal(state.pendingEvent, null);
  assert.equal(logic.getTotalStudents(state), 0);
  assert.equal(logic.getProgress(state).built, 0);
  assert.equal(logic.isValidState(state), true);
});

test('die sechs Fachbereiche kosten zusammen 65 Millionen und das Startbudget beträgt 21 Millionen', () => {
  const totalCost = logic.DEPARTMENTS.reduce((total, definition) => total + definition.cost, 0);

  assert.equal(totalCost, 65000000);
  assert.equal(totalCost, logic.TOTAL_SCHOOL_COST);
  assert.equal(logic.START_BUDGET, 21000000);
});

test('Fachbereich bauen verändert Budget, Ruf und Grundstück', () => {
  const initial = logic.createInitialState();
  const cost = logic.getBuildCost(initial, 'holz');
  const state = logic.buildDepartment(initial, 0, 'holz');

  assert.equal(state.budget, logic.START_BUDGET - cost);
  assert.equal(state.reputation, 49);
  assert.deepEqual(state.plots[0], { departmentId: 'holz', level: 1, students: 4, paidCost: cost });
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
  const initial = logic.createInitialState();
  const built = logic.buildDepartment(initial, 0, 'holz');
  const definition = logic.getDefinition('holz');
  const state = logic.advanceDay(built, () => 0);
  const expectedBudget = logic.START_BUDGET - logic.getBuildCost(initial, 'holz') + 6 * definition.income - definition.upkeep;

  assert.equal(state.day, 2);
  assert.equal(state.plots[0].students, 6);
  assert.equal(state.budget, expectedBudget);
  assert.equal(state.reputation, 50);
});

test('Zufallsereignis erfordert eine Entscheidung', () => {
  const initial = logic.createInitialState();
  initial.day = 3;
  initial.budget = 1000;
  initial.reputation = 50;
  const event = logic.EVENTS[0];

  let state = logic.advanceDay(initial, () => 0);

  assert.equal(state.day, 4);
  assert.equal(state.pendingEvent.id, event.id);
  assert.equal(state.budget, 1000);
  assert.equal(state.reputation, 48);
  assert.match(state.log[0].text, /Fördermittel/);
  assert.match(state.log[0].text, /Entscheidung erforderlich/);
  assert.throws(() => logic.advanceDay(state), /Entscheidung/);

  state = logic.resolvePendingEvent(state, 'accept');
  assert.equal(state.pendingEvent, null);
  assert.equal(state.budget, 1000 + event.budget);
  assert.equal(state.reputation, 48 + event.reputation);
});

test('Zufallsereignisse kommen jetzt alle zwei Tage', () => {
  let state = logic.createInitialState();

  state = logic.advanceDay(state, () => 0);
  assert.equal(state.day, 2);
  assert.ok(state.pendingEvent);

  state = logic.resolvePendingEvent(state, 'accept');
  state = logic.advanceDay(state, () => 0);
  assert.equal(state.day, 3);
  assert.equal(state.pendingEvent, null);
});

test('die Blechhalle erscheint fest an Tag 6', () => {
  const initial = logic.createInitialState();
  initial.day = 5;

  const state = logic.advanceDay(initial, () => 0);

  assert.equal(state.day, 6);
  assert.equal(state.pendingEvent.id, 'blechhalle');
  assert.match(state.log[0].text, /Blechhalle/);
});

test('Ereignisse können abgelehnt werden', () => {
  const initial = logic.createInitialState();
  initial.day = 3;
  initial.budget = 1000;
  initial.reputation = 50;

  let state = logic.advanceDay(initial, () => 0);
  state = logic.resolvePendingEvent(state, 'reject');

  assert.equal(state.pendingEvent, null);
  assert.equal(state.budget, 1000);
  assert.equal(state.reputation, 46);
});

test('die infrage gestellte Planung verursacht Kosten und Rufverlust', () => {
  const event = logic.EVENTS.find((entry) => entry.id === 'planung');
  const initial = logic.createInitialState();
  initial.day = 3;
  initial.budget = 1000000;
  initial.reputation = 50;

  let state = logic.advanceDay(initial, randomForEvent('planung'));
  assert.equal(state.pendingEvent.id, 'planung');
  state = logic.resolvePendingEvent(state, 'accept');

  assert.equal(state.budget, 1000000 + event.budget);
  assert.equal(state.reputation, 48 + event.reputation);
  assert.match(state.log[0].text, /Die Planung wird plötzlich in Frage gestellt/);
});

test('die Blechhalle kann angenommen oder mit modernem Konzept abgelehnt werden', () => {
  const event = logic.EVENTS.find((entry) => entry.id === 'blechhalle');
  const initial = logic.createInitialState();
  initial.day = 3;
  initial.budget = 1000000;
  initial.reputation = 50;

  let accepted = logic.advanceDay(initial, randomForEvent('blechhalle'));
  assert.equal(accepted.pendingEvent.id, 'blechhalle');
  accepted = logic.resolvePendingEvent(accepted, 'accept');

  assert.equal(accepted.budget, 1000000 + event.budget);
  assert.equal(accepted.reputation, 48 + event.reputation);
  assert.ok(accepted.reputation < 48);

  let rejected = logic.advanceDay(initial, randomForEvent('blechhalle'));
  rejected = logic.resolvePendingEvent(rejected, 'reject');
  const choices = logic.getEventChoices(event);

  assert.equal(rejected.budget, 1000000);
  assert.equal(rejected.reputation, 48 + choices.reject.reputation);
  assert.ok(rejected.reputation > 48);
  assert.match(rejected.log[0].text, /Moderne Berufsschule beibehalten/);
});

test('Upgrades erhöhen Stufe, Kapazität und Kosten', () => {
  let state = logic.buildDepartment(logic.createInitialState(), 0, 'holz');
  const upgradeCost = logic.getUpgradeCost(state.plots[0]);
  state.budget = upgradeCost * 2;

  assert.equal(logic.getUpgradeCost(state.plots[0]), upgradeCost);
  state = logic.upgradeDepartment(state, 0);

  assert.equal(state.plots[0].level, 2);
  assert.equal(logic.getCapacity(state.plots[0]), 20);
  assert.equal(state.budget, upgradeCost);
  assert.equal(state.reputation, 51);
  assert.equal(logic.getUpgradeCost(state.plots[0]), upgradeCost * 2);
});

test('Abriss gibt 30 Prozent der gezahlten Baukosten zurück', () => {
  let state = logic.buildDepartment(logic.createInitialState(), 0, 'holz');
  const budgetBeforeDemolition = state.budget;
  const refund = Math.floor(state.plots[0].paidCost * 0.3);

  state = logic.demolishDepartment(state, 0);

  assert.equal(state.plots[0], null);
  assert.equal(state.budget, budgetBeforeDemolition + refund);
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
  state.budget = logic.TOTAL_SCHOOL_COST;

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
  const baseCost = logic.getDefinition('holz').cost;

  assert.equal(logic.getBuildCost(state, 'holz'), baseCost);
  state.day = 2;
  const dayTwoCost = Math.round(baseCost * 1.1);
  assert.equal(logic.getBuildCost(state, 'holz'), dayTwoCost);
  state.day = 3;
  const dayThreeCost = Math.round(baseCost * 1.2);
  assert.equal(logic.getBuildCost(state, 'holz'), dayThreeCost);

  const built = logic.buildDepartment(state, 0, 'holz');
  assert.equal(built.budget, logic.START_BUDGET - dayThreeCost);
  assert.equal(built.plots[0].paidCost, dayThreeCost);
});

test('Geld & gute Argumente zahlt einmal pro Tag und ein neuer Tag erlaubt einen neuen Lauf', () => {
  let state = logic.createInitialState();
  const reward = 3 * logic.RUN_COIN_VALUE + 2 * logic.RUN_MATERIAL_VALUE;

  assert.equal(logic.canStartRun(state), true);
  state = logic.completeRun(state, { coins: 3, materials: 2 });
  assert.equal(state.budget, logic.START_BUDGET + reward);
  assert.equal(state.lastRunDay, 1);
  assert.equal(logic.canStartRun(state), false);
  assert.throws(() => logic.completeRun(state, { coins: 1, materials: 0 }), /bereits/);

  state = logic.advanceDay(state, () => 0);
  if (state.pendingEvent) {
    state = logic.resolvePendingEvent(state, 'accept');
  }
  assert.equal(logic.canStartRun(state), true);
});

test('ungültige Lauf-Ergebnisse werden abgelehnt', () => {
  const state = logic.createInitialState();

  assert.throws(() => logic.completeRun(state, { coins: -1, materials: 0 }), /ungültig/);
  assert.throws(() => logic.completeRun(state, { coins: 1.5, materials: 0 }), /ungültig/);
});

test('der Standortkonflikt erscheint am Tag 8 und blockiert weitere Tage', () => {
  let state = logic.createInitialState();
  state.day = 7;

  state = logic.advanceDay(state, () => 0);

  assert.equal(state.day, 8);
  assert.ok(state.locationEvent);
  assert.equal(logic.canStartRun(state), false);
  assert.throws(() => logic.advanceDay(state), /Standortkonflikt/);
});

test('der Standort kann durch Zahlung gesichert oder durch Verhandlungen mit Rufverlust behalten werden', () => {
  let secureState = logic.createInitialState();
  secureState.day = 7;
  secureState = logic.advanceDay(secureState, () => 0);
  const secureBudget = secureState.budget;
  const secureReputation = secureState.reputation;

  secureState = logic.resolveLocationEvent(secureState, 'secure');

  assert.equal(secureState.locationEvent, null);
  assert.equal(secureState.locationResolved, true);
  assert.equal(secureState.budget, secureBudget - logic.LOCATION_SECURE_COST);
  assert.equal(secureState.reputation, secureReputation - 3);
  if (secureState.pendingEvent) {
    secureState = logic.resolvePendingEvent(secureState, 'accept');
  }
  assert.equal(logic.advanceDay(secureState, () => 0).day, 9);

  let negotiateState = logic.createInitialState();
  negotiateState.day = 7;
  negotiateState = logic.advanceDay(negotiateState, () => 0);
  const negotiateBudget = negotiateState.budget;
  const negotiateReputation = negotiateState.reputation;

  negotiateState = logic.resolveLocationEvent(negotiateState, 'negotiate');

  assert.equal(negotiateState.locationEvent, null);
  assert.equal(negotiateState.locationResolved, true);
  assert.equal(negotiateState.budget, negotiateBudget);
  assert.equal(negotiateState.reputation, negotiateReputation - 10);
});

test('Standortentscheidungen validieren Budget und Option', () => {
  let state = logic.createInitialState();
  state.day = 7;
  state = logic.advanceDay(state, () => 0);
  state.budget = 0;

  assert.throws(() => logic.resolveLocationEvent(state, 'secure'), /Budget/);
  assert.throws(() => logic.resolveLocationEvent(state, 'unknown'), /unbekannt/);
});

test('der Bereich Garten heißt jetzt Spenglerei', () => {
  const definition = logic.getDefinition('spenglerei');

  assert.equal(definition.name, 'Spenglerei');
  assert.equal(logic.getDefinition('garten'), null);
});

test('ältere Spielstände werden mit Speicher Version 2 verworfen', () => {
  const state = logic.createInitialState();
  state.version = 1;

  assert.equal(logic.isValidState(state), false);
  assert.equal(logic.createInitialState().version, 2);
});
