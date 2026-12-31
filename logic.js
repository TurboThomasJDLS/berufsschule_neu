(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.BerufsschulLogic = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const PLOT_COUNT = 6;
  const TOTAL_SCHOOL_COST = 65000000;
  const BASE_SCHOOL_COST = 5800;
  const MONEY_SCALE = TOTAL_SCHOOL_COST / BASE_SCHOOL_COST;
  const START_BUDGET = 21000000;
  const MAX_LEVEL = 3;
  const WIN_STUDENTS = 80;
  const WIN_REPUTATION = 75;
  const DEBT_LIMIT = -scaleMoney(1000);
  const DAILY_COST_INCREASE = 0.1;
  const RANDOM_EVENT_INTERVAL = 2;
  const BLECHHALLE_EVENT_DAY = 6;
  const LOCATION_EVENT_DAY = 8;
  const LOCATION_SECURE_COST = scaleMoney(500);
  const RUN_COIN_VALUE = scaleMoney(20);
  const RUN_MATERIAL_VALUE = scaleMoney(40);
  const STORAGE_VERSION = 2;

  function scaleMoney(value) {
    return Math.round(value * MONEY_SCALE);
  }

  const DEPARTMENTS = [
    {
      id: 'holz',
      name: 'Holz',
      icon: '🪵',
      description: 'Werkstatt für Möbel, Modellbau und handwerkliche Fertigung.',
      cost: scaleMoney(900),
      capacity: 14,
      income: scaleMoney(22),
      upkeep: scaleMoney(50),
      reputation: 4,
      upgradeCost: scaleMoney(650),
      color: '#b7791f'
    },
    {
      id: 'metall',
      name: 'Metall',
      icon: '⚙️',
      description: 'Schweißen, Drehen und moderne Metallverarbeitung.',
      cost: scaleMoney(1100),
      capacity: 12,
      income: scaleMoney(26),
      upkeep: scaleMoney(65),
      reputation: 5,
      upgradeCost: scaleMoney(800),
      color: '#64748b'
    },
    {
      id: 'spenglerei',
      name: 'Spenglerei',
      icon: '🔨',
      description: 'Blechbearbeitung, Dachrinnen und Metallverkleidungen.',
      cost: scaleMoney(800),
      capacity: 12,
      income: scaleMoney(18),
      upkeep: scaleMoney(40),
      reputation: 4,
      upgradeCost: scaleMoney(600),
      color: '#2f855a'
    },
    {
      id: 'frisör',
      name: 'Frisör',
      icon: '💇',
      description: 'Salonpraxis mit Haarschnitt, Styling und Kundenberatung.',
      cost: scaleMoney(950),
      capacity: 10,
      income: scaleMoney(24),
      upkeep: scaleMoney(55),
      reputation: 4,
      upgradeCost: scaleMoney(700),
      color: '#b83280'
    },
    {
      id: 'elektrik',
      name: 'Elektrik',
      icon: '🔌',
      description: 'Installationstechnik, Netzwerken und erneuerbare Energien.',
      cost: scaleMoney(1200),
      capacity: 12,
      income: scaleMoney(28),
      upkeep: scaleMoney(70),
      reputation: 5,
      upgradeCost: scaleMoney(850),
      color: '#2b6cb0'
    },
    {
      id: 'küche',
      name: 'Küche',
      icon: '🍳',
      description: 'Küchenpraxis, Ernährung und Gestaltung von Menüangeboten.',
      cost: scaleMoney(850),
      capacity: 10,
      income: scaleMoney(20),
      upkeep: scaleMoney(45),
      reputation: 4,
      upgradeCost: scaleMoney(650),
      color: '#c05621'
    }
  ];

  const EVENTS = [
    {
      id: 'foerderung',
      text: 'Fördermittel für die Werkstätten gehen ein.',
      budget: scaleMoney(500),
      reputation: 0
    },
    {
      id: 'material',
      text: 'Materialkosten für den Unterricht steigen.',
      budget: scaleMoney(-300),
      reputation: 0
    },
    {
      id: 'offene_tuer',
      text: 'Der Tag der offenen Tür bringt neue Schüler und positives Feedback.',
      budget: 0,
      reputation: 6
    },
    {
      id: 'reparatur',
      text: 'Eine Werkstatt muss unerwartet repariert werden.',
      budget: scaleMoney(-450),
      reputation: 0
    },
    {
      id: 'partner',
      text: 'Eine Kooperation mit einem Betrieb stärkt die Schule.',
      budget: scaleMoney(250),
      reputation: 3
    },
    {
      id: 'planung',
      text: 'Die Planung wird plötzlich in Frage gestellt.',
      budget: scaleMoney(-200),
      reputation: -3,
      acceptLabel: 'Planung überarbeiten',
      rejectLabel: 'Planung ignorieren',
      rejectReputation: -5
    },
    {
      id: 'blechhalle',
      text: 'Ein Rat findet, das geht doch billiger, wenn man einfach eine Blechhalle stellt.',
      budget: scaleMoney(300),
      reputation: -4,
      acceptLabel: 'Blechhalle bauen',
      rejectLabel: 'Moderne Berufsschule beibehalten',
      rejectReputation: 2
    }
  ];

  function cloneState(state) {
    return JSON.parse(JSON.stringify(state));
  }

  function createInitialState() {
    return {
      version: STORAGE_VERSION,
      day: 1,
      budget: START_BUDGET,
      reputation: 45,
      lastRunDay: 0,
      locationEvent: null,
      locationResolved: false,
      pendingEvent: null,
      plots: Array(PLOT_COUNT).fill(null),
      log: [
        {
          day: 1,
          text: `Die neue Berufsschule ist gegründet. Gesamtkosten: ${TOTAL_SCHOOL_COST.toLocaleString('de-DE')} €. Startbudget: ${START_BUDGET.toLocaleString('de-DE')} €!`,
          type: 'info'
        }
      ],
      won: false,
      gameOver: false
    };
  }

  function isValidState(state) {
    return Boolean(
      state &&
      state.version === STORAGE_VERSION &&
      Number.isFinite(state.day) &&
      Number.isFinite(state.budget) &&
      Number.isFinite(state.reputation) &&
      (state.lastRunDay === undefined || Number.isFinite(state.lastRunDay)) &&
      (state.locationEvent === undefined || state.locationEvent === null || typeof state.locationEvent === 'object') &&
      (state.locationResolved === undefined || typeof state.locationResolved === 'boolean') &&
      (state.pendingEvent === undefined || state.pendingEvent === null || typeof state.pendingEvent === 'object') &&
      Array.isArray(state.plots) &&
      state.plots.length === PLOT_COUNT &&
      Array.isArray(state.log) &&
      typeof state.won === 'boolean' &&
      typeof state.gameOver === 'boolean'
    );
  }

  function getDefinition(departmentId) {
    return DEPARTMENTS.find((department) => department.id === departmentId) || null;
  }

  function getEventDefinition(eventId) {
    return EVENTS.find((event) => event.id === eventId) || null;
  }

  function getEventChoices(event) {
    return {
      accept: {
        label: event.acceptLabel || 'Ereignis annehmen',
        budget: event.budget,
        reputation: event.reputation
      },
      reject: {
        label: event.rejectLabel || 'Ereignis ablehnen',
        budget: event.rejectBudget || 0,
        reputation: event.rejectReputation === undefined ? -2 : event.rejectReputation
      }
    };
  }

  function getCostMultiplier(state) {
    return 1 + Math.max(0, state.day - 1) * DAILY_COST_INCREASE;
  }

  function getBuildCost(state, departmentId) {
    const definition = getDefinition(departmentId);
    return definition ? Math.round(definition.cost * getCostMultiplier(state)) : 0;
  }

  function canStartRun(state) {
    return !state.gameOver && !state.locationEvent && !state.pendingEvent && (state.lastRunDay || 0) !== state.day;
  }

  function getCapacity(plot) {
    if (!plot) {
      return 0;
    }
    const definition = getDefinition(plot.departmentId);
    return definition ? definition.capacity + (plot.level - 1) * 6 : 0;
  }

  function getIncome(plot) {
    if (!plot) {
      return 0;
    }
    const definition = getDefinition(plot.departmentId);
    if (!definition) {
      return 0;
    }
    const incomePerStudent = definition.income + (plot.level - 1) * 4;
    return plot.students * incomePerStudent;
  }

  function getUpkeep(plot) {
    if (!plot) {
      return 0;
    }
    const definition = getDefinition(plot.departmentId);
    return definition ? definition.upkeep * plot.level : 0;
  }

  function getUpgradeCost(plot) {
    if (!plot || plot.level >= MAX_LEVEL) {
      return 0;
    }
    const definition = getDefinition(plot.departmentId);
    return definition ? definition.upgradeCost * plot.level : 0;
  }

  function getTotalStudents(state) {
    return state.plots.reduce((total, plot) => total + (plot ? plot.students : 0), 0);
  }

  function getBuiltDepartments(state) {
    return state.plots.filter(Boolean);
  }

  function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
  }

  function addLog(state, text, type) {
    state.log.unshift({
      day: state.day,
      text,
      type: type || 'info'
    });
    state.log = state.log.slice(0, 40);
  }

  function checkEnd(state) {
    const builtCount = getBuiltDepartments(state).length;
    if (
      !state.won &&
      builtCount === DEPARTMENTS.length &&
      getTotalStudents(state) >= WIN_STUDENTS &&
      state.reputation >= WIN_REPUTATION
    ) {
      state.won = true;
      addLog(state, 'Deine Berufsschule ist ein voller Erfolg!', 'success');
    }
    if (!state.won && state.budget < DEBT_LIMIT) {
      state.gameOver = true;
      addLog(state, 'Der Schuldenstand ist zu hoch. Die Schule muss schließen.', 'error');
    }
  }

  function ensureLocationResolved(state) {
    if (state.locationEvent) {
      throw new Error('Der Standortkonflikt muss zuerst geklärt werden.');
    }
    if (state.pendingEvent) {
      throw new Error('Ein Ereignis erfordert eine Entscheidung.');
    }
  }

  function buildDepartment(state, plotIndex, departmentId) {
    const next = cloneState(state);
    const definition = getDefinition(departmentId);
    if (next.gameOver) {
      throw new Error('Das Spiel ist bereits beendet.');
    }
    ensureLocationResolved(next);
    if (!definition) {
      throw new Error('Dieser Fachbereich ist unbekannt.');
    }
    if (!Number.isInteger(plotIndex) || plotIndex < 0 || plotIndex >= PLOT_COUNT) {
      throw new Error('Dieses Grundstück ist ungültig.');
    }
    if (next.plots[plotIndex]) {
      throw new Error('Auf diesem Grundstück steht bereits ein Fachbereich.');
    }
    if (next.plots.some((plot) => plot && plot.departmentId === departmentId)) {
      throw new Error('Dieser Fachbereich ist bereits gebaut.');
    }
    const cost = getBuildCost(next, departmentId);
    if (next.budget < cost) {
      throw new Error('Das Budget reicht für diesen Fachbereich nicht aus.');
    }

    next.budget -= cost;
    next.plots[plotIndex] = {
      departmentId,
      level: 1,
      students: 4,
      paidCost: cost
    };
    next.reputation = clamp(next.reputation + definition.reputation, 0, 100);
    addLog(next, `${definition.icon} ${definition.name} wurde auf Grundstück ${plotIndex + 1} gebaut.`, 'build');
    checkEnd(next);
    return next;
  }

  function upgradeDepartment(state, plotIndex) {
    const next = cloneState(state);
    ensureLocationResolved(next);
    const plot = next.plots[plotIndex];
    if (!plot) {
      throw new Error('Auf diesem Grundstück steht kein Fachbereich.');
    }
    if (plot.level >= MAX_LEVEL) {
      throw new Error('Dieser Fachbereich ist bereits voll ausgebaut.');
    }
    const definition = getDefinition(plot.departmentId);
    const cost = getUpgradeCost(plot);
    if (next.budget < cost) {
      throw new Error('Das Budget reicht für diese Erweiterung nicht aus.');
    }

    next.budget -= cost;
    plot.level += 1;
    next.reputation = clamp(next.reputation + 2, 0, 100);
    addLog(next, `${definition.icon} ${definition.name} wurde auf Stufe ${plot.level} erweitert.`, 'build');
    checkEnd(next);
    return next;
  }

  function demolishDepartment(state, plotIndex) {
    const next = cloneState(state);
    ensureLocationResolved(next);
    const plot = next.plots[plotIndex];
    if (!plot) {
      throw new Error('Auf diesem Grundstück steht kein Fachbereich.');
    }
    const definition = getDefinition(plot.departmentId);
    const refund = Math.floor((plot.paidCost || definition.cost) * 0.3);
    next.plots[plotIndex] = null;
    next.budget += refund;
    next.reputation = clamp(next.reputation - 5, 0, 100);
    addLog(next, `${definition.icon} ${definition.name} wurde abgerissen. Erstattung: ${refund} €.`, 'error');
    return next;
  }

  function completeRun(state, result) {
    const next = cloneState(state);
    if (next.gameOver) {
      throw new Error('Das Spiel ist bereits beendet.');
    }
    ensureLocationResolved(next);
    if (!canStartRun(next)) {
      throw new Error('Für heute wurde bereits ein Lauf „Geld & gute Argumente“ gewertet.');
    }
    if (
      !result ||
      !Number.isInteger(result.coins) ||
      !Number.isInteger(result.materials) ||
      result.coins < 0 ||
      result.materials < 0
    ) {
      throw new Error('Das Lauf-Ergebnis ist ungültig.');
    }

    const reward = result.coins * RUN_COIN_VALUE + result.materials * RUN_MATERIAL_VALUE;
    next.budget += reward;
    next.lastRunDay = next.day;
    addLog(
      next,
      `Geld & gute Argumente: ${result.coins} Münzen und ${result.materials} gute Argumente. Belohnung: ${reward} €.`,
      'build'
    );
    checkEnd(next);
    return next;
  }

  function resolveLocationEvent(state, choice) {
    const next = cloneState(state);
    if (!next.locationEvent) {
      throw new Error('Es liegt kein Standortkonflikt vor.');
    }

    if (choice === 'secure') {
      if (next.budget < LOCATION_SECURE_COST) {
        throw new Error('Das Budget reicht nicht für die Sicherung des Standorts.');
      }
      next.budget -= LOCATION_SECURE_COST;
      next.reputation = clamp(next.reputation - 3, 0, 100);
      addLog(next, 'Der Standort wurde durch eine neue Vereinbarung gesichert.', 'build');
    } else if (choice === 'negotiate') {
      next.reputation = clamp(next.reputation - 10, 0, 100);
      addLog(next, 'Die Verhandlungen schwächen den Ruf, aber der Standort bleibt.', 'error');
    } else {
      throw new Error('Diese Option für den Standortkonflikt ist unbekannt.');
    }

    next.locationEvent = null;
    next.locationResolved = true;
    checkEnd(next);
    return next;
  }

  function resolvePendingEvent(state, choice) {
    const next = cloneState(state);
    if (!next.pendingEvent) {
      throw new Error('Es liegt kein Ereignis zur Entscheidung vor.');
    }
    const event = getEventDefinition(next.pendingEvent.id);
    if (!event) {
      throw new Error('Das Ereignis ist unbekannt.');
    }
    if (choice !== 'accept' && choice !== 'reject') {
      throw new Error('Diese Option für das Ereignis ist unbekannt.');
    }

    const selected = getEventChoices(event)[choice];
    next.budget += selected.budget;
    next.reputation = clamp(next.reputation + selected.reputation, 0, 100);
    next.pendingEvent = null;
    addLog(next, `${selected.label}: ${event.text}${describeEvent(selected)}`, choice === 'accept' ? 'build' : 'error');
    checkEnd(next);
    return next;
  }

  function describeEvent(event) {
    const effects = [];
    if (event.budget !== 0) {
      effects.push(`${event.budget > 0 ? '+' : ''}${event.budget} €`);
    }
    if (event.reputation !== 0) {
      effects.push(`${event.reputation > 0 ? '+' : ''}${event.reputation} Ruf`);
    }
    return effects.length ? ` (${effects.join(', ')})` : '';
  }

  function advanceDay(state, random) {
    const next = cloneState(state);
    if (next.gameOver) {
      throw new Error('Das Spiel ist bereits beendet.');
    }
    ensureLocationResolved(next);
    const randomValue = random || Math.random;
    let income = 0;
    let upkeep = 0;
    let newStudents = 0;

    next.plots.forEach((plot) => {
      if (!plot) {
        return;
      }
      const capacity = getCapacity(plot);
      if (plot.students < capacity) {
        const growthRate = 0.12 + next.reputation / 400;
        const growth = Math.max(1, Math.floor((capacity - plot.students) * growthRate));
        const previousStudents = plot.students;
        plot.students = Math.min(capacity, plot.students + growth);
        newStudents += plot.students - previousStudents;
      }
      income += getIncome(plot);
      upkeep += getUpkeep(plot);
    });

    next.day += 1;
    next.budget += income - upkeep;
    const totalStudents = getTotalStudents(next);
    if (totalStudents > 0 && next.budget >= 0) {
      next.reputation = clamp(next.reputation + 1, 0, 100);
    } else {
      next.reputation = clamp(next.reputation - 2, 0, 100);
    }
    addLog(
      next,
      `Tag ${next.day}: +${newStudents} Schüler, ${income} € Einnahmen, ${upkeep} € Betriebskosten. Baukosten +${Math.round((getCostMultiplier(next) - 1) * 100)} %.`,
      'day'
    );

    const blechhalle = getEventDefinition('blechhalle');
    if (next.day === BLECHHALLE_EVENT_DAY && !next.pendingEvent) {
      next.pendingEvent = { id: blechhalle.id, day: next.day };
      addLog(next, `${blechhalle.text} Entscheidung erforderlich.`, 'event');
    } else if (next.day % RANDOM_EVENT_INTERVAL === 0 && next.day !== LOCATION_EVENT_DAY && !next.pendingEvent) {
      const event = EVENTS[Math.floor(randomValue() * EVENTS.length)];
      next.pendingEvent = { id: event.id, day: next.day };
      addLog(next, `${event.text} Entscheidung erforderlich.`, 'event');
    }

    if (next.day >= LOCATION_EVENT_DAY && !next.locationResolved && !next.locationEvent) {
      next.locationEvent = { day: next.day, type: 'location' };
      addLog(next, 'Der Standort der Berufsschule wird mitten im Spiel in Frage gestellt.', 'error');
    }

    checkEnd(next);
    return next;
  }

  function getProgress(state) {
    return {
      built: getBuiltDepartments(state).length,
      totalDepartments: DEPARTMENTS.length,
      students: getTotalStudents(state),
      studentGoal: WIN_STUDENTS,
      reputation: state.reputation,
      reputationGoal: WIN_REPUTATION,
      won: state.won
    };
  }

  return {
    PLOT_COUNT,
    TOTAL_SCHOOL_COST,
    BASE_SCHOOL_COST,
    MONEY_SCALE,
    START_BUDGET,
    MAX_LEVEL,
    WIN_STUDENTS,
    WIN_REPUTATION,
    DEBT_LIMIT,
    DAILY_COST_INCREASE,
    RANDOM_EVENT_INTERVAL,
    BLECHHALLE_EVENT_DAY,
    LOCATION_EVENT_DAY,
    LOCATION_SECURE_COST,
    RUN_COIN_VALUE,
    RUN_MATERIAL_VALUE,
    DEPARTMENTS,
    EVENTS,
    createInitialState,
    isValidState,
    getDefinition,
    getEventDefinition,
    getEventChoices,
    getCostMultiplier,
    getBuildCost,
    canStartRun,
    getCapacity,
    getIncome,
    getUpkeep,
    getUpgradeCost,
    getTotalStudents,
    getBuiltDepartments,
    buildDepartment,
    upgradeDepartment,
    demolishDepartment,
    completeRun,
    resolveLocationEvent,
    resolvePendingEvent,
    advanceDay,
    getProgress
  };
});
