import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Aperture, normalizeAngle, angleDifference } from '../js/aperture.js';
import { Game } from '../js/game.js';

function createHeadlessGame() {
  return new Game({
    renderer: null,
    audio: null,
    ui: null,
    input: null,
  });
}

function placeSilhouetteInFocalZone(game, targetAngle = 0) {
  const s = game.spawnSilhouette();
  s.x = game.aperture.x;
  s.y = game.aperture.y;
  s.targetAngle = normalizeAngle(targetAngle);
  s.inFocalZone = true;
  return s;
}

test('Aperture rotation normalizes angles and detects alignment within tolerance', () => {
  const aperture = new Aperture(550, 340);
  aperture.setAngle(0);
  assert.equal(aperture.isAlignedWith(0.1, 0.25).aligned, true);
  assert.equal(aperture.isAlignedWith(Math.PI, 0.25).aligned, false);

  aperture.rotate(-1, 0.5);
  assert.ok(aperture.angle > Math.PI); // wrapped into [0, 2PI)
  assert.ok(Math.abs(angleDifference(0, Math.PI * 2)) < 1e-9);
});

test('Successful capture awards score, increments combo, and restores light', () => {
  const game = createHeadlessGame();
  game.startNewGame();
  game.light = 60;

  const s = placeSilhouetteInFocalZone(game, 1.2);
  game.aperture.setAngle(1.2);

  const res = game.activateAperture();
  assert.equal(res.captured, true);
  assert.equal(res.isPerfect, true);
  assert.equal(game.levelCaptures, 1);
  assert.equal(game.combo, 1);
  assert.ok(game.score > 0);
  assert.ok(game.light > 60);
  assert.equal(s.captured, true);
});

test('Every 3rd successful activation reverses conveyor direction', () => {
  const game = createHeadlessGame();
  game.startNewGame();
  assert.equal(game.conveyor.direction, 1);

  for (let i = 1; i <= 2; i++) {
    placeSilhouetteInFocalZone(game, 0.5);
    game.aperture.setAngle(0.5);
    const res = game.activateAperture();
    assert.equal(res.captured, true);
    assert.equal(res.reversed, false);
    assert.equal(game.conveyor.direction, 1);
  }

  // 3rd successful activation must reverse conveyors
  placeSilhouetteInFocalZone(game, 0.5);
  game.aperture.setAngle(0.5);
  const res3 = game.activateAperture();
  assert.equal(res3.captured, true);
  assert.equal(res3.reversed, true);
  assert.equal(game.conveyor.direction, -1);
  assert.equal(game.reversals, 1);

  // 6th successful activation (completing Level 1) reverses conveyors back to +1
  for (let i = 4; i <= 5; i++) {
    placeSilhouetteInFocalZone(game, 0.5);
    game.aperture.setAngle(0.5);
    game.activateAperture();
    assert.equal(game.conveyor.direction, -1);
  }

  placeSilhouetteInFocalZone(game, 0.5);
  game.aperture.setAngle(0.5);
  const res6 = game.activateAperture();
  assert.equal(res6.reversed, true);
  assert.equal(game.conveyor.direction, 1);
  assert.equal(game.phase, 'levelComplete');
});

test('Misaligned activations reset combo and trigger Game Over after 3 strikes', () => {
  const game = createHeadlessGame();
  game.startNewGame();

  for (let strike = 1; strike <= 3; strike++) {
    placeSilhouetteInFocalZone(game, 0);
    game.aperture.setAngle(Math.PI); // opposite angle -> misaligned
    const res = game.activateAperture();
    assert.equal(res.captured, false);
    assert.equal(res.reason, 'misaligned');
    assert.equal(game.combo, 0);
  }

  assert.equal(game.phase, 'gameover');
});

test('Fading light reaching 0 triggers Game Over', () => {
  const game = createHeadlessGame();
  game.startNewGame();
  game.light = 0.05;
  game.step(0.05);
  assert.equal(game.phase, 'gameover');
});

test('Marginalia ink danger reaching 100 triggers Game Over', () => {
  const game = createHeadlessGame();
  game.startNewGame();
  game.ink.addDanger(99.5);
  game.ink.spawnBlot(1100, 680, { x: 550, y: 340 }, 200, 0);
  // Step enough frames so passive/slit ink pushes danger >= 100
  for (let i = 0; i < 40 && game.phase === 'playing'; i++) {
    game.step(0.05);
  }
  assert.equal(game.phase, 'gameover');
});

test('Pause, resume, Level 2 progression, and final victory work end-to-end', () => {
  const game = createHeadlessGame();
  game.startNewGame();
  assert.equal(game.phase, 'playing');

  game.togglePause();
  assert.equal(game.phase, 'paused');

  game.togglePause();
  assert.equal(game.phase, 'playing');

  // Complete Level 1 (6 captures)
  for (let i = 0; i < 6; i++) {
    placeSilhouetteInFocalZone(game, 0.25);
    game.aperture.setAngle(0.25);
    game.activateAperture();
  }
  assert.equal(game.phase, 'levelComplete');

  // Start Level 2 (9 captures required, triggers reversal at activation #9, #12, #15)
  game.startLevel(2);
  assert.equal(game.phase, 'playing');
  assert.equal(game.currentLevel, 2);
  assert.equal(game.levelConfig.lanes.length, 2);

  for (let i = 0; i < 9; i++) {
    placeSilhouetteInFocalZone(game, 1.0);
    game.aperture.setAngle(1.0);
    game.activateAperture();
  }
  assert.equal(game.phase, 'victory');
  assert.equal(game.totalCaptures, 15);
  assert.equal(game.reversals, 5);

  // Quick restart resets run cleanly
  game.startNewGame();
  assert.equal(game.phase, 'playing');
  assert.equal(game.currentLevel, 1);
  assert.equal(game.score, 0);
  assert.equal(game.totalCaptures, 0);
});
