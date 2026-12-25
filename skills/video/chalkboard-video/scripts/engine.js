// Chalkboard engine. Content files call VIDEO({...}); see SKILL.md.
const Q=new URLSearchParams(location.search),V=Q.get('v')==='tall';
const W=V?1080:1920,H=V?1920:1080,cv=document.getElementById('c');cv.width=W;cv.height=H;
const X=cv.getContext('2d'),mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const LC=mk(W,H),G=LC.getContext('2d');
const wht='#f6f3ea',yel='#ffdc73',org='#ffa35c',grn='#8edb95',blu='#8fcdf5',pnk='#ff9db5';
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),pr=(t,a,b)=>cl((t-a)/(b-a)),ease=x=>x*x*(3-2*x),TAU=Math.PI*2;
// ---- board
const BG=mk(W,H);{const g=BG.getContext('2d'),r=rng(7);g.fillStyle='#232b29';g.fillRect(0,0,W,H);
 g.filter='blur(40px)';for(let i=0;i<46;i++){g.strokeStyle=`rgba(225,235,228,${.012+r()*.03})`;g.lineWidth=40+r()*110;g.beginPath();const x=r()*W,y=r()*H,a=(r()-.5)*.9;g.moveTo(x,y);g.lineTo(x+Math.cos(a)*(300+r()*600),y+Math.sin(a)*400);g.stroke()}g.filter='none';
 for(let i=0;i<26000;i++){g.fillStyle=`rgba(255,255,255,${r()*.045})`;g.fillRect(r()*W,r()*H,1+r()*2,1+r()*2)}
 const vg=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.68);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.42)');g.fillStyle=vg;g.fillRect(0,0,W,H);
 const f=26;g.fillStyle='#7a5233';for(const a of[[0,0,W,f],[0,H-f,W,f],[0,0,f,H],[W-f,0,f,H]])g.fillRect(...a);
 g.globalAlpha=.25;for(let i=0;i<500;i++){g.fillStyle=r()>.5?'#4b2f1a':'#a97a50';const e=i%4,l=80+r()*300;if(e<2)g.fillRect(r()*W,(e?H-f:0)+r()*f,l,1.5);else g.fillRect((e==2?0:W-f)+r()*f,r()*H,1.5,l)}g.globalAlpha=1;
 g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=6;g.strokeRect(f+2,f+2,W-2*f-4,H-2*f-4)}
const NZ=mk(512,512);{const g=NZ.getContext('2d'),r=rng(3),d=g.createImageData(512,512);for(let i=0;i<d.data.length;i+=4){const v=r();d.data[i+3]=v>.78?120+r()*110:v*28}g.putImageData(d,0,0)}
const NP=G.createPattern(NZ,'repeat');
// ---- stroke builder: strokes are collected, then revealed in order
let S,tt,boil;
const add=(p,o={})=>{let l=0;for(let i=1;i<p.length;i++)l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);S.push({p,l,c:wht,w:6,...o})};
const seg=(p)=>{const q=[p[0]];for(let i=1;i<p.length;i++){const[a,b]=p[i-1],[c,d]=p[i],n=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/14));for(let k=1;k<=n;k++)q.push([a+(c-a)*k/n,b+(d-b)*k/n])}return q};
const P=(p,o)=>add(seg(p),o),L=(a,b,c,d,o)=>P([[a,b],[c,d]],o);
const E=(x,y,rx,ry,o={},a0=0,a1=TAU,rot=0)=>{const n=Math.max(10,Math.ceil(Math.abs(a1-a0)*Math.max(rx,ry)/12)),p=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,u=Math.cos(a)*rx,v=Math.sin(a)*ry;p.push([x+u*Math.cos(rot)-v*Math.sin(rot),y+u*Math.sin(rot)+v*Math.cos(rot)])}add(p,o)};
const C=(x,y,r,o,a,b)=>E(x,y,r,r,o,a,b),R=(x,y,w,h,o)=>P([[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]],o);
const bz=(a,b,c,d,t)=>{const u=1-t;return[0,1].map(i=>u*u*u*a[i]+3*u*u*t*b[i]+3*u*t*t*c[i]+t*t*t*d[i])};
const B=(a,b,c,d,o)=>{const p=[];for(let i=0;i<=26;i++)p.push(bz(a,b,c,d,i/26));add(p,o)};
const HT=(x,y,w,h,o,gap=15)=>{const p=[];let f=0;for(let s=0;s<=w+h;s+=gap){const a=[x+Math.max(0,s-h),y+Math.min(h,s)],b=[x+Math.min(w,s),y+Math.max(0,s-w)];p.push(...(f?[b,a]:[a,b]));f^=1}P(p,{w:5,...o})};
const T=(s,x,y,z,o={})=>S.push({txt:s,x,y,z,l:s.length*z*.9,c:wht,...o});
const star=(x,y,r,o)=>{const p=[];for(let i=0;i<=10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.42:r;p.push([x+Math.cos(a)*q,y+Math.sin(a)*q])}P(p,o)};
const flagIN=(x,y,w,h,o={})=>{HT(x,y,w,h/3,{c:org,...o},13);HT(x,y+h*2/3,w,h/3,{c:grn,...o},13);R(x,y,w,h,{w:5,...o});C(x+w/2,y+h/2,h*.13,{c:blu,w:4,...o})};
const drop=(x,y,r,o)=>{const p=[];for(let i=0;i<=24;i++){const a=i/24*TAU;p.push([x+r*Math.sin(a)*Math.pow(Math.sin(a/2),1.4),y-r*Math.cos(a)*1.1])}add(p,o)};
// ---- timing: tt = seconds into the current scene, DE = when auto-timed drawing ends, ILEN = scene length
let CFG,DS=.35,DE=2.35,ILEN=4.4,TI=2.6,OU=3,DUR=0,TF=1;
const mv=(a=DE,b=ILEN-.45)=>ease(pr(tt,a,b));
function VIDEO(c){CFG={stripes:[yel,wht,blu],numbered:true,...c};ILEN=c.sceneSeconds||4.4;TI=c.introSeconds||2.6;OU=c.outro?(c.outroSeconds||3):0;TF=cl(ILEN/4.4,.7,1.6);DE=DS+2*TF;DUR=TI+c.scenes.length*ILEN+OU}
// ---- drawing
const F1='"Cabin Sketch","Chalkboard SE",sans-serif',F2='"Patrick Hand","Chalkboard SE",sans-serif';let tip=null;
function stroke(s,q,sd){if(q<=0)return;const g=G;g.save();if(s.clip){g.beginPath();g.rect(s.clip[0],-600,s.clip[1]-s.clip[0],1200);g.clip()}if(s.cut!==undefined){g.beginPath();g.rect(s.cut,-600,2000,1200);g.clip()}
 if(s.m){g.translate(s.m.dx||0,s.m.dy||0);g.rotate(s.m.rot||0);g.scale(s.m.s||1,s.m.s||1)}g.globalAlpha=s.alpha??1;
 if(s.dust){duster(g,s.x,s.y,1.1);g.restore();return}
 if(s.txt){g.font=`700 ${s.z}px ${F1}`;g.textAlign='center';g.fillStyle=s.c;const w=g.measureText(s.txt).width;g.beginPath();g.rect(s.x-w/2-5,s.y-s.z*1.2,(w+10)*q,s.z*1.7);g.clip();g.fillText(s.txt,s.x,s.y);if(q<1)tip=pt(g,s.x-w/2+w*q,s.y-s.z*.3);g.restore();return}
 const r=rng(sd*977+boil*131+5),j=()=>(r()-.5)*2.6,n=s.p.length-1,k=q*n,e=Math.floor(k);g.strokeStyle=s.c;g.lineCap=g.lineJoin='round';
 for(let pass=0;pass<2;pass++){g.lineWidth=pass?s.w*.55:s.w;g.globalAlpha=(s.alpha??1)*(pass?.6:.88);g.beginPath();g.moveTo(s.p[0][0]+j(),s.p[0][1]+j());for(let i=1;i<=e;i++)g.lineTo(s.p[i][0]+j(),s.p[i][1]+j());if(e<n){const a=s.p[e],b=s.p[e+1],f=k-e,x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f;g.lineTo(x,y);if(q<1)tip=pt(g,x,y)}g.stroke()}g.restore()}
const pt=(g,x,y)=>{const m=g.getTransform();return[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f]};
function duster(g,x,y,k){g.save();g.translate(x,y);g.scale(k,k);g.rotate(-.12);g.fillStyle='#d9d4c4';g.fillRect(-62,-95,124,190);g.fillStyle='#8a5a34';g.fillRect(-48,-86,96,172);g.fillStyle='#a9744a';g.fillRect(-38,-76,30,152);g.restore()}
function wrap(g,s,w){const o=[];let l='';for(const x of s.split(' ')){const n=l?l+' '+x:x;if(g.measureText(n).width>w&&l){o.push(l);l=x}else l=n}o.push(l);return o}
function write(s,x,y,z,lh,w,font,c,q,al='left'){if(!s)return y;G.font=`${font===F1?'700 ':''}${z}px ${font}`;const ls=wrap(G,s,w);let left=s.length*q;G.fillStyle=c;for(const l of ls){if(left>0){const tw=G.measureText(l).width,x0=al==='center'?x-tw/2:x,f=cl(left/l.length);G.save();G.beginPath();G.rect(x0-6,y-z*1.05,(tw+12)*f,z*1.5);G.clip();G.textAlign='left';G.fillText(l,x0,y);G.restore();if(f<1)tip=[x0+tw*f,y-z*.3]}left-=l.length;y+=lh}return y}
function windows(){let a=0;const seq=S.filter(s=>!s.at&&!s.now&&!s.dust),tot=seq.reduce((n,s)=>n+s.l+30,0);for(const s of S){if(s.now||s.dust)s.win=[-1,0];else if(s.at)s.win=s.at;else{s.win=[DS+(DE-DS)*a/tot,DS+(DE-DS)*(a+s.l+30)/tot];a+=s.l+30}}}
const WL=.42;
function wipe(q){const rows=V?5:3,h=H/rows,p=[];for(let i=0;i<rows;i++){const y=(i+.5)*h;p.push(...(i%2?[[W+80,y],[-80,y]]:[[-80,y],[W+80,y]]))}const k=q*(p.length-1),e=Math.min(p.length-2,Math.floor(k)),f=k-e,hd=[p[e][0]+(p[e+1][0]-p[e][0])*f,p[e][1]+(p[e+1][1]-p[e][1])*f];
 G.save();G.globalCompositeOperation='destination-out';G.globalAlpha=.94;G.lineWidth=h*1.16;G.lineCap='butt';G.lineJoin='miter';G.beginPath();G.moveTo(...p[0]);for(let i=1;i<=e;i++)G.lineTo(...p[i]);G.lineTo(...hd);G.stroke();G.restore();return hd}
// Shrink a block of text lines until it fits the width and height it is given.
function fit(rows,w,h){let k=1;for(;k>.45;k-=.04){let tot=0,ok=true;for(const[s,z,lh,font]of rows){if(!s)continue;G.font=`${font===F1?'700 ':''}${z*k}px ${font}`;const ls=wrap(G,s,w);tot+=ls.length*lh*k;if(ls.some(l=>G.measureText(l).width>w))ok=false}if(ok&&tot<=h)break}return k}
function card(o,u,cy,stripes){const w=W-(V?160:220),k=fit([[o.title,V?160:200,V?168:210,F1]],w,V?520:430),z=(V?160:200)*k,ks=fit([[o.sub,V?80:84,90,F2],[o.note,V?80:84,90,F2]],w,V?380:200);
 G.font=`700 ${z}px ${F1}`;const n=wrap(G,o.title,w).length;let y=write(o.title,W/2,cy-(n-1)*z*.52,z,z*1.05,w,F1,wht,pr(u,.1,.95),'center')-z*1.05+(V?130:125);
 y=write(o.sub,W/2,y,84*ks,92*ks,w,F2,yel,pr(u,.95,1.45),'center');y=write(o.note,W/2,y+8,84*ks,92*ks,w,F2,blu,pr(u,1.45,1.8),'center');
 if(stripes){const x=V?330:480;G.save();G.translate(W/2,y-20);stripes.forEach((c,i)=>stroke({p:seg([[-x,i*22],[x,i*22-6]]),c,w:12},pr(u,1.45+i*.15,1.65+i*.15),i+1));G.restore()}}
function scene(n){const c=CFG.scenes[n],x=V?90:120,tw=V?900:740,top=V?400:425,f=TF;S=[];c.draw();windows();
 if(CFG.numbered){const cx=V?150:185,cy=V?225:230;G.save();G.translate(cx,cy);stroke({p:circ(64),c:yel,w:8},pr(tt,0,.2),1);G.restore();write(String(n+1),cx,cy+30,86,90,200,F1,yel,pr(tt,.08,.2),'center')}
 const k=fit([[c.title,107,114,F1],[c.sub,61,68,F2],[c.note,55,60,F2]],tw,V?400:560),y0=CFG.numbered?top:top-(V?120:60);
 let y=write(c.title,x,y0,107*k,114*k,tw,F1,wht,pr(tt,.15*f,.95*f));y=write(c.sub,x,y+8,61*k,68*k,tw,F2,yel,pr(tt,.95*f,1.6*f));write(c.note,x,y+8,55*k,60*k,tw,F2,blu,pr(tt,1.6*f,1.85*f));
 const textTip=tip;tip=null;G.save();G.translate(V?540:1375,V?1210:545);G.scale(V?.97:.96,V?.97:.96);S.forEach((s,i)=>stroke(s,s.now||s.dust?1:pr(tt,...s.win),i+1));G.restore();if(!tip)tip=textTip}
const circ=r=>{const p=[];for(let i=0;i<=30;i++)p.push([Math.cos(i/30*TAU-1.5)*r,Math.sin(i/30*TAU-1.5)*r]);return p};
function render(t){boil=Math.floor(t*7);tip=null;G.setTransform(1,0,0,1,0,0);G.clearRect(0,0,W,H);let end=null;const N=CFG.scenes.length,n=Math.floor((t-TI)/ILEN+1e-6);
 if(t<TI){tt=t;S=[];card(CFG,t,V?800:480,CFG.stripes);end=TI}
 else if(n<N){tt=t-TI-n*ILEN;scene(n);end=n===N-1&&!OU?null:TI+(n+1)*ILEN}
 else if(CFG.outro){tt=t-TI-N*ILEN;S=[];card(CFG.outro,tt,V?850:480)}
 let hd=null;if(end!==null&&t>end-WL)hd=wipe(cl((t-end+WL)/(WL-.03)));
 G.save();G.setTransform(1,0,0,1,0,0);G.globalCompositeOperation='destination-out';G.fillStyle=NP;G.fillRect(0,0,W,H);G.restore();
 X.drawImage(BG,0,0);X.save();X.globalAlpha=.16;X.filter='blur(7px)';X.drawImage(LC,0,0);X.restore();X.drawImage(LC,0,0);
 if(tip&&!hd){X.save();X.translate(...tip);X.rotate(.75);X.shadowColor='rgba(0,0,0,.5)';X.shadowBlur=14;X.shadowOffsetY=8;const g=X.createLinearGradient(0,-11,0,11);g.addColorStop(0,'#fffdf6');g.addColorStop(1,'#cfcabb');X.fillStyle=g;X.beginPath();X.roundRect(0,-11,92,22,7);X.fill();X.restore()}
 if(hd)duster(X,...hd,1.9)}
// Problems worth fixing before a full render.
function lint(){const o=[];CFG.scenes.forEach((c,n)=>{const w=new Set(),name=`scene ${n+1} "${c.title}"`;for(const q of[DE,(DE+ILEN)/2,ILEN-.5]){tt=q;S=[];c.draw();windows();if(!S.length)w.add('draws nothing');
  for(const s of S){if(s.win[1]>ILEN-.6&&!s.now)w.add(`a stroke finishes at ${s.win[1].toFixed(2)}s, but the wipe starts at ${(ILEN-WL).toFixed(2)}s`);if(s.clip||s.dust||s.alpha===0)continue;const m=s.m||{},co=Math.cos(m.rot||0),si=Math.sin(m.rot||0),k=m.s||1;for(const[x,y]of s.p||[[s.x,s.y]]){const X2=(x*co-y*si)*k+(m.dx||0),Y2=(x*si+y*co)*k+(m.dy||0);if(![X2,Y2].every(Number.isFinite)){w.add('has a coordinate that is not a number');break}if(Math.abs(X2)>520||Math.abs(Y2)>430){w.add(`goes outside the 1000 x 800 drawing box (reaches ${Math.round(X2)}, ${Math.round(Y2)})`);break}}}}
  if((c.title||'').length>30)w.add('title is over 30 characters, so it will be small');w.forEach(x=>o.push(name+': '+x))});return o}
window.start=async()=>{if(!CFG)throw Error('The content file never called VIDEO({...})');await Promise.all([document.fonts.load('700 50px "Cabin Sketch"'),document.fonts.load('50px "Patrick Hand"')]);
 return{duration:DUR,width:W,height:H,stills:[TI-.6,...CFG.scenes.map((_,i)=>TI+(i+1)*ILEN-WL-.35),...(OU?[DUR-.3]:[])]}};
window.shot=async(t,q=.95)=>{render(t);const b=await new Promise(r=>cv.toBlob(r,'image/jpeg',q));const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
