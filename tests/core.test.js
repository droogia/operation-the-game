'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadLogic, APP_PATH } = require('./helpers/load-app');

const app = loadLogic();
const boards = app.boardList().map(b => app.buildBoard(b.factory()));
const board = boards[0];                      // Unit 7
const part = id => board.parts.find(p => p.id === id);
const DT = 1 / app.CONFIG.physicsHz;

test('version in the page title bar matches VERSION', () => {
  assert.match(fs.readFileSync(APP_PATH, 'utf8'), new RegExp('<i>' + app.VERSION.replace('.', '\\.') + '</i>'));
});

test('distance field matches a circle within a fraction of a unit', () => {
  const pts = [];
  for (let i = 0; i < 360; i++) pts.push([100 + 50 * Math.cos(i * Math.PI / 180), 100 + 50 * Math.sin(i * Math.PI / 180)]);
  const f = app.buildField(pts, { x0: 30, y0: 30, x1: 170, y1: 170 }, 0.5);
  let worst = 0;
  for (let i = 0; i < 2000; i++) {
    const x = 40 + Math.random() * 120, y = 40 + Math.random() * 120;
    const exact = 50 - Math.hypot(x - 100, y - 100);
    worst = Math.max(worst, Math.abs(app.sampleField(f, x, y) - exact));
  }
  assert.ok(worst < 0.4, 'worst error ' + worst);
  assert.ok(app.sampleField(f, 0, 0) < -60, 'outside the grid the distance keeps growing');
});

test('thirteen boards: Unit 7 with 5 parts, the others with 10, difficulty growing', () => {
  assert.equal(boards.length, 13);
  assert.equal(boards[0].parts.length, 5);
  for (const b of boards.slice(1)) assert.equal(b.parts.length, 10, b.id);
  for (let i = 1; i < boards.length; i++) {
    assert.ok(boards[i].stars >= boards[i - 1].stars, 'stars');
    assert.ok(boards[i].parts[0].clearance <= boards[i - 1].parts[0].clearance, 'clearance');
  }
  for (const b of boards) assert.equal(new Set(b.parts.map(p => p.id)).size, b.parts.length, b.id + ' ids');
});

test('outlines traced from distance functions are accurate', () => {
  const pts = app.outlineFromShape(app.SD.circle(0, 0, 40));
  assert.ok(Math.abs(Math.abs(app.polygonArea(pts)) - Math.PI * 1600) < 30);
  for (const [x, y] of pts) assert.ok(Math.abs(Math.hypot(x, y) - 40) < 0.2);
  const notch = app.outlineFromShape(app.SD.sub(app.SD.box(0, 0, 80, 60), app.SD.box(0, -20, 20, 40)));
  assert.ok(!app.pointInPolygon(0, -20, notch) && app.pointInPolygon(-30, -20, notch), 'concave notch kept');
});

test('every part outline is a proper polygon that fits in its board frame', () => {
  for (const b of boards) for (const p of b.parts) {
    const m = p.L + app.CONFIG.rimWidth;
    assert.ok(Math.abs(app.polygonArea(p.outline)) > 500, `${b.id}/${p.id} area`);
    assert.ok(p.bbox.x0 - m > 16 && p.bbox.y0 - m > 16 && p.bbox.x1 + m < 884 && p.bbox.y1 + m < 1184, `${b.id}/${p.id} inside the frame`);
    assert.ok(p.samples.length > 40, `${b.id}/${p.id} contact points`);
  }
});

test('no part shape falls apart into pieces (the outline keeps all of it)', () => {
  for (const b of app.boardList()) for (const def of b.factory().parts) {
    if (Array.isArray(def.shape)) continue;
    let inside = 0;
    for (let y = -150; y < 150; y++) for (let x = -150; x < 150; x++) if (def.shape(x + 0.5, y + 0.5) < 0) inside++;
    const area = Math.abs(app.polygonArea(app.outlineFromShape(def.shape)));
    assert.ok(area > 0.97 * inside, `${b.id}/${def.id}: outline ${area.toFixed(0)} vs shape ${inside}`);
  }
});

test('every part fits in its tray slot', () => {
  for (const b of boards) {
    const slots = app.traySlots(b.parts.length);
    const half = Math.min(slots[1][0] - slots[0][0], slots.length > 2 ? slots[2][1] - slots[0][1] : 999) / 2;
    for (const p of b.parts) {
      const r = Math.max(...p.samples.map(([x, y]) => Math.hypot(x, y)));
      assert.ok(r < half - 4, `${b.id}/${p.id} radius ${r.toFixed(1)} vs ${half}`);
    }
  }
});

test('cavities do not overlap each other', () => {
  for (const bd of boards) for (const a of bd.parts) for (const b of bd.parts) {
    if (a === b) continue;
    for (const [qx, qy] of b.samples) {
      const x = qx + b.centroid[0], y = qy + b.centroid[1];
      assert.ok(app.sampleField(a.field, x, y) + a.L + b.L + 2 * app.CONFIG.rimWidth < 0, `${bd.id}: ${b.id} cavity touches the ${a.id} cavity`);
    }
  }
});

test('a part sitting in its own cavity has the level clearance at the bottom and the margin at the rim', () => {
  for (const level of app.LEVELS) for (const b of boards) for (const p of b.parts) {
    const { clearance } = app.cavityProfile(p, level);
    const bottom = app.minGap(p, p, p.centroid, 0, 1, level).gap;
    const rim = app.minGap(p, p, p.centroid, 0, 0, level).gap;
    assert.ok(Math.abs(bottom - clearance) < 0.25, `${b.id}/${p.id} ${level.name}: bottom gap ${bottom} vs ${clearance}`);
    assert.ok(Math.abs(rim - p.L) < 0.25, `${p.id}: rim gap ${rim}`);
  }
});

test('misplaced parts touch the walls', () => {
  const lvl = app.LEVELS[1];
  for (const p of board.parts) {
    const off = [p.centroid[0] + 8, p.centroid[1]];
    assert.ok(app.minGap(p, p, off, 0, 1, lvl).gap < 0, p.id + ' shifted');
  }
  for (const id of ['heart', 'bolt', 'battery', 'wrench']) {
    const p = part(id);
    assert.ok(app.minGap(p, p, p.centroid, 0.3, 1, lvl).gap < 0, id + ' rotated');
  }
  assert.ok(app.minGap(part('gear'), part('battery'), part('gear').centroid, 0, 0.5, lvl).gap < 0, 'battery in the gear hole');
});

test('tremor noise is smooth and bounded', () => {
  let maxAbs = 0, maxStep = 0, prev = app.tremorNoise(0), sum2 = 0, n = 0;
  for (let t = DT; t < 60; t += DT) {
    const v = app.tremorNoise(t);
    maxAbs = Math.max(maxAbs, Math.abs(v[0]), Math.abs(v[1]));
    maxStep = Math.max(maxStep, Math.abs(v[0] - prev[0]));
    sum2 += v[0] * v[0]; n++; prev = v;
  }
  assert.ok(maxAbs < 2, 'bounded ' + maxAbs);
  assert.ok(maxStep < 0.2, 'smooth ' + maxStep);
  const rms = Math.sqrt(sum2 / n);
  assert.ok(rms > 0.45 && rms < 0.75, 'rms ' + rms);
});

function heldGame(id, levelIndex = 1, bd = board) {
  const g = app.createGame(bd, levelIndex, () => 0.5);   // tray angles 0
  const item = g.tray.find(t => t.part.id === id);
  app.grabPart(g, item, item.pos.slice());
  return g;
}

function run(g, input, seconds) {
  for (let t = 0; t < seconds; t += DT) { app.stepGame(g, input, DT); if (!g.held) break; }
}

test('with a perfectly steady hand every part of every board goes all the way in and is seated', () => {
  for (const bd of boards) for (const p of bd.parts) {
    const g = heldGame(p.id, 3, bd);
    g.tremorScale = 0;
    const input = { cursor: p.centroid.slice(), lower: false, raise: false, rotate: 0, breath: false };
    run(g, input, 2);                     // let the spring settle over the cavity
    input.lower = true;
    run(g, input, 10);
    assert.ok(g.held === null, `${bd.id}/${p.id} should be seated`);   // (never diff g.held: it holds big arrays)
    assert.ok(g.placed.has(p.id));
    assert.equal(g.touches, 0, p.id + ' touches');
  }
});

test('the game ends when all parts are in place', () => {
  const g = app.createGame(board, 0, () => 0.5);
  g.tremorScale = 0;
  for (const p of board.parts) {
    const item = g.tray.find(t => t.part === p);
    app.grabPart(g, item, item.pos.slice());
    const input = { cursor: p.centroid.slice(), lower: false, raise: false, rotate: 0, breath: false };
    run(g, input, 2); input.lower = true; run(g, input, 10);
  }
  assert.ok(g.finished);
  assert.ok(g.events.some(e => e.type === 'finish'));
});

test('lowering a rotated part makes it touch, pop out and count a touch', () => {
  const g = heldGame('bolt');
  g.tremorScale = 0;
  g.held.targetAng = g.held.ang = 0.25;
  const p = part('bolt');
  const input = { cursor: p.centroid.slice(), lower: false, raise: false, rotate: 0, breath: false };
  run(g, input, 2); input.lower = true;
  for (let t = 0; t < 5 && g.touches === 0; t += DT) app.stepGame(g, input, DT);
  assert.equal(g.touches, 1);
  assert.ok(g.held.s > 0, 'popped out above the board');
  assert.ok(g.events.some(e => e.type === 'touch'));
});

test('a part lowered away from any cavity rests on the board', () => {
  const g = heldGame('heart');
  const input = { cursor: [800, 250], lower: true, raise: false, rotate: 0, breath: false };
  run(g, input, 3);
  assert.equal(g.held.s, 0);
  assert.ok(g.held.inCav === null);
  assert.equal(g.touches, 0);
});

test('holding the breath steadies the hand until stamina runs out', () => {
  const g = heldGame('gear', 3);
  const input = { cursor: [150, 500], lower: false, raise: false, rotate: 0, breath: false };
  run(g, input, 0.5);
  const normal = g.tremorAmp;
  input.breath = true; run(g, input, 0.5);
  assert.ok(g.tremorAmp < normal * 0.5, 'steadier while holding the breath');
  run(g, input, app.CONFIG.breathSeconds);
  assert.ok(g.gasp > 0, 'gasping after running out of breath');
  assert.ok(g.tremorAmp > normal, 'shakier while gasping');
});

test('harder levels have less clearance, more tremor and a softer tool', () => {
  for (let i = 1; i < app.LEVELS.length; i++) {
    const a = app.LEVELS[i - 1], b = app.LEVELS[i];
    assert.ok(b.clearanceMul < a.clearanceMul && b.tremor > a.tremor && b.springHz < a.springHz);
  }
});
