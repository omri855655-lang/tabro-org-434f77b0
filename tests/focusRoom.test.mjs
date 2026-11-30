import assert from 'node:assert/strict';
import test from 'node:test';
import { FOCUS_SEATS, occupiedFocusSeat, clampRoomPosition, nearestAvailableFocusSeat } from '../src/lib/focusRoom.ts';
import { focusRoomCopy } from '../src/lib/focusRoomCopy.ts';
import { planningToolsCopy } from '../src/lib/planningToolsCopy.ts';
import * as roomHelpers from '../src/lib/focusRoom.ts';
import { zoneflowExperienceCopy } from '../src/lib/zoneflowExperienceCopy.ts';
import { focusRoomViewCopy, seatViewCopy } from '../src/lib/focusRoomViewCopy.ts';
import * as journey from '../src/lib/focusRoomJourney.ts';
import * as flightTime from '../src/lib/focusFlightTime.ts';
import * as avatarDesign from '../src/lib/focusAvatar.ts';
import * as atmosphere from '../src/lib/focusAtmosphere.ts';
import * as deviceCopy from '../src/lib/focusDeviceCopy.ts';
import * as scenerySettings from '../src/lib/focusScenerySettings.ts';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
let roomStorage = { 'zoneflow-room-camera': 'map' };
function loadComponent(filename) {
const source = fs.readFileSync(new URL(`../src/components/zoneflow/${filename}.tsx`, import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: {
  module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX,
} }).outputText;
const exports = {};
vm.runInNewContext(compiled, { exports, require: name => {
  if (name.endsWith('.png')) return { default: 'room.png' };
  if (name.endsWith('.css')) return {};
  if (name === '@/lib/utils') return { cn: (...values) => values.filter(Boolean).join(' ') };
  if (name === '@/lib/focusRoomCopy') return { focusRoomCopy };
  if (name === '@/lib/focusRoom') return roomHelpers;
  if (name === '@/lib/zoneflowExperienceCopy') return { zoneflowExperienceCopy };
  if (name === '@/lib/focusRoomViewCopy') return { focusRoomViewCopy, seatViewCopy };
  if (name === '@/lib/focusRoomJourney') return journey;
  if (name === '@/lib/focusFlightTime') return flightTime;
  if (name === '@/lib/focusAvatar') return avatarDesign;
  if (name === '@/lib/focusAtmosphere') return atmosphere;
  if (name === '@/lib/focusDeviceCopy') return deviceCopy;
  if (name === '@/lib/focusScenerySettings') return scenerySettings;
  if (name === '@/lib/safeLocalStorage') return { safeLocalStorage: { getString: key => roomStorage[key] ?? null, setString(key, value) { roomStorage[key] = value; } } };
  if (name === './FocusRoomImmersive') return { default: () => null };
  if (name === './FocusRoomWorld') return loadComponent('FocusRoomWorld');
  if (name === './FocusAvatarFigure') return loadComponent('FocusAvatarFigure');
  if (name === './FocusRoomLife') return { FocusRoomLife:()=>null };
  if (name === '@/hooks/useLanguage') return { useLanguage: () => ({ lang: 'he', dir: 'rtl' }) };
  if (name === '@/components/ui/button') return { Button: ({ children, ...props }) => React.createElement('button', props, children) };
  return require(name);
} });
return exports;
}
const exports = loadComponent('FocusRoomInterior');

for (const scene of ['cafe', 'plane', 'library', 'office']) {
  test(`${scene}: seated activity and selected duration remain visible`, () => {
    for (const [activity, label] of [['computer', 'מחשב'], ['notebook', 'כתיבה'], ['book', 'קריאה']]) {
      const html = renderToStaticMarkup(React.createElement(exports.FocusRoomInterior, {
        scene, name: 'Test room', topic: 'Focus', timer: '24:10', active: true, activity,
        participants: [{ userId: 'fixture', displayName: 'Learner', x: 50, y: 62, isMe: true,
          status: 'focusing', seated: true, activity, durationMinutes: 50, avatarStyle: -1 }],
        onToggle() {}, onReset() {}, onLeave() {}, onMove() {}, onSit() {}, onActivityChange() {}, onSelectSeat() {},
      }));
      assert.ok(html.includes(`${label} · 50 דקות`));
      assert.ok(html.includes('24:10'));
      if(scene==='plane'){
        assert.ok(html.includes('אור יום'));
        assert.ok(html.includes('לילה'));
        assert.ok(html.includes('לפי השעה במכשיר'));
      }
      assert.ok(html.includes('is-seated'));
      assert.equal((html.match(/data-furniture="desk"/g) || []).length, 6);
      assert.equal((html.match(/data-furniture="chair"/g) || []).length, 6);
      assert.ok(html.includes(`data-activity="${activity}"`));
      assert.equal((html.match(/aria-pressed="true"/g) || []).length, 1);
      assert.equal((html.match(/aria-label="שולחן /g) || []).length, 6);
    }
  });
}

test('room coordinates clamp malformed and out-of-bounds presence safely', () => {
  assert.deepEqual(clampRoomPosition({ x: NaN, y: Infinity }), { x: 50, y: 62 });
  assert.deepEqual(clampRoomPosition({ x: -100, y: 400 }), { x: 7, y: 77 });
});

test('automatic seating chooses a real available desk and never invents a seventh seat', () => {
  assert.deepEqual(nearestAvailableFocusSeat({ x: 50, y: 74 }, []), FOCUS_SEATS[4]);
  const people = FOCUS_SEATS.map(seat => ({ ...seat, seated: true }));
  assert.equal(nearestAvailableFocusSeat({ x: 50, y: 74 }, people), undefined);
  assert.deepEqual(nearestAvailableFocusSeat({ x: 50, y: 74 }, people.slice(0, 5)), FOCUS_SEATS[5]);
});

test('quick seating is offered only while standing and a free seat is known', () => {
  const render = (seated, peers) => renderToStaticMarkup(React.createElement(exports.FocusRoomInterior, {
    name: 'Test', scene: 'library', topic: '', timer: '25:00', active: false, activity: 'book',
    participants: [{ ...FOCUS_SEATS[0], userId: 'self', displayName: 'Self', isMe: true, seated, status: 'setting-up' },
      ...peers.map((seat, i) => ({ ...seat, userId: 'test-' + i, displayName: 'Test', seated: true, status: 'focusing' }))],
  }));
  assert.ok(render(false, []).includes(seatViewCopy.he.quick));
  assert.ok(!render(true, []).includes(seatViewCopy.he.quick));
  const full = render(false, FOCUS_SEATS);
  assert.ok(full.includes(seatViewCopy.he.full) && !full.includes(seatViewCopy.he.quick));
});

test('avatars escape participant names and the room has no photographic background dependency', () => {
  const world = loadComponent('FocusRoomWorld');
  const html = renderToStaticMarkup(React.createElement(world.FocusRoomWorld, {
    scene: 'library', walking: false, deskLabel: 'Desk', selectedSeat: 0,
    participants: [{ userId: 'test', displayName: '<img src=x onerror=alert(1)>', x: 24, y: 46, seated: true, activity: 'book', status: 'focusing' }],
  }));
  assert.ok(html.includes('&lt;img'));
  assert.ok(!html.includes('<img'));
  assert.ok(!html.includes('<image'));
});

test('six desks are reachable and seated peers reserve nearby desks', () => {
  assert.equal(FOCUS_SEATS.length, 6);
  for (const seat of FOCUS_SEATS) assert.deepEqual(clampRoomPosition(seat), seat);
  const seat = FOCUS_SEATS[0];
  assert.equal(occupiedFocusSeat(seat, [{ ...seat, seated: true }]), true);
  assert.equal(occupiedFocusSeat(seat, [{ ...seat, seated: false }]), false);
  assert.equal(occupiedFocusSeat(seat, [{ ...seat, seated: true, isMe: true }]), false);
  assert.equal(occupiedFocusSeat(FOCUS_SEATS[5], [{ ...seat, seated: true }]), false);
});

test('focus room and planning tools include every label in all six languages', () => {
  for (const dictionary of [focusRoomCopy, planningToolsCopy, zoneflowExperienceCopy, focusRoomViewCopy]) {
    assert.deepEqual(Object.keys(dictionary).sort(), ['ar', 'en', 'es', 'he', 'ru', 'zh']);
    for (const labels of Object.values(dictionary)) {
      assert.deepEqual(Object.keys(labels).sort(), Object.keys(dictionary.en).sort());
      for (const label of Object.values(labels)) assert.ok(label.trim());
    }
  }
});

test('walking routes reach all desks without crossing furniture', () => {
  for (const from of FOCUS_SEATS) for (const to of FOCUS_SEATS) {
    const path = roomHelpers.planFocusWalk(from, to);
    assert.deepEqual(path.at(-1), to);
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      for (let step = 0; step <= 100; step++) {
        const p = { x: a.x + (b.x-a.x)*step/100, y: a.y+(b.y-a.y)*step/100 };
        assert.deepEqual(roomHelpers.safeFloorPosition(p), p);
      }
    }
  }
});

test('immersive facing rows route around both sides of the shared tables', () => {
  for (const from of FOCUS_SEATS) for (const to of FOCUS_SEATS) {
    const path = roomHelpers.planFocusWalk(from, to, true);
    assert.deepEqual(path.at(-1), to);
    for (let i = 1; i < path.length; i++) {
      const a=path[i-1], b=path[i];
      for (let step=0; step<=100; step++) {
        const p={x:a.x+(b.x-a.x)*step/100,y:a.y+(b.y-a.y)*step/100};
        assert.deepEqual(roomHelpers.safeFloorPosition(p,true),p);
      }
    }
  }
});

test('forward-facing aircraft seats remain reachable without crossing tray tables', () => {
  for (const from of FOCUS_SEATS) for (const to of FOCUS_SEATS) {
    const path = roomHelpers.planFocusWalk(from, to, 'forward');
    assert.deepEqual(path.at(-1), to);
    for(let i=1;i<path.length;i++)for(let step=0;step<=100;step++) {
      const a=path[i-1],b=path[i],p={x:a.x+(b.x-a.x)*step/100,y:a.y+(b.y-a.y)*step/100};
      assert.deepEqual(roomHelpers.safeFloorPosition(p,'forward'),p);
    }
  }
});

test('phone lighter-view hint shows in 3D natural view and stays hidden once dismissed or lighter view chosen', () => {
  const render = storage => {
    roomStorage = storage;
    try {
      return renderToStaticMarkup(React.createElement(exports.FocusRoomInterior, {
        scene: 'library', name: 'Test room', topic: 'Focus', timer: '24:10', active: true, activity: 'computer',
        participants: [{ userId: 'fixture', displayName: 'Learner', x: 50, y: 62, isMe: true, status: 'focusing', seated: true, activity: 'computer' }],
        onToggle() {}, onReset() {}, onMove() {}, onActivityChange() {}, onSelectSeat() {},
      }));
    } finally { roomStorage = { 'zoneflow-room-camera': 'map' }; }
  };
  const hint = 'data-testid="room-device-hint"';
  assert.ok(render({ 'zoneflow-room-camera': 'eye' }).includes(hint));
  assert.ok(!render({ 'zoneflow-room-camera': 'eye', 'zoneflow-room-device-hint': 'dismissed' }).includes(hint));
  assert.ok(!render({ 'zoneflow-room-camera': 'eye', 'zoneflow-room-graphics': 'illustrated' }).includes(hint));
  assert.ok(!render({ 'zoneflow-room-camera': 'map' }).includes(hint));
});
