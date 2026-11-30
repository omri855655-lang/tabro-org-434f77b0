import * as THREE from 'three';

export function buildAircraftExterior(parent:THREE.Group,business:boolean) {
  const root=new THREE.Group();root.name='aircraft-wing-and-engine';parent.add(root);
  const resources:{dispose:()=>void}[]=[];
  const own=<T extends {dispose:()=>void}>(value:T)=>{resources.push(value);return value;};
  const aluminium=own(new THREE.MeshStandardMaterial({color:0xd8dfe1,metalness:.36,roughness:.38,side:THREE.DoubleSide}));
  const dark=own(new THREE.MeshStandardMaterial({color:0x26343e,metalness:.55,roughness:.48}));
  const accent=own(new THREE.MeshStandardMaterial({color:business?0x67524c:0x304b63,metalness:.25,roughness:.4}));
  const shape=new THREE.Shape();shape.moveTo(5,7);shape.lineTo(-5.5,-4.7);shape.lineTo(-5,-6);shape.lineTo(-3.4,-5.8);shape.lineTo(5,3.7);shape.closePath();
  const wingGeometry=own(new THREE.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:true,bevelSegments:2,bevelSize:.04,bevelThickness:.03,steps:1}));
  wingGeometry.rotateX(Math.PI/2);
  const surface=new THREE.Mesh(wingGeometry,aluminium);root.add(surface);
  const cube=own(new THREE.BoxGeometry(1,1,1));
  const panel=(material:THREE.Material,at:number[],size:number[],rotation=0)=>{
    const mesh=new THREE.Mesh(cube,material);mesh.position.fromArray(at);mesh.scale.fromArray(size);mesh.rotation.y=rotation;root.add(mesh);return mesh;
  };
  // Loft three chord sections: broad at the tip joint, narrow and swept aft at the cap.
  const tip=own(new THREE.BufferGeometry());
  tip.setAttribute('position',new THREE.Float32BufferAttribute([
    -5.48,-.02,-4.72, -4.98,-.02,-5.96, -4.86,-.02,-5.93, -5.36,-.02,-4.69,
    -5.78,.55,-4.95, -5.43,.55,-5.92, -5.35,.55,-5.89, -5.70,.55,-4.92,
    -6.12,1.53,-5.35, -5.98,1.53,-5.81, -5.94,1.53,-5.8, -6.08,1.53,-5.34,
  ],3));
  const faces:number[]=[];
  for(let row=0;row<2;row++)for(let i=0;i<4;i++){
    const a=row*4+i,b=row*4+(i+1)%4;faces.push(a,b,a+4,b,b+4,a+4);
  }
  tip.setIndex([...faces,8,9,10,8,10,11]);tip.computeVertexNormals();
  accent.side=THREE.DoubleSide;
  const winglet=new THREE.Mesh(tip,accent);winglet.name='swept-winglet';root.add(winglet);
  const hingeGeometry=own(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(4.72,.045,4.11),new THREE.Vector3(1.42,.045,.42),
    new THREE.Vector3(-1.06,.045,-2.37),new THREE.Vector3(-3.47,.045,-5.06),
  ]));
  root.add(new THREE.Line(hingeGeometry,own(new THREE.LineBasicMaterial({color:0x75858c}))));
  for(let index=0;index<3;index++){
    const x=3.3-index*2.1,z=4.3-index*2.45;
    panel(dark,[x,.025,z],[.025,.018,1.3],-.73);
    panel(aluminium,[x-.3,.04,z+.24],[1.4,.035,.32],-.73);
  }
  panel(aluminium,[1,-.32,2],[.18,.7,1.1]);
  const profile=[new THREE.Vector2(.55,-1.3),new THREE.Vector2(.68,-.8),new THREE.Vector2(.7,.7),new THREE.Vector2(.64,1.15),new THREE.Vector2(.53,1.17),new THREE.Vector2(.51,.65)];
  const nacelleGeometry=own(new THREE.LatheGeometry(profile,40));nacelleGeometry.rotateX(Math.PI/2);
  const engine=new THREE.Mesh(nacelleGeometry,aluminium);engine.position.set(1,-.85,2);root.add(engine);
  const inletGeometry=own(new THREE.TorusGeometry(.585,.06,10,40));
  const inlet=new THREE.Mesh(inletGeometry,aluminium);inlet.position.set(1,-.85,3.16);root.add(inlet);
  const backGeometry=own(new THREE.CircleGeometry(.52,32));
  const back=new THREE.Mesh(backGeometry,dark);back.position.set(1,-.85,2.7);root.add(back);
  const fan=new THREE.Group();fan.position.set(1,-.85,2.76);root.add(fan);
  const bladeGeometry=own(new THREE.BoxGeometry(.06,.38,.025));
  for(let index=0;index<16;index++){
    const angle=index/16*Math.PI*2,blade=new THREE.Mesh(bladeGeometry,aluminium);
    blade.position.set(Math.sin(angle)*.28,Math.cos(angle)*.28,0);blade.rotation.z=-angle+.3;fan.add(blade);
  }
  const hubGeometry=own(new THREE.ConeGeometry(.13,.22,20));hubGeometry.rotateX(Math.PI/2);
  const hub=new THREE.Mesh(hubGeometry,dark);hub.position.set(1,-.85,2.9);root.add(hub);
  return {root,update:(seconds:number)=>{fan.rotation.z=seconds*2;},dispose:()=>{root.removeFromParent();resources.forEach(resource=>resource.dispose());}};
}
