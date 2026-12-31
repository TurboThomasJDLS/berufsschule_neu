(function () {
  'use strict';

  const runner = window.BerufsschulRunner;
  const logic = window.BerufsschulLogic;
  const game = window.BerufsschulGame;
  const dialog = document.getElementById('run-dialog');
  const openButton = document.getElementById('run-button');
  const canvas = document.getElementById('run-canvas');
  const context = canvas.getContext('2d');
  const timeElement = document.getElementById('run-time');
  const coinsElement = document.getElementById('run-coins');
  const materialsElement = document.getElementById('run-materials');
  const heartsElement = document.getElementById('run-hearts');
  const resultElement = document.getElementById('run-result');
  const startButton = document.getElementById('run-start');
  const jumpButton = document.getElementById('run-jump');
  const closeButton = document.getElementById('run-close');
  let run = null;
  let animationFrame = null;
  let lastTimestamp = 0;
  let finishing = false;

  function formatCurrency(value) {
    return `${value.toLocaleString('de-DE')} €`;
  }

  function updateHud() {
    if (!run) {
      return;
    }
    timeElement.textContent = `${Math.ceil(run.timeLeft)} s`;
    coinsElement.textContent = run.coins;
    materialsElement.textContent = run.materials;
    heartsElement.textContent = `${'♥'.repeat(run.hearts)}${'♡'.repeat(3 - run.hearts)}`;
  }

  function draw() {
    if (!run) {
      return;
    }
    const sky = context.createLinearGradient(0, 0, 0, run.height);
    sky.addColorStop(0, '#dff3ff');
    sky.addColorStop(1, '#f7fbff');
    context.fillStyle = sky;
    context.fillRect(0, 0, run.width, run.height);

    context.fillStyle = '#f6c85f';
    context.beginPath();
    context.arc(840, 60, 34, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = '#8bc49a';
    context.fillRect(0, run.groundY, run.width, run.height - run.groundY);
    context.fillStyle = '#6b4f3a';
    context.fillRect(0, run.groundY + 28, run.width, run.height - run.groundY - 28);

    run.obstacles.forEach((obstacle) => {
      context.fillStyle = '#9a4d3f';
      context.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
      context.fillStyle = '#c77b62';
      context.fillRect(obstacle.x + 6, obstacle.y + 7, obstacle.width - 12, 8);
    });

    run.collectibles.forEach((collectible) => {
      if (collectible.material) {
        context.fillStyle = '#2f855a';
        context.fillRect(collectible.x, collectible.y, collectible.width, collectible.height);
        context.fillStyle = '#ffffff';
        context.font = 'bold 14px sans-serif';
        context.textAlign = 'center';
        context.fillText('M', collectible.x + 12, collectible.y + 17);
      } else {
        context.fillStyle = '#e6b45a';
        context.beginPath();
        context.arc(collectible.x + 12, collectible.y + 12, 12, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#9a6a1d';
        context.lineWidth = 3;
        context.stroke();
      }
    });

    const player = run.player;
    context.fillStyle = '#1f5a49';
    context.fillRect(player.x, player.y, player.width, player.height);
    context.fillStyle = '#f2c14e';
    context.beginPath();
    context.arc(player.x + player.width / 2, player.y - 8, 12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#17332d';
    context.beginPath();
    context.arc(player.x + player.width / 2 + 5, player.y - 10, 2, 0, Math.PI * 2);
    context.fill();
  }

  function frame(timestamp) {
    if (!run || !run.running) {
      return;
    }
    const delta = lastTimestamp ? Math.min((timestamp - lastTimestamp) / 1000, 0.05) : 0;
    lastTimestamp = timestamp;
    runner.updateRun(run, delta);
    draw();
    updateHud();
    if (run.finished) {
      finishRun();
      return;
    }
    animationFrame = window.requestAnimationFrame(frame);
  }

  function startRun() {
    if (!game.canRun()) {
      resultElement.textContent = 'Für heute wurde bereits ein Lauf gewertet. Schließe den Tag ab für einen neuen Lauf.';
      return;
    }
    if (animationFrame) {
      window.cancelAnimationFrame(animationFrame);
    }
    run = runner.createRunState();
    finishing = false;
    lastTimestamp = 0;
    startButton.disabled = true;
    closeButton.disabled = true;
    jumpButton.disabled = false;
    resultElement.textContent = 'Lauf läuft! Springe über Hindernisse und sammle Münzen und gute Argumente.';
    draw();
    updateHud();
    animationFrame = window.requestAnimationFrame(frame);
  }

  function finishRun() {
    if (finishing) {
      return;
    }
    finishing = true;
    if (animationFrame) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
    const coins = run.coins;
    const materials = run.materials;
    const reward = coins * logic.RUN_COIN_VALUE + materials * logic.RUN_MATERIAL_VALUE;
    const completed = game.completeRun(coins, materials);
    resultElement.textContent = completed
      ? `Lauf beendet: ${coins} Münzen und ${materials} gute Argumente. Belohnung: ${formatCurrency(reward)}.`
      : 'Der Lauf konnte nicht gewertet werden.';
    startButton.disabled = true;
    closeButton.disabled = false;
    jumpButton.disabled = true;
    draw();
    updateHud();
  }

  function resetIdle() {
    if (animationFrame) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
    run = runner.createRunState();
    run.running = false;
    run.finished = false;
    finishing = false;
    lastTimestamp = 0;
    startButton.disabled = !game.canRun();
    jumpButton.disabled = true;
    closeButton.disabled = false;
    resultElement.textContent = game.canRun()
      ? 'Starte einen 20-Sekunden-Lauf. Pro Tag ist ein Lauf für dein Schulbudget möglich.'
      : 'Für heute wurde bereits ein Lauf gewertet. Schließe den Tag ab für einen neuen Lauf.';
    draw();
    updateHud();
  }

  function openDialog() {
    if (dialog.open) {
      return;
    }
    resetIdle();
    dialog.showModal();
  }

  function closeDialog() {
    if (run && run.running) {
      run.running = false;
    }
    if (animationFrame) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
    dialog.close();
  }

  openButton.addEventListener('click', openDialog);
  startButton.addEventListener('click', startRun);
  closeButton.addEventListener('click', closeDialog);
  jumpButton.addEventListener('click', () => {
    if (run && run.running) {
      runner.jump(run);
    }
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    if (run && run.running) {
      runner.jump(run);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (!dialog.open || !run || !run.running) {
      return;
    }
    if (event.code === 'Space' || event.code === 'ArrowUp') {
      event.preventDefault();
      runner.jump(run);
    }
  });
  dialog.addEventListener('cancel', (event) => {
    if (run && run.running) {
      event.preventDefault();
    }
  });
  dialog.addEventListener('close', () => {
    if (run && run.running) {
      run.running = false;
    }
    if (animationFrame) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
  });
})();
