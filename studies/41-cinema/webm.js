// Small finite-size WebM writer. One millisecond timecodes and keyframe
// clusters keep the film seekable. Every offset is segment-data-relative.
function joinBytes(parts){
 const out=new Uint8Array(sum(parts.map(a=>a.length)));
 let p=0;
 for(const a of parts){out.set(a,p);p+=a.length}
 return out;
}
function uint(n){
 const a=[];
 do{a.unshift(n%256);n=Math.floor(n/256)}while(n);
 return Uint8Array.from(a);
}
function sizeVint(n){
 let mask=128;
 while(n>=mask-1)mask*=128;
 return uint(mask+n);
}
function real(n){
 const u=new Uint8Array(8);
 new DataView(u.buffer).setFloat64(0,n);
 return u;
}
function el(id,...content){
 const bytes=content.map(x=>typeof x==='number'?uint(x):typeof x==='string'?new TextEncoder().encode(x):x);
 return joinBytes([uint(id),sizeVint(sum(bytes.map(a=>a.length))),...bytes]);
}
function webm(video,audio,millis){
 const header=el(0x1a45dfa3,el(0x4286,1),el(0x42f7,1),el(0x42f2,4),el(0x42f3,8),el(0x4282,'webm'),el(0x4287,4),el(0x4285,2));
 const info=el(0x1549a966,el(0x2ad7b1,1000000),el(0x4489,real(millis)),el(0x4d80,'Cape'),el(0x5741,'Cape'));
 const picture=el(0xae,el(0xd7,1),el(0x73c5,1),el(0x83,1),el(0x86,'V_VP8'),el(0x23e383,Math.round(1e9/FPS)),
   el(0xe0,el(0xb0,WIDTH),el(0xba,HEIGHT)));
 const tracks=[picture];
 if(audio.length){
   // OpusHead, mono, 312 samples of pre-skip, 48 kHz.
   const ident=Uint8Array.of(79,112,117,115,72,101,97,100,1,1,56,1,128,187,0,0,0,0,0);
   tracks.push(el(0xae,el(0xd7,2),el(0x73c5,2),el(0x83,2),el(0x86,'A_OPUS'),el(0x63a2,ident),
    el(0x56aa,6500000),el(0x56bb,80000000),el(0xe1,el(0xb5,real(RATE)),el(0x9f,1))));
 }
 const segment=[info,el(0x1654ae6b,...tracks)],cues=[];
 let offset=sum(segment.map(a=>a.length)),base=0,blocks=[];
 function closeCluster(){
   cues.push(el(0xbb,el(0xb3,base),el(0xb7,el(0xf7,1),el(0xf1,offset))));
   const c=el(0x1f43b675,el(0xe7,base),...blocks);
   segment.push(c);offset+=c.length;blocks=[];
 }
 for(const p of video.concat(audio).sort((a,b)=>a.ms-b.ms||a.id-b.id)){
   if(p.id===1&&p.key&&p.ms-base>=1500){closeCluster();base=p.ms}
   const dt=p.ms-base;
   blocks.push(el(0xa3,Uint8Array.of(128+p.id,dt>>8,dt&255,p.key?128:0),p.data));
 }
 closeCluster();
 segment.push(el(0x1c53bb6b,...cues));
 return new Blob([header,uint(0x18538067),sizeVint(sum(segment.map(a=>a.length))),...segment],{type:'video/webm'});
}
const vidConfig={codec:'vp8',width:WIDTH,height:HEIGHT,bitrate:3000000,framerate:FPS,latencyMode:'realtime'};
const audConfig={codec:'opus',sampleRate:RATE,numberOfChannels:1,bitrate:64000};
async function compatible(encoder,config){
 try{return !!(await encoder.isConfigSupported(config)).supported}catch{return false}
}
async function codecs(){
 const vp8=await compatible(window.VideoEncoder,vidConfig),opus=await compatible(window.AudioEncoder,audConfig);
 return {vp8,opus,picture:vp8||surface(8,8).toDataURL('image/webp').startsWith('data:image/webp')};
}
function stillPacket(canvas){
 const s=atob(canvas.toDataURL('image/webp',.8).split(',')[1]),buf=Uint8Array.from(s,c=>c.charCodeAt(0));
 const v=new DataView(buf.buffer);
 for(let i=12;i+8<=buf.length;){
   const len=v.getUint32(i+4,true);
   if(s.slice(i,i+4)==='VP8 ')return buf.subarray(i+8,i+8+len);
   i+=8+len+(len%2);
 }
 throw Error('浏览器无法生成 VP8 画面。');
}
const tick=()=>new Promise(res=>setTimeout(res,0));
async function encodePackets(Ctor,config,count,input,progress,signal,audio=false){
 const packets=[];
 let failure=null;
 const encoder=new Ctor({
   output(chunk){
     const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);
     packets.push({ms:audio?20*packets.length:Math.round(chunk.timestamp/1000),id:audio?2:1,key:audio||chunk.type==='key',data});
   },
   error(e){failure=e}
 });
 try{
   encoder.configure(config);
   for(let i=0;i<count;i++){
     signal.throwIfAborted();
     if(failure)throw failure;
     const part=input(i);
     try{encoder.encode(part,audio?undefined:{keyFrame:i%(2*FPS)===0})}finally{part.close()}
     if(i%(audio?64:4)===0){progress(i/count);await tick()}
     while(encoder.encodeQueueSize>(audio?64:8)&&!failure){signal.throwIfAborted();await tick()}
   }
   await encoder.flush();
   if(failure)throw failure;
   if(packets.length<count)throw Error('编码器丢帧，请尝试兼容导出。');
   return packets.slice(0,count);
 }finally{if(encoder.state!=='closed')encoder.close()}
}
async function exportMovie(film,captions,track,mode,progress,signal){
 const out=surface(WIDTH,HEIGHT),frames=film.frames;
 let video=[],audio=[];
 if(track&&mode.opus){
   audio=await encodePackets(AudioEncoder,audConfig,Math.ceil(track.length/960),i=>{
     const data=new Float32Array(960);
     data.set(track.subarray(i*960,i*960+960));
     return new AudioData({format:'f32',sampleRate:RATE,numberOfChannels:1,numberOfFrames:960,data,timestamp:i*20000});
   },p=>progress(.08*p),signal,true);
 }
 const step=p=>progress(.08+.91*p);
 if(mode.vp8){
   video=await encodePackets(VideoEncoder,vidConfig,frames,i=>{
     render(out,film,i,captions);
     return new VideoFrame(out,{timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)});
   },step,signal);
 }else{
   for(let i=0;i<frames;i++){
     signal.throwIfAborted();
     render(out,film,i,captions);
     video.push({ms:Math.round(i*1000/FPS),data:stillPacket(out),key:true,id:1});
     if(i%3===0){step(i/frames);await tick()}
   }
 }
 signal.throwIfAborted();
 const blob=webm(video,audio,1000*frames/FPS);
 progress(1);return blob;
}
