/**
 * UI & Screen Manager for Chronicle Aperture.
 * Synchronizes DOM screens, HUD meters, reversal indicators, tutorial banners,
 * and end-of-run statistics.
 */

export class UIManager {
  constructor() {
    this.screens = {
      menu: document.getElementById('screen-menu'),
      instructions: document.getElementById('screen-instructions'),
      credits: document.getElementById('screen-credits'),
      pause: document.getElementById('screen-pause'),
      levelComplete: document.getElementById('screen-level-complete'),
      gameover: document.getElementById('screen-gameover'),
      victory: document.getElementById('screen-victory'),
    };

    this.hud = document.getElementById('hud');
    this.controlDeck = document.getElementById('control-deck');
    this.tutorialBanner = document.getElementById('tutorial-banner');
    this.tutorialText = document.getElementById('tutorial-text');
    this.reversalToast = document.getElementById('reversal-toast');
    this.reversalToastText = document.getElementById('reversal-toast-text');

    this.els = {
      level: document.getElementById('hud-level'),
      score: document.getElementById('hud-score'),
      combo: document.getElementById('hud-combo'),
      captures: document.getElementById('hud-captures'),
      lightFill: document.getElementById('hud-light-fill'),
      lightText: document.getElementById('hud-light-text'),
      inkFill: document.getElementById('hud-ink-fill'),
      inkText: document.getElementById('hud-ink-text'),
      activations: document.getElementById('hud-activations'),
      pips: [
        document.getElementById('pip-1'),
        document.getElementById('pip-2'),
        document.getElementById('pip-3'),
      ],
      conveyor: document.getElementById('hud-conveyor'),
      integrity: document.getElementById('hud-integrity'),
      gameoverReason: document.getElementById('gameover-reason'),
      levelCompleteStats: document.getElementById('level-complete-stats'),
      gameoverStats: document.getElementById('gameover-stats'),
      victoryStats: document.getElementById('victory-stats'),
      soundButtons: [
        document.getElementById('btn-menu-sound'),
        document.getElementById('btn-pause-sound'),
        document.getElementById('btn-hud-sound'),
      ],
    };

    this._toastTimer = null;
  }

  showScreen(name) {
    for (const [key, el] of Object.entries(this.screens)) {
      if (!el) continue;
      el.classList.toggle('hidden', key !== name);
    }

    const showGameplayChrome =
      name === 'playing' ||
      name === 'pause' ||
      name === 'levelComplete' ||
      name === 'gameover' ||
      name === 'victory';

    this.hud?.classList.toggle('hidden', !showGameplayChrome);
    this.controlDeck?.classList.toggle('hidden', name !== 'playing');

    if (name !== 'playing') {
      this.tutorialBanner?.classList.add('hidden');
    }
  }

  updateSoundButtons(enabled) {
    for (const btn of this.els.soundButtons) {
      if (!btn) continue;
      if (btn.id === 'btn-hud-sound') {
        btn.innerHTML = `<span class="sound-icon">♪ ${enabled ? 'On' : 'Off'}</span>`;
      } else {
        btn.textContent = `Sound: ${enabled ? 'On' : 'Off'}`;
      }
    }
  }

  updateHUD(snapshot) {
    if (!this.els.level) return;

    this.els.level.textContent = `${snapshot.levelRoman} · ${snapshot.levelName}`;
    this.els.score.textContent = snapshot.score.toLocaleString();

    if (snapshot.combo > 1) {
      this.els.combo.textContent = `x${snapshot.combo}`;
      this.els.combo.classList.remove('hidden');
    } else {
      this.els.combo.classList.add('hidden');
    }

    this.els.captures.textContent = `${snapshot.levelCaptures} / ${snapshot.targetCaptures}`;

    const light = Math.max(0, Math.min(100, Math.round(snapshot.light)));
    this.els.lightFill.style.width = `${light}%`;
    this.els.lightFill.classList.toggle('critical', light <= 25);
    this.els.lightText.textContent = `${light}%`;

    const ink = Math.max(0, Math.min(100, Math.round(snapshot.inkDanger)));
    this.els.inkFill.style.width = `${ink}%`;
    this.els.inkFill.classList.toggle('danger', ink >= 75);
    this.els.inkText.textContent = `${ink}%`;

    this.els.activations.textContent = String(snapshot.successfulActivations);

    const mod = snapshot.successfulActivations % 3;
    const filledCount =
      snapshot.successfulActivations > 0 && mod === 0 ? 3 : mod;
    this.els.pips.forEach((pip, idx) => {
      if (!pip) return;
      pip.classList.toggle('filled', idx < filledCount);
    });

    const isReversed = snapshot.conveyorDir < 0;
    this.els.conveyor.textContent = isReversed ? '← Reversed' : '→ Forward';
    this.els.conveyor.classList.toggle('reversed', isReversed);

    // Seal integrity pips
    const sealPips = this.els.integrity?.querySelectorAll('.seal-pip') || [];
    sealPips.forEach((pip, idx) => {
      pip.classList.toggle('active', idx < snapshot.remainingStrikes);
    });

    // Tutorial banner
    if (snapshot.tutorialText && snapshot.phase === 'playing') {
      this.tutorialText.textContent = snapshot.tutorialText;
      this.tutorialBanner.classList.remove('hidden');
    } else {
      this.tutorialBanner.classList.add('hidden');
    }
  }

  showReversalToast(direction) {
    if (!this.reversalToast) return;
    this.reversalToastText.textContent =
      direction < 0
        ? '3rd Seal! Conveyors Reversed ←'
        : '3rd Seal! Conveyors Forward →';
    this.reversalToast.classList.remove('hidden');

    if (this._toastTimer) {
      window.clearTimeout(this._toastTimer);
    }
    this._toastTimer = window.setTimeout(() => {
      this.reversalToast.classList.add('hidden');
    }, 2200);
  }

  renderStats(container, stats) {
    if (!container) return;
    const accuracy =
      stats.totalAttempts > 0
        ? Math.round((stats.totalCaptures / stats.totalAttempts) * 100)
        : 100;

    const items = [
      ['Score', stats.score.toLocaleString()],
      ['Silhouettes Captured', String(stats.totalCaptures)],
      ['Conveyor Reversals', String(stats.reversals)],
      ['Max Combo', `x${stats.maxCombo}`],
      ['Seal Accuracy', `${accuracy}%`],
      ['Time Elapsed', `${stats.elapsedSeconds.toFixed(1)}s`],
    ];

    container.innerHTML = items
      .map(
        ([label, val]) => `
        <div class="stat-item">
          <span class="stat-label">${label}</span>
          <span class="stat-val">${val}</span>
        </div>`
      )
      .join('');
  }

  showLevelComplete(stats) {
    this.renderStats(this.els.levelCompleteStats, stats);
    this.showScreen('levelComplete');
  }

  showGameOver(reason, stats) {
    if (this.els.gameoverReason) {
      this.els.gameoverReason.textContent = reason;
    }
    this.renderStats(this.els.gameoverStats, stats);
    this.showScreen('gameover');
  }

  showVictory(stats) {
    this.renderStats(this.els.victoryStats, stats);
    if (this.els.victoryStats) {
      const rank =
        stats.score >= 4200
          ? 'Grand Illuminator'
          : stats.score >= 3000
          ? 'Master Archivist'
          : 'Keeper of the Codex';
      const rankCard = document.createElement('div');
      rankCard.className = 'stat-item';
      rankCard.innerHTML = `<span class="stat-label">Title Earned</span><span class="stat-val">${rank}</span>`;
      this.els.victoryStats.appendChild(rankCard);
    }
    this.showScreen('victory');
  }
}
