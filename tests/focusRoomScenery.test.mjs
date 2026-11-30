import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import ts from 'typescript';
import * as THREE from 'three';
import * as atmosphere from '../src/lib/focusAtmosphere.ts';
import * as scenerySettings from '../src/lib/focusScenerySettings.ts';
import * as parkAvenue from '../src/components/zoneflow/focusParkAvenue.ts';
import * as airportAircraft from '../src/components/zoneflow/focusAirportAircraft.ts';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

const require = createRequire(import.meta.url), exports = {};
const source=fs.readFileSync(new URL('../src/components/zoneflow/focusRoomScenery.ts',import.meta.url),'utf8');
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:name=>name==='@/lib/focusAtmosphere'?atmosphere:name==='@/lib/focusScenerySettings'?scenerySettings:name==='./focusParkAvenue'?parkAvenue:name==='./focusAirportAircraft'?airportAircraft:require(name)});

test('city views have distinct heights and moving traffic, and terminal keeps aircraft instead of city traffic', () => {
  for (const preset of scenerySettings.SCENERY_PRESETS.slice(1)) {
    let scene, camera;
    const renderer={capabilities:{maxTextureSize:2048},getRenderTarget:()=>null,setRenderTarget(){},render:(s,c)=>{scene=s;camera=c;}};
    const geometry=new THREE.PlaneGeometry(3,4),material=new THREE.MeshBasicMaterial(),window=new THREE.Mesh(geometry,material);
    const scenery=exports.createRoomScenery(renderer,[window],'office','illustrated',preset);
    scenery.update(.1,'day','clear',true);
    assert.equal(camera.position.y,preset.endsWith('-high')?24:5);
    // High floors shift the frame instead of tilting, so towers stay vertical; the ground reaches past the panorama edges.
    assert.ok(Math.abs(camera.getWorldDirection(new THREE.Vector3()).y)<1e-6,'camera stays level');
    const ground=scene.children.find(object=>object.isMesh&&object.scale.x>=600);assert.ok(ground,'ground extends beyond the wide view');
    const car=scene.getObjectByName('street-car-0');assert.ok(car);
    assert.ok(scene.getObjectByName('street-walker-11'));
    const x=car.position.x;
    for(let i=0;i<20;i++)scenery.update(.1,'day','clear',true);
    assert.ok(car.position.x>x);
    const frozen=car.position.x;scenery.update(.1,'night','rain',false);assert.equal(car.position.x,frozen);
    scene.traverse(object=>{assert.ok(object.position.toArray().every(Number.isFinite));});
    scenery.dispose();geometry.dispose();material.dispose();
    const terminal=exports.createRoomScenery(renderer,[],'airport','illustrated',preset);
    terminal.update(.1,'day','clear',true);
    assert.equal(scene.getObjectByName('street-car-0'),undefined);
    const plane=scene.getObjectByName('departing-aircraft'),taxi=scene.getObjectByName('taxiing-aircraft');assert.ok(plane&&taxi);
    // The jet bridge meets the parked aircraft's forward door, and the gate sits inside the window panorama.
    const parked=scene.getObjectByName('parked-gate-aircraft'),bridge=new THREE.Box3().setFromObject(scene.children.find(object=>object.isMesh&&object.material.color?.getHex()===exports.GATE_BRIDGE_COLOR)),door=exports.gateDoor();
    assert.ok(parked);assert.ok(Math.abs(bridge.min.z-door.z)<.2,`bridge ends ${bridge.min.z} vs door ${door.z}`);
    assert.ok(bridge.min.x<=door.x&&bridge.max.x>=door.x&&bridge.min.y<door.y&&bridge.max.y>door.y);
    camera.updateMatrixWorld();const ndc=parked.position.clone().setY(door.y).project(camera);assert.ok(Math.abs(ndc.x)<.9&&Math.abs(ndc.y)<1,`gate at ndc ${ndc.x}`);
    const train=scene.getObjectByName('apron-baggage-train'), trainX=train.position.x;
    assert.equal(plane.position.z,-57); assert.equal(plane.position.y,0);
    const start=taxi.position.x;
    for(let i=0;i<250;i++)terminal.update(.1,'day','clear',true);
    assert.ok(taxi.position.x<start);assert.ok(plane.position.y>0);
    assert.ok(train.position.x>trainX);const stopped=train.position.x;
    terminal.update(.1,'night','clear',false);assert.equal(train.position.x,stopped);
    terminal.dispose();
  }
});

test('scenery preferences validate stored data and all six languages describe personal designed views', () => {
  assert.equal(scenerySettings.parseSceneryPreset('invalid'),'auto');
  for(const value of scenerySettings.SCENERY_PRESETS)assert.equal(scenerySettings.parseSceneryPreset(value),value);
  for(const copy of Object.values(scenerySettings.scenerySettingsCopy)){assert.equal(copy.length,8);assert.ok(copy.every(value=>value.length>0));}
  assert.equal(scenerySettings.isReadingRoom('heritage-library'),true);assert.equal(scenerySettings.isReadingRoom('plane'),false);
  assert.equal(scenerySettings.sceneryTravel(1,4)-scenerySettings.sceneryTravel(0,4),4);
});

test('moving between seats shifts the exterior viewpoint without restarting quiet scenery', () => {
  let camera, scene, renders = 0;
  const renderer = { capabilities: { maxTextureSize: 2048 }, getRenderTarget: () => null, setRenderTarget() {}, render(s,c) { scene=s; camera=c; renders++; } };
  const exterior = exports.createRoomScenery(renderer, [], 'airport', 'cinematic');
  const viewer = new THREE.Vector3(-5,2,4);
  exterior.update(.1,'day','clear',false,viewer);
  const first = camera.position.clone(), taxi = scene.getObjectByName('taxiing-aircraft').position.clone();
  viewer.x += 7;
  exterior.update(.1,'day','clear',false,viewer);
  assert.ok(camera.position.x > first.x);
  assert.ok(taxi.equals(scene.getObjectByName('taxiing-aircraft').position));
  exterior.update(.1,'day','clear',false,viewer);
  assert.equal(renders,2);
  exterior.dispose();
});

test('terminal lights respond to atmosphere without animating painted markings or paused aircraft', () => {
  let scene;
  const renderer = { capabilities: { maxTextureSize: 2048 }, getRenderTarget: () => null, setRenderTarget() {}, render(value) { scene = value; } };
  const terminal = exports.createRoomScenery(renderer, [], 'airport', 'illustrated');
  terminal.update(.1, 'day', 'clear', false);
  const material = color => scene.children.find(object => object.isMesh && object.material.color?.getHex() === color)?.material;
  const taxiLight = material(0x79aeeb), runwayLight = material(0xfaf1d8), marking = material(0xf4e7b3);
  assert.ok(taxiLight && runwayLight && marking);
  const aircraft = scene.getObjectByName('taxiing-aircraft'), position = aircraft.position.clone();
  const day = taxiLight.emissiveIntensity;
  terminal.update(.1, 'sunset', 'clear', false);
  const dusk = taxiLight.emissiveIntensity;
  terminal.update(.1, 'night', 'rain', false);
  assert.ok(taxiLight.emissiveIntensity > dusk && dusk > day);
  assert.equal(runwayLight.emissiveIntensity, taxiLight.emissiveIntensity);
  assert.equal(marking.emissive.getHex(), 0);
  assert.ok(aircraft.position.equals(position));
  terminal.dispose();
});

test('outdoor views share a bounded target, freeze motion, react to lighting, and restore windows',async t=>{
  t.mock.method(RGBELoader.prototype,'loadAsync',async()=>{throw new Error('Offline fixture');});
  for (const kind of ['library','heritage-library','city-cafe','airport','office','park-suite']) {
    let target=null,calls=0,lastScene;
    const renderer={capabilities:{maxTextureSize:2048},getRenderTarget:()=>target,setRenderTarget:value=>{target=value;},render:scene=>{calls++;lastScene=scene;}};
    const geometry=new THREE.PlaneGeometry(2,4),material=new THREE.MeshBasicMaterial();
    const windows=Array.from({length:3},()=>new THREE.Mesh(geometry,material));
    const scenery=exports.createRoomScenery(renderer,windows,kind,'natural');
    assert.equal(windows[0].material.map,windows[2].material.map);
    assert.ok(windows.every(window=>window.geometry!==geometry));
    const uv=windows[2].geometry.getAttribute('uv');for(let i=0;i<uv.count;i++)assert.ok(uv.getX(i)>=.66&&uv.getX(i)<=1);
    // A 2x4 window over a 3:1 panorama crops to its own 1:2 proportions instead of stretching a full slice.
    const us=Array.from({length:uv.count},(_,i)=>uv.getX(i)),vs=Array.from({length:uv.count},(_,i)=>uv.getY(i));
    const cropAspect=(Math.max(...us)-Math.min(...us))*3/(Math.max(...vs)-Math.min(...vs));assert.ok(Math.abs(cropAspect-.5)<.01,`crop aspect ${cropAspect}`);
    scenery.update(.1,'day','clear',false);assert.equal(calls,1);assert.equal(target,null);
    scenery.update(.1,'day','clear',false);assert.equal(calls,1);
    scenery.update(.1,'night','clear',false);assert.equal(calls,2);
    const nightPixel=[...lastScene.background.image.data.slice(-4,-1)],stars=lastScene.children.filter(object=>object.isPoints)[1];
    assert.ok(stars.visible,'night sky shows stars');assert.ok(nightPixel.every(value=>value<40),`night zenith is dark: ${nightPixel}`);
    scenery.update(.1,'sunset','clear',false);assert.ok(!stars.visible);
    assert.notDeepEqual([...lastScene.background.image.data.slice(-4,-1)],nightPixel,'sunset repaints the sky');
    scenery.update(.1,'night','rain',false);assert.equal(calls,4);assert.ok(lastScene.children.find(object=>object.isPoints).visible);assert.ok(!stars.visible);
    if(kind==='park-suite'){
      assert.equal(lastScene.getObjectByName('central-park-panorama').children.length,5);
      assert.ok(lastScene.getObjectByName('park-canopy').count>700);
      assert.ok(lastScene.getObjectByName('park-waters').count===2);
      assert.ok(lastScene.getObjectByName('manhattan-setbacks').count>300);
    }
    assert.ok(lastScene.children.filter(object=>object.isMesh).length<30);
    for(let i=0;i<5;i++)scenery.update(.1,'night','rain',true);assert.ok(calls>2);
    scenery.dispose();scenery.dispose();assert.ok(windows.every(window=>window.geometry===geometry&&window.material===material));
    const count=calls;scenery.update(.1,'day','clear',true);assert.equal(calls,count);
    geometry.dispose();material.dispose();
  }
});
