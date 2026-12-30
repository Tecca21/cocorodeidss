// Hero: a globe set in gold and silver rings. The SVG in the page stays if WebGL is unavailable.
(() => {
  const stage = document.getElementById('stage');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  // A small painted studio gives the metal something to reflect.
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  [[0, '#dfe8fa'], [.3, '#7f97c4'], [.52, '#1a2f5c'], [1, '#050b18']].forEach(s => g.addColorStop(...s));
  x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  x.fillStyle = '#fff'; x.fillRect(70, 24, 90, 70); x.fillRect(330, 40, 40, 100);
  x.fillStyle = '#ffe2a6'; x.fillRect(220, 90, 60, 26);
  const tex = new THREE.CanvasTexture(c); tex.mapping = THREE.EquirectangularReflectionMapping; tex.encoding = THREE.sRGBEncoding;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromEquirectangular(tex).texture;
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 50);
  const key = new THREE.DirectionalLight('#fff', 1.6); key.position.set(-3, 4, 5); scene.add(key);

  const metal = (color, roughness) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, envMapIntensity: 1.5 });
  const gold = metal('#dcae52', .24), silver = metal('#d5dce8', .2);
  const world = new THREE.Group(), globe = new THREE.Group(), rings = new THREE.Group();
  scene.add(world); world.add(globe, rings); world.rotation.z = -.2;

  globe.add(new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.MeshStandardMaterial({ color: '#0f2c61', metalness: .2, roughness: .55, envMapIntensity: .55 })));
  const at = (lat, lng, r) => new THREE.Vector3().setFromSphericalCoords(r, (90 - lat) * Math.PI / 180, (lng + 90) * Math.PI / 180);
  const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(.0098, 8), new THREE.MeshBasicMaterial({ color: '#c9d4e8' }), LAND.length / 2);
  const o = new THREE.Object3D();
  for (let i = 0; i < LAND.length; i += 2) { const p = at(LAND[i] / 10, LAND[i + 1] / 10, 1.004); o.position.copy(p); o.lookAt(p.multiplyScalar(2)); o.updateMatrix(); dots.setMatrixAt(i / 2, o.matrix); }
  globe.add(dots);

  // Washington DC, London, Amsterdam
  const places = [[38.9, -77], [51.5, -.1], [52.4, 4.9]], pins = [];
  for (const [la, lo] of places) {
    const pin = new THREE.Mesh(new THREE.SphereGeometry(.022, 20, 16), gold); pin.position.copy(at(la, lo, 1.03)); globe.add(pin); pins.push(pin);
  }
  const halo = new THREE.Mesh(new THREE.TorusGeometry(.06, .007, 10, 48), new THREE.MeshBasicMaterial({ color: '#ffe09a' })); halo.visible = false; globe.add(halo);
  const a = at(...places[0], 1.03), b = at(...places[1], 1.03), mid = a.clone().add(b).normalize().multiplyScalar(1.34);
  globe.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 60, .006, 8), gold));

  const ring = (r, w, t, m, rx, ry) => {
    const b = .006, y = t / 2, R = r + w; // rounded rectangular profile, spun smooth; doubled points keep the faces flat
    const pts = [[r, 0], [r, y - b], [r, y - b], [r + b, y], [r + b, y], [R - b, y], [R - b, y], [R, y - b], [R, y - b], [R, b - y], [R, b - y], [R - b, -y], [R - b, -y], [r + b, -y], [r + b, -y], [r, b - y], [r, b - y], [r, 0]];
    const e = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)).reverse(), 200); e.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(e, m), hold = new THREE.Group(); hold.add(mesh); hold.rotation.set(rx, ry, 0); rings.add(hold); return mesh;
  };
  const r1 = ring(1.36, .035, .1, gold, 1.32, .12);
  const r2 = ring(1.24, .022, .05, silver, .2, 1.15);
  for (let i = 0; i < 72; i++) { // degree marks on the gold ring
    const m = new THREE.Mesh(new THREE.BoxGeometry(i % 6 ? .02 : .045, .007, .1), gold), t = i / 72 * Math.PI * 2, r = 1.36 - (i % 6 ? .01 : .022);
    m.position.set(Math.cos(t) * r, Math.sin(t) * r, 0); m.rotation.z = t; r1.add(m);
  }

  const size = () => {
    const w = stage.clientWidth, ht = stage.clientHeight; if (!w || !ht) return;
    renderer.setSize(w, ht, false); cam.aspect = w / ht; cam.position.z = 5.5 / Math.min(1, cam.aspect); cam.updateProjectionMatrix(); draw();
  };
  let t = 0, px = 0, py = 0, ry = -.86, rx = .56, ty = ry, tx = rx, swing = .3, grab = null;
  // Where to turn for each country: longitude and latitude to centre, and its marker.
  const views = { us: [-88, 38, 0], uk: [-2, 53, 1], nl: [6, 52, 2] }, rad = Math.PI / 180;
  const draw = () => {
    ry += (ty - ry) * .06; rx += (tx - rx) * .06;
    globe.rotation.y = ry + Math.sin(t * .16) * swing; globe.rotation.x = rx; halo.scale.setScalar(1 + Math.sin(t * 3) * .22);
    r1.rotation.z = t * .07; r2.parent.rotation.y = 1.15 + Math.sin(t * .2) * .25;
    world.rotation.y += (px * .22 - world.rotation.y) * .05; world.rotation.x += (py * .14 - world.rotation.x) * .05;
    renderer.render(scene, cam);
  };
  document.getElementById('still').remove(); stage.append(renderer.domElement);
  new ResizeObserver(size).observe(stage); size();
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  document.addEventListener('click', e => {
    const v = views[e.target.closest('[data-country]')?.dataset.country]; if (!v) return;
    const goal = -(v[0] + 90) * rad; ty = goal + Math.round((ry - goal) / (2 * Math.PI)) * 2 * Math.PI; tx = v[1] * rad + .2; swing = .05;
    const p = pins[v[2]].position; halo.position.copy(p); halo.visible = true; halo.lookAt(globe.localToWorld(p.clone().multiplyScalar(2)));
    if (still) { ry = ty; rx = tx; draw(); }
  });
  const el = renderer.domElement;
  el.onpointerdown = e => { grab = e.clientX; el.setPointerCapture(e.pointerId); };
  el.onpointermove = e => { if (grab === null) return; ty += (e.clientX - grab) * .008; grab = e.clientX; if (still) { ry = ty; draw(); } };
  el.onpointerup = el.onpointercancel = () => { grab = null; };
  if (still) return;
  addEventListener('pointermove', e => { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  let last = 0, on = false;
  const tick = n => { if (!on) return; t += Math.min(.05, (n - last) / 1000); last = n; draw(); requestAnimationFrame(tick); };
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = performance.now(); requestAnimationFrame(tick); } }).observe(stage);
})();
