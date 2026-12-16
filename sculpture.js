// A continuous stack of bevelled fins. Each cross section follows the curve's tangent.
const {cos, sin, PI, hypot} = Math;
const add = (a,b) => a.map((x,i)=>x+b[i]);
const sub = (a,b) => a.map((x,i)=>x-b[i]);
const mul = (a,k) => a.map(x=>x*k);
const unit = v => mul(v,1/hypot(...v));
const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];

function curve(t) {
  return [sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.15*sin(3*t)];
}
function makeSculpture() {
  const vertices = [], indices = [];
  const count = 212;
  const corners = 5;
  const ring = 4*corners;
  for (let i=0;i<count;i++) {
    const t = i*2*PI/count;
    const center = curve(t);
    const tangent = unit(sub(curve(t+.002),curve(t-.002)));
    const horizontal = unit(cross(tangent,[0,0,1]));
    const up = cross(horizontal,tangent);
    const twist = t + .22;
    const width = add(mul(horizontal,cos(twist)),mul(up,sin(twist)));
    const height = cross(width,tangent);
    const depth = .053;
    const bevel = .019;
    const radius = .16;
    const first = vertices.length/7;
    for(const [side,angle] of [[-1,PI/2],[-1,.65],[-1,0],[1,0],[1,.65],[1,PI/2]]) {
      for(let corner=0;corner<4;corner++){
        const start=corner*PI/2;
        const offset = add(mul(width,Math.sign(cos(start+.6))*(.78-radius)),
                           mul(height,Math.sign(sin(start+.6))*(.69-radius)));
        for(let j=0;j<corners;j++){
          const a = start + PI/2*j/(corners-1);
          const radial = add(mul(width,cos(a)),mul(height,sin(a)));
          const normal = add(mul(radial,cos(angle)),mul(tangent,side*sin(angle)));
          const point = add(add(center,offset),add(mul(radial,radius-bevel+bevel*cos(angle)),mul(tangent,side*(depth-bevel+bevel*sin(angle)))));
          vertices.push(...point,...normal,1-.26*sin(angle));
        }
      }
    }
    for(let k=0;k<5;k++) {
      const base=first+k*ring;
      for(let j=0;j<ring;j++){
        const a=base+j,b=base+(j+1)%ring;
        indices.push(a,b,a+ring,b,b+ring,a+ring);
      }
    }
    for(const side of [-1,1]){
      const base = side === -1 ? first : first+5*ring;
      const middle = vertices.length/7;
      vertices.push(...add(center,mul(tangent,side*depth)),...mul(tangent,side),.08);
      for(let j=0;j<ring;j++) indices.push(middle,base+j,base+(j+1)%ring);
    }
  }
  return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}
const vertexSource = `
attribute vec3 position;
attribute vec3 normal;
attribute float light;
uniform vec3 rotation;
varying vec3 n;
varying vec3 p;
varying float ao;
void main(){
  vec3 c=cos(rotation),s=sin(rotation);
  mat3 rx=mat3(1.,0.,0.,0.,c.x,s.x,0.,-s.x,c.x);
  mat3 ry=mat3(c.y,0.,-s.y,0.,1.,0.,s.y,0.,c.y);
  mat3 rz=mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.);
  mat3 r=rz*ry*rx;
  n=r*normal;
  p=r*position;
  ao=light;
  gl_Position=vec4(p.xy/4.05,-p.z*.17,1.);
}`;
const fragmentSource = `
precision highp float;
varying vec3 n;
varying vec3 p;
varying float ao;
void main(){
  vec3 N=normalize(n);
  vec3 view=vec3(0.,0.,1.);
  vec3 key=normalize(vec3(-.5,.88,.55));
  float d=.52+.48*dot(N,key);
  float ambient=clamp(.56+.22*p.z+.12*p.y,.18,1.);
  float shadow=clamp(.26+.44*d+.44*ambient,.0,1.)*ao;
  vec3 base=mix(vec3(.37,.011,.001),vec3(1.,.235,.002),smoothstep(.24,.68,shadow));
  base=mix(base,vec3(1.,.575,.18),smoothstep(.72,1.07,shadow));
  vec3 reflected=reflect(-view,N);
  float spec=pow(max(0.,dot(reflected,normalize(vec3(-.5,.8,.3)))),12.);
  spec+=.65*pow(max(0.,dot(reflected,normalize(vec3(.75,.58,-.09)))),22.);
  float rim=pow(1.-abs(N.z),4.);
  vec3 rgb=base*(.48+.58*shadow)+ao*(.46*spec+.15*rim)*vec3(1.,.88,.65);
  gl_FragColor=vec4(rgb,1.);
}`;

// Render the model only in response to interaction and the short entrance.
function createRenderer(canvas) {
  const gl = canvas.getContext('webgl', {alpha:true, antialias:true});
  if (!gl) return null;
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  attach(gl.VERTEX_SHADER,vertexSource);
  attach(gl.FRAGMENT_SHADER,fragmentSource);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const mesh = makeSculpture();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
  for (const [name,size,offset] of [['position',3,0],['normal',3,12],['light',1,24]]) {
    const id = gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(id);
    gl.vertexAttribPointer(id,size,gl.FLOAT,false,28,offset);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  const rotation = gl.getUniformLocation(program,'rotation');
  return (angle,tilt) => {
    const size = Math.min(1520, Math.round(canvas.clientWidth*Math.max(1.6,window.devicePixelRatio)));
    if (canvas.width !== size) {
      canvas.width=canvas.height=size;
      gl.viewport(0,0,size,size);
    }
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(rotation,-.23+tilt,-.28+angle,-.70);
    gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0);
  };
}

function mountSculpture() {
  const area = document.querySelector('.art');
  const canvas = area.querySelector('canvas');
  const poster = area.querySelector('img');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let render;
  try { render = createRenderer(canvas); } catch { render = null; }
  let angle=0, tilt=0, target=0, targetTilt=0, drag=null, frame=0, lastIndex=0;
  const snapshots = new Map([[0,poster]]);
  function paint() {
    frame=0;
    const ease = reduced.matches ? 1 : drag ? .46 : .14;
    angle += (target-angle)*ease;
    tilt += (targetTilt-tilt)*ease;
    if (render) {
      render(angle,tilt);
      area.classList.add('rendered');
    } else {
      const index = ((Math.round(angle*18/PI)%36)+36)%36;
      if (index !== lastIndex) {
        lastIndex = index;
        if (!snapshots.has(index)) {
          const next = new Image();
          next.src = 'media/turn/'+index+'.webp';
          snapshots.set(index,next);
        }
        const url = index ? snapshots.get(index).src : 'media/loop.webp';
        snapshots.get(index).decode().then(()=>{
          if (lastIndex===index) poster.src=url;
        }).catch(()=>{});
      }
    }
    if (Math.abs(target-angle)+Math.abs(targetTilt-tilt)>.0005) schedule();
  }
  function schedule() {
    if (!frame) frame=requestAnimationFrame(paint);
  }
  function update() {
    area.setAttribute('aria-valuenow',String((Math.round(target*180/PI)%360+360)%360));
    schedule();
  }
  canvas.addEventListener('webglcontextlost',()=>{
    render=null;
    area.classList.remove('rendered');
    schedule();
  });
  area.addEventListener('pointerdown',event=>{
    if (!event.isPrimary || event.button!==0) return;
    area.setPointerCapture(event.pointerId);
    drag={x:event.clientX,angle};
    area.classList.add('dragging');
  });
  area.addEventListener('pointermove', event=>{
    if (!event.isPrimary) return;
    if (drag) {
      target=drag.angle+(event.clientX-drag.x)*PI*2/area.clientWidth;
      update();
    } else if (!reduced.matches && event.pointerType==='mouse' && render) {
      const bounds=area.getBoundingClientRect();
      targetTilt=.32*((event.clientY-bounds.top)/bounds.height-.5);
      schedule();
    }
  });
  area.addEventListener('lostpointercapture',()=>{
    drag=null;
    area.classList.remove('dragging');
  });
  area.addEventListener('pointerleave',()=>{
    targetTilt=0;
    schedule();
  });
  area.addEventListener('keydown',event=>{
    if (event.key==='Home') target=0;
    else if (event.key==='End') target=2*PI*359/360;
    else if (['ArrowRight','ArrowUp'].includes(event.key)) target+=PI/18;
    else if (['ArrowLeft','ArrowDown'].includes(event.key)) target-=PI/18;
    else return;
    event.preventDefault();
    update();
  });
  area.addEventListener('dblclick',()=>{target=0;update();});
  if (render && !reduced.matches) angle=-.65;
  new ResizeObserver(schedule).observe(area);
  schedule();
}
mountSculpture();
