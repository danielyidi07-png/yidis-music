import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const C=window.CARRO, V3=THREE.Vector3, L0=2.2;
const dec=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
// ---------- mapas de superficie: dónde queda la lata en cada punto ----------
const mapa=m=>(a,b)=>{const[u0,u1,nu]=m.u,[v0,v1,nv]=m.v;let x=(a-u0)/(u1-u0)*(nu-1),y=(b-v0)/(v1-v0)*(nv-1);
  x=Math.min(Math.max(x,0),nu-1.001);y=Math.min(Math.max(y,0),nv-1.001);const i=x|0,j=y|0,s=x-i,t=y-j,g=(i,j)=>m.d[j*nu+i];
  const q=[g(i,j),g(i+1,j),g(i,j+1),g(i+1,j+1)],w=[(1-s)*(1-t),s*(1-t),(1-s)*t,s*t];let S=0,W=0;q.forEach((k,n)=>{if(k!=null){S+=k*w[n];W+=w[n]}});return W?S/W:0};
const FX=mapa(C.F),RX=mapa(C.R),SY=mapa(C.S),TZ=mapa(C.U);
const P=(x,y,z,s=1)=>new V3(x-L0,z,y*s);
// ---------- motor ----------
export const cv=document.getElementById('vista');
const ren=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!window.PRUEBA});
ren.autoClear=true;ren.toneMapping=THREE.NoToneMapping;
const esc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,80);
export const ctl=new OrbitControls(cam,cv);
ctl.enableDamping=true;ctl.dampingFactor=.07;ctl.enablePan=false;ctl.minDistance=1.3;ctl.maxDistance=12;ctl.minPolarAngle=.45;ctl.maxPolarAngle=1.535;ctl.target.set(0,.62,0);
const carro=new THREE.Group();esc.add(carro);
const malla=(g,m,p=carro)=>{const o=new THREE.Mesh(g,m);p.add(o);return o};
const lienzo=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const tex=(c,srgb)=>{const t=new THREE.CanvasTexture(c);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
let sem=7;const az=()=>(sem=(sem*16807)%2147483647)/2147483647;
// ---------- escenario: foto real de 360 grados que ilumina y se refleja ----------
const vacio=new THREE.DataTexture(new Uint8Array([120,120,120,255]),1,1);vacio.needsUpdate=true;
const tPiso=(()=>{const b=dec(C.piso.d,Uint8Array),a=new Uint8Array(b.length*4);for(let i=0;i<b.length;i++){a[i*4]=a[i*4+1]=a[i*4+2]=b[i];a[i*4+3]=255}const t=new THREE.DataTexture(a,C.piso.w,C.piso.h);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t})();
export const E={tEsc:{value:vacio},tPiso:{value:tPiso},hE:{value:1.7},RE:{value:14},giro:{value:0},expo:{value:1},neon:{value:new THREE.Color(0)},faro:{value:0},freno:{value:0},baja:{value:0},brillo:{value:.06}};
const GLSL=`uniform sampler2D tEsc,tPiso;uniform float hE,RE,giro,expo,faro,freno,baja,brillo;uniform vec3 neon;
vec3 foto(vec3 d){vec2 u=vec2(fract(atan(d.z,d.x)*.1591549+.5+giro),asin(clamp(d.y,-1.,1.))*.3183099+.5);vec3 e=texture2D(tEsc,u).rgb;return (exp2(e*11.)-1.)/32.*expo;}
float sombra(vec2 p){vec2 u=vec2((p.x+${L0.toFixed(1)}+1.)/6.4,abs(p.y)/2.2);float b=smoothstep(0.,.10,min(min(u.x,1.-u.x),1.-u.y));return mix(1.,texture2D(tPiso,clamp(u,.004,.996)).r,b);}
vec3 luzPiso(vec2 p){float dx=max(abs(p.x)-2.05,0.),dz=max(abs(p.y)-.72,0.);float d=length(vec2(dx,dz));vec3 l=neon*(1.15*exp(-d*2.3)+.35*exp(-d*.9));
 float a=-(p.x+2.15);if(a>0.){for(int i=0;i<2;i++){float y=p.y-(i==0?.62:-.62);float w=.34+a*.30;l+=vec3(1.,.95,.86)*faro*1.9*exp(-y*y/(w*w))*smoothstep(.1,1.5,a)*exp(-a*.26);}}
 float q=p.x-2.2;if(q>0.)l+=vec3(1.,.05,.03)*freno*.5*exp(-q*1.5)*exp(-p.y*p.y*.9);return l;}
vec3 piso(vec3 P){vec3 b=foto(normalize(P-vec3(0.,hE,0.)));float s=sombra(P.xz);return b*mix(.06,1.,pow(s,1.25))+b/(dot(b,vec3(.33))+.12)*.45*luzPiso(P.xz);}
vec3 mundo(vec3 o,vec3 d){if(d.y<-.0005){float t=-o.y/d.y;vec3 P=o+d*t;if(dot(P.xz,P.xz)<RE*RE)return piso(vec3(P.x,0.,P.z));}
 float b=dot(o,d),c=dot(o,o)-RE*RE;float t=-b+sqrt(max(b*b-c,0.));vec3 h=o+d*t;return foto(normalize(h-vec3(0.,hE,0.)));}`;
const fondoM=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:E,vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:'varying vec3 w;'+GLSL+'void main(){gl_FragColor=vec4(mundo(cameraPosition,normalize(w-cameraPosition)),1.);}'});
{const o=new THREE.Mesh(new THREE.SphereGeometry(40,48,32),fondoM);o.renderOrder=-10;o.frustumCulled=false;esc.add(o)}
// piso encima del reflejo del carro
const pisoM=new THREE.ShaderMaterial({transparent:true,uniforms:E,vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:'varying vec3 w;'+GLSL+'void main(){vec3 v=normalize(cameraPosition-w);float f=brillo+(1.-brillo)*pow(1.-max(v.y,0.),5.)*min(1.,brillo*6.);float m=length(vec2(max(abs(w.x)-2.3,0.),max(abs(w.z)-1.,0.)));f*=1.-smoothstep(.0,1.7,m);gl_FragColor=vec4(piso(vec3(w.x,0.,w.z)),1.-f);}'});
{const o=new THREE.Mesh(new THREE.CircleGeometry(6,64),pisoM);o.rotation.x=-Math.PI/2;o.renderOrder=-1;esc.add(o)}
const pm=new THREE.PMREMGenerator(ren),cargador=new THREE.TextureLoader();
export const LUGAR={taller:{expo:1.75,h:1.75,R:13,giro:.10,br:.045},azotea:{expo:1.9,h:1.7,R:22,giro:.30,br:.16},calle:{expo:1.7,h:1.7,R:20,giro:.12,br:.03}};
const listos={};export let lugar='';
export async function escenario(n){const L=LUGAR[n];let l=listos[n];if(!l){const t=await cargador.loadAsync(n+'.jpg');t.colorSpace=THREE.NoColorSpace;t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;
  const u={};for(const k in E)u[k]={value:E[k].value};u.tEsc.value=t;u.expo.value=1;u.giro.value=L.giro;
  const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.SphereGeometry(20,64,40),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:u,vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 w;'+GLSL+'void main(){gl_FragColor=vec4(min(foto(normalize(w)),vec3(40.)),1.);}'})));
  l=listos[n]={t,env:pm.fromScene(s,0,.1,50).texture}}
 lugar=n;E.tEsc.value=l.t;esc.environment=l.env;E.hE.value=L.h;E.RE.value=L.R;E.giro.value=L.giro;luz()}
// reflejos nítidos dentro del material físico de three
const partes=THREE.ShaderChunk.lights_fragment_maps;const NIT=partes.replace('clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );',`{vec3 rv=inverseTransformDirection(reflect(-geometryViewDir,geometryClearcoatNormal),viewMatrix);vec3 bl=getIBLRadiance(geometryViewDir,geometryClearcoatNormal,material.clearcoatRoughness);clearcoatRadiance+=mix(mundo(vW,normalize(rv)),bl,smoothstep(.06,.22,material.clearcoatRoughness));}`);
if(NIT===partes)console.warn('sin reflejo nítido');
const nitido=s=>{Object.assign(s.uniforms,E);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;\n'+GLSL).replace('#include <lights_fragment_maps>',NIT)};
// ambiente de noche: exposición por pieza
const expoEnv=[];const lac=(o)=>{const m=new THREE.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.03,...o});m.onBeforeCompile=nitido;m.customProgramCacheKey=()=>'nit';return m};
// vidrio: capa fina que refleja la foto y deja ver lo de atrás
const vidrio=(o)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{...E,tinte:{value:new THREE.Color(o.c||'#000')},op:{value:o.a},opp:{value:o.a2??o.a},sucio:{value:0},tLat:{value:TX.lat},tTop:{value:TX.top},tFre:{value:TX.fre}},
 vertexShader:'attribute float ao;varying vec3 w,n,vP;varying float vA;void main(){vP=position;vA=ao;w=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
 fragmentShader:'varying vec3 w,n,vP;varying float vA;uniform vec3 tinte;uniform float op,opp,sucio;uniform sampler2D tLat,tTop,tFre;'+GLSL+`void main(){${o.f};vec3 N=normalize(n),V=normalize(cameraPosition-w);float nv=abs(dot(N,V));float F=.045+.955*pow(1.-nv,5.);vec3 r=mundo(w,reflect(-V,N*sign(dot(N,V))));r*=mix(.45,1.,vA);vec3 c=tinte*(foto(vec3(0.,1.,0.))*.35+.05);float a=mix(op_,1.,F*.6);vec3 pv=vec3(.32,.30,.26)*(foto(vec3(0.,1.,0.))*.4+.06)*sucio;gl_FragColor=vec4(r*F*(1.-sucio*.6)+c*a+pv,min(1.,a+sucio*.35));}`});
// ---------- máscaras: R vidrio, G unión entre latas, B plástico negro ----------
const mk=(w,h,x0,x1,z0,z1)=>{const[c,g]=lienzo(w,h);g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';const X=x=>(x-x0)/(x1-x0)*w,Y=z=>h-(z-z0)/(z1-z0)*h;
  const cam=(p,cerrar,r=0)=>{g.beginPath();if(r){const n=p.length;for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(!i){const z=p[n-1];g.moveTo(X((z[0]+a[0])/2),Y((z[1]+a[1])/2))}g.arcTo(X(a[0]),Y(a[1]),X(m[0]),Y(m[1]),r*w/(x1-x0))}g.closePath()}
    else{g.moveTo(X(p[0][0]),Y(p[0][1]));if(p.curva){for(let i=1;i<p.length-1;i++){const m=i==p.length-2?p[i+1]:[(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2];g.quadraticCurveTo(X(p[i][0]),Y(p[i][1]),X(m[0]),Y(m[1]))}}else p.slice(1).forEach(q=>g.lineTo(X(q[0]),Y(q[1])));if(cerrar)g.closePath()}};
  return{c,g,X,Y,esc:w/(x1-x0),area(p,col,r=.02){cam(p,1,r);g.fillStyle=col;g.fill()},linea(p,mm=4,col='#0f0',r=0,curva=0){if(curva)p.curva=1;cam(p,0,r);g.lineWidth=mm/1000*w/(x1-x0);g.strokeStyle=col;g.lineJoin=g.lineCap='round';g.stroke()}}};
const LAT=[0,4.5,.15,1.5],TOP=[0,4.5,0,.9],FRE=[0,.9,.18,1.08];
const lat=mk(4096,1229,...LAT),top_=mk(4096,819,...TOP),fre=mk(2048,2048,...FRE),tra=mk(2048,2048,...FRE);
// lado: ventanas
const marco=[[1.44,.962],[2.02,1.366],[2.30,1.392],[2.72,1.383],[3.04,1.325],[3.33,1.09],[3.30,1.012]];
lat.area(marco,'#00f',.035);
lat.area([[1.63,.985],[2.045,1.345],[2.262,1.366],[2.275,1.0]],'#f00',.02);
lat.area([[2.355,1.002],[2.355,1.368],[2.71,1.36],[2.985,1.306],[2.985,1.018]],'#f00',.02);
lat.area([[3.02,1.02],[3.02,1.29],[3.265,1.09],[3.262,1.028]],'#f00',.018);
// lado: puertas
lat.linea([[1.435,.962],[1.36,.93],[1.315,.80],[1.31,.55],[1.325,.36],[1.36,.272],[1.5,.268]],4.5,'#0f0',0,1);
lat.linea([[1.45,.268],[2.96,.268]],4.5);lat.linea([[2.318,.268],[2.318,1.39]],4.5);
lat.linea([[3.335,1.05],[3.335,.93],[3.24,.80],[3.06,.68],[3.0,.56],[2.985,.40],[2.975,.268]],4.5,'#0f0',0,1);
lat.linea([[3.70,.60],[3.9,.612],[4.2,.612]],4);
for(const x of[2.13,2.98])for(let i=0;i<9;i++){lat.g.globalAlpha=.055;lat.area([[x-.075-i*.004,.872+i*.004-.055],[x-.075-i*.004,.872+i*.004],[x+.075+i*.004,.876+i*.004],[x+.075+i*.004,.822-i*.004]],'#0f0',.026);lat.g.globalAlpha=1}
// arriba: parabrisas, vidrio trasero, capó, baúl
top_.area([[1.185,-.05],[1.205,.3],[1.33,.735],[2.075,.575],[1.985,.3],[1.965,-.05]],'#00f',.03);
top_.area([[1.215,-.05],[1.235,.3],[1.36,.70],[2.035,.545],[1.955,.3],[1.935,-.05]],'#f00',.03);
top_.area([[3.03,-.05],[3.02,.3],[2.965,.565],[3.60,.70],[3.70,.3],[3.725,-.05]],'#00f',.03);
top_.area([[3.055,-.05],[3.045,.3],[3.0,.54],[3.575,.665],[3.67,.3],[3.695,-.05]],'#f00',.03);
top_.linea([[1.2,0],[1.2,.3],[1.27,.66],[1.1,.73],[.7,.715],[.42,.665],[.27,.56],[.2,.5]],4.5,'#0f0',0,1);
top_.linea([[1.12,0],[1.13,.4],[1.2,.66]],26,'#00f',0,1);
top_.linea([[3.74,0],[3.73,.35],[3.70,.655],[3.95,.672],[4.40,.655]],4.5);
top_.linea([[2.22,0],[2.22,.42],[2.75,.42],[2.75,0]],4);
// frente
export const FARO=[[.452,.728],[.62,.752],[.745,.752],[.805,.71],[.785,.62],[.70,.572],[.50,.582],[.448,.64]],PARR=[[-.05,.728],[.405,.724],[.385,.62],[.325,.522],[.24,.508],[-.05,.505]],BAJA=[[-.05,.325],[.40,.33],[.415,.27],[.38,.236],[-.05,.232]],LATV=[[.475,.335],[.74,.352],[.80,.33],[.76,.262],[.50,.24]];
fre.area(FARO,'#f00',.03);fre.area(PARR,'#f00',.02);fre.area(BAJA,'#f00',.02);fre.area(LATV,'#f00',.02);
fre.linea([[0,.742],[.40,.742],[.47,.765]],4,'#0f0');fre.linea([[.0,.206],[.9,.206]],22,'#00f');
fre.linea([[.42,.565],[.60,.548],[.9,.55]],3.5,'#0f0',0,1);
// atrás
export const STOP=[[.485,.735],[.505,.925],[.70,.94],[.80,.925],[.868,.745],[.80,.728]];
tra.linea([[.655,1.05],[.648,.95],[.625,.925],[.625,.735],[.61,.655],[.56,.628],[0,.625]],5);
tra.linea([[0,.585],[.9,.592]],4);tra.linea([[.30,.585],[.285,.43],[0,.425]],5);tra.linea([[0,.225],[.9,.235]],60,'#00f');
tra.linea([[.53,.35],[.72,.355]],24,'#00f');
const TX={lat:tex(lat.c),top:tex(top_.c),fre:tex(fre.c),tra:tex(tra.c)};
// ---------- capas de color: stops y daños ----------
const colStop=mk(1024,1024,...FRE);{const g=colStop.g;g.globalCompositeOperation='source-over';g.clearRect(0,0,1024,1024);const pt=(p)=>{g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](colStop.X(q[0]),colStop.Y(q[1])));g.closePath()};
 colStop.area(STOP,'#7d0a0e',.03);g.save();pt(STOP);g.clip();
 const gr=g.createLinearGradient(0,colStop.Y(.94),0,colStop.Y(.73));gr.addColorStop(0,'#a50f14');gr.addColorStop(.6,'#7a070b');gr.addColorStop(1,'#4c0407');g.globalCompositeOperation='source-atop';g.fillStyle=gr;g.fillRect(0,0,1024,1024);
 for(let i=0;i<60;i++){g.fillStyle=i%2?'rgba(255,70,60,.07)':'rgba(0,0,0,.08)';g.fillRect(colStop.X(.46+i*.007),0,4,1024)}
 for(const[y,z,r]of[[.565,.85,.052],[.72,.848,.066]]){for(const[k,c]of[[1.08,'#3c0204'],[1,'#c1171b'],[.7,'#7d0a0d'],[.62,'#e4484a'],[.55,'#a81216']]){g.fillStyle=c;g.beginPath();g.arc(colStop.X(y),colStop.Y(z),r*k*colStop.esc,0,7);g.fill()}}
 g.fillStyle='#e9dede';g.fillRect(colStop.X(.505),colStop.Y(.772),colStop.esc*.1,colStop.esc*.018);g.fillStyle='#d8c2bf';g.fillRect(colStop.X(.65),colStop.Y(.772),colStop.esc*.17,colStop.esc*.018);
 g.fillStyle='#200203';g.fillRect(colStop.X(.621),0,colStop.esc*.007,1024);g.restore()}
const capa=()=>{const o=mk(4096,1229,...LAT);o.g.globalCompositeOperation='source-over';o.g.clearRect(0,0,4096,1229);return o};
const dD=capa(),dI=capa();
function mancha(o,x,z,rx,rz,n,cols,al){for(let i=0;i<n;i++){const a=az()*6.28,r=Math.sqrt(az());o.g.globalAlpha=al*(.3+az()*.7);o.g.fillStyle=cols[az()*cols.length|0];o.g.beginPath();o.g.ellipse(o.X(x+Math.cos(a)*r*rx),o.Y(z+Math.sin(a)*r*rz),1+az()*5,1+az()*4,az()*3,0,7);o.g.fill()}o.g.globalAlpha=1}
function raya(o,x0,z0,x1,z1,n,anc,col){for(let i=0;i<n;i++){o.g.globalAlpha=.35+az()*.6;o.g.strokeStyle=col[az()*col.length|0];o.g.lineWidth=1+az()*anc;const d=(az()-.5)*.022,s=az()*.5,e=.5+az()*.5;o.g.beginPath();o.g.moveTo(o.X(x0+(x1-x0)*s),o.Y(z0+(z1-z0)*s+d));o.g.lineTo(o.X(x0+(x1-x0)*e),o.Y(z0+(z1-z0)*e+d+(az()-.5)*.006));o.g.stroke()}o.g.globalAlpha=1}
const OX=['#5a2a10','#7c3b14','#94501d','#3b1c0c','#a8652c'],GR=['#6f6d69','#4c4b49','#8f8c86','#2d2d2d'];
// derecho: óxido en la punta del guardafango y manchas de la direccional
mancha(dD,1.262,.262,.05,.035,900,OX,.9);mancha(dD,1.225,.31,.014,.06,260,OX,.7);mancha(dD,1.285,.245,.03,.012,200,['#1d120b','#2b170c'],.9);
mancha(dD,1.155,.835,.012,.045,520,['#9a6231','#b07a45','#84502a'],.55);mancha(dD,1.122,.775,.008,.035,260,['#9a6231','#b07a45'],.5);
for(let i=0;i<90;i++)mancha(dD,1.3+az()*2.6,.35+az()*.45,.004,.003,2,GR,.5);
// izquierdo: puerta trasera, moldura, guardafango y bómper
raya(dI,2.36,.565,2.62,.578,34,3,['#8b8982','#b9b6ad','#6c6a65']);raya(dI,2.40,.53,2.56,.532,46,7,['#1c1c1c','#2f2f2f','#555']);
raya(dI,1.98,.555,2.30,.545,14,2,['#b4b1a8','#8f8c85']);raya(dI,3.08,.74,3.16,.80,26,2.4,GR);raya(dI,3.02,.55,3.08,.60,30,3,GR);raya(dI,3.95,.665,4.15,.655,46,6,GR);raya(dI,3.9,.565,4.1,.56,22,3,GR);raya(dI,2.08,.852,2.18,.856,12,2,GR);
for(let i=0;i<70;i++)mancha(dI,1.3+az()*2.6,.35+az()*.5,.004,.003,2,GR,.45);
const tdD=tex(dD.c,1),tdI=tex(dI.c,1),tSt=tex(colStop.c,1);
// ---------- carrocería ----------
const pos=dec(C.pos,Int16Array),nor=dec(C.nor,Int8Array),idx=dec(C.idx,Uint16Array),N=C.n;
const p2=new Float32Array(N*6),n2=new Float32Array(N*6),a2=new Float32Array(N*2),ab=dec(C.ao,Uint8Array),i2=new Uint32Array(idx.length*2);
for(let i=0;i<N;i++){const x=pos[i*3]/32767*5-L0,y=pos[i*3+1]/32767*5,z=pos[i*3+2]/32767*5,a=nor[i*3]/127,b=nor[i*3+1]/127,c=nor[i*3+2]/127;a2[i]=a2[i+N]=ab[i]/255;p2.set([x,z,y],i*3);n2.set([a,c,b],i*3);p2.set([x,z,-y],(i+N)*3);n2.set([a,c,-b],(i+N)*3)}
for(let i=0;i<idx.length;i+=3){i2[i]=idx[i];i2[i+1]=idx[i+2];i2[i+2]=idx[i+1];const j=idx.length+i;i2[j]=idx[i]+N;i2[j+1]=idx[i+1]+N;i2[j+2]=idx[i+2]+N}
const gC=new THREE.BufferGeometry();gC.setAttribute('position',new THREE.BufferAttribute(p2,3));gC.setAttribute('normal',new THREE.BufferAttribute(n2,3));gC.setAttribute('ao',new THREE.BufferAttribute(a2,1));gC.setIndex(new THREE.BufferAttribute(i2,1));
const sub=f=>{const o=[];for(let i=0;i<i2.length;i+=3){const a=i2[i]*3;if(f(p2[a]+L0,Math.abs(p2[a+2]),p2[a+1]))o.push(i2[i],i2[i+1],i2[i+2])}const g=new THREE.BufferGeometry();g.setAttribute('position',gC.attributes.position);g.setAttribute('normal',gC.attributes.normal);g.setAttribute('ao',gC.attributes.ao);g.setIndex(o);return g};
export const U={dano:{value:1},opaco:{value:1},stop:{value:0},techo:{value:0},fra:{value:0},fraC:{value:new THREE.Color('#0a0a0a')},osc:{value:0},luzIn:{value:1}};
const comun=`varying vec3 vP;varying vec3 vN0;varying float vAO;uniform float techo,fra,osc;uniform vec3 fraC;uniform sampler2D tLat,tTop,tFre,tTra,tDD,tDI,tSt;uniform float dano,opaco,stopL;
float hh(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.7)))*43758.5);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const enganchar=(m,frag)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tLat:{value:TX.lat},tTop:{value:TX.top},tFre:{value:TX.fre},tTra:{value:TX.tra},tDD:{value:tdD},tDI:{value:tdI},tSt:{value:tSt},dano:U.dano,opaco:U.opaco,stopL:U.stop,techo:U.techo,fra:U.fra,fraC:U.fraC,osc:U.osc,luzIn:U.luzIn});nitido(s);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float ao;varying float vAO;varying vec3 vP;varying vec3 vN0;').replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vN0=normal;vAO=ao;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+comun);frag(s)};return m};
export const pintura=enganchar(new THREE.MeshPhysicalMaterial({color:'#e8e6df',roughness:.42,clearcoat:1,clearcoatRoughness:.03}),s=>{s.fragmentShader=s.fragmentShader
 .replace('#include <map_fragment>',`
  float cx=vP.x+${L0.toFixed(1)},cz=vP.y,cy=abs(vP.z);vec3 M=vec3(0.);vec4 capa=vec4(0.);
  vec2 uL=vec2(cx/4.5,(cz-.15)/1.35),uT=vec2(cx/4.5,cy/.9),uF=vec2(cy/.9,(cz-.18)/.9);
  vec3 mL=texture2D(tLat,uL).rgb,mT=texture2D(tTop,uT).rgb,mF=texture2D(tFre,uF).rgb,mR=texture2D(tTra,uF).rgb;vec4 cS=texture2D(tSt,uF);
  vec4 dA=texture2D(tDD,uL),dB=texture2D(tDI,uL);
  {float ra=min(length(vec2(cx-.872,cz-.316)),length(vec2(cx-3.385,cz-.316)));if(ra<.338&&cy>.5)discard;}
  vec3 vn=normalize(vN0);float lado=step(.60,abs(vn.z));
  if(cx<.88){if(mF.r>.5)discard;M=mF;M.r=0.;if(vn.y>.55)M=max(M*step(cz,.77),mT*step(.2,cx));else if(lado>.5)M=max(M,mL);}
  else if(cx>3.9){float tr=step(.35,vn.x)+step(.2,vn.x)*step(cz,.95);M=mR*min(tr+step(4.05,cx),1.)*step(cz,1.03);if(vn.y>.6)M=max(M,mT);if(lado>.5)M=max(M,mL);capa=cS;float lim=cx-(4.10+(cz-.73)*.38);capa.a*=smoothstep(0.,.002,lim)*step(cz,.945);if(cz>.73&&cz<.94&&cy>.7&&lado>.5)M.g=max(M.g,(1.-smoothstep(.002,.004,abs(lim)))*step(.5,cS.a));}
  else M=lado>.5?mL:(vn.y>.12?mT:vec3(0.));
  float bajo=1.-smoothstep(.195,.215,cz);M.b=max(M.b,bajo);
  float tapa=0.;if(vP.z<0.){vec2 q=abs(vec2(cx-3.62,cz-.86))-vec2(.065,.06);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.025;tapa=(1.-smoothstep(.0015,.003,abs(d)))*lado;}M.g=max(M.g,tapa);
  if(M.r>.5)discard;float vid=0.,neg=clamp(M.b,0.,1.)*(1.-vid),jun=M.g*(1.-vid);
  vec4 dn=vP.z<0.?dA:dB;dn.a*=dano*step(.35,abs(vn.z));
  float pol=ns(vP*vec3(3.,5.,3.))*.6+ns(vP*vec3(21.,17.,23.))*.4;
  vec3 col=diffuseColor.rgb;col=mix(col,col*vec3(.90,.87,.79)*(.9+.12*pol),opaco*(.55+.45*smoothstep(.75,.25,cz)));
  col*=1.-.0*jun;col=mix(col,vec3(.012),jun*.93);col=mix(col,vec3(.016),neg);
  col=mix(col,mix(vec3(.010,.012,.014),vec3(.03,.028,.024),opaco*pol*.5),vid);
  {float tc=techo*step(1.12,cz)*step(.30,vn.y)*(1.-neg);col=mix(col,vec3(.008),tc);}
  {float a=smoothstep(.095,.097,cy)*(1.-smoothstep(.255,.257,cy))*step(.34,vn.y)*step(.62,cz);float b=lado*(smoothstep(.300,.302,cz)*(1.-smoothstep(.372,.374,cz))+smoothstep(.385,.387,cz)*(1.-smoothstep(.397,.399,cz)))*step(1.23,cx)*step(cx,3.03);float ff=fra<.5?0.:(fra<1.5?a:b);col=mix(col,fraC,ff*(1.-neg)*(1.-jun));}
  capa.rgb*=mix(1.,.22,osc);col=mix(col,dn.rgb,dn.a);col=mix(col,capa.rgb,capa.a);
  float pintado=(1.-vid)*(1.-neg)*(1.-capa.a)*(1.-dn.a);diffuseColor.rgb=col;`)
 .replace('#include <aomap_fragment>',`{float o=vAO;reflectedLight.indirectDiffuse*=o;reflectedLight.indirectSpecular*=mix(.25,1.,o);clearcoatSpecularIndirect*=mix(.30,1.,smoothstep(0.,.8,o));float ba=smoothstep(.75,.12,vP.y)*(.55-.45*normalize(vN0).y);reflectedLight.indirectDiffuse+=diffuseColor.rgb*neon*ba*.55;}`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.05,vid);roughnessFactor=mix(roughnessFactor,.6,neg);roughnessFactor=mix(roughnessFactor,.12,capa.a);roughnessFactor=mix(roughnessFactor,.9,dn.a);')
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {float hB=dot(capa.rgb,vec3(.5,.3,.2))*capa.a*.010-jun*.0022-dn.a*.0006+(ns(vP*430.)-.5)*.000018*pintado;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec2 dh=vec2(dFdx(hB),dFdy(hB));vec3 gr=sign(dt)*(dh.x*r1+dh.y*r2);normal=normalize(abs(dt)*normal-gr);}`)
 .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=mix(1.,.45,opaco*pintado)*(1.-neg*.8)*(1.-dn.a);material.clearcoatRoughness=max(material.clearcoatRoughness,opaco*pintado*(.16+.14*pol));')
 .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=capa.rgb*capa.a*stopL*mix(2.2,2.8,osc);')});
pintura.customProgramCacheKey=()=>'pint';malla(gC,pintura);
// vidrios
const gVid=sub((x,y,z)=>z>.9&&x>1.05&&x<3.95);
export const mVid=vidrio({c:'#020303',a:.93,a2:.55,f:'float cx=vP.x+2.2,cz=vP.y,cy=abs(vP.z);vec3 q=normalize(n);bool ld=abs(q.z)>.6;float m=ld?texture2D(tLat,vec2(cx/4.5,(cz-.15)/1.35)).r:(q.y>.12?texture2D(tTop,vec2(cx/4.5,cy/.9)).r:0.);if(m<.5)discard;float op_=(!ld&&cx<2.4)?opp:op'});
malla(gVid,mVid).renderOrder=4;
// interior visto por dentro
const forro=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.95,side:THREE.BackSide,envMapIntensity:.35});enganchar(forro,s=>{s.fragmentShader='uniform float luzIn;\n'+s.fragmentShader.replace('#include <map_fragment>',`float cx=vP.x+2.2,cz=vP.y,cy=abs(vP.z);if(cz<.5||cx<1.1||cx>3.95)discard;vec3 q=normalize(vN0);float m=abs(q.z)>.6?texture2D(tLat,vec2(cx/4.5,(cz-.15)/1.35)).r:(q.y>.12?texture2D(tTop,vec2(cx/4.5,cy/.9)).r:0.);if(m>.5)discard;diffuseColor.rgb=mix(vec3(.012),vec3(.17,.155,.125),smoothstep(.93,.96,cz))*luzIn;`)});forro.customProgramCacheKey=()=>'forro';malla(sub((x,y,z)=>x>1.05&&x<4&&z>.5),forro);
// piezas de material
const cromo=new THREE.MeshStandardMaterial({color:'#dfe2e4',metalness:1,roughness:.09}),negro=new THREE.MeshStandardMaterial({color:'#0c0d0e',roughness:.55}),brillo=lac({color:'#07080a',roughness:.3}),hueco=new THREE.MeshBasicMaterial({color:'#020202',side:THREE.DoubleSide});
export const lisa=lac({color:'#e8e6df',roughness:.42}),lisaEsp=lac({color:'#e8e6df',roughness:.42});
const piezas={};const grupo=n=>{const g=new THREE.Group();carro.add(g);return piezas[n]=g};
// tapa interior para que no se vea el aire
{for(const[w,h,x,y]of[[3.6,.07,.05,.265],[.80,.26,-1.35,.36],[.42,.26,1.64,.36]]){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,1.15),hueco);b.position.set(x,y,0);carro.add(b)}for(const x of[.872,3.385]){const o=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,1.14,40,1,true),hueco);o.geometry.rotateX(Math.PI/2);o.geometry.translate(0,.316,0);{const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++)if(a.getY(i)<.24)a.setY(i,.24)}o.position.set(x-L0,0,0);carro.add(o)}}
// contorno redondeado
const curva=(p,r=.02,n=7)=>{const o=[],L=p.length;for(let i=0;i<L;i++){const a=p[(i+L-1)%L],b=p[i],c=p[(i+1)%L],da=Math.hypot(a[0]-b[0],a[1]-b[1]),dc=Math.hypot(c[0]-b[0],c[1]-b[1]),q=Math.min(r,da/2.1,dc/2.1),s=[b[0]+(a[0]-b[0])/da*q,b[1]+(a[1]-b[1])/da*q],e=[b[0]+(c[0]-b[0])/dc*q,b[1]+(c[1]-b[1])/dc*q];for(let k=0;k<=n;k++){const t=k/n,u=1-t;o.push([u*u*s[0]+2*u*t*b[0]+t*t*e[0],u*u*s[1]+2*u*t*b[1]+t*t*e[1]])}}return o};
const pared=(p,r,d,mat,s,padre=carro)=>{const c=curva(p,r),v=[],ix=[];c.forEach(([y,z],i)=>{const x=FX(Math.abs(y),z);for(const k of[-.001,d]){const q=P(x+k,y,z,s);v.push(q.x,q.y,q.z)}const j=(i+1)%c.length;ix.push(i*2,j*2,i*2+1,j*2,j*2+1,i*2+1)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();mat=mat.clone();mat.side=THREE.DoubleSide;return malla(g,mat,padre)};
const tubo=(pts,r,mat,padre=carro,cerr=false,seg=0)=>malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,cerr,'centripetal'),seg||pts.length*4,r,10,cerr),mat,padre);
// fondo de una boca: placa que sigue la lata, hundida
const fondo=(p,r,d,mat,s,padre=carro)=>{const sh=new THREE.Shape(curva(p,r).map(q=>new THREE.Vector2(...q))),g=new THREE.ShapeGeometry(sh),a=g.attributes.position;const uv=[];for(let i=0;i<a.count;i++){const y=a.getX(i),z=a.getY(i),q=P(FX(Math.abs(y),z)+d,y,z,s);uv.push(y*s/.09,z/.09);a.setXYZ(i,q.x,q.y,q.z)}g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();mat.side=THREE.DoubleSide;return malla(g,mat,padre)};
const[ph,gh]=lienzo(128,222);gh.fillStyle='#030303';gh.fillRect(0,0,128,222);gh.strokeStyle='#26282a';gh.lineWidth=13;for(const[x,y]of[[64,37],[0,148],[128,148],[64,259],[64,-185+148]]){gh.beginPath();for(let k=0;k<=6;k++){const a=Math.PI/6+k*Math.PI/3;gh.lineTo(x+74*Math.cos(a),y+74*Math.sin(a))}gh.stroke()}
const panal=tex(ph,1);panal.wrapS=panal.wrapT=THREE.RepeatWrapping;panal.repeat.set(3,1.8);const mPan=new THREE.MeshStandardMaterial({map:panal,roughness:.6,bumpMap:panal,bumpScale:3});
const esp=p=>p.filter(q=>q[0]>=0).concat(p.filter(q=>q[0]>=0).reverse().map(q=>[-q[0],q[1]]));
const PC=[[-.405,.724],[.405,.724],[.385,.62],[.325,.522],[.24,.508],[-.24,.508],[-.325,.522],[-.385,.62]],BC=[[-.40,.33],[.40,.33],[.415,.27],[.38,.236],[-.38,.236],[-.415,.27]];
pared(PC,.02,.07,negro,1);fondo(PC,.02,.06,new THREE.MeshStandardMaterial({color:'#050505',roughness:.8}),1);pared(BC,.02,.06,negro,1);fondo(BC,.02,.04,mPan.clone(),1);
tubo(curva(PC,.02).map(([y,z])=>P(FX(Math.abs(y),z)-.001,y,z)),.0075,cromo,carro,true,400);
for(const[z,w]of[[.556,.335],[.597,.365],[.638,.378],[.679,.388]]){const o=[];for(let i=0;i<=30;i++){const y=(i/15-1)*w;o.push(P(FX(Math.abs(y),z)+.016,y,z))}const m=tubo(o,.0105,cromo,carro,false,60);}
const disco=(r,h,m,p=carro)=>{const o=malla(new THREE.CylinderGeometry(r,r,h,48),m,p);o.rotation.z=Math.PI/2;return o};
const emblema=(x,z,r,nx)=>{const g=new THREE.Group();g.position.set(x-L0,z,0);carro.add(g);const a=malla(new THREE.TorusGeometry(r,.007,12,48),cromo,g);a.rotation.y=Math.PI/2;const b=disco(r,.012,brillo,g);const c=malla(new THREE.TorusGeometry(r*.55,.004,10,40),cromo,g);c.rotation.y=Math.PI/2;c.position.x=nx*.007;return g};
emblema(FX(0,.63)-.004,.63,.066,-1);emblema(RX(0,.83)+.003,.83,.052,1);
// ---------- farolas ----------
export const lente=[];const luces=[];const cSup=(s)=>sub((x,y,z)=>x<.95&&y>.42&&z>.55&&z<.78);const gLen=cSup();
const mLen=s=>vidrio({c:'#000',a:0,f:`if(vP.z*${s}.<0.||texture2D(tFre,vec2(abs(vP.z)/.9,(vP.y-.18)/.9)).r<.5||vP.y<.55)discard;float op_=op`});
const mD=mLen(-1),mI=mLen(1);for(const m of[mD,mI])malla(gLen,m).renderOrder=5;
export function farola(der,neg){mD.uniforms.tinte.value.set(der?'#c9a94a':'#000');mD.uniforms.op.value=der?.58:0;caja.color.set(neg?'#0b0c0e':'#d5d8da');caja.metalness=neg?.3:1;caja.roughness=neg?.3:.2;bisel.color.set(neg?'#0d0e10':'#e2e4e6');bisel.metalness=neg?.3:1}
const tRib=(()=>{const[c,g]=lienzo(64,64);const k=g.createLinearGradient(0,0,0,64);k.addColorStop(0,'#000');k.addColorStop(.5,'#fff');k.addColorStop(1,'#000');g.fillStyle=k;g.fillRect(0,0,64,64);const t=tex(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,5);return t})();const caja=new THREE.MeshStandardMaterial({color:'#b9bdbf',metalness:1,roughness:.2,bumpMap:tRib,bumpScale:.5,side:THREE.DoubleSide}),bisel=new THREE.MeshStandardMaterial({color:'#e2e4e6',metalness:1,roughness:.12,side:THREE.DoubleSide}),mBul=new THREE.MeshPhysicalMaterial({color:'#cfd8de',roughness:.03,metalness:.1,clearcoat:1,emissive:'#f4f0e4',emissiveIntensity:0}),drl=new THREE.MeshStandardMaterial({color:'#dfe6ea',emissive:'#e8f1ff',emissiveIntensity:0,roughness:.3});
piezas.led=[];
for(const s of[1,-1]){fondo(FARO,.03,.085,caja,s);const w=pared(FARO,.03,.09,caja,s);w.material=caja;
 for(const[y,z,r]of[[.545,.655,.058],[.69,.668,.066]]){const x=FX(y,z)+(y>.6?.080:.050),pf=[];for(let i=0;i<=14;i++){const t=i/14;pf.push(new THREE.Vector2(r*(.32+.68*t),-.045*(1-t*t)))}const g=new THREE.Group();g.position.copy(P(x,y,z,s));g.rotation.z=Math.PI/2;carro.add(g);
  malla(new THREE.LatheGeometry(pf,44),bisel,g);const e=malla(new THREE.SphereGeometry(r*.47,32,20),mBul,g);e.position.y=-.03;e.scale.y=.7;const t=malla(new THREE.TorusGeometry(r,.0045,10,48),bisel,g);t.rotation.x=Math.PI/2;
  }
 // tomas laterales del bómper
 pared(LATV,.02,.05,negro,s);fondo(LATV,.02,.035,mPan.clone(),s);
 const am=new THREE.MeshPhysicalMaterial({color:'#c4560c',roughness:.2,clearcoat:1}),q=[];for(let i=0;i<=12;i++){const y=.50+i*.0225;q.push(P(FX(y,.336+.0)+.012,y,.322+i*.0014,s))}tubo(q,.007,am);}
// exploradoras
{const g=grupo('explo');const mE=new THREE.MeshPhysicalMaterial({color:'#e9eef0',roughness:.06,metalness:.3,clearcoat:1,emissive:'#fff3d6',emissiveIntensity:0});piezas.mE=mE;for(const s of[1,-1]){const y=.60,z=.288,o=new THREE.Group();o.position.copy(P(FX(y,z)+.018,y,z,s));o.rotation.z=Math.PI/2;g.add(o);malla(new THREE.LatheGeometry([[.012,-.03],[.03,-.012],[.038,0],[.042,.004],[.044,0]].map(a=>new THREE.Vector2(...a)),40),bisel,o);const e=malla(new THREE.SphereGeometry(.037,28,16),mE,o);e.scale.y=.28}}
// ---------- placas ----------
{const[c,g]=lienzo(660,320);g.fillStyle='#f2b90c';g.beginPath();g.roundRect(0,0,660,320,26);g.fill();g.strokeStyle='#17150e';g.lineWidth=9;g.beginPath();g.roundRect(12,12,636,296,20);g.stroke();g.fillStyle='#17150e';g.textAlign='center';g.font='700 178px "Arial Narrow",Arial,sans-serif';g.fillText('JETTA',330,205,560);g.font='700 50px Arial,sans-serif';g.fillText('BARRANQUILLA',330,278,470);
 const m=new THREE.MeshStandardMaterial({map:tex(c,1),roughness:.4});const pl=(x,z,r,inc)=>{const o=new THREE.Group();o.position.set(x-L0,z,0);o.rotation.y=r;o.rotation.order='YXZ';o.rotation.x=inc;carro.add(o);malla(new THREE.BoxGeometry(.35,.175,.012),negro,o);const f=malla(new THREE.PlaneGeometry(.33,.16),m,o);f.position.z=.0066};
 pl(FX(0,.42)-.012,.415,-Math.PI/2,0);pl(RX(0,.505)+.008,.505,Math.PI/2,0)}
// letreros cromados de atrás
{const let_=(t,y,w)=>{const[c,g]=lienzo(512,96);g.font='italic 800 78px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(t,256,50,500);const m=new THREE.MeshStandardMaterial({color:'#a9adb0',metalness:1,roughness:.2,alphaMap:tex(c),transparent:true,depthWrite:false});const o=malla(new THREE.PlaneGeometry(w,w*.1875),m);o.position.copy(P(RX(Math.abs(y),.70)+.007,y,.695));o.rotation.y=Math.PI/2-Math.sign(y)*Math.atan((RX(.42,.695)-RX(.58,.695))/.16)};let_('JETTA',.50,.17);let_('CLÁSICO',-.50,.19)}
// ---------- detalles laterales ----------
const tira=(x0,x1,z,alto,sal,mat,s,padre=carro,zf=0)=>{const n=Math.ceil((x1-x0)/.03),pf=[[0,-.5],[.55,-.5],[.9,-.36],[1,-.1],[1,.1],[.9,.36],[.55,.5],[0,.5]],v=[],ix=[];for(let i=0;i<=n;i++){const t=i/n,x=x0+(x1-x0)*t,e=Math.min(1,Math.min(t,1-t)*n/1.6),zz=z+zf*(x-x0);for(const[a,b]of pf){const q=P(x,SY(x,zz+b*alto)-.002+a*sal*(.15+.85*Math.sqrt(e)),zz+b*alto*(.75+.25*e),s);v.push(q.x,q.y,q.z)}}
 for(let i=0;i<n;i++)for(let k=0;k<7;k++){const a=i*8+k,b=a+8;s>0?ix.push(a,b,a+1,b,b+1,a+1):ix.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();return malla(g,mat,padre)};
const cajaR=(w,h,d,r)=>{const s=new THREE.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:4,curveSegments:8});g.translate(0,0,-d/2);return g};
for(const s of[1,-1]){tira(1.345,2.295,.535,.036,.011,lisa,s);tira(2.34,2.965,.535,.036,.011,lisa,s);tira(3.86,4.12,.565,.034,.010,lisa,s);
 for(const x of[2.125,2.975]){const o=malla(cajaR(.185,.026,.014,.012),lisa);o.position.copy(P(x,SY(x,.85)+.022,.85,s));for(const k of[-.075,.075]){const q=malla(new THREE.SphereGeometry(.014,14,10),lisa);q.position.copy(P(x+k,SY(x,.85)+.006,.85,s))}}
 const dr=malla(new THREE.SphereGeometry(1,24,14),new THREE.MeshPhysicalMaterial({color:'#d9dcdc',roughness:.12,clearcoat:1}));dr.scale.set(.034,.014,.006);dr.position.copy(P(1.15,SY(1.15,.80)+.001,.80,s));
 // espejo
 const e=new THREE.Group();e.position.copy(P(1.575,.945,1.012,s));carro.add(e);const g=new THREE.SphereGeometry(1,48,32),a=g.attributes.position;for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i);const f=v=>Math.sign(v)*Math.pow(Math.abs(v),.62);x=f(x);y=f(y);z=f(z);if(x>.55)x=.55+(x-.55)*.1;a.setXYZ(i,x*.085,y*.072*(1-.10*z*s),z*.112)}g.computeVertexNormals();malla(g,lisaEsp,e);
 const vi=malla(cajaR(.185,.112,.002,.035),new THREE.MeshStandardMaterial({color:'#9fb0ba',metalness:1,roughness:.04}),e);vi.rotation.y=Math.PI/2;vi.position.x=.052;
 const br=malla(cajaR(.12,.045,.13,.015),negro,e);br.position.set(.0,-.062,-s*.12);br.rotation.x=s*.25;
 const vl=malla(new THREE.ShapeGeometry(new THREE.Shape([[1.45,.968],[1.625,.985],[1.625,1.115]].map(q=>new THREE.Vector2(...q))),2),negro);{const a=vl.geometry.attributes.position;for(let i=0;i<a.count;i++){const q=P(a.getX(i),SY(a.getX(i),a.getY(i))+.006,a.getY(i),s);a.setXYZ(i,q.x,q.y,q.z)}vl.geometry.computeVertexNormals();vl.material=negro.clone();vl.material.side=THREE.DoubleSide}}
// limpiabrisas y antena
for(const[y0,y1]of[[-.52,.08],[.02,.58]]){const o=[];for(let i=0;i<=10;i++){const y=y0+(y1-y0)*i/10,x=1.235+.1*(Math.abs(y)/.66)**2+.012*i/10*3;o.push(P(x,Math.abs(y),TZ(x,Math.abs(y))+.012,Math.sign(y)||1))}tubo(o,.006,negro)}
{const gA=grupo('antena'),b=P(2.93,0,TZ(2.93,0));tubo([b,new V3(b.x+.06,b.y+.055,0),new V3(b.x+.15,b.y+.13,0)],.0035,negro,gA);const o=malla(new THREE.SphereGeometry(.02,16,10),negro,gA);o.position.copy(b);o.scale.set(1.5,.8,.8)}
// ---------- rines y llantas ----------
const[tl,gt]=lienzo(1024,256);gt.fillStyle='#8a8a8a';gt.fillRect(0,0,1024,256);gt.fillStyle='#222';for(const y of[104,120,136,152])gt.fillRect(0,y,1024,4);for(let i=0;i<64;i++)for(const[a,b,d]of[[88,102,5],[156,170,-5],[124,134,3]]){gt.beginPath();gt.moveTo(i*16,a);gt.lineTo(i*16+4,a);gt.lineTo(i*16+4+d,b);gt.lineTo(i*16+d,b);gt.fill()}gt.fillStyle='#9a9a9a';for(const y of[30,52,204,226])gt.fillRect(0,y,1024,3);
const tDib=tex(tl);tDib.wrapS=THREE.RepeatWrapping;tDib.repeat.set(2,1);
const goma=new THREE.MeshStandardMaterial({color:'#17181a',roughness:.86,bumpMap:tDib,bumpScale:6}),disM=new THREE.MeshStandardMaterial({color:'#8d9092',metalness:.95,roughness:.34}),pinza=new THREE.MeshStandardMaterial({color:'#3a3c3e',metalness:.6,roughness:.5});
const mRin=lac({color:'#b9bcbe',metalness:.85,roughness:.42}),mPinza=lac({color:'#3a3c3e',roughness:.5});
const[rs,gs]=lienzo(512,512);gs.fillStyle='#777';gs.fillRect(0,0,512,512);
const[tx,gx]=lienzo(1024,1024);gx.fillStyle='#808080';gx.fillRect(0,0,1024,1024);gx.translate(512,512);gx.strokeStyle='#9c9c9c';gx.lineWidth=4;for(const r of[372,388,482]){gx.beginPath();gx.arc(0,0,r,0,7);gx.stroke()}gx.strokeStyle='#727272';gx.lineWidth=2;for(let i=0;i<180;i++){const a=i*Math.PI/90;gx.beginPath();gx.moveTo(Math.cos(a)*484,Math.sin(a)*484);gx.lineTo(Math.cos(a)*506,Math.sin(a)*506);gx.stroke()}gx.fillStyle='#d2d2d2';gx.textAlign='center';gx.textBaseline='middle';for(const[t,a0,z]of[['RADIAL TUBELESS',0,46],['205/55 R16 91V',Math.PI,50]]){gx.font='800 '+z+'px Arial';const p=.1;[...t].forEach((l,i)=>{gx.save();gx.rotate(a0+(i-(t.length-1)/2)*p);gx.translate(0,-434);gx.fillText(l,0,0);gx.restore()})}
const cost=new THREE.MeshStandardMaterial({color:'#1b1c1d',roughness:.72,bumpMap:tex(tx),bumpScale:5,envMapIntensity:.55});
function rin(tipo){const g=new THREE.Group(),R=tipo=='nuevo'?.216:.2035,Rt=.316;
 const ll=[[R-.004,-.092],[R+.012,-.103],[R+.05,-.110],[Rt-.03,-.106],[Rt-.008,-.092],[Rt-.001,-.07],[Rt,0],[Rt-.001,.07],[Rt-.008,.092],[Rt-.03,.106],[R+.05,.110],[R+.012,.103],[R-.004,.092]];
 malla(new THREE.LatheGeometry(new THREE.SplineCurve(ll.map(a=>new THREE.Vector2(...a))).getPoints(60),72),goma,g);
 malla(new THREE.LatheGeometry([[R-.02,-.09],[R-.03,-.05],[R-.028,.05],[R-.012,.085],[R+.004,.098],[R+.009,.096],[R+.005,.088]].map(a=>new THREE.Vector2(...a)),72),(()=>{const m=lac({color:'#777',metalness:.8,roughness:.4});m.side=THREE.DoubleSide;g.userData.b=m;return m})(),g);
 {const q=new THREE.RingGeometry(R+.022,.306,96,6),a=q.attributes.position;for(let i=0;i<a.count;i++){const r=Math.hypot(a.getX(i),a.getY(i)),t=(r-R-.022)/(.306-R-.022);a.setZ(i,.1085+.0035*Math.sin(t*Math.PI)-.016*Math.pow(t,4)-.005*Math.pow(1-t,3))}q.computeVertexNormals();q.rotateX(-Math.PI/2);malla(q,cost,g)}
 const n=tipo=='nuevo'?10:6,sh=new THREE.Shape();sh.absarc(0,0,R-.004,0,Math.PI*2);
 for(let i=0;i<n;i++){const a=i/n*Math.PI*2+Math.PI/n,ro=R-.022,ri=tipo=='nuevo'?.062:.088,so=tipo=='nuevo'?.0095:.030,si=tipo=='nuevo'?.0075:.026,h=new THREE.Path(),pt=[];const m=Math.PI/n,ao=m-Math.asin(so/ro),ai=m-Math.asin(si/ri);
  for(let k=0;k<=12;k++){const t=-ao+2*ao*k/12;pt.push([ro*Math.cos(a+t),ro*Math.sin(a+t)])}for(let k=0;k<=8;k++){const t=ai-2*ai*k/8;pt.push([ri*Math.cos(a+t),ri*Math.sin(a+t)])}
  const c=curva(pt,.012,3);h.setFromPoints(c.map(q=>new THREE.Vector2(...q)));sh.holes.push(h)}
 const cen=new THREE.Path();cen.absarc(0,0,.029,0,Math.PI*2);sh.holes.push(cen);
 const ge=new THREE.ExtrudeGeometry(sh,{depth:.022,bevelEnabled:true,bevelSize:.005,bevelThickness:.006,bevelSegments:4,curveSegments:64});const a=ge.attributes.position;for(let i=0;i<a.count;i++){const r=Math.hypot(a.getX(i),a.getY(i))/R;a.setZ(i,a.getZ(i)+(tipo=='nuevo'?-.030*(1-r)**1.0:.012*(1-r*r)-.004))}ge.computeVertexNormals();ge.rotateX(-Math.PI/2);ge.translate(0,.058,0);const cara=malla(ge,mRin,g);
 const y0=tipo=='nuevo'?.056:.088;
 if(tipo!='nuevo')for(let i=0;i<6;i++)for(const k of[-.013,.013]){const b=malla(new THREE.BoxGeometry(.098,.0025,.0028),negro,g),t=i/6*6.2832,r=.135;b.rotation.y=-t;b.position.set(r*Math.cos(t)-k*Math.sin(t),.0905+.0035,r*Math.sin(t)+k*Math.cos(t));b.rotation.z=0}
 for(let i=0;i<5;i++){const b=malla(new THREE.CylinderGeometry(.0085,.0085,.012,6),pinza,g),t=i/5*6.283;b.position.set(.05*Math.cos(t),y0+.006,.05*Math.sin(t))}
 const tp=malla(new THREE.CylinderGeometry(.028,.03,.014,32),mRin,g);tp.position.y=y0;tp.name='tapa';const t2=malla(new THREE.CylinderGeometry(.021,.021,.004,32),brillo,g);t2.position.y=y0+.008;t2.name='tapa';
 const d=malla(new THREE.CylinderGeometry(.14,.14,.02,56),disM,g);d.position.y=.018;const cu=malla(new THREE.CylinderGeometry(.075,.075,.05,32),pinza,g);cu.position.y=.03;const pz=malla(cajaR(.075,.15,.07,.022),mPinza,g);pz.rotation.x=Math.PI/2;pz.position.set(.122,.026,0);
 const fo=new THREE.Mesh(new THREE.CircleGeometry(R-.02,40),hueco);fo.rotation.x=-Math.PI/2;fo.position.y=-.03;g.add(fo);return g}
const ruedas={orig:grupo('orig'),nuevo:grupo('nuevo')};for(const t in ruedas){for(const[x,y]of[[.872,.752],[3.385,.748]])for(const s of[1,-1]){const o=rin(t);o.position.set(x-L0,.316,y*s);o.rotation.x=s*Math.PI/2;o.rotation.y=(x+s)*1.3;ruedas[t].add(o);if(t=='orig'&&x<1&&s>0)piezas.sinTapa=o.children.filter(k=>k.name=='tapa')}}
const barr=ruedas.orig.children.concat(ruedas.nuevo.children).map(o=>o.userData.b);
export function rines(t,cr='#b08a3c'){ruedas.orig.visible=t!='nuevo';ruedas.nuevo.visible=t=='nuevo';const k={gastado:['#a9a7a1',.45,.6],plata:['#e2e5e7',.8,.24],negro:['#0b0c0e',.35,.24],grafito:['#4b5056',.8,.3],otro:[cr,.55,.3],nuevo:['#6b7077',.85,.26]}[t]||['#a9a7a1',.45,.6];for(const m of[mRin,...barr]){m.color.set(k[0]);if(barr.includes(m))m.color.multiplyScalar(.35);m.metalness=k[1];m.roughness=k[2];m.clearcoat=t=='gastado'?0:.9}piezas.sinTapa.forEach(o=>o.visible=t!='gastado')}
// ---------- alerones ----------
const perfil=(pts,f,ym,mat,g,n=60)=>{const v=[],ix=[],m=pts.length;for(let i=0;i<=n;i++){const y=(i/n*2-1)*ym;for(const p of pts){const q=f(y,p,Math.abs(y)/ym);v.push(q.x,q.y,q.z)}}for(let i=0;i<n;i++)for(let k=0;k<m;k++){const a=i*m+k,b=i*m+(k+1)%m,c=a+m,d=b+m;ix.push(a,c,b,b,c,d)}
 for(const i of[0,n])for(let k=1;k<m-1;k++)i?ix.push(i*m,i*m+k,i*m+k+1):ix.push(0,k+1,k);const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(v,3));ge.setIndex(ix);ge.computeVertexNormals();const M=lac({color:'#e8e6df',roughness:.42});M.side=THREE.DoubleSide;malla(ge,M,g);return M};
const suave=(p,n=40)=>new THREE.CatmullRomCurve3(p.map(a=>new V3(a[0],a[1],0)),true,'centripetal').getPoints(n).slice(0,-1).map(a=>[a.x,a.y]);
const borde=y=>RX(Math.min(Math.abs(y),.62),.93)-.012;
const gl=grupo('labio');const mL1=perfil(suave([[-.11,-.004],[-.06,.012],[-.015,.034],[.012,.045],[.018,.04],[.010,.016],[.0,-.006]]),(y,p,t)=>{const k=1-Math.pow(t,6)*.75,x=borde(y)-.03+p[0]*(1-.35*t*t),yy=Math.abs(y);return P(x,yy,TZ(Math.min(x,borde(y)-.055),yy)+p[1]*k,Math.sign(y)||1)},.635,lisa,gl);
const ga=grupo('alto');const mL2=perfil(suave([[-.105,.0],[-.09,.013],[-.03,.022],[.05,.024],[.085,.034],[.09,.028],[.05,.004],[-.03,-.007],[-.09,-.008]]),(y,p,t)=>{const x=borde(0)-.085-.06*t*t+p[0]*(1-.12*t*t),b=.135-.0*t-.115*Math.max(0,(t-.80)/.2)**2.2;return P(x,Math.abs(y),TZ(borde(0)-.12,0)+b+p[1],Math.sign(y)||1)},.655,lisa,ga);
{const f=malla(new THREE.BoxGeometry(.008,.008,.34),new THREE.MeshStandardMaterial({color:'#7d0a0e',emissive:'#ff1a1a',emissiveIntensity:.2}),ga);f.position.copy(P(borde(0)+.0,0,TZ(borde(0)-.12,0)+.155));piezas.tercer=f.material}
// ---------- estribos y labio delantero ----------
{const g=grupo('estribos');for(const s of[1,-1]){const n=60,pf=[[-.03,.275],[.004,.268],[.020,.245],[.030,.205],[.026,.168],[.0,.160],[-.06,.165]],v=[],ix=[];for(let i=0;i<=n;i++){const t=i/n,x=1.235+t*1.785,e=Math.min(1,Math.min(t,1-t)*n/4);for(const[a,z]of pf){const q=P(x,SY(x,.27)-.004+a*(a>0?e:1),z,s);v.push(q.x,q.y,q.z)}}for(let i=0;i<n;i++)for(let k=0;k<6;k++){const a=i*7+k,b=a+7;s>0?ix.push(a,a+1,b,b,a+1,b+1):ix.push(a,b,a+1,b,b+1,a+1)}const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(v,3));ge.setIndex(ix);ge.computeVertexNormals();const m=lisa;const M=lac({color:'#e8e6df',roughness:.42});M.side=THREE.DoubleSide;malla(ge,M,g);(piezas.lisos??=[]).push(M)}}


// ---------- borde de los arcos ----------
{const M=lac({color:'#e8e6df',roughness:.42});M.side=THREE.DoubleSide;const Mn=new THREE.MeshStandardMaterial({color:'#0a0a0a',roughness:.95,side:THREE.DoubleSide,envMapIntensity:.2});for(const s of[1,-1])for(const ax of[.872,3.385]){const mk_=(pr,mat)=>{const v=[],ix=[],n=96,m=pr.length;for(let i=0;i<=n;i++){const t=-.34+(Math.PI+.68)*i/n,c=Math.cos(t),q=Math.sin(t),r0=.3375,z0=.316+r0*q;const y=SY(ax+r0*c,Math.max(z0,.2));for(const[dr,dy]of pr){const w=P(ax+(r0+dr)*c,y+dy,.316+(r0+dr)*q,s);v.push(w.x,Math.max(w.y,.185),w.z)}}for(let i=0;i<n;i++)for(let k=0;k<m-1;k++){const a=i*m+k,b=a+m;ix.push(a,b,a+1,b,b+1,a+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();malla(g,mat)};
 mk_([[.004,.0005],[.0,.0012],[-.003,-.001],[-.004,-.006],[-.004,-.026]],M);mk_([[-.004,-.026],[.012,-.03],[.02,-.26]],Mn)}piezas.lisos.push(M)}
// ---------- mejoras de adelante, atrás y lados ----------
const barrido=(f,pr,n,mat,g,cierra)=>{const v=[],ix=[],m=pr.length;for(let i=0;i<=n;i++)for(const p of pr){const q=f(i/n,p);v.push(q.x,q.y,q.z)}for(let i=0;i<n;i++)for(let k=0;k<m-(cierra?0:1);k++){const a=i*m+k,b=i*m+(k+1)%m,c=a+m,d=b+m;ix.push(a,c,b,b,c,d)}const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(v,3));ge.setIndex(ix);ge.computeVertexNormals();mat.side=THREE.DoubleSide;return malla(ge,mat,g)};
const nBri=lac({color:'#08090a',roughness:.35}),nMat=new THREE.MeshStandardMaterial({color:'#141516',roughness:.62});
// contorno del bómper visto desde arriba: de un arco de rueda al otro
const contorno=(F,ym,xs,z)=>{const m=[];for(let i=0;i<=40;i++){const y=ym*i/40;m.push([F(y,z),y])}const x0=m[40][0],y0=m[40][1],d=y0-SY(x0,z);for(let i=1;i<=24;i++){const t=i/24,x=x0+(xs-x0)*t;m.push([x,SY(x,z)+d*Math.max(0,1-t*3)])}
 let L=[0];for(let i=1;i<m.length;i++)L.push(L[i-1]+Math.hypot(m[i][0]-m[i-1][0],m[i][1]-m[i-1][1]));const T=L[L.length-1],sg=xs>x0?1:-1;
 const pt=u=>{const q=Math.min(Math.max(u,0),1)*T;let i=1;while(i<L.length-1&&L[i]<q)i++;const k=(q-L[i-1])/(L[i]-L[i-1]||1);return[m[i-1][0]+(m[i][0]-m[i-1][0])*k,m[i-1][1]+(m[i][1]-m[i-1][1])*k]};
 return u=>{const a=Math.abs(u),p=pt(a),b=pt(a-.02),c=pt(a+.02),dx=c[0]-b[0],dy=c[1]-b[1],l=Math.hypot(dx,dy)||1;let nx=-dy/l*sg,ny=dx/l*sg;if(a<.02){nx=-sg;ny=0}return{x:p[0],y:p[1],nx,ny,s:u<0?-1:1}}};
const cDel=contorno(FX,.74,.535,.245),cTra=contorno(RX,.70,3.735,.30);
const falda=(c,pr,mat,g,u0=1,af=.10,n=150)=>barrido((t,[a,z,k=0])=>{const u=(t*2-1)*u0,q=c(u),e=Math.min(1,(1-Math.abs(t*2-1))/af),o=a>0?a*(.12+.88*Math.sqrt(e)):a;return P(q.x+q.nx*(o+k*Math.abs(u)),q.y+q.ny*(o+k*Math.abs(u)),z,q.s)},pr,n,mat,g);
// lips
{const g=grupo('lip_gli');falda(cDel,[[-.012,.268],[.008,.264],[.018,.246],[.024,.218],[.034,.192],[.042,.177],[.038,.166],[.0,.163],[-.05,.170]],nBri,g,.985,.05)}
{const g=grupo('lip_split');falda(cDel,[[-.05,.200],[.0,.198],[.058,.187],[.064,.182],[.058,.176],[-.06,.176]],nBri,g,.80,.16);for(const s of[1,-1]){const q=cDel(.70),f=new THREE.Shape([[0,0],[.12,0],[.115,.055],[.075,.062]].map(a=>new THREE.Vector2(...a))),e=malla(new THREE.ExtrudeGeometry(f,{depth:.006,bevelEnabled:false}),nBri,g);e.position.copy(P(q.x+q.nx*.045,q.y+q.ny*.045,.183,s));e.rotation.y=-s*Math.atan2(cDel(.76).y-q.y,cDel(.76).x-q.x)}for(const y of[.26,-.26]){tubo([P(FX(.26,.27)-.002,Math.abs(y),.262,Math.sign(y)),P(FX(.26,.27)-.045,Math.abs(y),.192,Math.sign(y))],.004,cromo,g,false,6)}}
falda(cDel,[[-.02,.212],[.010,.210],[.020,.200],[.022,.186],[.012,.178],[-.02,.180]],nMat,grupo('lip_fino'),.95,.05);
// estribos: además del tipo original
const cEst=s=>t=>{const x=1.232+t*1.79;return[x,SY(x,.27)-.003,s]};
{const g=grupo('est_gli'),M=lac({color:'#e8e6df',roughness:.42});piezas.lisos.push(M);for(const s of[1,-1]){const f=cEst(s),B=(pr,m)=>barrido((t,[a,z])=>{const[x,y]=f(t),e=Math.min(1,Math.min(t,1-t)/.05),w=a>0?a*(.25+.75*Math.sqrt(e))*(1+.35*Math.max(0,(t-.72)/.28)):a;return P(x,y+w,z+(t>.80?.018*Math.pow((t-.80)/.2,2):0),s)},pr,70,m,g);B([[-.02,.300],[.006,.296],[.020,.280],[.030,.250],[.046,.222],[.050,.205],[.040,.196]],M);B([[.044,.200],[.054,.190],[.050,.170],[.0,.162],[-.07,.165]],nBri)}}
{const g=grupo('est_filo');for(const s of[1,-1]){const f=cEst(s);barrido((t,[a,z])=>{const[x,y]=f(t),e=Math.min(1,Math.min(t,1-t)/.07);return P(x,y+(a>0?a*e:a),z,s)},[[-.05,.198],[.0,.196],[.052,.187],[.058,.182],[.052,.176],[-.06,.176]],60,nBri,g)}}
// alerones
const tapa=(y,d)=>TZ(borde(0)-.04-d,Math.min(Math.abs(y),.62));
falda;perfil([[-.055,.001],[-.03,.006],[.0,.017],[.006,.016],[.002,.005],[-.02,-.002]],(y,p,t)=>{const x=borde(y)-.03+p[0],yy=Math.abs(y);return P(x,yy,TZ(Math.min(x,borde(y)-.055),yy)+p[1]*(1-Math.pow(t,8)*.8),Math.sign(y)||1)},.63,nBri,grupo('fino'));
{const g=grupo('fabrica'),m=perfil(suave([[-.115,.010],[-.075,.030],[-.01,.048],[.045,.062],[.052,.056],[.035,.034],[-.02,.020],[-.09,.004]]),(y,p,t)=>{const x=borde(0)-.055-.085*t*t+p[0]*(1-.25*t*t),yy=Math.abs(y),al=.030*(1-Math.pow(t,5)),k=1-Math.pow(t,7)*.45;return P(x,yy,tapa(y,.06)+al+p[1]*k-(t>.86?(t-.86)*.12:0),Math.sign(y)||1)},.64,lisa,g);piezas.lisos.push(m);const f=malla(new THREE.BoxGeometry(.006,.007,.30),new THREE.MeshStandardMaterial({color:'#7d0a0e',emissive:'#ff1a1a',emissiveIntensity:.2}),g);f.position.copy(P(borde(0)-.010,0,tapa(0,.06)+.073));piezas.tercer2=f.material}
{const g=grupo('vidrio'),m=perfil(suave([[-.10,.004],[-.05,.024],[.03,.036],[.115,.030],[.118,.020],[.03,.012],[-.05,.0]]),(y,p,t)=>{const x=3.075-.075*t*t+p[0]*(1-.2*t*t),yy=Math.abs(y);const zb=TZ(3.0-.07*t*t,yy)-.02;return P(x,yy,Math.max(zb-Math.max(0,p[0])*.22+p[1],TZ(Math.min(x,3.35),yy)+.004),Math.sign(y)||1)},.50,lisa,g);piezas.lisos.push(m)}
// difusores
falda(cTra,[[-.012,.352],[.004,.348],[.010,.325],[.012,.27],[.008,.225],[-.02,.198],[-.07,.190]],nMat,grupo('dif_disc'),.66,.10);
{const g=grupo('dif_alet');falda(cTra,[[-.012,.372],[.006,.366],[.014,.345],[.017,.315],[.016,.26],[.008,.212],[-.02,.184],[-.10,.172]],nBri,g,.70,.10);for(const y of[-.36,-.18,0,.18,.36]){const f=new THREE.Shape([[-.08,.0],[.060,.0],[.064,.030],[.030,.150],[-.02,.155]].map(a=>new THREE.Vector2(...a))),e=malla(new THREE.ExtrudeGeometry(f,{depth:.007,bevelEnabled:true,bevelSize:.0015,bevelThickness:.0015,bevelSegments:2}),nBri,g);e.position.copy(P(RX(Math.abs(y),.28)-.004,Math.abs(y),.170,Math.sign(y)||1))}}
// puntas de escape, del lado izquierdo
{const ac=new THREE.MeshStandardMaterial({color:'#d8dadc',metalness:1,roughness:.12,side:THREE.DoubleSide});const punta=(g,y,k,ex=1)=>{const o=malla(new THREE.LatheGeometry([[.026,-.20],[.034,-.12],[.041,.0],[.0425,.02],[.0405,.025],[.0365,.019],[.034,-.02],[.031,-.16]].map(a=>new THREE.Vector2(a[0]*k,a[1])),52),ac,g);o.rotation.z=-Math.PI/2;o.scale.set(1,1,ex);o.position.copy(P(RX(y,.28)+.012,y,.232));const f=malla(new THREE.CircleGeometry(.032*k,32),hueco,g);f.rotation.y=Math.PI/2;f.scale.x=ex;f.position.copy(P(RX(y,.28)-.12,y,.232))};
 const a=grupo('esc_doble');punta(a,.455,1);punta(a,.555,1);punta(grupo('esc_una'),.50,1.02,1.55)}
// tira LED bajo la farola
const mLed=new THREE.MeshBasicMaterial({color:'#fff'});{const g=grupo('led');for(const s of[1,-1]){const q=[];for(const[y,z]of[[.46,.655],[.475,.605],[.52,.592],[.60,.586],[.70,.588],[.765,.625]])q.push(P(FX(y,z)+.006,y,z,s));tubo(q,.0052,mLed,g,false,60)}}
// neón: tubos por debajo
const mNeo=new THREE.MeshBasicMaterial({color:'#000'});{const g=grupo('neon');for(const s of[1,-1]){const o=malla(new THREE.CylinderGeometry(.008,.008,1.6,8),mNeo,g);o.rotation.z=Math.PI/2;o.position.copy(P(2.12,.70,.185,s))}for(const x of[.35,4.0]){const o=malla(new THREE.CylinderGeometry(.008,.008,1.0,8),mNeo,g);o.rotation.x=Math.PI/2;o.position.copy(P(x,0,.19))}}
// aleta de tiburón
{const g=grupo('aleta'),v=[],ix=[],n=30,m=12;for(let i=0;i<=n;i++){const t=i/n,x=2.86+t*.17,h=.062*Math.pow(Math.sin(Math.min(1,t*1.12)*Math.PI*.5),1.5)*(t>.86?1-Math.pow((t-.86)/.14,2)*.55:1),w=.030*Math.sin(Math.PI*(.12+.80*t))+.002;for(let k=0;k<=m;k++){const a=Math.PI*k/m,c=Math.cos(a),y=w*Math.sign(c)*Math.pow(Math.abs(c),2.2),z=TZ(x,0)-.006+h*Math.pow(Math.sin(a),.8);const q=P(x,Math.abs(y),z,Math.sign(y)||1);v.push(q.x,q.y,q.z)}}
 for(let i=0;i<n;i++)for(let k=0;k<m;k++){const a=i*(m+1)+k,b=a+m+1;ix.push(a,a+1,b,b,a+1,b+1)}for(let k=1;k<m;k++)ix.push(n*(m+1),n*(m+1)+k,n*(m+1)+k+1);const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(v,3));ge.setIndex(ix);ge.computeVertexNormals();const M=lac({color:'#08090a',roughness:.35});M.side=THREE.DoubleSide;malla(ge,M,g)}
// luz de ambiente adentro
const mAmb=new THREE.MeshBasicMaterial({color:'#000'}),dentro=[];
// ---------- interior provisional ----------
for(const m of[negro,goma,disM,pinza,cost])m.envMapIntensity=.55;goma.envMapIntensity=.85;cost.envMapIntensity=1.1;disM.envMapIntensity=.5;
{const v=[],ix=[],n=16,k=24,x0=2.52,x1=3.02,z1=.41;for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){const x=x0+(x1-x0)*i/n,z=-z1+2*z1*j/k,r=Math.max(0,Math.abs(j/k-.5)-.44)*8*Math.max(0,Math.abs(i/n-.5)-.42)*6;v.push(x-L0,TZ(x,Math.abs(z))+.0025-r*.01,z)}for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=i*(k+1)+j,b=a+k+1;ix.push(a,a+1,b,a+1,b+1,b)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();malla(g,lac({color:'#050607',roughness:.3}))}
const lisos=[lisa,mL1,mL2,...piezas.lisos];
// reflejo en el piso
const refl=carro.clone();refl.scale.y=-1;esc.add(refl);const pares=[];{const a=[],b=[];carro.traverse(o=>a.push(o));refl.traverse(o=>b.push(o));a.forEach((o,i)=>{b[i].renderOrder=-5;if(o.material===mNeo)b[i].scale.set(0,0,0);pares.push([o,b[i]])})}
const adentro=(()=>{
// ---------- interior: tomado de los videos de Daniel ----------
const cab=new THREE.Group();carro.add(cab);const luzIn=U.luzIn;
const sombraIn=m=>{m.onBeforeCompile=s=>{s.uniforms.luzIn=luzIn;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wIn;').replace('#include <begin_vertex>','#include <begin_vertex>\nwIn=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 wIn;uniform float luzIn;').replace('#include <opaque_fragment>','outgoingLight=(outgoingLight-totalEmissiveRadiance)*luzIn*mix(luzIn>1.?.42:.16,1.,smoothstep(.34,.98,wIn.y))*mix(1.,.72,smoothstep(-.3,1.2,wIn.x))+totalEmissiveRadiance;\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'in';return m};
const tGrano=(()=>{const[c,g]=lienzo(256,256);g.fillStyle='#888';g.fillRect(0,0,256,256);for(let i=0;i<5200;i++){const v=90+az()*110|0;g.fillStyle=`rgba(${v},${v},${v},.55)`;g.beginPath();g.ellipse(az()*256,az()*256,1+az()*2.6,1+az()*1.8,az()*3,0,7);g.fill()}const t=tex(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
const mIn=(c,r=.62,e=.75,b=.35,rep=10)=>{const t=tGrano.clone();t.repeat.set(rep,rep);t.needsUpdate=true;return sombraIn(new THREE.MeshStandardMaterial({color:c,roughness:r,envMapIntensity:e,bumpMap:b?t:null,bumpScale:b}))};
const iPl=mIn('#1d1d1e',.62,.8,.5,9),iDu=mIn('#141415',.5,.75,.25,8),iCu=mIn('#161617',.40,.85,.35,7),iCuC=mIn('#1c1c1e',.44,.85,.4,9),iTi=mIn('#36342f',.75,.8,.5,14),iHu=mIn('#020202',1,.1,0),iAl=mIn('#6b6458',.98,.6,.3,12),iPar=mIn('#5c5747',.85,.7,.2,14),iCre=mIn('#6b6451',.7,.7,0),iMt=mIn('#34363d',.95,.6,.6,16),iCr=sombraIn(new THREE.MeshStandardMaterial({color:'#77797c',metalness:1,roughness:.16})),iPi=sombraIn(new THREE.MeshPhysicalMaterial({color:'#050506',roughness:.2,clearcoat:1})),iRo=mIn('#a01818',.5,.8,0),iHi=mIn('#0c0c0d',.95,.4,0),iAlf=mIn('#26262a',1,.8,.7,20),iCo=mIn('#b3121a',.7,.8,0);
for(const m of[iPl,iDu,iCu,iCuC,iMt])dentro.push(m);
const suave=(w,h,d,r,f,s=12)=>{const g=new THREE.BoxGeometry(w,h,d,s,s,s),p=g.attributes.position,a=[w/2-r,h/2-r,d/2-r],v=new V3(),q=new V3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);q.set(Math.max(-a[0],Math.min(a[0],v.x)),Math.max(-a[1],Math.min(a[1],v.y)),Math.max(-a[2],Math.min(a[2],v.z)));v.sub(q);if(v.lengthSq()>0)v.normalize().multiplyScalar(r);v.add(q);if(f)f(v);p.setXYZ(i,v.x,v.y,v.z)}
 let n=g;n.computeVertexNormals();if(!f){const N=n.attributes.normal;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);q.set(Math.max(-a[0],Math.min(a[0],v.x)),Math.max(-a[1],Math.min(a[1],v.y)),Math.max(-a[2],Math.min(a[2],v.z)));v.sub(q);if(v.lengthSq()>1e-9){v.normalize();N.setXYZ(i,v.x,v.y,v.z)}}}return n};
const pon=(g,m,x,y,z,p=cab,rz=0)=>{const o=malla(g,m,p);o.position.set(x,y,z);o.rotation.z=rz;return o};
// tablero de frente: x a la derecha, y arriba, z hacia el que maneja
const cara=(x,y,z,inc,p=cab)=>{const a=new THREE.Group();a.position.set(x,y,z);a.rotation.set(0,Math.PI/2,0);const b=new THREE.Group();b.rotation.x=-inc;a.add(b);p.add(a);return b};
const pg=(p,n)=>{const g=new THREE.Group();p.add(g);return piezas[n]=g};
// perfil del tablero
{const s=new THREE.Shape();[[-.95,.90],[-.78,.965],[-.58,.972]].forEach((q,i)=>i?s.lineTo(...q):s.moveTo(...q));s.quadraticCurveTo(-.485,.972,-.478,.932);s.quadraticCurveTo(-.474,.895,-.515,.882);s.lineTo(-.525,.868);s.lineTo(-.505,.72);s.quadraticCurveTo(-.51,.60,-.62,.57);s.lineTo(-.95,.55);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:1.40,bevelEnabled:true,bevelSize:.01,bevelThickness:.01,bevelSegments:3,curveSegments:14});g.translate(0,0,-.70);{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,p.getZ(i)*(1-.26*Math.max(0,-.60-x)/.35))}g.computeVertexNormals()}const m=mIn('#1d1d1e',.62,.8,.5,9);dentro.push(m);malla(g,m,cab)}
// piso, puertas, repisa
pon(new THREE.BoxGeometry(2.5,.04,1.46),iAlf,.30,.30,0);pon(new THREE.BoxGeometry(.04,.5,1.46),iHi,-.88,.52,0);pon(suave(.42,.03,1.2,.012),iPl,1.52,.955,0);
for(const s of[1,-1]){pon(suave(1.02,.56,.05,.022),iDu,.02,.63,s*.735);pon(suave(.78,.56,.05,.022),iDu,.96,.63,s*.735);pon(suave(1.86,.03,.09,.014),iPl,.42,.925,s*.735);
 for(const x of[.08,.98]){pon(suave(.50,.055,.075,.025),iCu,x,.66,s*.69);const h=pon(suave(.17,.022,.022,.010),iPl,x-.02,.755,s*.665,cab,.22);pon(suave(.10,.045,.012,.005),iHu,x-.32,.835,s*.708);pon(suave(.075,.016,.014,.006),iCr,x-.32,.838,s*.700)}
 const b=pon(new THREE.CylinderGeometry(.082,.082,.012,40),iPl,-.40,.475,s*.708);b.rotation.x=Math.PI/2;const c=pon(new THREE.TorusGeometry(.083,.006,8,40),iDu,-.40,.475,s*.702);pon(suave(.62,.10,.07,.02),iPl,-.02,.41,s*.70);
 // tubos de las sombras y parales
 pon(suave(.30,.022,.03,.010),iCre,.30,1.325,s*.50)}
for(let k=0;k<4;k++)pon(suave(.022,.010,.020,.004,null,3),iCr,-.02+k*.035,.695,.69);
for(const s of[1,-1]){pon(suave(.46,.50,.05,.02),iPl,-.67,.55,s*.735);pon(suave(.55,.64,.05,.02),iPl,1.60,.62,s*.735);tubo([new V3(-.86,.93,s*.70),new V3(-.62,1.05,s*.660),new V3(-.30,1.205,s*.605),new V3(.0,1.315,s*.545),new V3(.22,1.352,s*.525)],.030,iPar,cab)}
// centro del tablero
const cen=cara(-.438,.745,0,.10);{const f=(g,m,x,y,z=0)=>pon(g,m,x,y,z,cen);f(suave(.285,.46,.05,.016),iPl,0,-.005,-.026);
 const rej=(x,y,w,h,p=cen)=>{pon(suave(w+.014,h+.014,.012,.005),iPl,x,y,.002,p);pon(new THREE.PlaneGeometry(w,h),iHu,x,y,.0095,p);for(let i=0;i<4;i++){const o=pon(suave(w,.0035,.016,.0015,null,3),iPl,x,y-h/2+h*(i+.5)/4,.012,p);o.rotation.x=.35}for(let i=1;i<4;i++)pon(new THREE.BoxGeometry(.0018,h,.008),iPl,x-w/2+w*i/4,y,.010,p)};
 cen.userData.rej=rej;rej(-.070,.175,.108,.056);rej(.070,.175,.108,.056);
 for(let i=0;i<5;i++){const x=(i-2)*.050;f(suave(.044,.032,.010,.004),iDu,x,.112,.003)}
 const tri=new THREE.Shape();tri.moveTo(-.010,-.007);tri.lineTo(.010,-.007);tri.lineTo(0,.011);f(new THREE.ShapeGeometry(tri),new THREE.MeshBasicMaterial({color:'#e01212'}),0,.112,.0092);
 f(new THREE.PlaneGeometry(.236,.142),iHu,0,.012,.0005);
 // hueco sin marco: bordes partidos
 const roto=pg(cen,'marcoRoto');for(let i=0;i<34;i++){const t=i/34*4,l=t|0,u=(t-l)-.5,a=l%2?[(l==1?1:-1)*.106,u*.128]:[u*.214,(l?-1:1)*.062];const o=pon(suave(.010+az()*.014,.005+az()*.007,.010,.002,null,2),iDu,a[0]+(az()-.5)*.006,a[1]+.012+(az()-.5)*.006,.003,roto);o.rotation.z=az()*.7-.35}
 const bien=pg(cen,'marcoBien');{const s=new THREE.Shape(),R=(s,w,h,r)=>{s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h)};R(s,.122,.070,.010);const o=new THREE.Path();R(o,.094,.053,.004);s.holes.push(o);const g=new THREE.ExtrudeGeometry(s,{depth:.007,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:3});pon(g,iPi,0,.012,.004,bien)}
 f(suave(.190,.108,.014,.004),iPi,0,.012,.006);
 f(suave(.232,.048,.012,.004),iDu,0,-.084,.004);for(let i=0;i<8;i++)f(suave(.020,.011,.006,.002,null,3),iPl,-.091+i*.026,-.100,.011);
 f(suave(.236,.085,.004,.002),iHu,0,-.160,.001);const az1=f(new THREE.CylinderGeometry(.012,.012,.02,24),iPl,.045,-.17,.012);az1.rotation.x=Math.PI/2;f(new THREE.TorusGeometry(.009,.0016,8,28),new THREE.MeshBasicMaterial({color:new THREE.Color('#2a55ff').multiplyScalar(5)}),.045,-.17,.0235)}
// pantallas
const LETRA='600 26px Saira,system-ui,sans-serif';
const pantalla=(w,h,f)=>{const[c,g]=lienzo(w,h);f(g,w,h);return tex(c,true)};
const TXP={hoy:pantalla(640,360,(g,w,h)=>{const k=g.createLinearGradient(0,0,w,h);k.addColorStop(0,'#1d5f93');k.addColorStop(.45,'#122a63');k.addColorStop(1,'#1a0f3c');g.fillStyle=k;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font=LETRA;g.textAlign='right';g.fillText('2:54 p. m.',w-120,38);g.fillStyle='#5bc3ee';for(const y of[96,218]){g.beginPath();g.roundRect(70,y,84,84,16);g.fill()}g.fillStyle='#e8402c';g.beginPath();g.roundRect(90,238,44,44,10);g.fill();g.strokeStyle='#fff';g.lineWidth=6;g.beginPath();g.moveTo(92,150);g.lineTo(112,120);g.lineTo(132,150);g.stroke()}),
 nueva:pantalla(640,360,(g,w,h)=>{const k=g.createLinearGradient(0,0,w,h);k.addColorStop(0,'#0d2a52');k.addColorStop(1,'#6b2b6d');g.fillStyle=k;g.fillRect(0,0,w,h);const c=['#34c759','#0a84ff','#ff375f','#ff9f0a','#bf5af2','#64d2ff','#ffd60a','#8e8e93'];c.forEach((x,i)=>{g.fillStyle=x;g.beginPath();g.roundRect(118+(i%4)*126,62+(i/4|0)*142,88,88,22);g.fill();g.fillStyle='#ffffffd0';g.beginPath();g.arc(162+(i%4)*126,106+(i/4|0)*142,20,0,7);g.fill()});g.fillStyle='#0006';g.fillRect(0,0,84,h);g.fillStyle='#fff';g.font=LETRA;g.textAlign='center';g.fillText('2:54',42,44)}),
 reversa:pantalla(640,360,(g,w,h)=>{const k=g.createLinearGradient(0,0,0,h);k.addColorStop(0,'#8d8f8c');k.addColorStop(.4,'#6e6c66');k.addColorStop(1,'#33322f');g.fillStyle=k;g.fillRect(0,0,w,h);g.fillStyle='#b7b4ab';g.fillRect(0,0,w,110);g.fillStyle='#d8c23a';g.fillRect(70,40,46,110);g.fillRect(530,40,46,110);const L=[['#ff3b30',330,250],['#ffd60a',250,180],['#30d158',180,130]];g.lineWidth=8;for(const[c,a,b]of L){const q=y=>210*(y-60)/300;g.strokeStyle=c;g.beginPath();g.moveTo(320-q(a),a);g.lineTo(320-q(b),b);g.moveTo(320+q(a),a);g.lineTo(320+q(b),b);g.moveTo(320-q(a),a);g.lineTo(320+q(a),a);g.stroke()}g.fillStyle='#fff';g.font=LETRA;g.fillText('Reversa',20,344)})};
const mPan=piezas.mPan=new THREE.MeshBasicMaterial({map:TXP.hoy});pon(new THREE.PlaneGeometry(.172,.094),mPan,0,.012,.0135,cen);
const mCli=new THREE.MeshBasicMaterial({map:pantalla(512,70,(g,w,h)=>{g.fillStyle='#3f5434';g.fillRect(0,0,w,h);g.fillStyle='#141a10';g.font='700 40px Saira,sans-serif';g.fillText('22.0°C   AUTO',150,50)})});pon(new THREE.PlaneGeometry(.170,.018),mCli,0,-.078,.0105,cen);
// relojes
const clu=cara(-.468,.930,.36,.26);const mRel=piezas.mRel=new THREE.MeshBasicMaterial({map:pantalla(1280,640,(g,w,h)=>{g.fillStyle='#0b0b0c';g.fillRect(0,0,w,h);const k=g.createRadialGradient(640,120,20,640,300,700);k.addColorStop(0,'#3a3a3c');k.addColorStop(1,'#0d0d0e');g.fillStyle=k;g.fillRect(0,0,w,h);
 const dial=(x,y,r,n,L,v,a0=2.42,a1=6.95,sub=2,fs=34)=>{g.fillStyle='#050506';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle='#e9e9ea';g.lineWidth=r>100?9:3;g.beginPath();g.arc(x,y,r,0,7);g.stroke();for(let i=0;i<=n*sub;i++){const a=a0+(a1-a0)*i/(n*sub),m=i%sub==0;g.lineWidth=m?5:3;g.strokeStyle='#f4f4f4';g.beginPath();g.moveTo(x+Math.cos(a)*(r-10),y+Math.sin(a)*(r-10));g.lineTo(x+Math.cos(a)*(r-(m?30:20)),y+Math.sin(a)*(r-(m?30:20)));g.stroke();if(m&&L[i/sub]!=null){g.fillStyle='#f6f6f6';g.font=`600 ${fs}px Saira,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(L[i/sub],x+Math.cos(a)*(r-30-fs*.75),y+Math.sin(a)*(r-30-fs*.75))}}const a=a0+(a1-a0)*v;g.strokeStyle='#ff3a24';g.lineWidth=7;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*(r-34),y+Math.sin(a)*(r-34));g.stroke();const q=g.createRadialGradient(x-6,y-8,2,x,y,r*.13);q.addColorStop(0,'#fff');q.addColorStop(1,'#9a9a9a');g.fillStyle=q;g.beginPath();g.arc(x,y,r*.13,0,7);g.fill()};
 dial(300,350,225,7,[0,10,20,30,40,50,60,70],.115);dial(980,350,225,13,[0,20,40,60,80,100,120,140,160,180,200,220,240,260].map((v,i)=>i%2?null:v),0);
 const mini=(x,v,L)=>{g.strokeStyle='#ddd';g.lineWidth=4;g.beginPath();g.arc(x,150,62,3.6,5.82);g.stroke();for(let i=0;i<5;i++){const a=3.6+2.22*i/4;g.beginPath();g.moveTo(x+Math.cos(a)*62,150+Math.sin(a)*62);g.lineTo(x+Math.cos(a)*50,150+Math.sin(a)*50);g.stroke()}const a=3.6+2.22*v;g.strokeStyle='#ff3a24';g.lineWidth=5;g.beginPath();g.moveTo(x,150);g.lineTo(x+Math.cos(a)*54,150+Math.sin(a)*54);g.stroke();g.fillStyle='#eee';g.beginPath();g.arc(x,150,16,0,7);g.fill();g.font='600 20px Saira,sans-serif';g.textAlign='center';g.fillText(L,x,186)};mini(565,.05,'°C');mini(715,.5,'1/2');
 g.fillStyle='#160506';g.fillRect(560,250,160,250);g.fillStyle='#ff2a2a';g.font='600 36px Saira,sans-serif';g.textAlign='center';g.fillText('2 min',640,392);g.fillText('28.5 °C',640,434);g.fillText('PRNDS',640,476);
 g.fillStyle='#c9d0cf';g.fillRect(232,470,136,48);g.fillRect(900,456,160,66);g.fillStyle='#111';g.font='600 38px Saira,sans-serif';g.fillText('5:48',300,496);g.font='600 32px Saira,sans-serif';g.fillText('141700',980,474);g.fillText('51.3',1000,505);
 g.fillStyle='#ff2020';g.font='700 40px Saira,sans-serif';g.fillText('(!)',1040,250)})});
{const s=new THREE.Shape();s.moveTo(-.158,-.076);s.lineTo(.158,-.076);s.lineTo(.158,.005);s.bezierCurveTo(.158,.078,.09,.088,0,.088);s.bezierCurveTo(-.09,.088,-.158,.078,-.158,.005);const g=new THREE.ShapeGeometry(s,24),u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i)/.316+.5,(p.getY(i)+.076)/.164);pon(g,mRel,0,0,.004,clu);
 const o=new THREE.Shape();o.moveTo(-.190,-.10);o.lineTo(-.190,.01);o.bezierCurveTo(-.190,.108,-.10,.116,0,.116);o.bezierCurveTo(.10,.116,.190,.108,.190,.01);o.lineTo(.190,-.10);o.closePath();o.holes.push(new THREE.Path(s.getPoints(24)));const e=new THREE.ExtrudeGeometry(o,{depth:.085,bevelEnabled:true,bevelSize:.006,bevelThickness:.012,bevelSegments:5,curveSegments:24}),q=e.attributes.position;for(let i=0;i<q.count;i++){const z=q.getZ(i);if(q.getY(i)<.02)q.setZ(i,Math.min(z,.02+Math.max(0,q.getY(i)+.1)*.55))}e.computeVertexNormals();pon(e,iPl,0,0,-.03,clu)}
// rejillas de los lados, perilla de luces
for(const s of[1,-1]){const c=cara(-.476,.905,s*.625,.12);cen.userData.rej(0,0,.085,.055,c);if(s>0){const k=pon(new THREE.CylinderGeometry(.030,.032,.016,36),iPi,0,-.085,.012,c);k.rotation.x=Math.PI/2;pon(new THREE.BoxGeometry(.006,.042,.010),iPl,0,-.085,.022,c)}}
// timón
{const t=cara(-.275,.850,.36,.42);piezas.timon=t;pon(new THREE.TorusGeometry(.183,.0165,18,90),iTi,0,0,0,t);const cos=pg(t,'timonCos');for(let i=0;i<72;i++){const a=i/72*Math.PI*2,o=pon(new THREE.TorusGeometry(.0172,.0011,5,14),iCo,Math.cos(a)*.183,Math.sin(a)*.183,0,cos);o.rotation.set(Math.PI/2,0,0);o.rotation.order='ZXY';o.rotation.z=a}
 pon(suave(.175,.135,.055,.026,v=>{v.x*=1-.22*Math.max(0,-v.y/.07)}),iDu,0,-.006,.004,t);for(const[a,w]of[[.10,.05],[Math.PI-.10,.05],[-Math.PI/2,.055]]){const o=pon(suave(.13,w,.020,.009),iDu,Math.cos(a)*.115,Math.sin(a)*.115,-.010,t);o.rotation.z=a}
 const e=pon(new THREE.TorusGeometry(.024,.003,10,40),iCr,0,.004,.033,t);pon(new THREE.TorusGeometry(.012,.0022,8,30),iCr,0,.004,.033,t);
 const c=pon(new THREE.CylinderGeometry(.045,.06,.22,24),iDu,0,-.01,-.13,t);c.rotation.x=Math.PI/2;for(const s of[1,-1]){const l=pon(suave(.13,.014,.012,.006,null,4),iDu,s*.105,.03,-.075,t);l.rotation.z=s*.12}}
// guantera
const gua=cara(-.492,.755,-.40,-.06);pon(suave(.42,.20,.035,.012),iPl,0,-.005,-.012,gua);pon(suave(.425,.004,.02,.0015,null,3),iHu,0,.099,.0,gua);
{const m=pg(gua,'manija');pon(suave(.110,.050,.012,.004),iDu,0,0,0,m);pon(suave(.098,.012,.010,.004),iCr,0,-.015,.006,m);const c=pon(new THREE.CylinderGeometry(.0085,.0085,.008,24),iCr,.012,.008,.007,m);c.rotation.x=Math.PI/2;pon(new THREE.PlaneGeometry(.118,.058),iHu,-.02,-.035,.0062,gua)}
// consola y palanca
pon(suave(.98,.20,.175,.03),iPl,.02,.415,0);
{const a=new THREE.Group();a.position.set(-.235,.522,0);a.rotation.z=-.10;cab.add(a);const b=new THREE.Group();b.rotation.y=Math.PI/2;a.add(b);const pl=(g,m,x,y,z,p=b)=>{const o=pon(g,m,x,y,z,p);o.rotation.x=-Math.PI/2;return o};
 pon(suave(.150,.030,.225,.014),iDu,0,0,0,b);
 const pal=(tapa)=>pantalla(420,640,(g,w,h)=>{const k=g.createLinearGradient(0,0,w,h);k.addColorStop(0,'#c9cdd2');k.addColorStop(.3,'#6d7278');k.addColorStop(.55,'#e6e8ea');k.addColorStop(1,'#7e8389');g.fillStyle=k;g.beginPath();g.roundRect(0,0,w,h,70);g.fill();g.fillStyle='#000';g.font='700 40px Saira,sans-serif';g.textAlign='center';['P','R','N','D','S'].forEach((t,i)=>{g.fillStyle=i?'#22242a':'#e87a10';g.beginPath();g.roundRect(44,130+i*82,62,50,10);g.fill();g.fillStyle='#fff';g.fillText(t,75,169+i*82)});for(const[t,y]of[['+',150],['−',500]]){g.fillStyle='#22242a';g.beginPath();g.arc(350,y,26,0,7);g.fill();g.fillStyle='#fff';g.fillText(t,350,y+14)}
  const hueco=()=>{g.beginPath();g.roundRect(135,96,78,440,34);g.roundRect(170,250,130,230,44)};hueco();g.fillStyle='#020202';g.fill();if(!tapa){g.save();hueco();g.clip();g.fillStyle='#24211c';for(let y=250;y<520;y+=26)g.fillRect(150,y,140,11);g.fillStyle='#8a8170';g.fillRect(232,240,14,230);g.fillRect(156,300,12,190);g.fillStyle='#d9cfa4';g.fillRect(200,262,44,30);g.fillStyle='#5a5348';g.fillRect(140,470,150,20);g.restore()}else{g.save();hueco();g.clip();for(let y=96;y<540;y+=9){g.fillStyle=y%18?'#141416':'#1f1f22';g.fillRect(130,y,180,8)}g.restore()}hueco();g.strokeStyle='#f2f4f6';g.lineWidth=9;g.stroke()});
 const mG=n=>sombraIn(new THREE.MeshStandardMaterial({map:n,color:'#8f9194',metalness:.55,roughness:.28,transparent:true}));const g1=pg(b,'pMala'),g2=pg(b,'pBien');for(const[g,t]of[[g1,false],[g2,true]])pl(new THREE.PlaneGeometry(.118,.190),mG(pal(t)),0,.0158,0,g);
 const ba=pon(new THREE.CylinderGeometry(.007,.009,.10,20),iCr,-.011,.062,-.056,b);pon(suave(.062,.062,.080,.029),iDu,-.011,.128,-.056,b);pon(new THREE.CylinderGeometry(.012,.017,.05,24),iDu,-.011,.09,-.056,b)}
{const v=pon(new THREE.TorusGeometry(.038,.005,10,40),iDu,.02,.520,-.03);v.rotation.x=Math.PI/2;const h=pon(new THREE.CircleGeometry(.036,32),iHu,.02,.519,-.03);h.rotation.x=-Math.PI/2;
 const f=pon(suave(.24,.030,.028,.013),iDu,.10,.555,.045,cab,.12);pon(suave(.02,.018,.018,.008,null,4),iCr,-.022,.541,.045);
 for(const s of[1,-1]){pon(suave(.035,.05,.026,.006,null,4),iDu,.20,.53,s*.118);pon(suave(.018,.012,.022,.004,null,4),iRo,.19,.558,s*.118)}
 // apoyabrazos
 pon(suave(.33,.09,.145,.022),iDu,.36,.575,0);pon(suave(.05,.12,.06,.015),iDu,.46,.52,0);
 const r=pg(cab,'codoRoto');pon(new THREE.BoxGeometry(.285,.004,.112),iHu,.36,.6205,0,r);for(const s of[1,-1]){pon(suave(.31,.018,.010,.004,null,4),iDu,.36,.626,s*.063,r)}pon(suave(.012,.022,.12,.004,null,4),iDu,.21,.624,0,r);pon(suave(.02,.012,.035,.003,null,3),iPl,.23,.622,.01,r);
 const n=pg(cab,'codoBien');pon(suave(.36,.052,.150,.024,v=>{v.y+=.006*Math.cos(v.x*8)}),iCu,.355,.645,0,n)}
// sillas
const silla=(x,z)=>{const g=new THREE.Group();g.position.set(x,0,z);cab.add(g);
 pon(suave(.52,.15,.47,.06,v=>{const e=Math.max(0,(Math.abs(v.z)-.135)/.10);if(v.y>0){v.y+=.034*Math.min(1,e)*(v.x>-.2?1:.6);v.y+=.012*Math.cos(v.z*14)*(1-Math.min(1,e))}v.y-=.03*Math.max(0,(v.x+.05))},22),iCu,.0,.515,0,g);
 const b=pon(suave(.13,.64,.47,.055,v=>{const e=Math.max(0,(Math.abs(v.z)-.125)/.11);if(v.x<0)v.x-=.050*Math.min(1,e)*(v.y<.2?1:Math.max(0,1-(v.y-.2)*5));v.z*=1-.30*Math.max(0,(v.y-.12)/.2)**2*.8;if(v.x<0)v.x-=.012*Math.sin((v.y+.32)*5)},24),iCu,.325,.835,0,g,-.26);
 pon(suave(.10,.18,.27,.045,v=>{v.z*=1-.18*Math.max(0,v.y/.09)}),iCu,.435,1.215,0,g,-.16);for(const s of[1,-1])pon(new THREE.CylinderGeometry(.006,.006,.10,12),iCr,.42,1.12,s*.06,g,-.2);
 for(const s of[1,-1]){tubo([new V3(-.23,.590,s*.125),new V3(-.05,.601,s*.128),new V3(.16,.590,s*.128)],.0022,iHu,g);tubo([new V3(.215,.66,s*.120),new V3(.238,.80,s*.122),new V3(.285,.97,s*.115)],.0022,iHu,g)}
 tubo([new V3(-.02,.603,-.125),new V3(-.03,.606,0),new V3(-.02,.603,.125)],.0022,iHu,g);pon(suave(.42,.10,.40,.02),iHi,0,.40,0,g)};
silla(.10,.36);silla(.10,-.36);
pon(suave(.50,.16,1.28,.055,v=>{if(v.y>0)v.y+=.012*Math.cos(v.z*9)},20),iCu,.92,.52,0);pon(suave(.14,.58,1.28,.055,v=>{if(v.x<0)v.x-=.012*Math.cos(v.z*9)},20),iCu,1.22,.81,0,cab,-.36);for(const z of[.36,-.36])pon(suave(.09,.13,.25,.04),iCu,1.35,1.09,z,cab,-.2);
// tapetes
{const a=pg(cab,'tapViejo'),b=pg(cab,'tapNuevo');for(const s of[1,-1]){pon(suave(.48,.008,.46,.004,null,4),mIn('#55554f',1,.7,.8,14),-.40,.328,s*.38,a,.0);pon(suave(.50,.014,.48,.006,null,4),iMt,-.40,.332,s*.38,b);for(const q of[1,-1])pon(new THREE.BoxGeometry(.49,.004,.006),iCo,-.40,.341,s*.38+q*.232,b);pon(new THREE.BoxGeometry(.006,.004,.46),iCo,-.158,.341,s*.38,b);for(let i=0;i<8;i++)pon(new THREE.BoxGeometry(.36,.004,.008),iDu,-.40,.341,s*.38-.16+i*.045,b)}
 for(let i=0;i<26;i++){const o=pon(new THREE.BoxGeometry(.02+az()*.03,.002,.0015),iCre,-.55+az()*.4,.334,(az()>.5?1:-1)*(.2+az()*.36),a);o.rotation.y=az()*3}}
// techo: forro, techo corredizo, luz, espejo
const YT=(x,z)=>TZ(x+L0,Math.abs(z))-.030;
const cortina=(x0,x1,z1,dy,m,p=cab,sn=-1)=>{const v=[],ix=[],n=14,k=20;for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){const x=x0+(x1-x0)*i/n,z=-z1+2*z1*j/k;v.push(x,TZ(x+L0,Math.abs(z))+dy,z)}for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=i*(k+1)+j,b=a+k+1;sn<0?ix.push(a,b,a+1,a+1,b,b+1):ix.push(a,a+1,b,a+1,b+1,b)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(v.flatMap((q,i)=>i%3==0?[q*1.2]:i%3==2?[q*1.2]:[]),2));g.setIndex(ix);g.computeVertexNormals();return malla(g,m,p)};
const iAl2=iAl.clone();sombraIn(iAl2);iAl2.color.set('#77705f');iAl2.side=THREE.DoubleSide;cortina(.36,.86,.40,-.028,iAl2);
{const x=.36,z1=.385;for(let i=0;i<8;i++){const z=-z1+2*z1*(i+.5)/8;pon(suave(.034,.006,2*z1/8-.010,.002,null,3),iHu,x,YT(x,z)-.004,z)}for(const d of[-.022,.022])tubo([-1,-.5,0,.5,1].map(t=>new V3(x+d,YT(x,t*z1)-.004,t*z1)),.0055,iCre,cab);for(let i=0;i<=8;i++){const z=-z1+2*z1*i/8;pon(new THREE.BoxGeometry(.044,.009,.008),iCre,x,YT(x,z)-.004,z)}}
{const x=.06,y=YT(x,0)-.012;pon(suave(.12,.026,.26,.012),iCre,x,y,0,cab,-.10);const l=new THREE.MeshBasicMaterial({color:new THREE.Color('#ffca7a').multiplyScalar(2.2)});for(const s of[1,-1])pon(suave(.045,.008,.06,.003,null,3),l,x+.01,y-.013,s*.085,cab,-.10);const k=pon(new THREE.CylinderGeometry(.022,.024,.012,28),iCre,x,y-.018,0);
 const e=pon(suave(.022,.062,.23,.010),iDu,-.10,1.235,0,cab,-.12);pon(new THREE.BoxGeometry(.002,.050,.215),iCr,-.0885,1.234,0,cab,-.12);pon(new THREE.CylinderGeometry(.006,.006,.09,12),iDu,-.115,1.29,0,cab,.3);
 for(const s of[1,-1])pon(suave(.17,.014,.34,.006),iCre,.02,YT(.02,s*.33)-.012,s*.345,cab,-.14)}
// soporte del celular
{const a=cara(-.53,1.05,.03,.12);pon(new THREE.CylinderGeometry(.03,.036,.012,28),iDu,0,-.072,0,a);pon(suave(.016,.07,.016,.006,null,4),iDu,0,-.04,0,a);pon(suave(.058,.092,.018,.009,v=>{v.x*=1-.2*Math.abs(v.y)/.046}),iDu,0,.03,.008,a);for(const s of[1,-1])pon(suave(.012,.032,.030,.004,null,3),iDu,s*.038,.035,.014,a)}
// luz de ambiente
{const g=piezas.ambi=new THREE.Group();cab.add(g);const L=(...q)=>tubo(q.map(a=>new V3(...a)),.0032,mAmb,g);L([-.512,.876,-.69],[-.512,.876,-.45],[-.512,.876,-.16]);L([-.512,.876,.60],[-.512,.876,.68]);for(const s of[1,-1]){L([-.42,.72,s*.706],[.0,.71,s*.706],[.48,.72,s*.706]);L([-.50,.585,s*.16],[-.50,.585,s*.40],[-.50,.585,s*.66]);L([-.42,.50,s*.092],[-.1,.50,s*.092],[.18,.50,s*.092])}}
// vidrio visto desde adentro
const mVidIn=vidrio({c:'#050607',a:.55,a2:.10,f:'float cx=vP.x+2.2,cz=vP.y,cy=abs(vP.z);vec3 q=normalize(n);bool ld=abs(q.z)>.6;float m=ld?texture2D(tLat,vec2(cx/4.5,(cz-.15)/1.35)).r:(q.y>.12?texture2D(tTop,vec2(cx/4.5,cy/.9)).r:0.);if(m<.5)discard;float op_=(!ld&&cx<2.4)?opp:op'});mVidIn.side=THREE.BackSide;malla(gVid,mVidIn).renderOrder=3;
function adentro(e){const T=e.c||{};piezas.marcoRoto.visible=!e.marco&&!e.radio;piezas.marcoBien.visible=!!(e.marco||e.radio);piezas.pMala.visible=!e.tapap;piezas.pBien.visible=!!e.tapap;piezas.codoRoto.visible=!e.codo;piezas.codoBien.visible=!!e.codo;piezas.tapViejo.visible=!e.tapetes;piezas.tapNuevo.visible=!!e.tapetes;piezas.timonCos.visible=!!e.timon;iTi.color.set(e.timon?'#0e0e0f':'#36342f');iTi.roughness=e.timon?.5:.75;
 const m=piezas.manija;m.position.set(e.manija?0:-.02,e.manija?-.03:-.052,e.manija?.010:.026);m.rotation.set(e.manija?0:.30,0,e.manija?0:-.16);iCu.color.set(e.forros?T.forros||'#5a3520':'#161617');if(e.forros)iCu.color.multiplyScalar(.42);iCu.roughness=e.forros?.46:.40;mPan.map=e.reversa&&!e.radio?TXP.reversa:e.radio?TXP.nueva:TXP.hoy;mVidIn.uniforms.op.value=e.vidrios?.18:.55}

return adentro})();
// ---------- estado ----------
let foco=false,est={};const col=new THREE.Color();
export function poner(e){est=e;adentro(e);const T=e.c||{},K=e.cuerpo?T.cuerpo||'#12305f':null,mate=e.cuerpo=='mate',lim=e.pulida||K;U.dano.value=e.lata?0:1;U.opaco.value=lim?0:1;const k=K||(e.pulida?'#efeeea':'#e6e4dc');pintura.color.set(k);pintura.clearcoat=mate?.06:1;pintura.clearcoatRoughness=mate?.5:.03;pintura.roughness=mate?.62:.42;
 U.fra.value=e.franja=='capo'?1:e.franja=='lado'?2:0;U.fraC.value.set(T.franja||'#0a0a0a');U.osc.value=e.stops?1:0;piezas.antena.visible=!e.aleta;piezas.aleta.visible=!!e.aleta;piezas.ambi.visible=!!e.ambi;
 for(const m of[...lisos,lisaEsp]){m.color.set(K||(e.pulida?'#efeeea':'#d6d2c6'));m.clearcoat=mate?.06:lim?1:.5;m.clearcoatRoughness=mate?.5:lim?.03:.25;m.roughness=mate?.62:.42}
 if(e.espejos){lisaEsp.color.set('#08090a');lisaEsp.roughness=.42;lisaEsp.clearcoat=1;lisaEsp.clearcoatRoughness=.03}
 U.techo.value=e.techo?1:0;farola(!e.farola,e.farola=='negras');rines(e.rines||'gastado',T.rines);mPinza.color.set(e.pinzas?T.pinzas||'#c1121c':'#4a4c4e');
 cromo.color.set(e.persiana?'#0b0c0d':'#dfe2e4');cromo.metalness=e.persiana?.2:1;cromo.roughness=e.persiana?.22:.09;
 mVid.uniforms.op.value=e.vidrios?.34:.93;mVid.uniforms.opp.value=e.vidrios?.16:.55;mVid.uniforms.sucio.value=e.pulida?0:.10;
 piezas.labio.visible=e.aleron=='labio';piezas.alto.visible=e.aleron=='alto';for(const[q,v]of[['fino','fino'],['fabrica','fabrica'],['vidrio','vidrio']])piezas[q].visible=e.aleron==v;for(const q of['gli','split','fino'])piezas['lip_'+q].visible=e.lip==q;piezas.estribos.visible=e.estribos=='orig';for(const q of['gli','filo'])piezas['est_'+q].visible=e.estribos==q;for(const q of['disc','alet'])piezas['dif_'+q].visible=e.difusor==q;for(const q of['doble','una'])piezas['esc_'+q].visible=e.escape==q;for(const q of['explo','led'])piezas[q].visible=!!e[q];piezas.neon.visible=!!e.neon;
 const b=e.baja?-.035:0;for(const o of carro.children)if(o!==ruedas.orig&&o!==ruedas.nuevo)o.position.y=(o.userData.y??=o.position.y)+b;pares.forEach(([a,c])=>{if(c!==refl)c.position.copy(a.position)});luz()}
export function luz(f=foco){foco=f;const L=LUGAR[lugar];if(!L)return;const ap=f?(lugar=='azotea'?.62:.42):1;E.expo.value=L.expo*ap;esc.environmentIntensity=1;esc.traverse(()=>{});envEsc(L.expo*ap);E.brillo.value=L.br;
 E.faro.value=f?1:0;E.freno.value=f?1:0;U.stop.value=f?1.1:.0;mBul.emissiveIntensity=f?16:0;piezas.mE.emissiveIntensity=f&&est.explo?9:0;piezas.tercer.emissiveIntensity=piezas.tercer2.emissiveIntensity=f?5:.15;mLed.color.set(est.c?.led||'#fff').multiplyScalar(f?9:4.5);piezas.mE.emissive.set(est.c?.explo||'#fff3d6');
 col.set(est.ambi?est.c?.ambi||'#7a2cff':'#000');mAmb.color.copy(col).multiplyScalar(f?7:4);piezas.mRel.color.setScalar(f?1.5:.9);piezas.mPan.color.setScalar(f?1.3:1);for(const m of dentro){m.emissive.copy(col);m.emissiveIntensity=f?.035:.012}
 col.set(est.neon?est.c?.neon||'#1f5cff':'#000');E.neon.value.copy(col).multiplyScalar(f?1.5:.9);mNeo.color.copy(col).multiplyScalar(6);
 piezas.sinTapa.forEach(o=>o.visible=!!(est.rines||est.centro));pares.forEach(([a,b])=>{if(b!==refl)b.visible=a.visible});ensuciar()}
const mats=new Map();function envEsc(k){carro.traverse(o=>{const m=o.material;if(m&&m.isMeshStandardMaterial){if(!mats.has(m))mats.set(m,m.envMapIntensity);m.envMapIntensity=mats.get(m)*k}})}
// ---------- cámara ----------
export const VISTAS={todo:[-5.0,1.25,3.5,0,.58,0],frente:[-5.4,.85,1.5,-1.3,.52,0],derecho:[-3.5,.9,-3.4,-.9,.48,-.5],izquierdo:[1.4,1.1,4.9,.2,.6,.5],atras:[4.9,1.35,2.7,1.4,.68,0],aleron:[4.9,1.75,2.7,1.45,.86,0],atrasbajo:[4.7,.55,2.2,1.7,.42,0],rin:[-3.0,.55,2.8,-1.33,.34,.75],faro:[-4.0,.9,-2.1,-1.95,.62,-.45],explo:[-4.3,.5,1.8,-2.0,.36,.40],estribo:[-2.6,.7,3.9,-.05,.4,.7],pintura:[-3.9,2.0,3.1,-.6,.7,0],techo:[-3.6,2.7,3.4,0,.9,0],espejo:[-3.0,1.25,2.6,-.7,.9,.8],neon:[-4.1,.75,4.0,0,.35,0],capo:[-4.6,2.5,2.4,-.5,.72,0],dentro:[-3.9,1.75,1.9,-.15,.95,0],antena:[3.9,2.1,2.5,.75,1.2,0],
 i_todo:[.42,1.13,.0,-.62,.84,0,82],i_centro:[.02,1.00,.0,-.50,.765,0,58],i_palanca:[.02,.98,0,-.24,.53,0,56],i_codo:[.02,1.10,.10,.34,.60,0,66],i_guantera:[.02,.95,-.22,-.50,.74,-.40,56],i_timon:[.24,1.10,.36,-.45,.87,.36,70],i_piso:[.0,1.02,-.05,-.42,.36,-.36,70],i_sillas:[-.42,1.13,0,.55,.72,-.18,82],i_techo:[-.02,.98,.0,.42,1.36,0,84]};
let viaje=null;const ajuste=()=>{const w=(cv.clientWidth-margen[0])/cv.clientHeight,h=(cv.clientHeight-margen[1]-margen[2])/cv.clientHeight,f=.268/Math.tan(cam.fov*Math.PI/360);return Math.min(2.4,Math.max(1.02/w*1.3,.86/h)*f)};
let fovIn=0;const LIM=[ctl.minDistance,ctl.maxDistance,ctl.minPolarAngle,ctl.maxPolarAngle];
export function ir(v,ya){const q=VISTAS[v],eraIn=fovIn;if(q.length>6){viaje=null;fovIn=q[6];U.luzIn.value=3.8;ctl.minDistance=.02;ctl.maxDistance=.02;ctl.minPolarAngle=.35;ctl.maxPolarAngle=2.6;ctl.rotateSpeed=-.45;ctl.enableZoom=false;const p=new V3(q[0],q[1],q[2]),d=new V3(q[3],q[4],q[5]).sub(p).normalize();ctl.target.copy(p).addScaledVector(d,.02);cam.position.copy(p);cam.near=.03;talla();ctl.update();ensuciar();return}
 if(eraIn){fovIn=0;U.luzIn.value=1;[ctl.minDistance,ctl.maxDistance,ctl.minPolarAngle,ctl.maxPolarAngle]=LIM;ctl.rotateSpeed=1;ctl.enableZoom=true;cam.near=.1;talla();ya=true}
 const T=new V3(q[3],q[4],q[5]),a=new V3(q[0],q[1],q[2]).sub(T).multiplyScalar(ajuste()*(v=='todo'?1.14:v=='aleron'?.66:cam.aspect<1?.76:.9));if(ya||matchMedia('(prefers-reduced-motion:reduce)').matches){ctl.target.copy(T);cam.position.copy(a).add(T);ctl.update();ensuciar()}else viaje={d:cam.position.clone().sub(ctl.target),h:a,p:ctl.target.clone(),q:T,t:0}}
let margen=[0,0,0];export function hueco_(der,abajo,arriba=0){const t=[der,abajo,arriba];if(t.every((x,i)=>Math.abs(x-margen[i])<1)&&cv.clientWidth==ult_[0]&&cv.clientHeight==ult_[1])return;ult_=[cv.clientWidth,cv.clientHeight];margen=t;talla()}let ult_=[0,0];
export const gira={v:false};ctl.addEventListener('start',()=>{viaje=null;gira.v=false;window.dispatchEvent(new Event('toque'))});ctl.addEventListener('change',ensuciar);
// ---------- imagen final: acumulación, resplandor y revelado ----------
const HF=THREE.HalfFloatType,rt=(o={})=>new THREE.WebGLRenderTarget(4,4,{type:HF,...o});const A=rt({samples:4}),ac=[rt({depthBuffer:false}),rt({depthBuffer:false})],bl=[0,1,2,3,4,5].map(()=>rt({depthBuffer:false})),bs=[0,1,2,3,4].map(()=>rt({depthBuffer:false}));
const pes=new THREE.Scene(),pc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),pq=new THREE.Mesh(new THREE.PlaneGeometry(2,2));pq.frustumCulled=false;pes.add(pq);
const pase=(f,u)=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;'+f});
const S=()=>({value:null}),mAc=pase('uniform sampler2D a,b;uniform float k;void main(){vec3 n=min(texture2D(a,v).rgb,vec3(60.));gl_FragColor=vec4(mix(texture2D(b,v).rgb,n,k),1.);}',{a:S(),b:S(),k:{value:1}}),
 mDn=pase('uniform sampler2D a;uniform vec2 p;uniform float u;void main(){vec3 c=texture2D(a,v).rgb*4.;c+=texture2D(a,v+p*vec2(1,1)).rgb+texture2D(a,v+p*vec2(-1,1)).rgb+texture2D(a,v+p*vec2(1,-1)).rgb+texture2D(a,v+p*vec2(-1,-1)).rgb;c/=8.;if(u>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(u,u*2.6,l);}gl_FragColor=vec4(c,1.);}',{a:S(),p:{value:new THREE.Vector2()},u:{value:0}}),
 mUp=pase('uniform sampler2D a,b;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)c+=texture2D(a,v+p*vec2(i,j)).rgb*float((2-i*i)*(2-j*j));gl_FragColor=vec4(texture2D(b,v).rgb+c/16.*.85,1.);}',{a:S(),b:S(),p:{value:new THREE.Vector2()}}),
 mFi=pase(`uniform sampler2D a,b;uniform float t,as;vec3 aces(vec3 x){mat3 m=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),n=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=m*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(n*x,0.,1.);}
 void main(){vec2 q=v-.5;float r=dot(q,q);vec3 c=vec3(texture2D(a,v+q*r*.0035).r,texture2D(a,v).g,texture2D(a,v-q*r*.0035).b);c+=texture2D(b,v).rgb*.11;c=aces(c*1.18);c=mix(c,c*c*(3.-2.*c),.22);float l=dot(c,vec3(.21,.72,.07));c=mix(vec3(l),c,1.10);c=mix(c,c*vec3(.93,.98,1.06),(1.-l)*.35);c*=1.-r*.55;c=pow(c,vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;gl_FragColor=vec4(c,1.);}`,{a:S(),b:S(),t:{value:0},as:{value:1}});
const haz=(m,d)=>{pq.material=m;ren.setRenderTarget(d);ren.render(pes,pc)};
let W=4,H=4,n=0;const MAX=window.PRUEBA?12:28;function ensuciar(){n=0}
function talla(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const pr=Math.min(devicePixelRatio,2);ren.setPixelRatio(pr);ren.setSize(w,h,false);W=Math.round(w*pr);H=Math.round(h*pr);A.setSize(W,H);ac.forEach(r=>r.setSize(W,H));bl.forEach((r,i)=>r.setSize(Math.max(2,W>>i+1),Math.max(2,H>>i+1)));bs.forEach((r,i)=>r.setSize(Math.max(2,W>>i+1),Math.max(2,H>>i+1)));cam.aspect=w/h;cam.fov=fovIn?(w<h?fovIn:fovIn*.72):w<h?44:30;encuadre(0,0);ensuciar()}
function encuadre(x,y){const w=cv.clientWidth,h=cv.clientHeight;cam.setViewOffset(w,h,-margen[0]/2+x,(margen[1]-margen[2])/2+y,w,h);cam.updateProjectionMatrix()}
const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=i/b|0}return r};
export function dibujar(){const e=W/cv.clientWidth;encuadre(n?(hal(n,2)-.5)/e:0,n?(hal(n,3)-.5)/e:0);ren.setRenderTarget(A);ren.render(esc,cam);encuadre(0,0);
 const src=ac[n%2],dst=ac[(n+1)%2];mAc.uniforms.a.value=A.texture;mAc.uniforms.b.value=src.texture;mAc.uniforms.k.value=1/(n+1);haz(mAc,dst);n++;
 let a=dst;for(let i=0;i<6;i++){mDn.uniforms.a.value=a.texture;mDn.uniforms.p.value.set(1/a.width,1/a.height);mDn.uniforms.u.value=i?0:1.3;haz(mDn,bl[i]);a=bl[i]}
 for(let i=4;i>=0;i--){mUp.uniforms.a.value=a.texture;mUp.uniforms.b.value=bl[i].texture;mUp.uniforms.p.value.set(1/a.width,1/a.height);haz(mUp,bs[i]);a=bs[i]}
 mFi.uniforms.a.value=dst.texture;mFi.uniforms.b.value=a.texture;mFi.uniforms.t.value=n*7.3;haz(mFi,null)}
new ResizeObserver(talla).observe(cv);talla();
const rel=new THREE.Clock();function cuadro(){requestAnimationFrame(cuadro);const dt=Math.min(rel.getDelta(),.05);
 if(viaje){viaje.t=Math.min(1,viaje.t+dt/1.2);const k=viaje.t<.5?4*viaje.t**3:1-((-2*viaje.t+2)**3)/2,X=new THREE.Spherical().setFromVector3(viaje.d),B=new THREE.Spherical().setFromVector3(viaje.h);let d=B.theta-X.theta;d=Math.atan2(Math.sin(d),Math.cos(d));ctl.target.lerpVectors(viaje.p,viaje.q,k);cam.position.setFromSpherical(new THREE.Spherical(X.radius+(B.radius-X.radius)*k,X.phi+(B.phi-X.phi)*k,X.theta+d*k)).add(ctl.target);if(viaje.t==1)viaje=null;ensuciar()}
 ctl.autoRotate=gira.v&&!viaje;ctl.autoRotateSpeed=1.2;ctl.update();if(gira.v)ensuciar();if(n<MAX)dibujar()}
export function arrancar(){ir('todo',true);cuadro()}
if(window.PRUEBA)window.DBG={cam,ctl,ren,esc,E,dib(){n=0;for(let i=0;i<10;i++)dibujar()}};
