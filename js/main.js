// Сцена, свет, скролл-анимация, вход по паролю и музыка.
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,$=id=>document.getElementById(id);
const rd=new T.WebGLRenderer({antialias:true,alpha:true});
rd.setPixelRatio(Math.min(devicePixelRatio,2));rd.outputEncoding=T.sRGBEncoding;
rd.toneMapping=T.ACESFilmicToneMapping;rd.toneMappingExposure=1.2;
rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFSoftShadowMap;
document.body.appendChild(rd.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.1,100);

// свет: тёплый ключевой, холодный контровой, мягкий общий
scene.add(new T.HemisphereLight(0xffeedd,0x16302f,.75));
const key=new T.DirectionalLight(0xffdcb4,2.3);key.position.set(5,9,6);key.castShadow=true;
key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0006;key.shadow.normalBias=.03;
Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:30});scene.add(key);
const rim=new T.DirectionalLight(0x74d8cf,1.3);rim.position.set(-6,3,-5);scene.add(rim);
const warm=new T.PointLight(0xffb27a,.9,12);warm.position.set(0,1.5,3.5);scene.add(warm);

const {bq,heads}=buildBouquet(scene,reduce);
const fl=new T.Mesh(new T.CircleGeometry(9,48),new T.ShadowMaterial({opacity:.4}));
fl.rotation.x=-Math.PI/2;fl.position.y=-3.82;fl.receiveShadow=true;scene.add(fl);

// снег
const PN=150,pp=new Float32Array(PN*3);for(let i=0;i<PN*3;i++)pp[i]=R(-5,5);
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));
scene.add(new T.Points(pg,new T.PointsMaterial({size:.07,color:0xc4d4ff,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false})));

// для каждой истории выбираем крупный цветок и считаем угол, при котором он смотрит на камеру
const ST=CONFIG.stories,A=[],RX=[];let rx=.12,ry=0,tx=.12,ty=0,zoom=.78,T0=1e9,cur=-1;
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

// скролл -> поворот букета по часовой, смена историй, финал
function scrollStep(){
  const m=document.documentElement.scrollHeight-innerHeight,p=m>0?cl(scrollY/m,0,1):0,S=ST.length;
  const u=cl(p/.88,0,1)*(S-1),i=Math.min(Math.floor(u),S-2),f=u-i,e=cl((f-.25)/.5,0,1),s=e*e*(3-2*e);
  ty=A[i]+(A[i+1]-A[i])*s;tx=RX[i]+(RX[i+1]-RX[i])*s;
  const fin=cl((p-.88)/.12,0,1);ty-=fin*fin*2.5;tx=tx*(1-fin)+.1*fin;zoom=.78+.4*fin;
  const ri=Math.round(u);if(ri!==cur){cur=ri;$('story').textContent=ST[ri];}
  $('story').style.opacity=(Math.abs(u-ri)<.25&&fin<.05&&document.body.classList.contains('on'))?1:0;
  $('end').style.opacity=fin;$('end').style.transform='translateY('+(1-fin)*30+'px)';
}

// вход: логин + пароль, затем музыка и раскрытие цветов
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
  const dt=Math.min(clk.getDelta(),.05),t=clk.elapsedTime;
  scrollStep();rx+=(tx-rx)*.08;ry+=(ty-ry)*.08;
  bq.rotation.set(rx+Math.sin(t*.7)*.01,ry,Math.sin(t*.5)*.012);
  const a=cam.aspect,dist=(a<.8?15/(a*1.1):15)*zoom;cam.position.set(0,1.8,dist);cam.lookAt(0,-.2,0);
  if(!reduce)heads.forEach(h=>h.g.scale.setScalar(h.s*Math.max(.001,ease(cl((t-T0-h.d)/1.5,0,1)))));
  if(!reduce){const p=pg.attributes.position;for(let i=0;i<PN;i++){let y=p.getY(i)-dt*.3;if(y<-5)y=5;p.setY(i,y);}p.needsUpdate=true;}
  rd.render(scene,cam);requestAnimationFrame(loop);
})();
