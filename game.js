(function () {
  'use strict';

  const logic = window.BerufsschulLogic;
  const STORAGE_KEY = 'berufsschul-bau-state-v2';
  const RULES_STORAGE_KEY = 'berufsschul-bau-rules-seen-v1';
  let state = loadState();
  let selectedDepartmentId = null;
  let toastTimer = null;
  let endDialogDismissed = false;

  const elements = {
    budget: document.getElementById('budget-value'),
    budgetHint: document.getElementById('budget-hint'),
    students: document.getElementById('students-value'),
    studentsHint: document.getElementById('students-hint'),
    reputation: document.getElementById('reputation-value'),
    reputationHint: document.getElementById('reputation-hint'),
    day: document.getElementById('day-value'),
    dayHint: document.getElementById('day-hint'),
    advance: document.getElementById('advance-button'),
    run: document.getElementById('run-button'),
    reset: document.getElementById('reset-button'),
    rulesButton: document.getElementById('rules-button'),
    departmentList: document.getElementById('department-list'),
    selectionBadge: document.getElementById('selection-badge'),
    campusGrid: document.getElementById('campus-grid'),
    campusStatus: document.getElementById('campus-status'),
    onboarding: document.getElementById('onboarding'),
    dismissOnboarding: document.getElementById('dismiss-onboarding'),
    progressList: document.getElementById('progress-list'),
    logList: document.getElementById('log-list'),
    plotDialog: document.getElementById('plot-dialog'),
    plotDialogContent: document.getElementById('plot-dialog-content'),
    endDialog: document.getElementById('end-dialog'),
    endDialogContent: document.getElementById('end-dialog-content'),
    locationDialog: document.getElementById('location-dialog'),
    locationDialogContent: document.getElementById('location-dialog-content'),
    eventDialog: document.getElementById('event-dialog'),
    eventDialogContent: document.getElementById('event-dialog-content'),
    rulesDialog: document.getElementById('rules-dialog'),
    rulesDialogContent: document.getElementById('rules-dialog-content'),
    runDialog: document.getElementById('run-dialog'),
    toast: document.getElementById('toast')
  };

  function loadState() {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (logic.isValidState(parsed)) {
          const untouchedOldStart =
            parsed.day === 1 &&
            parsed.budget === 15000000 &&
            logic.getBuiltDepartments(parsed).length === 0 &&
            logic.getTotalStudents(parsed) === 0;
          return untouchedOldStart ? logic.createInitialState() : parsed;
        }
      }
    } catch (error) {
      return logic.createInitialState();
    }
    return logic.createInitialState();
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      return;
    }
  }

  function formatCurrency(value) {
    return `${value.toLocaleString('de-DE')} €`;
  }

  function formatEventEffects(choice) {
    const effects = [];
    if (choice.budget !== 0) {
      effects.push(`${choice.budget > 0 ? '+' : ''}${formatCurrency(choice.budget)}`);
    }
    if (choice.reputation !== 0) {
      effects.push(`${choice.reputation > 0 ? '+' : ''}${choice.reputation} Ruf`);
    }
    return effects.length ? effects.join(', ') : 'Keine Änderungen';
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function showToast(message, type) {
    window.clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.className = `toast visible${type === 'error' ? ' error' : ''}`;
    toastTimer = window.setTimeout(() => {
      elements.toast.className = 'toast';
    }, 3200);
  }

  function getBuiltPlot(departmentId) {
    return state.plots.find((plot) => plot && plot.departmentId === departmentId) || null;
  }

  function renderStats() {
    const builtPlots = logic.getBuiltDepartments(state);
    const projectedIncome = builtPlots.reduce((total, plot) => total + logic.getIncome(plot), 0);
    const projectedUpkeep = builtPlots.reduce((total, plot) => total + logic.getUpkeep(plot), 0);
    const dailyBalance = projectedIncome - projectedUpkeep;
    const progress = logic.getProgress(state);

    elements.budget.textContent = formatCurrency(state.budget);
    elements.budgetHint.textContent = builtPlots.length
      ? `${dailyBalance >= 0 ? '+' : ''}${formatCurrency(dailyBalance)} pro Tag`
      : 'Noch keine Einnahmen';
    elements.students.textContent = progress.students.toLocaleString('de-DE');
    elements.studentsHint.textContent = `Ziel: ${progress.studentGoal}`;
    elements.reputation.textContent = state.reputation;
    elements.reputationHint.textContent = `Ziel: ${progress.reputationGoal}`;
    elements.day.textContent = state.day;
    elements.dayHint.textContent = state.gameOver
      ? 'Schule geschlossen'
      : `Baukosten +${Math.round((logic.getCostMultiplier(state) - 1) * 100)} %`;
    elements.advance.disabled = state.gameOver || Boolean(state.locationEvent) || Boolean(state.pendingEvent);
    elements.run.disabled = !logic.canStartRun(state);
  }

  function renderDepartments() {
    elements.departmentList.innerHTML = '';
    logic.DEPARTMENTS.forEach((definition) => {
      const builtPlot = getBuiltPlot(definition.id);
      const cost = logic.getBuildCost(state, definition.id);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `department-card${selectedDepartmentId === definition.id ? ' selected' : ''}`;
      button.style.setProperty('--department-color', definition.color);
      button.disabled = Boolean(builtPlot) || state.budget < cost || state.gameOver || Boolean(state.locationEvent) || Boolean(state.pendingEvent);
      button.setAttribute(
        'aria-pressed',
        selectedDepartmentId === definition.id ? 'true' : 'false'
      );
      button.innerHTML = `
        <span class="department-icon" aria-hidden="true">${definition.icon}</span>
        <span>
          <span class="department-name">${definition.name}</span>
          <span class="department-meta">${builtPlot ? `Gebaut · Stufe ${builtPlot.level}` : `${definition.capacity} Plätze · ${definition.income} € pro Schüler`}</span>
        </span>
        <span class="department-cost">${builtPlot ? '✓' : formatCurrency(cost)}</span>
      `;
      button.addEventListener('click', () => {
        selectedDepartmentId = selectedDepartmentId === definition.id ? null : definition.id;
        renderDepartments();
        renderCampus();
        if (selectedDepartmentId) {
          showToast(`${definition.name} ausgewählt. Wähle ein freies Grundstück.`);
        }
      });
      elements.departmentList.appendChild(button);
    });

    const selectedDefinition = logic.getDefinition(selectedDepartmentId);
    elements.selectionBadge.textContent = selectedDefinition
      ? `${selectedDefinition.icon} ${selectedDefinition.name}`
      : 'Keine Auswahl';
  }

  function renderCampus() {
    const selectedDefinition = logic.getDefinition(selectedDepartmentId);
    const builtCount = logic.getBuiltDepartments(state).length;
    elements.campusStatus.textContent = `${builtCount} / ${logic.DEPARTMENTS.length} Fachbereiche`;
    elements.campusGrid.classList.toggle('build-mode', Boolean(selectedDefinition));
    elements.campusGrid.innerHTML = '';

    state.plots.forEach((plot, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'plot';

      if (!plot) {
        button.classList.add('plot-free');
        button.innerHTML = `
          <span class="plot-number">Grundstück ${index + 1}</span>
          <span class="plot-plus" aria-hidden="true">+</span>
          <span class="plot-hint">${selectedDefinition ? `${selectedDefinition.icon} ${selectedDefinition.name} bauen` : 'Freies Grundstück'}</span>
        `;
        button.setAttribute('aria-label', `Grundstück ${index + 1} bebauen`);
      } else {
        const definition = logic.getDefinition(plot.departmentId);
        button.classList.add('plot-built');
        button.style.setProperty('--department-color', definition.color);
        button.innerHTML = `
          <span class="plot-top">
            <span class="plot-icon" aria-hidden="true">${definition.icon}</span>
            <span class="plot-level">Stufe ${plot.level}</span>
          </span>
          <span class="plot-bottom">
            <span>
              <span class="plot-name">${definition.name}</span>
              <span class="plot-students">${plot.students} / ${logic.getCapacity(plot)} Schüler</span>
            </span>
            <span aria-hidden="true">→</span>
          </span>
        `;
        button.setAttribute('aria-label', `${definition.name} auf Grundstück ${index + 1} · Details anzeigen`);
      }

      button.addEventListener('click', () => handlePlotClick(index));
      elements.campusGrid.appendChild(button);
    });
  }

  function renderProgress() {
    const progress = logic.getProgress(state);
    const items = [
      {
        id: 'departments',
        label: 'Fachbereiche',
        value: `${progress.built} / ${progress.totalDepartments}`,
        percent: (progress.built / progress.totalDepartments) * 100
      },
      {
        id: 'students',
        label: 'Schüler',
        value: `${progress.students} / ${progress.studentGoal}`,
        percent: (progress.students / progress.studentGoal) * 100
      },
      {
        id: 'reputation',
        label: 'Ruf',
        value: `${progress.reputation} / ${progress.reputationGoal}`,
        percent: (progress.reputation / progress.reputationGoal) * 100
      }
    ];

    elements.progressList.innerHTML = items
      .map(
        (item) => `
          <div class="progress-item ${item.id}">
            <div class="progress-label">
              <span>${item.label}</span>
              <strong>${item.value}</strong>
            </div>
            <div class="progress-track" role="progressbar" aria-label="${item.label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(Math.min(100, item.percent))}">
              <div class="progress-fill" style="width: ${Math.min(100, item.percent)}%"></div>
            </div>
          </div>
        `
      )
      .join('');
  }

  function renderLog() {
    elements.logList.innerHTML = state.log
      .map(
        (entry) => `
          <li class="log-entry ${escapeHtml(entry.type)}">
            <span class="log-day">T${entry.day}</span>
            <span>${escapeHtml(entry.text)}</span>
          </li>
        `
      )
      .join('');
  }

  function handlePlotClick(index) {
    const plot = state.plots[index];
    if (plot) {
      openPlotDialog(index);
      return;
    }
    const definition = logic.getDefinition(selectedDepartmentId);
    if (!definition) {
      showToast('Wähle zuerst einen Fachbereich im Bauplan.', 'error');
      return;
    }
    try {
      state = logic.buildDepartment(state, index, selectedDepartmentId);
      selectedDepartmentId = null;
      render();
      showToast(`${definition.icon} ${definition.name} wurde gebaut!`);
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  function openPlotDialog(index) {
    const plot = state.plots[index];
    if (!plot) {
      return;
    }
    const definition = logic.getDefinition(plot.departmentId);
    const upgradeCost = logic.getUpgradeCost(plot);
    const maxed = plot.level >= logic.MAX_LEVEL;

    elements.plotDialogContent.innerHTML = `
      <div class="modal-content">
        <div class="modal-hero">
          <div class="modal-icon" aria-hidden="true">${definition.icon}</div>
          <div>
            <p class="eyebrow">Grundstück ${index + 1} · Stufe ${plot.level}</p>
            <h2>${definition.name}</h2>
            <p>${plot.students} von ${logic.getCapacity(plot)} Plätzen belegt</p>
          </div>
        </div>
        <p class="modal-description">${definition.description}</p>
        <div class="detail-grid">
          <div class="detail-item"><span>Einnahmen</span><strong>${formatCurrency(logic.getIncome(plot))} / Tag</strong></div>
          <div class="detail-item"><span>Betriebskosten</span><strong>${formatCurrency(logic.getUpkeep(plot))} / Tag</strong></div>
          <div class="detail-item"><span>Kapazität</span><strong>${logic.getCapacity(plot)} Schüler</strong></div>
          <div class="detail-item"><span>Nächste Stufe</span><strong>${maxed ? 'Maximal erreicht' : formatCurrency(upgradeCost)}</strong></div>
        </div>
        <div class="modal-actions">
          <button id="close-plot" class="button button-ghost" type="button">Schließen</button>
          <button id="demolish-plot" class="button button-danger" type="button">Abrissen</button>
          <button id="upgrade-plot" class="button button-primary" type="button" ${maxed ? 'disabled' : ''}>
            ${maxed ? 'Voll ausgebaut' : `Auf Stufe ${plot.level + 1} für ${formatCurrency(upgradeCost)}`}
          </button>
        </div>
      </div>
    `;

    document.getElementById('close-plot').addEventListener('click', () => elements.plotDialog.close());
    document.getElementById('upgrade-plot').addEventListener('click', () => {
      try {
        state = logic.upgradeDepartment(state, index);
        elements.plotDialog.close();
        render();
        showToast(`${definition.icon} ${definition.name} wurde erweitert!`);
      } catch (error) {
        showToast(error.message, 'error');
      }
    });
    document.getElementById('demolish-plot').addEventListener('click', () => {
      if (!window.confirm(`${definition.name} wirklich abrissen? Es gibt 30 % der gezahlten Baukosten zurück.`)) {
        return;
      }
      state = logic.demolishDepartment(state, index);
      elements.plotDialog.close();
      render();
      showToast(`${definition.name} wurde abgerissen.`);
    });

    elements.plotDialog.showModal();
  }

  function advanceDay() {
    try {
      state = logic.advanceDay(state);
      render();
      const event = state.log.find((entry) => entry.type === 'event' && entry.day === state.day);
      if (event) {
        showToast(`Tag ${state.day}: ${event.text}`);
      } else {
        showToast(`Tag ${state.day} ist um. Das Tagesjournal wurde aktualisiert.`);
      }
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  function resetGame() {
    if (!window.confirm('Möchtest du wirklich eine neue Schule von vorn beginnen?')) {
      return;
    }
    state = logic.createInitialState();
    selectedDepartmentId = null;
    endDialogDismissed = false;
    elements.onboarding.hidden = false;
    if (elements.plotDialog.open) {
      elements.plotDialog.close();
    }
    if (elements.endDialog.open) {
      elements.endDialog.close();
    }
    if (elements.locationDialog.open) {
      elements.locationDialog.close();
    }
    if (elements.eventDialog.open) {
      elements.eventDialog.close();
    }
    if (elements.runDialog.open) {
      elements.runDialog.close();
    }
    if (elements.rulesDialog.open) {
      elements.rulesDialog.close();
    }
    render();
    showRulesDialog();
    showToast('Eine neue Berufsschule wurde gegründet.');
  }

  function resolveLocation(choice) {
    try {
      state = logic.resolveLocationEvent(state, choice);
      elements.locationDialog.close();
      render();
      showToast(choice === 'secure' ? 'Der Standort wurde gesichert.' : 'Die Verhandlungen sind beendet. Der Ruf hat gelitten.');
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  function resolvePendingEventChoice(choice) {
    try {
      state = logic.resolvePendingEvent(state, choice);
      elements.eventDialog.close();
      render();
      showToast(choice === 'accept' ? 'Ereignis angenommen.' : 'Ereignis abgelehnt.');
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  function maybeShowEventDialog() {
    if (!state.pendingEvent || state.gameOver || state.won || elements.eventDialog.open) {
      return;
    }
    const event = logic.getEventDefinition(state.pendingEvent.id);
    if (!event) {
      return;
    }
    const choices = logic.getEventChoices(event);
    elements.eventDialogContent.innerHTML = `
      <div class="modal-content">
        <div class="modal-hero">
          <div class="modal-icon" aria-hidden="true">⚡</div>
          <div>
            <p class="eyebrow">Zufallsereignis · Tag ${state.pendingEvent.day}</p>
            <h2>Ereignis</h2>
            <p>${event.text}</p>
          </div>
        </div>
        <p class="modal-description">Entscheide, wie deine Schule reagieren soll.</p>
        <div class="detail-grid">
          <div class="detail-item"><span>${choices.accept.label}</span><strong>${formatEventEffects(choices.accept)}</strong></div>
          <div class="detail-item"><span>${choices.reject.label}</span><strong>${formatEventEffects(choices.reject)}</strong></div>
        </div>
        <div class="modal-actions">
          <button id="event-reject" class="button button-ghost" type="button">${choices.reject.label}</button>
          <button id="event-accept" class="button button-primary" type="button">${choices.accept.label}</button>
        </div>
      </div>
    `;
    document.getElementById('event-accept').addEventListener('click', () => resolvePendingEventChoice('accept'));
    document.getElementById('event-reject').addEventListener('click', () => resolvePendingEventChoice('reject'));
    elements.eventDialog.showModal();
  }

  function maybeShowLocationDialog() {
    if (!state.locationEvent || state.gameOver || state.won || elements.locationDialog.open || elements.eventDialog.open) {
      return;
    }
    const secureCost = logic.LOCATION_SECURE_COST;
    elements.locationDialogContent.innerHTML = `
      <div class="modal-content">
        <div class="modal-hero">
          <div class="modal-icon" aria-hidden="true">⚖️</div>
          <div>
            <p class="eyebrow">Mitten im Spiel · Tag ${state.locationEvent.day}</p>
            <h2>Standort in Frage gestellt</h2>
            <p>Die Gemeinde prüft den Standort deiner Berufsschule.</p>
          </div>
        </div>
        <p class="modal-description">Sichere den Standort mit einer Zahlung oder führe Verhandlungen ohne Zahlung. Die Sicherung kostet zusätzlich 3 Ruf, die Verhandlungen 10 Ruf.</p>
        <div class="detail-grid">
          <div class="detail-item"><span>Standort sichern</span><strong>${formatCurrency(secureCost)}</strong></div>
          <div class="detail-item"><span>Verhandlungen</span><strong>−10 Ruf</strong></div>
        </div>
        <div class="modal-actions">
          <button id="location-negotiate" class="button button-ghost" type="button">Verhandlungen führen</button>
          <button id="location-secure" class="button button-primary" type="button" ${state.budget < secureCost ? 'disabled' : ''}>Für ${formatCurrency(secureCost)} sichern</button>
        </div>
      </div>
    `;
    document.getElementById('location-secure').addEventListener('click', () => resolveLocation('secure'));
    document.getElementById('location-negotiate').addEventListener('click', () => resolveLocation('negotiate'));
    elements.locationDialog.showModal();
  }

  function maybeShowEndDialog() {
    if ((!state.won && !state.gameOver) || endDialogDismissed || elements.endDialog.open) {
      return;
    }

    if (state.won) {
      elements.endDialogContent.innerHTML = `
        <div class="end-content">
          <div class="end-icon" aria-hidden="true">🎓</div>
          <p class="eyebrow">Schulziel erreicht</p>
          <h2>Deine Berufsschule blüht!</h2>
          <p>Alle Fachbereiche sind aufgebaut, ${logic.getTotalStudents(state)} Schüler lernen hier und der Ruf ist ausgezeichnet.</p>
          <div class="modal-actions">
            <button id="end-continue" class="button button-ghost" type="button">Weiterspielen</button>
            <button id="end-reset" class="button button-primary" type="button">Neue Schule starten</button>
          </div>
        </div>
      `;
    } else {
      elements.endDialogContent.innerHTML = `
        <div class="end-content">
          <div class="end-icon" aria-hidden="true">🏚️</div>
          <p class="eyebrow">Schule geschlossen</p>
          <h2>Das Budget ist aufgebraucht.</h2>
          <p>Der Schuldenstand war zu hoch. Plane die nächsten Tage vorsichtiger und starte einen neuen Versuch.</p>
          <div class="modal-actions">
            <button id="end-reset" class="button button-primary" type="button">Neu starten</button>
          </div>
        </div>
      `;
    }

    const continueButton = document.getElementById('end-continue');
    if (continueButton) {
      continueButton.addEventListener('click', () => {
        endDialogDismissed = true;
        elements.endDialog.close();
      });
    }
    document.getElementById('end-reset').addEventListener('click', resetGame);
    elements.endDialog.showModal();
  }

  function rulesSeen() {
    try {
      return window.localStorage.getItem(RULES_STORAGE_KEY) === 'true';
    } catch (error) {
      return false;
    }
  }

  function markRulesSeen() {
    try {
      window.localStorage.setItem(RULES_STORAGE_KEY, 'true');
    } catch (error) {
      return;
    }
  }

  function showRulesDialog() {
    if (elements.rulesDialog.open) {
      return;
    }
    elements.rulesDialogContent.innerHTML = `
      <div class="modal-content">
        <div class="modal-hero">
          <div class="modal-icon" aria-hidden="true">📋</div>
          <div>
            <p class="eyebrow">Zu Beginn</p>
            <h2>Spielregeln</h2>
            <p>So baust du deine Berufsschule auf.</p>
          </div>
        </div>
        <ol class="rules-list">
          <li>Du startest mit ${formatCurrency(logic.START_BUDGET)}. Alle ${logic.DEPARTMENTS.length} Fachbereiche kosten zusammen ${formatCurrency(logic.TOTAL_SCHOOL_COST)}.</li>
          <li>Der Campus hat ${logic.PLOT_COUNT} Grundstücke. Wähle einen Fachbereich und dann ein freies Grundstück.</li>
          <li>Baukosten steigen pro gewartetem Tag um ${Math.round(logic.DAILY_COST_INCREASE * 100)} %.</li>
          <li>Einmal pro Tag kannst du „Geld &amp; gute Argumente“ spielen und Budget sammeln.</li>
          <li>Zufallsereignisse kommen alle ${logic.RANDOM_EVENT_INTERVAL} Tage. Die Blechhalle kann schon an Tag ${logic.BLECHHALLE_EVENT_DAY} eine Entscheidung auslösen.</li>
          <li>Ab Tag ${logic.LOCATION_EVENT_DAY} kann der Standort in Frage gestellt werden. Dann ist eine Entscheidung nötig.</li>
          <li>Ziel: ${logic.DEPARTMENTS.length} Fachbereiche, ${logic.WIN_STUDENTS} Schüler und ${logic.WIN_REPUTATION} Ruf.</li>
        </ol>
        <div class="modal-actions">
          <button id="rules-close" class="button button-primary" type="button">Los geht's</button>
        </div>
      </div>
    `;
    document.getElementById('rules-close').addEventListener('click', () => elements.rulesDialog.close());
    elements.rulesDialog.showModal();
  }

  function maybeShowRulesDialog() {
    if (
      rulesSeen() ||
      elements.rulesDialog.open ||
      elements.eventDialog.open ||
      elements.locationDialog.open ||
      state.locationEvent ||
      state.gameOver ||
      state.won
    ) {
      return;
    }
    showRulesDialog();
  }

  function render() {
    renderStats();
    renderDepartments();
    renderCampus();
    renderProgress();
    renderLog();
    saveState();
    maybeShowEventDialog();
    maybeShowLocationDialog();
    maybeShowEndDialog();
    maybeShowRulesDialog();
  }

  elements.advance.addEventListener('click', advanceDay);
  elements.reset.addEventListener('click', resetGame);
  elements.rulesButton.addEventListener('click', showRulesDialog);
  elements.rulesDialog.addEventListener('close', markRulesSeen);
  elements.dismissOnboarding.addEventListener('click', () => {
    elements.onboarding.hidden = true;
  });
  elements.plotDialog.addEventListener('click', (event) => {
    if (event.target === elements.plotDialog) {
      elements.plotDialog.close();
    }
  });
  elements.endDialog.addEventListener('close', () => {
    if (state.won || state.gameOver) {
      endDialogDismissed = true;
    }
  });
  elements.locationDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
  });
  elements.locationDialog.addEventListener('close', () => {
    if (state.locationEvent && !state.gameOver && !state.won) {
      maybeShowLocationDialog();
    }
  });
  elements.eventDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
  });
  elements.eventDialog.addEventListener('close', () => {
    if (state.pendingEvent && !state.gameOver && !state.won) {
      maybeShowEventDialog();
    }
  });

  window.BerufsschulGame = {
    canRun() {
      return logic.canStartRun(state);
    },
    completeRun(coins, materials) {
      try {
        const previousBudget = state.budget;
        state = logic.completeRun(state, { coins, materials });
        render();
        showToast(`Geld & gute Argumente: +${formatCurrency(state.budget - previousBudget)} für die Schule!`);
        return true;
      } catch (error) {
        showToast(error.message, 'error');
        return false;
      }
    }
  };

  render();
})();
