// Сцена: букет парит на подиуме под прожекторами, при скролле камера «идёт» к нему,
// затем он кружится по часовой с историями, в конце финальная надпись.
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,$=id=>document.getElementById(id);
const rd=new T.WebGLRenderer({antialias:true,alpha:true});
rd.setPixelRatio(Math.min(devicePixelRatio,2));rd.outputEncoding=T.sRGBEncoding;
rd.toneMapping=T.ACESFilmicToneMapping;rd.toneMappingExposure=1.05;
rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFSoftShadowMap;
document.body.appendChild(rd.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.1,200);

// свет: приглушённый общий + три цветных прожектора, которые кружат вокруг букета
scene.add(new T.HemisphereLight(0xaab8d8,0x120c10,.4));
const key=new T.DirectionalLight(0xffdcb4,1.6);key.position.set(4,10,7);key.castShadow=true;
key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0006;key.shadow.normalBias=.03;
Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:40});scene.add(key);
const rim=new T.DirectionalLight(0x74d8cf,.9);rim.position.set(-6,3,-5);scene.add(rim);
const AIM=V(0,-.4,0),SI=[1.9,1.3,1.2];
const spots=[0xfff0d8,0xff8fb0,0x7fb6ff].map(c=>{
  const s=new T.SpotLight(c,0,0,.32,.85,1);s.position.set(0,12,12);s.target.position.copy(AIM);scene.add(s,s.target);return s;
});
spots[0].castShadow=true;spots[0].shadow.mapSize.set(1024,1024);spots[0].shadow.bias=-.0006;spots[0].shadow.normalBias=.03;
// видимые лучи прожекторов
const DN=V(0,-1,0),_d=V(0,0,0);
const beams=spots.map(s=>{
  const L=20,mt=new T.ShaderMaterial({
    uniforms:{c:{value:s.color.clone()},o:{value:0}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    vertexShader:'varying vec3 vN;varying float vT;void main(){vN=normalize(normalMatrix*normal);vT=clamp(-position.y/20.,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 c;uniform float o;varying vec3 vN;varying float vT;void main(){float a=pow(abs(vN.z),2.5)*smoothstep(0.,.12,vT)*(1.-vT*.7)*o;gl_FragColor=vec4(c*a,a);}'
  }),bm=new T.Mesh(new T.ConeGeometry(3,L,40,1,true).translate(0,-L/2,0),mt);
  scene.add(bm);return bm;
});

// подиум, светящееся кольцо и тёмный пол
const stage=new T.Mesh(new T.CylinderGeometry(3.4,3.7,.35,72),new T.MeshStandardMaterial({color:0x10151c,roughness:.28,metalness:.55}));
stage.position.y=-4.6;stage.receiveShadow=stage.castShadow=true;scene.add(stage);
const glow=new T.Mesh(new T.TorusGeometry(3.3,.035,12,120),new T.MeshBasicMaterial({color:0xffd7a0}));
glow.rotation.x=Math.PI/2;glow.position.y=-4.42;scene.add(glow);
const floor=new T.Mesh(new T.CircleGeometry(40,64),new T.MeshStandardMaterial({color:0x07090d,roughness:.7}));
floor.rotation.x=-Math.PI/2;floor.position.y=-4.8;floor.receiveShadow=true;scene.add(floor);

const {bq,heads}=buildBouquet(scene,reduce);

// снег по всей сцене
const PN=260,pp=new Float32Array(PN*3);for(let i=0;i<PN;i++){pp[i*3]=R(-14,14);pp[i*3+1]=R(-8,10);pp[i*3+2]=R(-14,14);}
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));
scene.add(new T.Points(pg,new T.PointsMaterial({size:.12,color:0xc4d4ff,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false})));

// подсказка «листай вниз»
const hint=document.createElement('div');hint.textContent='листай вниз ↓';
hint.style.cssText="position:fixed;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 34px);text-align:center;font:11px 'Press Start 2P',monospace;color:#dfe8f5;opacity:0;pointer-events:none;z-index:2";
document.body.appendChild(hint);

// для каждой истории выбираем крупный цветок и считаем угол, при котором он смотрит на камеру
const ST=CONFIG.stories,A=[],RX=[];
let rx=.12,ry=0,tx=.12,ty=0,zoom=2,ch=4.8,cy=-1,pa=0,T0=1e9,cur=-1;
(function(){
  const used=new Set();
  ST.forEach((_,k)=>{
    const want=-k*6.283/ST.length;let bi=-1,bd=9,df=0;
    heads.forEach((h,i)=>{
      if(used.has(i)||!'CRAH'.includes(h.t)||h.th<.4)return;
      const d=((h.ph-Math.PI/2-want+9.4248)%6.2832)-3.1416;if(Math.abs(d)<bd){bd=Math.abs(d);bi=i;df=d;}
    });
    used.add(bi);A.push(want+df);RX.push(cl(Math.PI/2-heads[bi].th-.25,0,.8)*.7);
  });
})();

// скролл: 0–25% камера идёт к букету, 25–88% истории и вращение, 88–100% финал
function scrollStep(t){
  const m=document.documentElement.scrollHeight-innerHeight,p=m>0?cl(scrollY/m,0,1):0,S=ST.length;
  pa=cl(p/.25,0,1);const ap=pa*pa*(3-2*pa),ps=cl((p-.25)/.63,0,1),u=ps*(S-1),i=Math.min(Math.floor(u),S-2),f=u-i;
  const e=cl((f-.25)/.5,0,1),s=e*e*(3-2*e),fin=cl((p-.88)/.12,0,1);
  ty=A[i]+(A[i+1]-A[i])*s+Math.sin(t*.4)*.5*(1-ap);tx=RX[i]+(RX[i+1]-RX[i])*s;
  ty-=fin*fin*2.5;tx=tx*(1-fin)+.1*fin;
  zoom=2-1.22*ap+.4*fin;ch=4.8-3*ap;cy=-1+.8*ap;
  const ri=Math.round(u);if(ri!==cur){cur=ri;$('story').textContent=ST[ri];}
  $('story').style.opacity=(Math.abs(u-ri)<.25&&fin<.05&&pa>.98&&document.body.classList.contains('on'))?1:0;
  $('end').style.opacity=fin;$('end').style.transform='translateY('+(1-fin)*30+'px)';
}

// вход: логин + пароль, затем музыка, зажигаются прожекторы и раскрываются цветы
function enter(){
  if($('u').value.trim().toLowerCase()===CONFIG.login&&$('pw').value.trim()===CONFIG.password){
    $('gate').classList.add('off');document.body.classList.add('on');T0=clk.elapsedTime;scrollTo(0,0);
    if(CONFIG.audio){$('bgm').src=CONFIG.audio;$('bgm').play().catch(()=>{});}
  }else $('err').textContent='не то. подумай ещё';
}
$('go').onclick=enter;['u','pw'].forEach(id=>$(id).addEventListener('keydown',e=>{if(e.key==='Enter')enter();}));

function size(){rd.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();}
addEventListener('resize',size);size();

const ease=x=>1+2.7*Math.pow(x-1,3)+1.7*Math.pow(x-1,2),clk=new T.Clock();
(function loop(){
  const dt=Math.min(clk.getDelta(),.05),t=clk.elapsedTime,since=t-T0,rise=reduce?1:cl(since/2.5,0,1);
  scrollStep(t);rx+=(tx-rx)*.08;ry+=(ty-ry)*.08;
  // камера
  const a=cam.aspect,dist=(a<.8?15/(a*1.1):15)*zoom;
  cam.position.set(Math.sin(pa*Math.PI)*2.2,ch,dist);cam.lookAt(0,cy,0);
  // букет парит, поднимается при входе
  bq.rotation.set(rx+Math.sin(t*.7)*.01,ry,Math.sin(t*.5)*.012);
  bq.position.y=Math.sin(t*1.1)*.15-1.3*(1-ease(rise));
  // прожекторы кружат с разных сторон, включаются по очереди
  spots.forEach((s,i)=>{
    const an=t*.35+i*2.09,r=11+i*1.5;
    s.position.set(Math.cos(an)*r,11+Math.sin(t*.5+i)*1.5,Math.sin(an)*r);
    s.intensity=SI[i]*cl((since-.4-.6*i)/1.2,0,1)*(.85+.15*Math.sin(t*1.3+i*2));
    const b=beams[i];b.position.copy(s.position);_d.copy(AIM).sub(s.position).normalize();b.quaternion.setFromUnitVectors(DN,_d);
    b.material.uniforms.o.value=.4*cl(since/2,0,1)*cl((cam.position.distanceTo(s.position)-9)/8,0,1)*(1-pa*.9);
  });
  hint.style.opacity=(document.body.classList.contains('on')&&since>3.5&&pa<.05)?.45+.45*Math.sin(t*3):0;
  if(!reduce)heads.forEach(h=>h.g.scale.setScalar(h.s*Math.max(.001,ease(cl((t-T0-.5-h.d)/1.5,0,1)))));
  if(!reduce){const p=pg.attributes.position;for(let i=0;i<PN;i++){let y=p.getY(i)-dt*.35;if(y<-8)y=10;p.setY(i,y);}p.needsUpdate=true;}
  rd.render(scene,cam);requestAnimationFrame(loop);
})();
