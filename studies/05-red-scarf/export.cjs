// Bake the articulated rigid groups as glTF 2.0 node tracks. No extra packages.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {sample, meshes, FPS, TOTAL, norm, unit} = require('./scene.cjs');

const animation = {name:'Walk and signal', samplers:[], channels:[]};
const root = {name:'Red scarf',rotation:[-Math.SQRT1_2,0,0,Math.SQRT1_2],children:[]};
const doc = {
  asset:{version:'2.0',generator:'Instant Creative Lab 05'},
  scene:0, scenes:[{nodes:[0]}], nodes:[root], meshes:[], animations:[animation],
  materials:[{name:'Pier colours',doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.82}}],
  accessors:[], bufferViews:[], buffers:[]
};
const buffers = [];
let offset=0;
function align(b,fill=0) {
  return Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,fill)]);
}
function accessor(values,size,{indices=false,target,bounds=false}={}) {
  const typed = indices?new Uint16Array(values):new Float32Array(values);
  const entry = {bufferView:doc.bufferViews.length,componentType:indices?5123:5126,
    count:typed.length/size,type:['','SCALAR','VEC2','VEC3','VEC4'][size]};
  if(bounds) {
    entry.min=Array(size).fill(Infinity);
    entry.max=Array(size).fill(-Infinity);
    typed.forEach((v,i)=>{
      entry.min[i%size]=Math.min(entry.min[i%size],v);
      entry.max[i%size]=Math.max(entry.max[i%size],v);
    });
  }
  doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:typed.byteLength,target});
  const data = align(Buffer.from(typed.buffer));
  buffers.push(data);offset+=data.length;
  return doc.accessors.push(entry)-1;
}

// Convert the three columns of the normalized joint frame to xyzw.
function rotation(b,prev) {
  const [a,d,g]=unit(b.x),[h0,e,h]=unit(b.y),[c,f,i]=unit(b.z);
  const trace=a+e+i;
  let q;
  if(trace>0) q=[h-f,c-g,d-h0,1+trace];
  else if(a>e && a>i) q=[1+a-e-i,d+h0,c+g,h-f];
  else if(e>i) q=[d+h0,1+e-a-i,f+h,c-g];
  else q=[c+g,f+h,1+i-a-e,d-h0];
  const sign=prev && q.reduce((s,x,j)=>s+x*prev[j],0)<0?-1:1;
  const length=Math.hypot(...q);
  return q.map(v=>sign*v/length);
}
const linear = v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
const times = Array.from({length:TOTAL+1},(_,i)=>i/FPS);
const frames = times.map(t=>sample(t).bones);
const input = accessor(times,1,{bounds:true});
for (const [name,mesh] of Object.entries(meshes)) {
  if(name==='jetty') continue;
  assert(mesh.p.length/3<65535 && mesh.idx.every(i=>i>=0&&i<mesh.p.length/3));
  const attrs={
    POSITION:accessor(mesh.p,3,{target:34962,bounds:true}),
    NORMAL:accessor(mesh.n,3,{target:34962}),
    COLOR_0:accessor(mesh.c.filter((_,i)=>i%4!==3).map(linear),3,{target:34962})
  };
  const primitive = {attributes:attrs,indices:accessor(mesh.idx,1,{target:34963,indices:true}),material:0};
  const meshIndex=doc.meshes.push({name,primitives:[primitive]})-1;
  const node={name,mesh:meshIndex};
  const index=doc.nodes.push(node)-1;
  root.children.push(index);
  const tracks={translation:[],rotation:[],scale:[]};
  for(const frame of frames){
    const b=frame[name];
    tracks.translation.push(b.p);
    tracks.rotation.push(rotation(b,tracks.rotation.at(-1)));
    tracks.scale.push([norm(b.x),norm(b.y),norm(b.z)]);
  }
  for(const [kind,values] of Object.entries(tracks)){
    node[kind]=values[0];
    if(values.every(v=>v.every((x,j)=>Math.abs(x-values[0][j])<1e-7)))continue;
    const output=accessor(values.flat(),values[0].length);
    const sampler=animation.samplers.push({input,output,interpolation:'LINEAR'})-1;
    animation.channels.push({sampler,target:{node:index,path:kind}});
  }
}
doc.buffers.push({byteLength:offset});
const json = align(Buffer.from(JSON.stringify(doc)),32);
const u32 = n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b};
const glb = Buffer.concat([Buffer.from('glTF'),u32(2),u32(28+json.length+offset),
  u32(json.length),Buffer.from('JSON'),json,u32(offset),Buffer.from('BIN\0'),...buffers]);
fs.writeFileSync(path.join(__dirname,'traveller.glb'),glb);
console.log(doc.meshes.length,'meshes,',animation.channels.length,'tracks,',glb.length,'bytes');
