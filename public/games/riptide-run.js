function Q(n,t,e=[5,6.6],o=0,a=0){let c=.96-.5*o,i=Math.sin(c),l=Math.cos(c),r=21-11.7*o,f=Math.min(1.65*n,1.68*t)*(1-.23*o),d=5+(e[0]-5)*o,s=6.6+(e[1]-6.6)*o,m=Math.cos(a),p=Math.sin(a);return{eye:[d,s,r,o*1.6],axis:[m,p,i,l],lens:[2*f/n,2*f/t],pick(y,v){let x=(v-.5)*t,g=x*r/(f*i+x*l);return[d+(y-.5)*n*(r-g*l)/f,s+g]},project([y,v],x=0){let g=m*(y-d)-p*(v-s),b=m*(v-s)+p*(y-d),M=f/(r-l*b-i*(x-o*1.6));return[n/2+g*M,t/2+(i*b-l*(x-o*1.6))*M]}}}var mt=`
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
}`,gt=`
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
}`;function at(n){let t=n.getContext("webgl",{alpha:!1,antialias:!0});if(!t)return null;let e=t.createProgram();for(let[l,r]of[[t.VERTEX_SHADER,mt],[t.FRAGMENT_SHADER,gt]]){let f=t.createShader(l);if(t.shaderSource(f,r),t.compileShader(f),!t.getShaderParameter(f,t.COMPILE_STATUS))throw Error(t.getShaderInfoLog(f));t.attachShader(e,f),t.deleteShader(f)}if(t.linkProgram(e),!t.getProgramParameter(e,t.LINK_STATUS))throw Error(t.getProgramInfoLog(e));t.useProgram(e),t.enable(t.DEPTH_TEST);let o={};for(let l of["eye","axis","lens","reef[0]","t","aspect","deep","shoal","mist"])o[l]=t.getUniformLocation(e,l);let a=[t.createBuffer(),t.createBuffer()],c=["point","pigment"].map(l=>t.getAttribLocation(e,l)),i;return{course(l,r,f){t.bindBuffer(t.ARRAY_BUFFER,a[0]),t.bufferData(t.ARRAY_BUFFER,new Float32Array(l),t.STATIC_DRAW),i=l.length/6,t.uniform3fv(o["reef[0]"],[...r,[99,99,0]].slice(0,5).flat());for(let d of["deep","shoal","mist"])t.uniform3fv(o[d],f[d]);t.clearColor(...f.mist,1)},draw(l,r,f){t.viewport(0,0,n.width,n.height),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),t.uniform4fv(o.eye,l.eye),t.uniform4fv(o.axis,l.axis),t.uniform2fv(o.lens,l.lens),t.uniform1f(o.t,r),t.uniform1f(o.aspect,n.width/n.height),a.forEach((d,s)=>{t.bindBuffer(t.ARRAY_BUFFER,d),s&&t.bufferData(t.ARRAY_BUFFER,new Float32Array(f),t.STREAM_DRAW),c.forEach((m,p)=>{t.enableVertexAttribArray(m),t.vertexAttribPointer(m,3,t.FLOAT,!1,24,p*12)}),t.drawArrays(t.TRIANGLES,0,s?f.length/6:i)})},dispose(){for(let l of a)t.deleteBuffer(l);t.deleteProgram(e)}}}var{sin:R,cos:P,PI:B}=Math,K=2*B,et=n=>[(n>>16)/255,(n>>8&255)/255,(n&255)/255],bt=(n,t)=>et(n).map(e=>e*t),h=([n,t,e],o,a,c=0)=>[n+a*P(o),t+a*R(o),e+c],$=class{v=[];tri(t,e,o,a){let c=typeof a=="number"?et(a):a;this.v.push(...t,...c,...e,...c,...o,...c)}quad(t,e,o,a,c){this.tri(t,e,o,c),this.tri(o,a,t,c)}band(t,e,o,a,c,i=10,l=()=>1){for(let r=0;r<i;r++){let f=K*r/i,d=K*(r+1)/i,s=.84-.19*P(f+.3)-.14*R(f+.3)+.05*R(r*17);this.quad(h(t,f,e*l(r)),h(t,d,e*l((r+1)%i)),h(o,d,a*l((r+1)%i)),h(o,f,a*l(r)),bt(c,s))}}disc(t,e,o,a=0,c=24){for(let i=0;i<c;i++){let l=K*i/c,r=K*(i+1)/c;this.quad(h(t,l,e),h(t,r,e),h(t,r,a),h(t,l,a),o)}}gem(t,e,o,a=9){let c=h(t,0,0,-e),i=0;for(let l=1;l<=5;l++){let r=h(t,0,0,-e*P(B*l/5)),f=e*R(B*l/5);this.band(c,i,r,f,o[l-1],a),c=r,i=f}}},tt=[1069398,554340,1549155,7722567,13889110],ft=[6890579,10628952,14892101,16740681,16757348],j=[5347499,9887714,15794163,16777215,16777215];function it(n,t,e,o){let a=h(t,o,e*.15,e*.58),c=h(t,o,e*.35,e);n.band(t,e*.067,a,e*.045,10112313,7),n.band(a,e*.05,c,e*.03,16162387,7);for(let i=0;i<9;i++){let l=o+i*2.4,r=e*(.49+.19*R(7*i)),f=h(c,l,r*.46,e*.16),d=h(c,l,r,e*(.1-.33*(i%2)));for(let s of[-1,1]){let m=h(f,l+s*B/2,e*.12,-e*.07);n.tri(c,m,f,tt[i%3+(s>0?2:1)]),n.tri(f,m,d,tt[i%3+(s>0?1:0)])}}}function Z(n,t,e,o,a,c,i,l){let f=p=>1+(i?.056:.19)*R(p*17+c),d=[t,e,-.2],s=o,m=i?[4727106,9512784,14631494,16744532,16760692]:[3029079,5391466,9855338,15904376,16768664];for(let[p,y]of[.12,.26,.66,.82,1].entries()){let v=[t,e,y*a],x=o*(i?l(y*a):[1,.95,.79,.83,.69][p]);n.band(d,s,v,x,m[p],13,f),d=v,s=x}if(n.band(d,s,[t,e,a+.015],0,i?16746850:6802784,13,f),i)for(let p=0;p<6;p++){let y=p*2.4+c,v=o*(.08+.04*P(3*p)),x=h(d,y,p*.08,-.04),g=h(x,y,.05,.15+.13*P(p));n.band(x,v*.66,g,v,16336464,7),n.disc(g,v,16766845,0,7),n.disc(h(g,0,0,.004),v*.64,10493001,0,7),n.gem(h([t,e,.22],y,o*.94),o*.14,ft,6)}else{for(let p=0;p<7;p++)n.gem(h(d,p*2.4,o*.52),o*(.2+.07*R(p*3.3)),tt,7);it(n,d,Math.min(3,o*1.28),c),o>1.8&&it(n,h(d,c+B,o*.5),1.68,c+B)}}var yt=[[407429,2747082,16769444],[1584758,6542591,16756872],[2364235,3378112,16741264]];function ct(n,t,e){let o=new $,[a,c,i]=yt[t].map(et);o.quad([-1,-1,0],[-1,1,0],[1,1,0],[1,-1,0],[-2,0,0]),o.quad([-90,-90,0],[-90,90,0],[90,90,0],[90,-90,0],[-1,0,0]),n.reef.forEach(([f,d,s],m)=>Z(o,f,d,s,1.22,m,!0,e));for(let f=0;f<19;f++){let d=f*K/19+.22*t;Z(o,5+12*P(d),5+15*R(d),2.9+R(f*7),1.7+1.4*P(f*7+t),f*2,!1)}for(let[f,[d,s,m,p]]of[[-2,2,1.8,1],[12,4,1.72,.68],[-2,10,1.76,.6],[12,12,1.58,.84],[2,-4,2.74,.83],[8,-5,3,1.75]].entries())Z(o,d,s,m,p,f*3+t,!1);let r=[8,-5,1.76];for(let f=0;f<5;f++){let d=h(r,0,0,.64);o.band(r,.74-.07*f,d,.67-.07*f,f%2?16071991:16773324),r=d}return o.band(r,.65,h(r,0,0,.2),.65,1586773),o.band(h(r,0,0,.2),.4,h(r,0,0,.8),.4,16768343),o.band(h(r,0,0,.8),.65,h(r,0,0,1.36),0,16335157),[o.v,n.reef,{deep:a,shoal:c,mist:i}]}function rt(n,[t,e],o,a,c){let i=[t,e,o+.064*R(c*2)],l=a?15632127:16765232;n.disc([t,e,.02],.45,611186),n.disc([t,e,.03],.78,l,.72),n.gem(i,.48,a?[5183359,9510389,13910271,16293631,16767999]:[14834953,16748806,16759808,16770088,16775068],13),n.gem([t-.17,e+.11,i[2]+.4],.12,j,6);for(let r=0;r<36;r++){let f=K*r/36,d=K*(r+1)/36,s=(m,p)=>[t+p*P(m),e+p*R(m)*.59,i[2]-p*R(m)*.81];n.quad(s(f,.63),s(d,.63),s(d,.56),s(f,.56),r%9?16777215:l)}for(let r=0;r<4;r++)n.gem(h(i,c+r*1.57,.78,.28*R(3*c+r)),.067,j,5)}function kt(n,[t,e],o,a){let c=[t,e,.028],i=o?6487982:16771805;n.disc(c,1.15,675929),n.disc([t,e,.04],1.15,i,.99);for(let r=0;r<18;r++){let f=r*K/18,d=h(c,f,1.13),s=h(d,0,0,.29);r%3===0&&(n.band(d,.091,s,.09,6630691),n.disc(s,.098,i))}let l=[t,e-1.1,2.05];if(n.band([t,e-1.1,0],.057,l,.045,16775386),n.tri(l,[t,e-1.1,1.35],[t+.91,e-1.1+R(a*4)*.16,1.74],o?9895720:16729648),o){let r=.3+.68*(a%1);n.disc([t,e,.052],r,i,r-.05)}else n.disc([t,e-.11,.07],.287,16766822,.185),n.quad([t-.31,e-.08,.09],[t+.31,e-.08,.09],[t+.31,e+.46,.09],[t-.31,e+.46,.09],16766822)}function vt(n,t,e){let o=(a,c,i)=>[t[0]+a*R(e)+c*P(e),t[1]-a*P(e)+c*R(e),t[2]+i];for(let a=0;a<16;a++){let c=(i,l)=>o(.39*P(i*B/8),.7*R(i*B/8),l);n.quad(c(a,0),c(a+1,0),c(a+1,.16),c(a,.16),1192788),n.tri(c(a,.16),c(a+1,.16),o(0,0,.18),a%3?15990551:16777215)}n.gem(o(0,-.09,.39),.335,[3347558,15339842,16721735,16736835,16757859]),n.disc(o(0,0,.18),.41,16449398,.36);for(let a of[-1,1]){n.gem(o(a*.36,.16,.41),.171,ft,7);let c=o(a*.145,.11,.63);n.gem(c,.125,j,7),n.gem([c[0],c[1]+.046,c[2]+.075],.079,Array(5).fill(1123901),7)}}function lt(n,t,e,o,a,c){let i=new $,l=o===null?0:Math.round(o*(e.length-1)),r=e[l];kt(i,n.dock,t.gold,a),t.gold||rt(i,n.gold,.57,!1,a),t.sky||rt(i,n.sky,2.55,!0,a);let f=e.at(-1),d=f.hit||f.missedBank,s=d?16730406:c==="bank"?16764465:c==="vault"?16349695:9830363;if(!t.result){let x=[...f.p,f.z+.125];if(i.disc(x,.46,1123133,.29),i.disc(h(x,0,0,.015),.407,s,.34),d)for(let g of[B/4,-B/4])i.quad(...[g-.14,g+.14,g+B-.14,g+B+.14].map(b=>h(x,b,.32,.02)),16733239)}if(o===null&&!t.result){let x=e[0];for(let g=1;g<e.length;g++){let b=e[g],M=e[g-1];b.bounce&&i.disc([...b.p,.1],.35,16766256,.24);let E=Math.atan2(b.p[1]-M.p[1],b.p[0]-M.p[0]),q=[...M.p,M.z+.17],S=[...b.p,b.z+.17],I=(U,D,T)=>i.quad(h(q,E-B/2,U,T),h(q,E+B/2,U,T),h(S,E+B/2,U,T),h(S,E-B/2,U,T),D);I(.083,406092,0),I(.052,s,.009),!(Math.hypot(b.p[0]-x.p[0],b.p[1]-x.p[1],b.z-x.z)<.59)&&(b.z>.4&&i.disc([...b.p,.02],.065,545137,0,6),i.tri(h(S,E,.14,.03),h(S,E-2.25,.16,.03),h(S,E+2.25,.16,.03),16777215),x=b)}}else if(o!==null){for(let x=l-1;x>=Math.max(0,l-25);x-=2){let g=e[x];i.gem([...g.p,g.z+.12],.17*(1-(l-x)/26),j,5)}for(let x=.14;x<r.z;x+=.22)i.gem([...r.p,x],.04,j,5)}let[m,p]=r.p,y=e[Math.min(e.length-1,l+1)],v=e[Math.max(0,l-1)];return i.disc([m+.06,p+.06,.056],.44,610408),r.z>.2&&i.disc([m,p,.065],.47,16449398,.43),vt(i,[m,p,.095+r.z+.042*R(a*3)],Math.atan2(y.p[1]-v.p[1],y.p[0]-v.p[0])),i.v}var dt=`<section class="riptide"><style>
body:has(.riptide){background:#07243a}
.shell:has(.riptide){width:100%;max-width:none;margin:0;padding:0;--safe:max(env(safe-area-inset-top),var(--tg-content-safe-area-inset-top,0px))}
.shell:has(.riptide) .appbar{position:absolute;inset:0 0 auto;z-index:2;padding:calc(6px + var(--safe)) 12px 6px;margin:0;border:0;background:#092b40;height:calc(56px + var(--safe))}
.shell:has(.riptide) .appbar h1{font:italic 1000 22px/1 system-ui;color:#fff3cf;text-align:center;text-transform:uppercase;letter-spacing:-1px}
.shell:has(.riptide) .eyebrow{display:none}
.shell:has(.riptide) .nav-button{border:none;background:none;box-shadow:none;color:#fff3cf}
.riptide{margin:0 auto;padding-top:calc(56px + var(--safe));height:100svh;min-height:400px;display:flex;flex-direction:column;color:#fff6d9;font:bold 14px/1.25 system-ui;text-align:center;background:#092b40}
.riptide header,.riptide nav{width:min(100%,680px);margin:0 auto;display:flex;align-items:center;gap:6px;justify-content:space-between;padding:7px 12px}
.riptide .landing,.riptide .flag{position:absolute;transform:translate(-50%,-50%);pointer-events:none;font:900 10px system-ui;letter-spacing:.6px;background:#082237e8;border:1px solid #fff7d990;padding:3px 5px;border-radius:4px}
.riptide .flag{font-size:14px;white-space:nowrap}
.riptide header{background:linear-gradient(110deg,#123e50 0 36%,#0c3046 36% 66%,#123e50 66%);width:100%;padding-inline:max(12px,(100% - 640px)/2);font-size:14px;letter-spacing:.2px}
.riptide strong{color:#ffdb61}
.riptide .lagoon{position:relative;min-height:0;flex:1}
.riptide canvas{width:100%;height:100%;display:block;touch-action:none;cursor:crosshair}
.riptide nav button{min-height:48px;flex:1;border:0;background:#1a4860;color:#f9f7dc;font:italic 900 15px/1 system-ui;box-shadow:inset 0 -4px #0003;border-radius:5px;touch-action:manipulation;transform:skew(-5deg);padding:6px 0}
.riptide nav button small{display:block;margin-top:4px;font:700 11px/1 system-ui}
.riptide nav button[aria-pressed=true]{background:#6af4d0;color:#05253a}
.riptide nav button[data-start]{background:#ffce46;color:#202037;flex:1.4;text-transform:uppercase}
.riptide button:disabled{opacity:.6}
.riptide output{display:block;min-height:2.6em;padding:0 10px}
.riptide details{font-size:13px;color:#c8eceb;padding-bottom:env(safe-area-inset-bottom)}
.riptide summary{cursor:pointer;padding:5px}
.riptide details div{max-width:500px;margin:auto;padding:10px;line-height:1.6}
.riptide button[data-vault][aria-pressed=true]{background:#eea1ff}.riptide button[data-bank][aria-pressed=true]{background:#ffa56e}
.riptide .end{position:absolute;inset:0;display:grid;place-content:center;background:#082337aa;color:#fff3ce;font:italic 1000 clamp(22px,6vw,50px)/1.1 system-ui;text-shadow:0 3px #09273e}
.riptide .end:empty{display:none}
.riptide .end em{color:#ffda63;font-size:145%}
.riptide .end small{font:800 15px/2 system-ui}
@media(max-width:370px){.riptide,.riptide header{font-size:12px}.riptide nav button{font-size:13px}}
</style>
<header><span></span><strong></strong><b></b></header>
<div class="lagoon"><canvas aria-label="Tap water to set landing. Arrow keys adjust aim, V switches vault, B banks, Space fires." tabindex="0"></canvas><span class="landing" hidden></span><span class="flag" hidden></span><div class="end"></div></div>
<nav><button data-skim>Skim<small>7.3 m max</small></button><button data-vault>Vault<small>5.6 m max</small></button><button data-bank>Bank<small>9 m max</small></button><button data-start>Launch</button></nav>
<output aria-live="polite"></output>
<details><summary>Field guide \xB7 <span></span></summary>
<div>Ten shots across three bays. Tap or drag to aim; the white ring shows your landing. Skim through gold (+100) to open the dock. Land inside its ring (+300). Vault over reefs to snag violet sky pearls (+150). Bank must bounce off one red reef, never two. The mint current pushes surface shots right; vault to clear it. A red trail costs a shot and returns you to your last lie. Finish all three (+300) with shots left (+30 each).<br>Arrows aim \xB7 V vault \xB7 B bank \xB7 Space launch</div></details></section>`;var L=[{name:"Sunbreak",start:[2,11],gold:[2,7],sky:[5,4],dock:[8,2],reef:[[5,4,1.22],[5.6,8,1.45],[8.8,6.6,.68],[1,2,.65]]},{name:"Split fin",start:[8,11],gold:[7,3.6],sky:[7.6,7],dock:[1.5,2],reef:[[8,7,1.55],[5.2,7.5,1.24],[2.6,8,.73],[4,2.6,1.12],[1.2,5,.75]]},{name:"Needle eye",start:[2,10.5],gold:[8.4,7],sky:[5.8,4.4],dock:[2,1.6],reef:[[4.5,9,1.29],[1.6,7,.96],[5.8,4.4,1.27],[8.7,2,.88],[1,4.6,.7]]}],_=(n,t,e)=>Math.min(e,Math.max(t,n)),N=([n,t],[e,o])=>Math.hypot(n-e,t-o);function ut(n){return 1-.16*Math.min(1,n/.94)-.26*_((n-.94)/.28,0,1)}function wt(n,t,e,o,a=!1){let c=o?5.6:a?9:7.3,i=N(t,e),l=Math.min(c,i),r=o?1:.74,f=r/120,d=20.4,s=l/r*(o?1:2),m=o?0:s/r,p=(e[0]-t[0])*s/(i||1),y=(e[1]-t[1])*s/(i||1),v=o?d*r/2:0,[x,g]=t,b=0,M=!1,E=[];for(let q=0;q<=120;q++){let S=!1,I=!1;for(let[k,w,A]of n.reef){let z=Math.hypot(x-k,g-w),G=A*ut(b)+.29;if(b>=1.22||z>=G)continue;if(!a||M||!z){S=!0;break}let F=(x-k)/z,C=(g-w)/z,H=p*F+y*C;p-=1.88*H*F,y-=1.88*H*C,x=k+F*(G+.002),g=w+C*(G+.002),I=M=!0}let U=x<0||x>10||g<0||g>12,D=[_(x,0,10),_(g,0,12)];if(E.push({p:D,z:b,hit:S,bounce:I,gold:Math.hypot(N(D,n.gold),b)<.84,sky:Math.hypot(N(D,n.sky),b-2.55)<.87}),S||U)break;let T=Math.max(0,1-m*f/(Math.hypot(p,y)||1)),O=g-9.5-.92*Math.sin(.87*x),u=o?0:.85*Math.exp(-4*O*O);x+=(p*(1+T)/2+u)*f,g+=y*f*(1+T)/2,p*=T,y*=T,o&&(b=Math.max(0,b+v*f-d*f*f/2),v-=d*f)}return a&&!M&&(E.at(-1).missedBank=!0),E}function pt(){return{bay:0,pos:L[0].start,shots:10,gold:!1,sky:!1,bonus:0,score:0,result:""}}function At(n,t){let e={...n,shots:n.shots-1},o=t.at(-1),a=L[e.bay];return e.note="Reef strike! Shot lost.",o.missedBank&&(e.note="No bank! Shot lost."),!o.hit&&!o.missedBank&&(e.pos=o.p,e.note="Aim your next shot.",!e.sky&&t.some(c=>c.sky)&&(e.sky=!0,e.bonus++,e.score+=150,e.note="Sky pearl +150!"),!e.gold&&t.some(c=>c.gold)&&(e.gold=!0,e.score+=100,e.note=!n.sky&&e.sky?"Gold + sky +250!":"Gold +100!"),N(e.pos,a.dock)<=1.15&&(e.gold?(e.score+=300,e.bay===L.length-1?(e.result="won",e.score+=300+e.shots*30):(e.pos=L[++e.bay].start,e.gold=e.sky=!1,e.note="Docked +"+(e.score-n.score)+"!")):e.note="Dock locked.")),!e.shots&&!e.result&&(e.result="lost"),e}function Tt({mount:n,record:t,track:e}){n.innerHTML=dt;let o=u=>n.querySelector(u),a=o("canvas"),c=o("[data-skim]"),i=o("[data-vault]"),l=o("[data-bank]"),r=o("[data-start]"),f="clawcade:riptide-run:skips-v1",d=0;try{d=Number(localStorage.getItem(f))||0}catch{}let s=pt(),m=[2,5.5],p="skim",y,v=null,x,g=performance.now(),b,M=-1,E=-1/0,q=matchMedia("(prefers-reduced-motion: reduce)").matches;function S(){E=-1/0,y=wt(L[s.bay],s.pos,m,p==="vault",p==="bank");let u=y.at(-1),k=u.hit||u.missedBank,w=v!==null;n.dataset.mode=w?"running":s.result?"over":"aim",n.dataset.score=s.score,o("header span").textContent=s.bay+1+"/3 \xB7 "+L[s.bay].name,o("strong").textContent=s.shots+" shot"+(s.shots===1?"":"s"),o("header b").textContent=s.score+" pts",o("summary span").textContent="Best "+d;for(let[F,C]of[[c,"skim"],[i,"vault"],[l,"bank"]])F.setAttribute("aria-pressed",p===C),F.disabled=w||!!s.result;r.disabled=w||!s.result&&N(s.pos,m)<.18,r.textContent=s.result?"Replay":w?"Riding\u2026":k?"Risk it":"Launch",o(".end").innerHTML=s.result?(s.result==="won"?"BAYS CLEARED":"OUT OF SHOTS")+"<em>"+s.score+" pts</em><small>"+s.bonus+"/3 SKY PEARLS \xB7 BEST "+d+"</small>":"";let A=!s.gold&&y.some(F=>F.gold),z=!s.sky&&y.some(F=>F.sky),G=u.hit?"Blocked \xB7 Vault or bank off the reef.":u.missedBank?"Bank needs a red reef.":(A?"Gold +100 \xB7 ":"")+(z?"Sky +150 \xB7 ":"")+(N(u.p,L[s.bay].dock)<=1.15?s.gold||A?"Dock +300":"Dock locked":N(m,u.p)>.15&&p!=="bank"?"At max range":s.gold?"Land at the flag.":A?"Unlock the flag.":"Gold unlocks the flag.");o("output").textContent=s.result?(s.result==="won"?"All bays clear! ":"Out of shots! ")+s.score+" pts \xB7 "+s.shots+(s.shots===1?" shot left":" shots left"):w?"Riding the current\u2026":s.shots===10&&A&&!k&&p==="skim"?"Tap to aim \xB7 Gold opens the flag. Vault for violet.":(s.note&&s.note!=="Aim your next shot."?s.note+" Next: ":"")+G}function I(){r.disabled||(s.result?(s=pt(),m=[2,5.5],p="skim",g=performance.now()):v=performance.now(),S())}function U(u){if(v=null,s=At(s,y),m=s.gold?L[s.bay].dock:L[s.bay].gold,p="skim",s.result){d=Math.max(d,s.score);try{localStorage.setItem(f,d)}catch{}try{t?.("riptide-run",s.score)}catch{}e?.("riptide-finish",{score:s.score,elapsed:(u-g)/1e3,won:s.result==="won"})}S()}function D(u){if(v===null&&u-E<(q?200:33)){x=requestAnimationFrame(D);return}if(E=u,!b){try{b=at(a)}catch(z){console.error(z)}if(!b){window.removeEventListener("keydown",O),n.textContent="Reef Golf needs WebGL. Open in a WebGL-capable browser.";return}}let k=null;v!==null&&(k=_((u-v)/(q?360:1320),0,1),k===1&&(U(u),k=null)),M!==s.bay&&(M=s.bay,b.course(...ct(L[M],M,ut)));let{width:w,height:A}=a.getBoundingClientRect();if(w&&A){let z=Math.min(devicePixelRatio||1,2,1280/Math.max(w,A));(a.width!==Math.round(w*z)||a.height!==Math.round(A*z))&&(a.width=Math.round(w*z),a.height=Math.round(A*z));let G=q||k===null?0:Math.sin(k*Math.PI)**2,F=y[Math.round((k||0)*(y.length-1))].p,C=y.at(-1),H=F.map((st,ht)=>st+.26*(C.p[ht]-st)),J=Q(w,A,H,G,G*.43),[ot,xt]=J.project(C.p,C.z+.12),Y=o(".landing");Y.hidden=!!s.result,Y.textContent=C.hit?"REEF":C.missedBank?"NO BANK":"LAND",Y.style.left=_(ot+(ot>w-83?-45:45),32,w-32)+"px",Y.style.top=_(xt,14,A-14)+"px";let W=o(".flag"),[V,X]=J.project(L[M].dock,1);W.hidden=k===null||V>0&&V<w&&X>0&&X<A,W.style.left=_(V,23,w-23)+"px",W.style.top=_(X,23,A-23)+"px",W.textContent=V<0?"\u25C0 \u2691":V>w?"\u2691 \u25B6":X<0?"\u25B2 \u2691":"\u25BC \u2691";let nt=q?0:u/1e3;b.draw(J,nt,lt(L[M],s,y,k,nt,p)),n.dataset.render="1"}x=requestAnimationFrame(D)}let T=u=>{if(s.result||v!==null)return;let k=a.getBoundingClientRect();m=Q(k.width,k.height).pick((u.clientX-k.left)/k.width,(u.clientY-k.top)/k.height).map((w,A)=>_(w,0,A?12:10)),s.note="",S()};a.onpointerdown=u=>{a.setPointerCapture(u.pointerId),T(u)},a.onpointermove=u=>{a.hasPointerCapture(u.pointerId)&&T(u)};function O(u){if(u.altKey||u.ctrlKey||u.metaKey||v!==null||u.target!==a&&u.target?.closest?.("button,summary,input,select,textarea,a,[contenteditable]"))return;let k={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[u.key];if(u.code==="Space"&&!u.repeat)u.preventDefault(),I();else if(!s.result&&(k||!u.repeat&&["KeyV","KeyB"].includes(u.code))){if(u.preventDefault(),k)m=m.map((w,A)=>_(w+k[A]*(u.shiftKey?.6:.15),0,A?12:10));else{let w=u.code==="KeyV"?"vault":"bank";p=p===w?"skim":w}s.note="",S()}}for(let[u,k]of[[c,"skim"],[i,"vault"],[l,"bank"]])u.onclick=()=>{p=k,s.note="",S()};return r.onclick=I,window.addEventListener("keydown",O),S(),x=requestAnimationFrame(D),()=>{cancelAnimationFrame(x),b?.dispose(),window.removeEventListener("keydown",O),n.replaceChildren()}}export{L as bays,wt as flight,Tt as mountRun,At as settle,ut as shoulder,pt as voyage};
