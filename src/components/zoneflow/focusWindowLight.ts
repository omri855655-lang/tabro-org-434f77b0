import * as THREE from 'three';
import type { RoomAtmosphere } from '@/lib/focusRoomJourney';

type Projection = { count:number; spacing:number; width:number; length:number; arch?:boolean };
const layouts:Record<RoomAtmosphere,Projection>={
  library:{count:3,spacing:6.4,width:4.25,length:5.6},
  grand:{count:3,spacing:6.4,width:4.25,length:8.3,arch:true},
  intimate:{count:2,spacing:6,width:3.2,length:3.9},
  'modern-library':{count:3,spacing:6.4,width:4.2,length:6.2},
  'heritage-library':{count:3,spacing:6.4,width:4.25,length:7.6,arch:true},
  'monastery-library':{count:3,spacing:6.4,width:4.25,length:8.1,arch:true},
  plane:{count:8,spacing:2.5,width:.92,length:2.1},
  'business-plane':{count:8,spacing:2.5,width:1.03,length:2.45},
  airport:{count:6,spacing:4,width:3.7,length:7.1},
  cafe:{count:3,spacing:6,width:4.25,length:4.9},
  'city-cafe':{count:3,spacing:6,width:4.25,length:5.4},
  'park-suite':{count:5,spacing:5.2,width:4.9,length:8},
  office:{count:4,spacing:5,width:4.5,length:5.8},
};

/** One instanced, feathered light pass. No extra spotlights or shadow maps per pane. */
export function buildWindowLight(scene:THREE.Scene,kind:RoomAtmosphere,front:number,halfWidth:number){
  const p=layouts[kind], cabin=kind==='plane'||kind==='business-plane';
  const size=96, data=new Uint8Array(size*size*4);
  const smooth=(d:number)=>THREE.MathUtils.smoothstep(d,0,.09);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(i+.5)/size*2-1,y=(j+.5)/size*2-1;
    const edge=cabin?1-Math.hypot(x,y):Math.min(1-Math.abs(x),1-Math.abs(y),p.arch&&y>0?1-Math.hypot(x,y):1);
    const mullion=cabin?1:.26+.74*smooth(Math.abs(x)-.015);
    data.set([255,255,255,Math.round(255*smooth(edge)*mullion*(.75-.18*y))],(j*size+i)*4);
  }
  const map=new THREE.DataTexture(data,size,size); map.magFilter=THREE.LinearFilter;map.needsUpdate=true;
  const material=new THREE.MeshBasicMaterial({map,color:0xffe2aa,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.14});
  const geometry=new THREE.PlaneGeometry();geometry.rotateX(-Math.PI/2);
  const light=new THREE.InstancedMesh(geometry,material,p.count);
  light.name='daylight-on-floor';light.frustumCulled=false;
  const pose=new THREE.Object3D();
  for(let i=0;i<p.count;i++){
    const across=(i-(p.count-1)/2)*p.spacing;
    pose.position.set(cabin?-halfWidth+p.length*.7:across+.48,.048,cabin?across:front+p.length*.61);
    pose.rotation.y=cabin?1.38:.12;pose.scale.set(p.width,1,p.length);pose.updateMatrix();light.setMatrixAt(i,pose.matrix);
  }
  scene.add(light);
  return {
    update(phase:string,weather:string){light.visible=phase!=='night'&&weather!=='rain';
      const dusk=phase==='sunset';material.color.setHex(dusk?0xffac69:0xffe3b8);material.opacity=dusk?.19:.14;},
    dispose(){light.removeFromParent();light.dispose();geometry.dispose();material.dispose();map.dispose();}
  };
}
