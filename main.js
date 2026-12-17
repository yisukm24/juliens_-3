const cv = document.getElementById('gl');
const gl = cv.getContext('webgl', {
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance'
});

const VS = `
attribute vec3 aPos, aCol, aVec;
attribute vec2 aSF;
uniform mat3 uR;
uniform float uT, uF, uAsp, uPs, uAlpha, uBias, uHair, uMode;
uniform vec2 uPan, uAudio;
uniform vec3 uTouch;
varying vec4 vC;
varying float vMode;
varying float vShape;

vec3 flow(vec3 p, float t){
  return vec3(
    sin(p.y*1.9 + t*0.55) + 0.6*sin(p.z*3.1 + p.x*1.3 + t*0.37),
    sin(p.x*2.2 + t*0.47 + 1.7) + 0.6*sin(p.z*2.7 - t*0.41 + p.y*0.9),
    sin(p.x*2.9 + p.y*1.1 + t*0.43) + 0.6*sin(p.y*2.5 - t*0.52)
  );
}

void main(){
  float s = aSF.x, tip = aSF.y;
  vec3 p = aPos;

  float sway = clamp((p.y + 2.5) / 3.7, 0.12, 1.15);
  float bass = uAudio.x;
  float treble = uAudio.y;

  if (uMode < 1.5) {
    p.xz *= 1.0 + bass * 0.045 * sway;
    p.y += bass * 0.025 * sway;
  }

  float windBoost = 1.0 + bass * 0.35;
  p += 0.044 * sway * windBoost * flow(p, uT * 0.62);
  p += 0.012 * sway * flow(p*3.7 + 4.0, uT*1.4);
  p += 0.003 * vec3(sin(uT*2.1 + s*90.0), cos(uT*2.6 + s*70.0), sin(uT*1.5 + s*50.0));

  if (uMode > 1.5) {
    p += aVec * sin(uT * 0.65 + s * 25.0) * (1.35 + treble * 0.55);
    p.y += sin(uT * 0.45 + s * 40.0) * 0.14 + treble * 0.12 * sin(s * 12.0 + uT);
  } else {
    vec3 hv = aVec * uHair * (0.7 + 0.5*sin(uT*1.4 + s*40.0));
    hv += length(aVec) * 0.4 * vec3(sin(uT*2.1 + s*61.0), cos(uT*1.7 + s*47.0), sin(uT*1.3 + s*29.0));
    p += tip * hv;
  }

  vec3 q = uR * p;

  if (uTouch.z > 0.01) {
    vec2 screenApprox = vec2(q.x + uPan.x, q.y + 0.22 + uPan.y);
    vec2 diff = screenApprox - uTouch.xy;
    float d2 = dot(diff, diff);
    float push = exp(-d2 * 3.8) * uTouch.z * sway * (uMode > 1.5 ? 0.26 : 0.085);
    q.xy += normalize(diff + vec2(0.0001)) * push;
    q.z -= push * 0.5;
  }

  float w = 6.5 - q.z;
  gl_Position = vec4((q.x + uPan.x)*uF/uAsp, (q.y + 0.22 + uPan.y)*uF, (-q.z*0.15 - uBias)*w, w);

  // Profundidad atmosférica: lo que está más atrás (q.z < 0) se hunde en sombra dramática
  float depthShade = clamp(0.60 + (q.z + 1.3) * 0.26, 0.52, 1.15);


  float isHeart = (uMode > 1.5 && tip > 1.5) ? 1.0 : 0.0;
  float twinkle = (uMode > 1.5) ? (0.75 + 0.50 * sin(uT * 2.2 + s * 50.0) + treble * 0.45) : (1.0 + bass * 0.14);
  float shapeScale = (isHeart > 0.5) ? 3.3 : 1.0;
  gl_PointSize = uPs * twinkle * shapeScale * 6.5 / w;

  // Lumin
  vec3 col = aCol * depthShade * (0.92 + bass * 0.14);
  float alpha = uAlpha * (1.0 - 0.45*tip);
  if (uMode > 1.5) {
    float baseAlpha = (isHeart > 0.5) ? 0.48 : 0.72;
    alpha = uAlpha * baseAlpha * clamp(0.45 + 0.45 * sin(uT * 1.7 + s * 33.0) + treble * 0.35, 0.0, 1.0);
    col *= (0.92 + treble * 0.18);
  }
  vC = vec4(col, alpha);
  vMode = uMode;
  vShape = isHeart;
}`;

const FS = `
precision mediump float;
varying vec4 vC;
varying float vMode;
varying float vShape;

float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) {
    vec2 d = p - vec2(0.25, 0.75);
    return sqrt(dot(d, d)) - 0.35355339;
  }
  vec2 d1 = p - vec2(0.0, 1.0);
  vec2 d2 = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(d1, d1), dot(d2, d2))) * sign(p.x - p.y);
}

void main(){
  if (vShape > 0.5) {
    //(blur)
    vec2 p = (gl_PointCoord - vec2(0.5)) * 2.65;
    p.y = -p.y + 0.55;
    float d = sdHeart(p);
    if (d > 0.38) discard;
    // Desenfoque gaussiano
    float blur = smoothstep(0.36, -0.22, d);
    blur = blur * blur;
    gl_FragColor = vec4(vC.rgb * 0.92, vC.a * blur);
  } else if (vMode > 0.5) {
    vec2 c = gl_PointCoord - vec2(0.5);
    float r = dot(c, c) * 4.0;
    if (r > 1.0) discard;
    float glow = exp(-r * (vMode > 1.5 ? 2.8 : 1.7));
    gl_FragColor = vec4(vC.rgb * (0.82 + 0.30 * glow), vC.a * glow);
  } else {
    gl_FragColor = vC;
  }
}`;

function sh(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

const prog = gl.createProgram();
gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
gl.linkProgram(prog);
gl.useProgram(prog);

const loc = {};
for (const n of ['aPos', 'aCol', 'aVec', 'aSF']) loc[n] = gl.getAttribLocation(prog, n);
const U = {};
for (const n of ['uR', 'uT', 'uF', 'uAsp', 'uPs', 'uAlpha', 'uBias', 'uHair', 'uMode', 'uPan', 'uTouch', 'uAudio']) {
  U[n] = gl.getUniformLocation(prog, n);
}

function buf(arr) {
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
  return { b, n: arr.length / 11 };
}

const B = {
  pts: buf(PTS),
  hair: buf(HAIR),
  conn: buf(CONN),
  pollen: buf(POLLEN)
};

function bind(o) {
  gl.bindBuffer(gl.ARRAY_BUFFER, o.b);
  const S = 44;
  gl.enableVertexAttribArray(loc.aPos); gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, S, 0);
  gl.enableVertexAttribArray(loc.aCol); gl.vertexAttribPointer(loc.aCol, 3, gl.FLOAT, false, S, 12);
  gl.enableVertexAttribArray(loc.aVec); gl.vertexAttribPointer(loc.aVec, 3, gl.FLOAT, false, S, 24);
  gl.enableVertexAttribArray(loc.aSF);  gl.vertexAttribPointer(loc.aSF, 2, gl.FLOAT, false, S, 36);
}

let W, H, DPR;
function resize() {
  const maxDpr = IS_MOBILE ? 1.75 : 2.0;
  DPR = Math.min(window.devicePixelRatio || 1, maxDpr);
  W = innerWidth;
  H = innerHeight;
  cv.width = W * DPR;
  cv.height = H * DPR;
  gl.viewport(0, 0, cv.width, cv.height);
}
addEventListener('resize', resize);
resize();

const mobileSizeBoost = IS_MOBILE ? 1.28 : 1.08;

function frameLoop(now) {
  if (hidden) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!paused) t += dt;

  const bass = window.audioReactive ? window.audioReactive.bass : 0;
  const treble = window.audioReactive ? window.audioReactive.treble : 0;

  if (!cam.dragging) {
    // Giro
    if (!paused) {
      cam.yaw += dt * (0.065 + bass * 0.03);
    }
    cam.yaw += cam.vy;
    cam.pitch = clamp(cam.pitch + cam.vp, -1.15, 1.15);
    cam.vy *= 0.92;
    cam.vp *= 0.92;
  }
  zoom.cur += (zoom.target - zoom.cur) * 0.12;
  pan.x += (pan.tx - pan.x) * 0.14;
  pan.y += (pan.ty - pan.y) * 0.14;
  touchPoint.active += (touchPoint.targetActive - touchPoint.active) * 0.12;

  const ay = cam.yaw;
  const ax = Math.sin(t * 0.16 + 1) * 0.045 + cam.pitch;
  const cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
  const R = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
  const asp = cv.width / cv.height;
  const baseF = Math.min(6.5 / 2.25, 6.5 * asp / 2.0);
  const ptSize = Math.max(1.8, Math.min(cv.height, cv.width * 1.2) / 900 * 2.65 * mobileSizeBoost * Math.pow(zoom.cur, 0.62));

  gl.depthMask(true);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.uniformMatrix3fv(U.uR, false, R);
  gl.uniform1f(U.uT, t);
  gl.uniform1f(U.uAsp, asp);
  gl.uniform1f(U.uF, baseF * zoom.cur);
  gl.uniform1f(U.uPs, ptSize);
  gl.uniform1f(U.uHair, 1.0 + 0.45 * Math.sin(t * 0.55));
  gl.uniform2f(U.uPan, pan.x, pan.y);
  gl.uniform3f(U.uTouch, touchPoint.x, touchPoint.y, touchPoint.active);
  gl.uniform2f(U.uAudio, bass, treble);

  // 1. Puntos principales de tulipanes
  gl.disable(gl.BLEND);
  gl.depthMask(true);
  gl.uniform1f(U.uMode, 1.0);
  gl.uniform1f(U.uAlpha, 1.0);
  gl.uniform1f(U.uBias, 0.0);
  bind(B.pts);
  gl.drawArrays(gl.POINTS, 0, B.pts.n);

  // 2. Líneas de constelación y filamentos
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  gl.uniform1f(U.uMode, 0.0);
  gl.uniform1f(U.uAlpha, 0.12 + bass * 0.02);
  bind(B.conn);
  gl.drawArrays(gl.LINES, 0, B.conn.n);

  gl.uniform1f(U.uAlpha, 0.7);
  gl.uniform1f(U.uBias, 0.004);
  bind(B.hair);
  gl.drawArrays(gl.LINES, 0, B.hair.n);

  // 3. Polen dorado y corazones flotando con la voz
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  gl.uniform1f(U.uMode, 2.0);
  gl.uniform1f(U.uPs, ptSize * 1.85);
  gl.uniform1f(U.uAlpha, 0.85);
  bind(B.pollen);
  gl.drawArrays(gl.POINTS, 0, B.pollen.n);

  rafId = requestAnimationFrame(frameLoop);
}

initControls(cv, () => {
  rafId = requestAnimationFrame(frameLoop);
});
rafId = requestAnimationFrame(frameLoop);