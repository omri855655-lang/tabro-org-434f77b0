import * as THREE from 'three';

// A single woven repeat across the width; borders stay continuous along the aisle.
export function libraryRunner(modern:boolean, intimate:boolean) {
  const w=256,h=128, pixels=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const edge=Math.min(x,w-1-x), diamond=Math.abs(x%32-16)+Math.abs(y%32-16);
    const thread=((x%2===0?1:-1)*(y%4<2?4:1))+(Math.sin(x*47+y*13)*3);
    const band=edge<3||edge>7&&edge<10||edge>17&&edge<20;
    const motif=edge>22 && (modern ? y%32<2 : diamond>13&&diamond<16);
    const dye=band?[157,135,95]:intimate?[113,78,63]:modern?[90,106,102]:[74,89,73];
    const at=(y*w+x)*4;
    for(let c=0;c<3;c++)pixels[at+c]=dye[c]+thread+(motif?18:0);
    pixels[at+3]=255;
  }
  const map=new THREE.DataTexture(pixels,w,h);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapT=THREE.RepeatWrapping;map.repeat.y=6;map.magFilter=THREE.LinearFilter;
  map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;map.needsUpdate=true;
  const material=new THREE.MeshStandardMaterial({map,roughness:.98});
  const geometry=new THREE.PlaneGeometry(intimate?3:3.8,intimate?11:15);
  const mesh=new THREE.Mesh(geometry,material);mesh.name='woven-reading-aisle';
  mesh.rotation.x=-Math.PI/2;mesh.position.set(0,.026,.7);mesh.receiveShadow=true;
  return {mesh,dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();map.dispose();}};
}
