// Loads the game logic out of the single-file app, so the tests exercise
// exactly what ships in operation-the-game.html.
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const APP_PATH = path.join(__dirname, '..', '..', 'operation-the-game.html');
const UI_MARKER = '/* =========================================================\n   UI WIRING';

function loadLogic() {
  const html = fs.readFileSync(APP_PATH, 'utf8');
  const script = html.slice(html.indexOf('<script>') + '<script>'.length, html.indexOf('</script>'));
  const cut = script.indexOf(UI_MARKER);
  if (cut === -1) throw new Error('UI WIRING marker not found in operation-the-game.html');
  const exported = [
    'VERSION', 'CONFIG', 'LEVELS', 'WORLD',
    'polygonArea', 'polygonCentroid', 'pointInPolygon', 'resampleClosed', 'rotate',
    'shapeHeart', 'shapeGear', 'shapeBolt', 'shapeBattery', 'shapeWrench',
    'buildField', 'sampleField', 'outlineFromShape', 'SD', 'boardList', 'traySlots', 'buildBoard', 'cavityProfile', 'minGap',
    'tremorNoise', 'createGame', 'trayPartAt', 'grabPart', 'returnToTray', 'cavityUnder', 'stepGame',
  ];
  return new Function(script.slice(0, cut) + '\nreturn { ' + exported.join(', ') + ' };')();
}

module.exports = { loadLogic, APP_PATH };
