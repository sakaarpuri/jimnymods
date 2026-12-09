import * as T from 'three';

// Visual detail only. Driving surfaces, collisions and the recorded path remain unchanged.
export function finishEnamel(paint,finish){
  if(!finish || ['oem','gloss','twotone'].includes(finish)){
    paint.roughness=.245;
    paint.clearcoat=.82;
    paint.clearcoatRoughness=.14;
    paint.envMapIntensity=.65;
  }
}

export function positionContact(contact,world,state){
  const {x,z,yaw}=state,ground=world?.supportHeight||world?.height;
  if(!ground)return;
  const y=ground(x,z),c=Math.cos(yaw),s=Math.sin(yaw);
  const slope=(dx,dz)=>(ground(x+dx,z+dz)-ground(x-dx,z-dz))/2;
  const pitch=-Math.atan(slope(s,c)),roll=Math.atan(slope(c,-s));
  contact.position.set(x,y+.043,z);
  contact.rotation.set(pitch,yaw,roll,'YXZ');
  contact.rotateX(-Math.PI/2);
  contact.material.opacity=Math.max(0,1-Math.max(0,state.y-y-.16)*1.8);
}

// A small, asymmetric tiered fir. Branch tips and the steep spine form a
// single instanced mesh. Varying the radius and height breaks up the outline.
function firGeometry(){
  const vertices=[],colors=[];
  function triangle(a,b,c,tone){
    vertices.push(...a,...b,...c);
    for(const k of [.74,1,.85])colors.push(k*tone,k*tone,k*tone);
  }
  const point=(angle,r,y)=>[Math.cos(angle)*r,y,Math.sin(angle)*r];
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4,b=(j+1)*Math.PI/4;
    triangle(point(a,.016,0),[0,.68,0],point(b,.016,0),.3);
  }
  for(let level=0;level<8;level++){
    const y=.14+level*.095,r=.18*(1-level*.103);
    const tip=[0,Math.min(1,y+.245),0];
    for(let j=0;j<11;j++){
      const angle=level*2.36+j*2*Math.PI/11,step=Math.PI/11;
      const left=point(angle,r*.61,y+.035),right=point(angle+step*2,r*.61,y+.035);
      const outer=point(angle+step,r*(.93+.15*Math.sin(j*23+level)),y+.028*Math.cos(j*17+level));
      const brightness=.65+level*.065+.16*Math.cos(j*5+level);
      triangle(left,tip,outer,brightness);
      triangle(outer,tip,right,brightness*.86);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

export function alpineGrove(world,parent){
  if(world.course.id!=='mountain')return;
  let seed=2772;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const mobile=typeof matchMedia==='function'&&matchMedia('(max-width:700px), (pointer:coarse)').matches;
  const points=[],cells=new Set(),target=mobile?570:1050;
  for(let i=0;i<target*6&&points.length<target;i++){
    const x=-108+random()*300,z=8+random()*308;
    const cell=Math.floor(x/3.7)+','+Math.floor(z/3.7);
    if(cells.has(cell)||world.routeDistance(x,z)<9||world.landmarkRouteDistance?.(x,z)<5)continue;
    if(Math.abs(z-130)<7&&x>-14&&x<49)continue;
    if(z>105&&z<208&&Math.abs(x-22)<12)continue;
    if(z>85&&z<208&&x>35&&x<80)continue;
    if(world.waterSurface?.(x,z)!=null||!world.contains(x,z))continue;
    const y=world.height(x,z);
    if(Math.abs(world.height(x+1,z)-y)>1.1||Math.abs(world.height(x,z+1)-y)>1.1)continue;
    const cluster=Math.sin(x*.089+Math.sin(z*.05))+Math.cos(z*.081);
    if(cluster<-.52&&random()>.13)continue;
    cells.add(cell);
    points.push([x,y,z,5+random()*9,random()*6.28,.85+random()*.45,random()]);
  }
  if(!points.length)return;
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  material.color.setRGB(.66,.49,.52);
  const mesh=new T.InstancedMesh(firGeometry(),material,points.length);
  mesh.name='Himachal hillside firs';
  const dummy=new T.Object3D(),colour=new T.Color();
  points.forEach(([x,y,z,h,angle,width,tint],i)=>{
    dummy.position.set(x,y-.32,z);dummy.rotation.y=angle;dummy.scale.set(h*width,h,h*width);dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);
    mesh.setColorAt(i,colour.setRGB(.041+.055*tint,.105+.106*tint,.063+.037*tint));
  });
  mesh.receiveShadow=true;
  mesh.computeBoundingSphere();
  parent.add(mesh);
}
