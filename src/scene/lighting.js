import * as T from '../../vendor/three.js';
import { inside } from '../model/math.js';
import { poly, floors } from '../model/plan.js';

// Bake three light and occlusion fields in plan space. Solid partitions intercept
// the local light. The sky, low sun and true geometric shadows are applied separately.
function bake({ blocks, windows, fires }) {
  const n = 256,
    k = n / 40,
    N = n * n,
    pix = new Uint8Array(N * 4 * 3);
  for (let layer = 0; layer < 3; layer++) {
    const h = floors[layer],
      top = floors[layer + 1],
      occ = new Uint8Array(N),
      dist = new Float32Array(N).fill(100);
    const index = (x, z) => Math.floor((x + 20) * k) + n * Math.floor((z + 20) * k);
    let emit = [];
    function light(x, z, r, p, tint) {
      emit.push({ x, z, r, p, tint });
    }
    for (let [x, z, w, d, lo, hi, c, s] of blocks) {
      if (hi < h + 0.25 || lo > h + 1.63 || Math.abs(x) > 21 || Math.abs(z) > 21) continue;
      let dx = Math.abs(c * w) + Math.abs(s * d),
        dz = Math.abs(c * d) + Math.abs(s * w);
      for (let j = Math.max(0, Math.floor((z - dz + 20) * k)); j < (z + dz + 20) * k && j < n; j++)
        for (let i = Math.max(0, Math.floor((x - dx + 20) * k)); i < (x + dx + 20) * k && i < n; i++) {
          let u = (i + 0.5) / k - 20 - x,
            v = (j + 0.5) / k - 20 - z;
          if (Math.abs(u * c - v * s) < w && Math.abs(u * s + v * c) < d) {
            let a = i + j * n;
            dist[a] = 0;
            if (hi > h + 1.78) occ[a] = 1;
          }
        }
    }
    for (let e of windows)
      if (e.y > h && e.y < top) {
        let r = e.shaft ? 4.92 : Math.min(8, 3.1 + e.w * 2.45);
        light(
          e.x + e.dx * (e.d * 0.5 + 0.16),
          e.z + e.dz * (e.d * 0.5 + 0.16),
          r,
          e.shaft ? 0.71 : Math.min(1.25, 0.23 + 0.44 * e.w),
          e.church ? 0.75 : 0,
        );
        if (e.shaft) light(e.x - e.dx * (e.d * 0.5 + 0.23), e.z - e.dz * (e.d * 0.5 + 0.23), r, 0.47, 0);
      }
    light(0, 0, 3.86, 1.38, 0);
    if (h === 6) light(0.28, 11.25, 3.9, 0.46, 0.27);
    if (h === 11) light(0.19, 16.6, 4.9, 0.5, 0.28);
    if (h === 6) light(-3.16, 14.36, 5.5, 0.75, 0);
    for (let f of fires)
      if (f.y > h && f.y < top) light(f.x, f.z, f.radius, Math.min(1, f.strength * 0.54), 1);
    for (let a = n + 1; a < N - 1; a++)
      dist[a] = Math.min(
        dist[a],
        dist[a - 1] + 1,
        dist[a - n] + 1,
        dist[a - n - 1] + 1.4,
        dist[a - n + 1] + 1.4,
      );
    for (let a = N - n - 2; a >= 0; a--)
      dist[a] = Math.min(
        dist[a],
        dist[a + 1] + 1,
        dist[a + n] + 1,
        dist[a + n + 1] + 1.4,
        dist[a + n - 1] + 1.4,
      );
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        let x = (i + 0.5) / k - 20,
          z = (j + 0.5) / k - 20,
          a = i + j * n,
          u = (a + N * layer) * 4;
        if (!inside(x, z, poly)) continue;
        let blue = 0,
          warm = 0;
        for (let e of emit) {
          let dx = e.x - x,
            dz = e.z - z,
            d = Math.sqrt(dx * dx + dz * dz);
          if (d >= e.r) continue;
          let f = e.p * (1 - d / e.r) ** 2;
          for (let l = 0.26; l < d - 0.3; l += 0.25)
            if (occ[index(x + (dx * l) / d, z + (dz * l) / d)]) {
              f *= 0.18;
              break;
            }
          blue += f * (1 - e.tint);
          warm += f * e.tint;
        }
        pix[u] = Math.min(255, blue * 181);
        pix[u + 1] = Math.min(255, warm * 173);
        pix[u + 2] = Math.min(255, Math.sqrt(dist[a] / k) * 206);
        pix[u + 3] = 255;
      }
  }
  let t = new T.DataTexture(pix, n, n * 3, T.RGBAFormat);
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}
export function finishScene(context) {
  const { groups, scene } = context;
  const irradiance = bake(context);
  function shading(shader) {
    shader.uniforms.field = { value: irradiance };
    shader.vertexShader =
      'varying vec3 vW; varying vec3 vN;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz; vN=mat3(modelMatrix)*normal;',
      );
    shader.fragmentShader =
      'varying vec3 vW; varying vec3 vN; uniform sampler2D field;\n' +
      shader.fragmentShader.replace(
        '#include <tonemapping_fragment>',
        `
 vec3 world=vW;
 vec3 N=normalize(vN)*(gl_FrontFacing?1.:-1.);
 vec3 P=world+.21*N;
 if(P.y>5.985 && P.y<21.985 && abs(P.x)<18. && abs(P.z)<19.68){
   float floorY=P.y<11.?6.:(P.y<17.?11.:17.);
   float floorN=P.y<11.?0.:(P.y<17.?1.:2.);
   vec4 f=texture2D(field,vec2(P.x*.025+.5,(P.z*.025+.5+floorN)/3.));
   vec3 amb=vec3(.59,.56,.55)+f.r*vec3(.68,.92,1.23)+f.g*vec3(1.23,.64,.22);
   float floorShade=mix(.7,1.,smoothstep(.04,.81,P.y-floorY));
   float shade=(.71+.29*f.b)*floorShade;
   vec3 lit=gl_FragColor.rgb*amb*shade+diffuseColor.rgb*(vec3(.21,.09,.025)*f.g+vec3(.035,.07,.13)*f.r);
   // Daylight falls through the lobby and side light onto the sandstone.
   if(P.z>9.1 && P.z<16.96 && P.x>-.95 && P.x<1.37 && P.y<15.0){
    float v=smoothstep(9.16,10.6,P.z)*(1.-smoothstep(15.31,16.96,P.z));
    v*=smoothstep(5.68,6.75,P.y)*smoothstep(5.1,5.75,P.y-(P.z-10.04)*.924);
    float wash=.24+.61*smoothstep(10.0,14.9,P.z)+.18*max(0.,N.x);
    vec3 masonry=diffuseColor.rgb*(vec3(.40,.31,.229)+wash*vec3(.63,.61,.55));
    float shaft=(1.-smoothstep(.29,.56,abs(P.z-13.69+P.x*.56)));
    masonry+=diffuseColor.rgb*vec3(.40,.36,.28)*shaft*max(0.,N.y+N.x*.58);
    lit=mix(lit,masonry,.83*v);
    float stairZ=world.z-10.04;
    float nosing=fract((world.y-5.9999)/.2);
    float relativeH=world.y-6.-stairZ*.92421;
    if(stairZ>-.035 && stairZ<5.421 && relativeH>-.07 && relativeH<.253){
      float wear=smoothstep(.37,.87,abs(world.x-.2));
      float shadeRiser=.68+.27*nosing-.20*smoothstep(.69,.975,nosing);
      float edge=fract(stairZ/.2164+.02);
      float shadeTop=1.23-.53*smoothstep(.48,1.,edge);
      float highlight=.065*smoothstep(.079,.25,N.y);
      lit*=mix(shadeRiser,shadeTop,smoothstep(-.08,.77,N.y))*(1.-.29*wear)*(1.-.19*smoothstep(.81,.919,abs(world.x-.2)));
      lit+=highlight*diffuseColor.rgb*(1.-smoothstep(.04,.28,edge));
    }
   }
   gl_FragColor.rgb=mix(gl_FragColor.rgb,lit,f.a);
 }
 #include <tonemapping_fragment>`,
      );
  }
  for (let { m, list } of Object.values(groups)) {
    let batches = {};
    for (let g of list) {
      g.computeBoundingBox();
      let v = g.boundingBox.getCenter(new T.Vector3());
      let b =
        v.z < 21 && Math.abs(v.x) < 19
          ? 'k' + (v.y < 10.95 ? 0 : v.y < 16.95 ? 1 : v.y < 21.95 ? 2 : 3)
          : 'b' + Math.floor(v.z / 40);
      if (list.length < 65) b = 'a';
      (batches[b] ??= []).push(g.index ? g.toNonIndexed() : g);
    }
    if (m.isMeshLambertMaterial) m.onBeforeCompile = shading;
    for (let arr of Object.values(batches)) {
      let g = T.BufferGeometryUtils.mergeBufferGeometries(arr);
      let o = new T.Mesh(g, m);
      o.castShadow = !m.transparent;
      o.receiveShadow = true;
      scene.add(o);
    }
    list.length = 0;
  }
}
