import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {alpineGrove,finishEnamel,positionContact} from '../src/trail/alpine-detail.js';
import {sectionRiverEdges} from '../src/trail/himachal-section.js';

test('gloss treatment leaves selected matte finishes untouched',()=>{
  const paint=new T.MeshPhysicalMaterial({roughness:.81,clearcoat:0});
  finishEnamel(paint,'matte');
  assert.equal(paint.roughness,.81);
  assert.equal(paint.clearcoat,0);
  finishEnamel(paint,'oem');
  assert.ok(paint.clearcoat>.5 && paint.roughness<.4);
  paint.dispose();
});

test('contact sits on the deck, tilts with the surface and fades in midair',()=>{
  const m=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial());
  const world={supportHeight:(x,z)=>12.4+.12*x+.06*z,height:()=>7};
  for(const yaw of [0,Math.PI/2,Math.PI,-.7]){
    positionContact(m,world,{x:0,z:0,y:12.4,yaw});
    assert.ok(m.position.y>12.4 && m.position.y<12.46);
    const normal=new T.Vector3(0,0,1).applyQuaternion(m.quaternion);
    assert.ok(normal.dot(new T.Vector3(-.12,1,-.06).normalize())>.999);
    assert.equal(m.material.opacity,1);
  }
  positionContact(m,world,{x:0,z:0,y:14,yaw:0});
  assert.equal(m.material.opacity,0);
  m.geometry.dispose();m.material.dispose();
});

test('Himachal trees have reproducible placement and leave the route and river clear',()=>{
  const world={course:{id:'mountain'},contains:()=>true,routeDistance:x=>Math.abs(x),
    height:()=>1,waterSurface:(x,z)=>z<25?1:null};
  const a=new T.Group(),b=new T.Group();
  alpineGrove(world,a);alpineGrove(world,b);
  const m=a.children[0];
  assert.ok(m.count>300 && m.count<=1050);
  assert.deepEqual(m.instanceMatrix.array,b.children[0].instanceMatrix.array);
  for(let i=0;i<m.count;i++){
    const pos=new T.Vector3(),matrix=new T.Matrix4();m.getMatrixAt(i,matrix);
    pos.setFromMatrixPosition(matrix);
    assert.ok(Math.abs(pos.x)>=9 && pos.z>=25);
    assert.ok(pos.z<=105 || pos.z>=208 || Math.abs(pos.x-22)>=12);
  }
  const other=new T.Group();alpineGrove({course:{id:'sand'}},other);
  assert.equal(other.children.length,0);
  for(const g of [a,b])for(const node of g.children){node.geometry.dispose();node.material.dispose();node.dispose();}
});

test('river strip stays ordered and tapers to both ends',()=>{
  for(let z=110;z<=205;z+=.25){
    const {left,right}=sectionRiverEdges(z);
    assert.ok(left<=right && right-left<14);
    if(z===110||z===205)assert.equal(left,right);
  }
});
