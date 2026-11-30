import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildAircraftExterior} from '../src/components/zoneflow/focusAircraftExterior.ts';
test('aircraft exterior has finite geometry and cleans shared resources after animation',()=>{
  const parent=new THREE.Group(),exterior=buildAircraftExterior(parent,false),resources=new Set();
  exterior.root.traverse(object=>{
    if(!object.isMesh&&!object.isLine)return;
    resources.add(object.geometry);resources.add(object.material);
    const vertices=object.geometry.getAttribute('position');
    for(let i=0;i<vertices.count;i++)assert.ok(Number.isFinite(vertices.getX(i))&&Number.isFinite(vertices.getY(i))&&Number.isFinite(vertices.getZ(i)));
  });
  const tip=exterior.root.getObjectByName('swept-winglet').geometry.getAttribute('position');
  assert.ok(tip.getY(8)-tip.getY(0)>1.5 && tip.getX(8)<tip.getX(0));
  assert.ok(Math.abs(tip.getZ(9)-tip.getZ(8))<.5*Math.abs(tip.getZ(1)-tip.getZ(0)));
  exterior.update(12);
  let released=0;resources.forEach(resource=>resource.addEventListener('dispose',()=>released++));
  exterior.dispose();assert.equal(parent.children.length,0);assert.equal(released,resources.size);
});
