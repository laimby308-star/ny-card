// Букет по референсу: хризантемы, садовые розы, гортензия, антуриум, эрингиум, ягоды илекса.
// Всё строится кодом (Three.js r128), без внешних 3D-моделей.
const T=THREE;
let _s=11;const rnd=()=>(_s=_s*16807%2147483647)/2147483647,R=(a,b)=>a+(b-a)*rnd();
const C=h=>new T.Color(h).convertSRGBToLinear(),V=(x,y,z)=>new T.Vector3(x,y,z),UP=V(0,1,0),cl=(v,a,b)=>Math.max(a,Math.min(b,v));

const pMat=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,roughness:.5,clearcoat:.3,clearcoatRoughness:.45});
const lMat=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,roughness:.4,clearcoat:.45,clearcoatRoughness:.35});
const sMat=new T.MeshStandardMaterial({color:C('#4d7a3e'),roughness:.6});
const brMat=new T.MeshStandardMaterial({color:C('#4a2a1c'),roughness:.7});

// лепесток: плоскость, изогнутая по ширине/высоте; цвета хранятся в вершинах
function petal(w,h,o){
  const g=new T.PlaneGeometry(1,1,6,10),p=g.attributes.position,col=[],c0=C(o.c0),c1=C(o.c1),c=new T.Color();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),v=p.getY(i)+.5,pw=o.base+(1-o.base)*Math.sin(Math.PI*Math.pow(v,o.tip)),X=x*w*pw;
    p.setXYZ(i,X,v*h,o.bend*v*v*h-o.cup*X*X/w+o.ruf*Math.sin(x*9+v*5)*v*v*w*.08);
    c.copy(c0).lerp(c1,Math.pow(v,1.3)).multiplyScalar(.5+.5*Math.min(1,v*2.2));col.push(c.r,c.g,c.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;
}
// венчик из n лепестков по кругу
function ring(g,geo,n,r,tilt,y,off,mat){
  for(let i=0;i<n;i++){
    const pv=new T.Group();pv.rotation.y=off+i/n*6.283+R(-.1,.1);pv.position.y=y;
    const m=new T.Mesh(geo,mat||pMat);m.position.z=r;m.rotation.x=tilt+R(-.06,.06);m.scale.setScalar(R(.94,1.06));
    m.castShadow=m.receiveShadow=true;pv.add(m);g.add(pv);
  }
}
// склеиваем сотни лепестков в один меш (быстро даже на телефоне)
function bake(g,mat){
  g.updateMatrixWorld(true);const P=[],N=[],K=[],I=[];let o=0;
  g.traverse(m=>{
    if(!m.isMesh)return;
    const e=m.geometry.clone().applyMatrix4(m.matrixWorld),p=e.attributes.position,n=e.attributes.normal,c=e.attributes.color,x=e.index;
    for(let i=0;i<p.count;i++){
      P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));
      if(c)K.push(c.getX(i),c.getY(i),c.getZ(i));else K.push(m.userData.col.r,m.userData.col.g,m.userData.col.b);
    }
    if(x)for(let i=0;i<x.count;i++)I.push(x.getX(i)+o);else for(let i=0;i<p.count;i++)I.push(i+o);o+=p.count;
  });
  const b=new T.BufferGeometry();
  b.setAttribute('position',new T.Float32BufferAttribute(P,3));b.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  b.setAttribute('color',new T.Float32BufferAttribute(K,3));b.setIndex(I);
  const m=new T.Mesh(b,mat);m.castShadow=m.receiveShadow=true;return m;
}
function sepals(g,r){
  ring(g,petal(.14*r,.5*r,{base:0,tip:.8,bend:.2,cup:.3,ruf:0,c0:'#2d5a30',c1:'#6f9d52'}),5,.03,2.3,-.02,0,lMat);
  const b=new T.Mesh(new T.SphereGeometry(.13*r,16,12),sMat);b.position.y=-.06*r;b.scale.y=.8;g.add(b);
}
const leaf=(w,h,b)=>petal(w,h,{base:0,tip:.75,bend:b,cup:.5,ruf:.7,c0:'#1c4a2c',c1:'#78ad62'});

// садовая роза (персиковая): много чашеобразных лепестков
function rose(c0,c1,s,op){
  const g=new T.Group(),tg=new T.Group(),L=[[3,.05,.05,.42,-.9,.4],[4,.09,.12,.55,-.7,.52],[5,.14,.3,.7,-.45,.66],[6,.2,.55,.85,-.2,.8],[7,.27,.85,1,.15,.95],[8,.34,1.1,1.1,.45,1.05]];
  L.forEach((l,i)=>ring(tg,petal(l[5],l[3],{base:.32,tip:.8,bend:l[4],cup:.8,ruf:i>2?1:0,c0,c1:i<2?c0:c1}),l[0],l[1],l[2]*op,i*.008,i*.7));
  g.add(bake(tg,pMat));sepals(g,1);g.scale.setScalar(s);return g;
}
// бордовая хризантема: девять слоёв узких лепестков
function mum(c0,c1,s){
  const g=new T.Group(),tg=new T.Group();
  for(let i=0;i<9;i++)ring(tg,petal(.1+i*.012,.34+i*.055,{base:.55,tip:.9,bend:-.25+i*.12,cup:.5,ruf:0,c0,c1}),10+i*3+(i>6?1:0),.03+i*.045,.06+i*.15,i*.004,i*.5);
  g.add(bake(tg,pMat));sepals(g,1.2);g.scale.setScalar(s);return g;
}
// гортензия: шар из плоских зелёных соцветий
function hydr(s){
  const g=new T.Group(),tg=new T.Group(),FG=new T.IcosahedronGeometry(1,1),cs=[C('#7ea644'),C('#a9cf62'),C('#cfe59a')];
  for(let i=0;i<170;i++){
    const th=R(0,1.4),ph=R(0,6.283),n=V(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph)),m=new T.Mesh(FG,pMat),z=R(.09,.14);
    m.position.copy(n).multiplyScalar(.6);m.quaternion.setFromUnitVectors(UP,n);m.scale.set(z,z*.4,z);
    m.userData.col=cs[0].clone().lerp(cs[1],rnd()).lerp(cs[2],rnd()*.5*th/1.4);tg.add(m);
  }
  g.add(bake(tg,pMat));g.scale.setScalar(s);return g;
}
// эрингиум: голубой колючий шар с «воротником» из игл
function eryn(s){
  const g=new T.Group(),tg=new T.Group(),geo=petal(.07,.62,{base:0,tip:.8,bend:.05,cup:0,ruf:0,c0:'#5d7f8e',c1:'#b8d0da'});
  ring(tg,geo,9,.06,1.25,0,0);ring(tg,geo,9,.06,.85,.03,.35);g.add(bake(tg,lMat));
  const h=new T.Mesh(new T.SphereGeometry(.15,18,14),new T.MeshStandardMaterial({color:C('#486b7d'),roughness:.7}));
  h.scale.y=1.2;h.position.y=.1;h.castShadow=true;g.add(h);g.scale.setScalar(s);return g;
}
// антуриум: глянцевое красное «сердце» с кремовым початком
function anth(s){
  const g=new T.Group(),sp=new T.SphereGeometry(1,40,28),p=sp.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),hx=x*(1.02+.2*y),hy=y>0?y*1.1-.4*Math.exp(-x*x*9)*y:y*1.3,q=y<0?1+.45*y:1;
    p.setXYZ(i,hx*q*.8,hy,z*.18+.025*Math.sin(x*16)*Math.sin(y*16));
  }
  sp.computeVertexNormals();
  const m=new T.Mesh(sp,new T.MeshPhysicalMaterial({color:C('#b3180f'),roughness:.28,clearcoat:1,clearcoatRoughness:.2}));m.castShadow=true;
  const sd=new T.Mesh(new T.CylinderGeometry(.045,.07,.6,12).translate(0,.3,0),new T.MeshStandardMaterial({color:C('#efe3a8'),roughness:.6}));
  sd.rotation.x=Math.PI/2-.4;sd.position.set(0,-.1,.12);
  const w=new T.Group();w.add(m,sd);w.rotation.x=-1.25;g.add(w);g.scale.setScalar(s);return g;
}

function buildBouquet(scene,reduce){
  const bq=new T.Group(),heads=[],bl=[],DOME=V(0,-1.1,0);scene.add(bq);
  const dirAt=(th,ph)=>V(Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph));
  function stem(P,rad,mat){
    const A=V(R(-.15,.15),-3.4,R(-.15,.15)),B=A.clone().lerp(P,.35),Cc=A.clone().lerp(P,.72);
    B.x*=.5;B.z*=.5;Cc.x+=R(-.12,.12);Cc.z+=R(-.12,.12);
    const cu=new T.CatmullRomCurve3([A,B,Cc,P]),m=new T.Mesh(new T.TubeGeometry(cu,28,rad,8),mat||sMat);
    m.castShadow=true;bq.add(m);return{cu,dir:P.clone().sub(Cc).normalize()};
  }
  function place(g,P,dir,t,th,ph,d){
    g.position.copy(P);g.quaternion.setFromUnitVectors(UP,dir);bq.add(g);
    heads.push({g,s:g.scale.x,d,ph,th,t});if(!reduce)g.scale.setScalar(.001);
  }
  // крупные цветы по куполу
  const MAIN='CRARHRCRARCRHARCRAHRCRAR',RC=[['#a8420f','#f0a070'],['#c25a1e','#f5b080'],['#d0703a','#f8c090'],['#b8405a','#eaa0aa']];
  for(let i=0;i<24;i++){
    const th=1.15*Math.sqrt((i+.5)/24),ph=i*2.39996,d=dirAt(th,ph),P=DOME.clone().addScaledVector(d,2.6),t=MAIN[i],{cu,dir}=stem(P,t=='H'?.07:.045);
    const g=t=='C'?mum('#1e040b','#6e1a2e',R(.64,.74)):t=='R'?rose(RC[i%4][0],RC[i%4][1],R(.42,.52),.8):t=='H'?hydr(R(.8,.9)):anth(R(.5,.6));
    if(t=='R'&&i%2){
      const lf=new T.Mesh(leaf(.4,.9,.3),lMat),o=V(d.x,0,d.z).normalize().multiplyScalar(.8).add(V(0,.6,0)).normalize();
      lf.position.copy(cu.getPoint(.6));lf.quaternion.setFromUnitVectors(UP,o);lf.castShadow=true;bq.add(lf);
    }
    place(g,P,dir,t,th,ph,.3+(1-th/1.15)*.5+rnd()*.9);
  }
  // эрингиум и ветки с ягодами торчат между цветами
  const oc=[C('#ff7a1c'),C('#e8541a'),C('#f59a2a')];
  for(let i=0;i<24;i++){
    const th=R(.1,1.2),ph=i*3.1+1,P=DOME.clone().addScaledVector(dirAt(th,ph),i%2?3.2:2.95);
    if(i%2){const{dir}=stem(P,.02,brMat);place(eryn(R(.6,.75)),P,dir,'E',th,ph,.5+rnd()*1.1);}
    else{const{cu}=stem(P,.016,brMat);for(let k=0;k<26;k++)bl.push({p:cu.getPoint(R(.45,1)).add(V(R(-.1,.1),R(-.08,.08),R(-.1,.1))),s:R(.055,.085),c:oc[k%3]});}
  }
  const im=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),new T.MeshStandardMaterial({roughness:.35}),bl.length),mx=new T.Matrix4(),q=new T.Quaternion();
  bl.forEach((b,i)=>{mx.compose(b.p,q,V(b.s,b.s,b.s));im.setMatrixAt(i,mx);im.setColorAt(i,b.c);});
  im.castShadow=true;bq.add(im);
  // кольца листьев закрывают стебли
  [[1.1,.7,10,1.4,.3],[1.8,1,10,1.2,.35]].forEach((l,j)=>{
    const g=new T.Group();g.position.y=-.5;
    for(let i=0;i<l[2];i++)ring(g,leaf(.8,l[3],l[4]),1,l[0],l[1],0,i/l[2]*6.283+j*.28+R(-.08,.08),lMat);
    g.children.forEach((pv,i)=>pv.rotation.y=i/l[2]*6.283+j*.28+R(-.08,.08));bq.add(g);
  });
  // обёртка: персиковая тишью + бордовая плёнка
  const wrap=(rt,rb,h,y,mat,sc,amp,cut)=>{
    const g=new T.CylinderGeometry(rt,rb,h,96,32,true),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),yy=p.getY(i),z=p.getZ(i),f=(yy+h/2)/h,th=Math.atan2(z,x),a=.3+f*.7;
      const rf=1+a*(.06*Math.sin(th*6+yy*1.5)+.04*Math.sin(th*11-yy*3)+amp*.04*Math.sin(th*17+yy*5)*Math.sin(yy*9+th));
      let Y=yy+amp*.03*Math.sin(th*13+yy*4);if(f>.999)Y-=.08*Math.sin(th*9)+cut*Math.max(0,Math.sin(th));
      p.setXYZ(i,x*rf*sc,Y,z*rf*sc);
    }
    g.computeVertexNormals();const m=new T.Mesh(g,mat);m.position.y=y;m.castShadow=m.receiveShadow=true;bq.add(m);
  };
  wrap(2.9,.12,3.6,-1.8,new T.MeshStandardMaterial({color:C('#e8a98c'),roughness:.9,side:T.DoubleSide}),.92,.6,.2);
  wrap(2.55,.25,3.2,-2.1,new T.MeshStandardMaterial({color:C('#6e1f2e'),roughness:.38,metalness:.1}),1,0,.5);
  wrap(2.55,.25,3.2,-2.1,new T.MeshStandardMaterial({color:C('#b8362b'),roughness:.6,side:T.BackSide}),.985,0,.5);
  // кремовые и зелёная ленты с бантом
  const rib=new T.MeshStandardMaterial({color:C('#ecdcb4'),roughness:.35,metalness:.15}),grn=new T.MeshStandardMaterial({color:C('#6e8f35'),roughness:.4,metalness:.1});
  const band=new T.Mesh(new T.TorusGeometry(1.2,.07,16,90),rib);band.rotation.x=Math.PI/2;band.position.y=-2.55;band.castShadow=true;bq.add(band);
  for(let k=0;k<6;k++){
    const a=k/6*6.283,l=new T.Mesh(new T.TorusGeometry(.26+.05*(k%2),.04,10,40),k%3==2?grn:rib);
    l.position.set(Math.cos(a)*.22,-2.52+Math.sin(a)*.2,1.17);l.rotation.z=a;l.rotation.y=Math.cos(a)*.3;l.scale.y=.7;l.castShadow=true;bq.add(l);
  }
  [-1,-.5,.4,1].forEach((s,i)=>{
    const t=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(0,-2.55,1.15),V(s*.25,-3,1.02),V(s*.45,-3.45,.74),V(s*.3,-3.72,.62)]),20,.04,8),i==2?grn:rib);
    t.castShadow=true;bq.add(t);
  });
  return{bq,heads};
}
