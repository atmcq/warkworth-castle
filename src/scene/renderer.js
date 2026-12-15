import * as T from '../../vendor/three.js';

export function createRenderer() {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(68, 1, 0.033, 850);
  const canvas = renderer.domElement;
  canvas.id = 'view';
  canvas.setAttribute('aria-label', 'Walk through Warkworth Castle. Drag to look around.');
  document.body.prepend(canvas);
  scene.background = new T.Color(0xacceda);
  scene.fog = new T.FogExp2(0xe3e0cd, 0.0038);
  let skyFill = new T.HemisphereLight(0xfff9f1, 0xcdaf91, 0.714);
  let sun = new T.DirectionalLight(0xffebc8, 0.864);
  sun.position.set(66, 92, 149);
  sun.target.position.z = 42;
  scene.add(sun, sun.target, skyFill);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -78, right: 78, top: 74, bottom: -74, near: 1, far: 255 });
  sun.shadow.mapSize.set(3072, 3072);
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00017;

  function resize() {
    const { innerWidth: width, innerHeight: height, devicePixelRatio } = window;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65, Math.sqrt(2550000 / (width * height))));
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.fov = width < 700 ? 78 : 68;
    camera.updateProjectionMatrix();
  }
  function render({ x, y, z, pitch, yaw }) {
    camera.position.set(x, y, z);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    renderer.render(scene, camera);
    // Architecture and lighting are static. Reuse the shadow map as the camera moves.
    renderer.shadowMap.autoUpdate = false;
  }
  resize();
  return { scene, renderer, canvas, render, resize };
}
