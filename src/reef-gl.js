// World axes: east, south, up. The eye orbits the focal point during flight.
// Water-plane picking is the algebraic inverse of the vertex shader at z=0.
export function camera(w, h, p = [5, 6.6], follow = 0, turn = 0) {
  const pitch = 0.96 - 0.5 * follow,
    s = Math.sin(pitch),
    c = Math.cos(pitch);
  const d = 21 - 11.7 * follow,
    f = Math.min(1.65 * w, 1.68 * h) * (1 - 0.23 * follow);
  const x = 5 + (p[0] - 5) * follow,
    y = 6.6 + (p[1] - 6.6) * follow;
  const a = Math.cos(turn),
    b = Math.sin(turn);
  return {
    eye: [x, y, d, follow * 1.6],
    axis: [a, b, s, c],
    lens: [(2 * f) / w, (2 * f) / h],
    pick(u, v) {
      const dy = (v - 0.5) * h,
        yy = (dy * d) / (f * s + dy * c);
      return [x + ((u - 0.5) * w * (d - yy * c)) / f, y + yy];
    },
    project([px, py], z = 0) {
      const u = a * (px - x) - b * (py - y),
        v = a * (py - y) + b * (px - x);
      const q = f / (d - c * v - s * (z - follow * 1.6));
      return [w / 2 + u * q, h / 2 + (s * v - c * (z - follow * 1.6)) * q];
    },
  };
}

const vertex = `
attribute vec3 point, pigment;
uniform vec4 eye,axis;
uniform vec2 lens;
varying vec3 pos, color;
varying float depth;
void main(){
  if(pigment.r< -1.5){
    gl_Position=vec4(point.xy,.99999,1.);
    depth=0.;pos=point;color=pigment;return;
  }
  vec2 xy=point.xy-eye.xy;
  vec2 uv=vec2(dot(xy,vec2(axis.x,-axis.y)),dot(xy,axis.yx));
  float z=point.z-eye.w;
  depth=eye.z-uv.y*axis.w-z*axis.z;
  gl_Position=vec4(vec2(uv.x,z*axis.w-uv.y*axis.z)*lens,depth*1.005-0.4,depth);
  pos=point;
  color=pigment;
}`;
const fragment = `
precision highp float;
varying vec3 pos, color;
varying float depth;
uniform float t;
uniform vec3 reef[5];
uniform vec3 deep, shoal, mist;
uniform float aspect;
float swell(vec2 p) {
  return sin(p.x+sin(p.y+t))*sin(p.y*1.35+t)+0.46*sin(2.3*p.x+p.y-t);
}
void main(){
  vec3 col=color;
  if(color.r< -1.5){
    vec2 sun=pos.xy-vec2(.34,.76);
    sun.x*=aspect;
    float rays=pow(max(0.,cos(atan(sun.y,sun.x)*13.+.16*t)),3.);
    col=mix(mist,vec3(.13,.55,.97),smoothstep(.36,1.17,pos.y));
    col+=vec3(1.,.74,.37)*(.3*exp(-3.*length(sun))+.06*rays);
    col=mix(col,vec3(1.,.99,.78),1.-smoothstep(.099,.105,length(sun)));
    gl_FragColor=vec4(col,1.);return;
  }
  if(color.r<0.){
    vec2 p=pos.xy;
    float n=swell(p*vec2(2.6,4.2));
    vec2 delta=abs((p-vec2(5.,6.))/vec2(6.1,7.1));
    float shelf=6.*(1.-pow(pow(delta.x,6.)+pow(delta.y,6.),1./6.))
      +.28*sin(p.x*1.5+p.y)+.16*sin(p.y*1.7-p.x);
    float r=shelf;
    float sh=10.;
    for(int i=0;i<5;i++){
      vec2 off=p-reef[i].xy;
      r=min(r,length(off)-reef[i].z);
      sh=min(sh,length(off-vec2(.44,.32))-reef[i].z);
    }
    float d=r+.07*n;
    float pool=clamp(.72-.053*p.y+.17*swell(p*.65),0.,1.);
    col=mix(deep,shoal,clamp(pool+.61*exp(-1.7*abs(d)),0.,1.));
    col+=.028*n+.018*swell(p*vec2(4.,20.));
    col+=vec3(.04,.07,.05)*(1.-smoothstep(.0,.14,abs(swell(p*4.3)-.72)));
    col*=mix(.65,1.,smoothstep(-.02,.12,sh));
    float froth=max(1.-smoothstep(.04,.22,abs(d)),(1.-smoothstep(.00,.034,abs(d-.3-.06*sin(t*2.))))*smoothstep(-.2,.65,n));
    col=mix(col,vec3(.84,1.,.95),froth);
    float glint=pow(max(.0,swell(p*vec2(4.8,22.))*.685),14.);
    col+=glint*vec3(.8,1.,1.);
    col*=1.-.12*smoothstep(.25,1.6,1.3-shelf);
    float stream=p.y-9.5-.92*sin(.87*p.x);
    float eddy=stream+.038*sin(p.x*6.-t*3.)+.024*n;
    float thread=pow(.5+.5*cos(eddy*28.),8.);
    float pulse=.5+.5*sin(4.*(p.x-t)-3.*abs(stream));
    float arrows=pow(max(.0,cos(3.14*(p.x+abs(stream)-t))),9.);
    float flow=.22+.44*pulse*thread+.4*arrows;
    col=mix(col,vec3(.36,1.,.91),exp(-4.*eddy*eddy)*flow*smoothstep(.08,.38,d));
    col+=vec3(.105,.073,.04)*pow(max(0.,sin(p.x*1.85+p.y*.58+.22*t)),5.);
  }
  gl_FragColor=vec4(mix(col,mist,smoothstep(25.,51.,depth)*.95),1.);
}`;

export function renderer(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const uniforms = {};
  for (const k of [
    'eye',
    'axis',
    'lens',
    'reef[0]',
    't',
    'aspect',
    'deep',
    'shoal',
    'mist',
  ])
    uniforms[k] = gl.getUniformLocation(program, k);
  const buffers = [gl.createBuffer(), gl.createBuffer()];
  const attrs = ['point', 'pigment'].map((k) =>
    gl.getAttribLocation(program, k),
  );
  let count;
  return {
    course(vertices, reefs, palette) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0]);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(vertices),
        gl.STATIC_DRAW,
      );
      count = vertices.length / 6;
      gl.uniform3fv(
        uniforms['reef[0]'],
        [...reefs, [99, 99, 0]].slice(0, 5).flat(),
      );
      for (const k of ['deep', 'shoal', 'mist'])
        gl.uniform3fv(uniforms[k], palette[k]);
      gl.clearColor(...palette.mist, 1);
    },
    draw(cam, time, vertices) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4fv(uniforms.eye, cam.eye);
      gl.uniform4fv(uniforms.axis, cam.axis);
      gl.uniform2fv(uniforms.lens, cam.lens);
      gl.uniform1f(uniforms.t, time);
      gl.uniform1f(uniforms.aspect, canvas.width / canvas.height);
      buffers.forEach((buf, i) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        if (i)
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array(vertices),
            gl.STREAM_DRAW,
          );
        attrs.forEach((a, k) => {
          gl.enableVertexAttribArray(a);
          gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 24, k * 12);
        });
        gl.drawArrays(gl.TRIANGLES, 0, i ? vertices.length / 6 : count);
      });
    },
    dispose() {
      for (const buf of buffers) gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    },
  };
}
