import * as THREE from 'three';

// Designed skyline seen looking north from an imaginary Midtown tower, not a live feed.
export function buildParkAvenue(scene: THREE.Scene, simple: boolean) {
  const root=new THREE.Group();root.name='central-park-panorama';scene.add(root);
  const owned:{dispose():void}[]=[];
  let seed=90721;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const cube=new THREE.BoxGeometry(),crown=new THREE.IcosahedronGeometry(1,1);
  const waterShape=new THREE.Shape();
  waterShape.moveTo(-25,0);waterShape.bezierCurveTo(-31,9,-12,13,0,10);
  waterShape.bezierCurveTo(13,14,28,7,26,-2);waterShape.bezierCurveTo(25,-9,9,-14,-4,-9);
  waterShape.bezierCurveTo(-14,-6,-24,-10,-25,0);
  const lake=new THREE.ShapeGeometry(waterShape,20);lake.rotateX(-Math.PI/2);
  const finish=new THREE.MeshStandardMaterial({roughness:.82}),water=new THREE.MeshStandardMaterial({roughness:.35});
  owned.push(cube,crown,lake,finish,water);
  type Item={matrix:THREE.Matrix4;color:THREE.Color};
  const buildings:Item[]=[],streets:Item[]=[],trees:Item[]=[],ponds:Item[]=[],windows:Item[]=[];
  const tmp=new THREE.Object3D();
  const put=(items:Item[],x:number,y:number,z:number,w:number,h:number,d:number,color:number,yaw=0)=>{
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(0,yaw,0);tmp.updateMatrix();
    items.push({matrix:tmp.matrix.clone(),color:new THREE.Color(color)});
  };
  const plot=(items:Item[],geometry:THREE.BufferGeometry,material:THREE.Material,name:string)=>{
    const mesh=new THREE.InstancedMesh(geometry,material,items.length);mesh.name=name;
    items.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
    mesh.computeBoundingSphere();root.add(mesh);owned.push(mesh);
  };
  put(streets,0,-1,-350,2000,1.5,1600,0x909290);
  put(streets,0,0,-187,105,.5,344,0x829660);
  for(const side of [-1,1]){
    put(streets,side*54,.03,-187,3.7,.55,348,0x525b5f);
    put(streets,side*51,.32,-187,1,.09,344,0xc9bea2);
  }
  const paths=[{offset:-25,amp:13},{offset:20,amp:12}];
  for(const {offset,amp} of paths){
    let lastX=offset,lastZ=-15;
    for(let i=1;i<=70;i++){
      const z=-15-i*4.9,x=offset+Math.sin(i*.15)*amp+Math.sin(i*.32)*3;
      put(streets,(x+lastX)/2,.39,(z+lastZ)/2,1.25,.13,Math.hypot(x-lastX,z-lastZ)+.4,0xcbbca0,Math.atan2(x-lastX,z-lastZ));
      lastX=x;lastZ=z;
    }
  }
  put(ponds,-8,.55,-96,.72,1,.85,0x547c80,.35);
  put(ponds,5,.55,-224,1.32,1,2.1,0x5b8590,-.1);
  const leaves=[0x425f49,0x60774d,0x798a55,0x586e4a,0x87935f,0x526d52];
  for(let i=0;i<(simple?640:1700);i++){
    const x=(rand()-.5)*101,z=-16-rand()*341;
    if(((x+8)/22)**2+((z+96)/13)**2<1 || ((x-5)/36)**2+((z+224)/27)**2<1 ||
       ((x+2)/18)**2+((z+52)/11)**2<1)continue;
    const step=(-15-z)/4.9;
    if(paths.some(p=>Math.abs(x-p.offset-Math.sin(step*.15)*p.amp-Math.sin(step*.32)*3)<1.5))continue;
    const r=1.4+rand()*2;put(trees,x,1.45,z,r,1.3+r*.5,r*.88,leaves[i%leaves.length],rand()*3);
  }
  const facades=[0x797e80,0xc3b7a3,0x718593,0xa98a73,0x87999d,0xb6b5ac];
  for(const side of [-1,1])for(let block=0;block<24;block++)for(let col=0;col<(simple?4:7);col++){
    const x=side*(62+col*16+rand()*3),z=1-block*16,w=9+rand()*4,d=10+rand()*3;
    const h=(block<3?7:12)+rand()*27+(col>1&&rand()>.72?rand()*40:0),c=facades[Math.floor(rand()*facades.length)];
    put(buildings,x,h/2,z,w,h,d,c);
    if(rand()>.35){const cap=2+h*.15;put(buildings,x,h+cap/2,z,w*.74,cap,d*.72,c);}
    for(let y=3;y<h-1;y+=simple?6:3.8){
      put(windows,x,y,z+d/2+.05,w*.80,.75,.08,0x83999e);
      put(windows,x-side*(w/2+.05),y,z,.08,.75,d*.8,0x83999e);
    }
  }
  // Beyond the north end of the park, keep the city continuous into the haze.
  const limestone=[0x828e96,0xa39e93,0x939a9b,0xaaa297];
  const distantTower=(x:number,z:number)=>{
    const w=9+rand()*8,d=10+rand()*7,h=14+rand()*32,c=limestone[Math.floor(rand()*limestone.length)];
    put(buildings,x,h/2,z,w,h,d,c);
    if(rand()>.55){
      const cap=3+rand()*9;
      put(buildings,x,h+cap/2,z,w*.65,cap,d*.63,c);
      if(rand()>.86)put(buildings,x,h+cap+3,z,.45,6,.45,0x72818c);
    }
  };
  for(let row=0;row<(simple?6:11);row++)for(let col=-13;col<=13;col++){
    distantTower(col*22+rand()*4,-381-row*23-rand()*4);
  }
  for(const side of [-1,1])for(let row=0;row<16;row++)for(let col=0;col<(simple?4:7);col++){
    distantTower(side*((simple?126:178)+col*19+rand()*4),-row*24-rand()*4);
  }
  const pane=new THREE.MeshStandardMaterial({roughness:.48,emissive:0xffce8d,emissiveIntensity:0});owned.push(pane);
  plot(streets,cube,finish,'park-avenues-and-paths');plot(buildings,cube,finish,'manhattan-setbacks');
  plot(windows,cube,pane,'tower-ribbons');plot(trees,crown,finish,'park-canopy');plot(ponds,lake,water,'park-waters');
  return {update(night:boolean,sunset:boolean){pane.emissiveIntensity=night?.65:sunset?.18:0;},
    dispose(){root.removeFromParent();owned.forEach(resource=>resource.dispose());}};
}
