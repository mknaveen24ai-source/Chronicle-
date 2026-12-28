/**
 * Application Bootstrap for Chronicle Aperture.
 * Initializes Audio, Renderer, UI, PlayerInput, and Game, wires all screen buttons,
 * handles browser resize safely, and starts the animation loop.
 */

import { AudioEngine } from './audio.js';
import { Renderer } from './renderer.js';
import { UIManager } from './ui.js';
import { PlayerInput } from './player.js';
import { Game } from './game.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const audio = new AudioEngine();
  const renderer = new Renderer(canvas);
  const ui = new UIManager();

  let game = null;

  const input = new PlayerInput(
    canvas,
    {
      ccw: document.getElementById('btn-rotate-ccw'),
      cw: document.getElementById('btn-rotate-cw'),
      activate: document.getElementById('btn-activate-seal'),
    },
    {
      isPlaying: () => game?.phase === 'playing',
      getApertureCenter: () =>
        game ? { x: game.aperture.x, y: game.aperture.y } : null,
      onAimAngle: (ang) => {
        if (game?.phase === 'playing') {
          game.aperture.setAngle(ang);
          audio.playRotateTick();
        }
      },
      onActivate: () => game?.activateAperture(),
      onTogglePause: () => {
        if (game?.phase === 'playing' || game?.phase === 'paused') {
          game.togglePause();
        } else if (game?.phase === 'instructions' || game?.phase === 'credits') {
          game.returnToMenu();
        }
      },
      onQuickRestart: () => {
        if (
          game?.phase === 'gameover' ||
          game?.phase === 'victory' ||
          game?.phase === 'paused'
        ) {
          game.startNewGame();
        }
      },
      onConfirm: () => {
        if (game?.phase === 'menu' || game?.phase === 'instructions') {
          game.startNewGame();
        } else if (game?.phase === 'levelComplete') {
          game.startLevel(2);
        }
      },
    }
  );

  game = new Game({ renderer, audio, ui, input });

  const toggleSound = () => {
    audio.unlock();
    const enabled = audio.toggle();
    ui.updateSoundButtons(enabled);
    if (enabled && game.phase === 'playing') {
      audio.startMusic(game.currentLevel);
    }
  };

  // Menu & Navigation Wire-Up
  document.getElementById('btn-play')?.addEventListener('click', () => {
    game.startNewGame();
  });

  document.getElementById('btn-instructions')?.addEventListener('click', () => {
    game.showInstructions();
  });

  document.getElementById('btn-instructions-play')?.addEventListener('click', () => {
    game.startNewGame();
  });

  document.getElementById('btn-instructions-back')?.addEventListener('click', () => {
    game.returnToMenu();
  });

  document.getElementById('btn-credits')?.addEventListener('click', () => {
    game.showCredits();
  });

  document.getElementById('btn-credits-back')?.addEventListener('click', () => {
    game.returnToMenu();
  });

  // Pause & HUD Controls
  document.getElementById('btn-hud-pause')?.addEventListener('click', () => {
    game.togglePause();
  });

  document.getElementById('btn-resume')?.addEventListener('click', () => {
    game.togglePause();
  });

  document.getElementById('btn-pause-restart')?.addEventListener('click', () => {
    game.startNewGame();
  });

  document.getElementById('btn-pause-menu')?.addEventListener('click', () => {
    game.returnToMenu();
  });

  // Level 1 Complete -> Level 2
  document.getElementById('btn-next-level')?.addEventListener('click', () => {
    game.startLevel(2);
  });

  document.getElementById('btn-complete-menu')?.addEventListener('click', () => {
    game.returnToMenu();
  });

  // Game Over & Victory Actions
  document.getElementById('btn-gameover-restart')?.addEventListener('click', () => {
    game.startNewGame();
  });

  document.getElementById('btn-gameover-menu')?.addEventListener('click', () => {
    game.returnToMenu();
  });

  document.getElementById('btn-victory-restart')?.addEventListener('click', () => {
    game.startNewGame();
  });

  document.getElementById('btn-victory-menu')?.addEventListener('click', () => {
    game.returnToMenu();
  });

  // Sound toggle buttons
  ['btn-menu-sound', 'btn-pause-sound', 'btn-hud-sound'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', toggleSound);
  });

  // Handle resize gracefully without mutating logical coordinate space
  window.addEventListener('resize', () => {
    renderer.render(game.getRenderState());
  });

  ui.updateSoundButtons(audio.isEnabled());
  ui.showScreen('menu');
  game.startLoop();

  // Expose lightweight debug hook for automated verification if needed
  window.__CHRONICLE_GAME__ = game;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
}
