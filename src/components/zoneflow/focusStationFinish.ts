import * as THREE from 'three';
import type { RoomAtmosphere } from '@/lib/focusRoomJourney';

/** Static details share one draw per shape/material across all six stations. */
export function finishFocusStations(scene: THREE.Scene, desks: THREE.Group[], kind: RoomAtmosphere) {
  const cabin = kind === 'plane' || kind === 'business-plane';
  const cafe = kind === 'cafe' || kind === 'city-cafe';
  const work = kind === 'park-suite' || kind === 'office' || kind === 'airport' || kind === 'modern-library';
  const root = new THREE.Group(); scene.add(root);
  const resources: {dispose(): void}[] = [];
  const own = <T extends {dispose(): void}>(item:T) => {resources.push(item);return item;};
  const surface = (color:number, roughness:number, metalness=0) => own(new THREE.MeshStandardMaterial({color,roughness,metalness}));
  const ceramic=surface(0xe7ded0,.25), metal=surface(work?0x788385:0x9c7548,.33,.78);
  const dark=surface(0x353935,.65), liquid=surface(cafe?0x3e2116:0x80542f,.16);
  const globe=own(new THREE.SphereGeometry(1,18,10)), rod=own(new THREE.CylinderGeometry(1,1,1,24));
  const block=own(new THREE.BoxGeometry()), ring=own(new THREE.TorusGeometry(1,.18,8,24));
  const vessel=own(new THREE.LatheGeometry([
    new THREE.Vector2(.07,0),new THREE.Vector2(.10,.018),new THREE.Vector2(.118,.16),
    new THREE.Vector2(.112,.17),new THREE.Vector2(.101,.16),new THREE.Vector2(.085,.035)
  ],28));
  const pixels=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const r=((x-31.5)/31.5)**2+((y-31.5)/31.5)**2;
    pixels.set([34,27,23,Math.round(90*Math.max(0,1-r)**2)],(64*y+x)*4);
  }
  const contact=own(new THREE.DataTexture(pixels,64,64));contact.magFilter=THREE.LinearFilter;contact.needsUpdate=true;
  const shade=own(new THREE.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  const patch=own(new THREE.PlaneGeometry());patch.rotateX(-Math.PI/2);
  const batches=new Map<THREE.BufferGeometry,Map<THREE.Material,THREE.Matrix4[]>>(), pose=new THREE.Object3D();
  for(const desk of desks){
    desk.updateWorldMatrix(true,false);
    const place=(g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>{
      pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix();
      if(!batches.has(g))batches.set(g,new Map());
      const group=batches.get(g)!;if(!group.has(m))group.set(m,[]);
      group.get(m)!.push(new THREE.Matrix4().multiplyMatrices(desk.matrixWorld,pose.matrix));
    };
    place(patch,shade,0,.055,.7,cabin?2.4:4.5,1,cabin?2.8:4.1);
    if(cabin){
      // Lap belt, brushed buckle and release tongue resting on the seat cushion.
      place(block,dark,-.23,.813,.12,.69,.022,.13);
      place(block,metal,.16,.832,.12,.19,.055,.16);
      place(block,dark,.46,.815,.12,.29,.023,.12);
    } else if(work){
      // Flush power rail with recessed sockets on the far edge, clear of the book and timer.
      place(block,metal,-1.25,1.19,2,.75,.042,.25);
      for(const dx of [-.2,.12]){place(block,dark,-1.25+dx,1.214,2,.20,.016,.11);}
    } else {
      const x=cafe?-.79:1.36,z=cafe?1.59:1.72;
      place(globe,ceramic,x,1.19,z,.208,.019,.208);
      place(vessel,ceramic,x,1.202,z,1,1,1);
      place(ring,ceramic,x+.119,1.29,z,.055,.066,.06);
      place(rod,liquid,x,1.349,z,.101,.004,.101);
    }
  }
  for(const [geometry,group] of batches)for(const [material,matrices] of group){
    const mesh=own(new THREE.InstancedMesh(geometry,material,matrices.length));
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.computeBoundingSphere();
    mesh.receiveShadow=material!==shade;root.add(mesh);
  }
  return ()=>{root.removeFromParent();resources.forEach(resource=>resource.dispose());};
}
