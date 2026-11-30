import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildWindowLight} from '../src/components/zoneflow/focusWindowLight.ts';

test('all thirteen rooms share a bounded daylight pass that respects night, rain and disposal',()=>{
  for(const kind of ['library','grand','intimate','modern-library','heritage-library','monastery-library','plane','business-plane','airport','cafe','city-cafe','office','park-suite']){
    const scene=new THREE.Scene(),pass=buildWindowLight(scene,kind,-9,10);
    const layer=scene.getObjectByName('daylight-on-floor');
    assert.ok(layer.isInstancedMesh&&layer.count>=2&&layer.count<=8);
    for(const [phase,weather,visible] of [['night','clear',false],['day','rain',false],['sunset','clear',true]]){
      pass.update(phase,weather);assert.equal(layer.visible,visible);
    }
    pass.dispose();assert.equal(scene.children.length,0);
  }
});
