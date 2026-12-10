import * as THREE from 'three';

const startRotation = { x: .32, y: .66 };
const finishes = { upvc: '#69686c', cpvc: '#c6ab82', pe: '#313e44' };
const up = new THREE.Vector3(0, 1, 0);

class ElbowPath extends THREE.Curve {
  getPoint(t, target = new THREE.Vector3()) {
    if (t < .33) return target.set(-1.33 + (t / .33) * 1.31, -.8, 0);
    if (t < .73) {
      const angle = -.5 * Math.PI + ((t - .33) / .4) * .5 * Math.PI;
      return target.set(-.02 + .93 * Math.cos(angle), .13 + .93 * Math.sin(angle), 0);
    }
    return target.set(.91, .13 + ((t - .73) / .27) * .95, 0);
  }
}

function makeTube(path, outerRadius, innerRadius, collar, material, bore) {
  const tube = new THREE.Group();
  tube.add(new THREE.Mesh(new THREE.TubeGeometry(path, 88, outerRadius, 64, false), material));
  tube.add(new THREE.Mesh(new THREE.TubeGeometry(path, 88, innerRadius, 64, false), bore));

  for (const t of [0, 1]) {
    const outward = path.getTangent(t).multiplyScalar(t === 0 ? -1 : 1);
    const r = outerRadius;
    const profile = collar
      ? [[r - .012,-.31],[r + .03,-.30],[r + .07,-.26],[r + .075,-.215],
        [r + .075,-.04],[r + .055,.01],[r + .028,.026],[innerRadius + .025,.026],
        [innerRadius + .004,.006],[innerRadius + .012,-.06]]
      : [[r - .007,-.035],[r,-.016],[r - .009,.009],[innerRadius + .013,.009],[innerRadius,-.009],[innerRadius,-.035]];
    const lip = new THREE.Mesh(
      new THREE.LatheGeometry(profile.map(([radius, length]) => new THREE.Vector2(radius, length)), 72),
      material,
    );
    lip.position.copy(path.getPoint(t));
    lip.quaternion.setFromUnitVectors(up, outward);
    tube.add(lip);
  }
  return tube;
}

export function createProductModel(host, finish) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  host.append(renderer.domElement);
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 50);
  camera.position.set(0, .16, 6.0);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight('#f4e8e0', '#2d2020', 2.45));
  const key = new THREE.DirectionalLight('#fff3e8', 3.3);
  key.position.set(-3, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#ff9b71', 2.9);
  rim.position.set(4, 1.3, -4);
  scene.add(rim);
  const fill = new THREE.DirectionalLight('#88bbd1', .95);
  fill.position.set(1, -3, 2);
  scene.add(fill);

  const surface = new THREE.MeshStandardMaterial({
    color: finishes[finish], roughness: .42, metalness: .04, side: THREE.DoubleSide,
  });
  const bore = new THREE.MeshStandardMaterial({
    color: new THREE.Color(finishes[finish]).multiplyScalar(.22), roughness: .72, side: THREE.DoubleSide,
  });
  const assembly = new THREE.Group();
  scene.add(assembly);
  const elbow = makeTube(new ElbowPath(), .49, .383, true, surface, bore);
  elbow.position.set(.175, -.13, 0);
  const line = new THREE.LineCurve3(new THREE.Vector3(-1.47, -.23, 0), new THREE.Vector3(1.47, .23, 0));
  const pipe = makeTube(line, .46, .365, false, surface, bore);
  pipe.visible = false;
  assembly.add(elbow, pipe);

  function render() {
    renderer.render(scene, camera);
  }

  function reset() {
    assembly.rotation.set(startRotation.x, startRotation.y, -.08);
    render();
  }

  function resize() {
    const { clientWidth, clientHeight } = host;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.position.z = Math.max(5.65, 6.1 / camera.aspect);
    camera.updateProjectionMatrix();
    render();
  }

  let pointer;
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) return;
    assembly.rotation.y += (event.clientX - pointer.x) * .013;
    assembly.rotation.x = THREE.MathUtils.clamp(assembly.rotation.x + (event.clientY - pointer.y) * .01, -1.1, 1.1);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    render();
  });
  canvas.addEventListener('lostpointercapture', () => {
    pointer = undefined;
    canvas.classList.remove('is-dragging');
  });

  reset();
  resize();
  const sizing = new ResizeObserver(resize);
  sizing.observe(host);
  return {
    setLabel(label) {
      canvas.setAttribute('aria-label', label);
    },
    dispose() {
      sizing.disconnect();
      disposeScene(scene, renderer);
    },
    setMaterial(id) {
      surface.color.set(finishes[id]);
      bore.color.copy(surface.color).multiplyScalar(.22);
      render();
    },
    setPiece(id) {
      elbow.visible = id === 'elbow';
      pipe.visible = id === 'pipe';
      reset();
    },
    rotate(delta) {
      assembly.rotation.y += delta;
      render();
    },
    reset,
  };
}

function disposeScene(scene, renderer) {
  const materials = new Set();
  scene.traverse(item => {
    item.geometry?.dispose();
    if (item.material) materials.add(item.material);
  });
  for (const material of materials) material.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  renderer.domElement.remove();
}

function studioEnvironment(renderer) {
  const width = 128;
  const height = 64;
  const pixels = new Float32Array(width * height * 4);
  const lights = [
    { x: .22, y: .38, w: .062, h: .24, color: [2.8, 2.35, 2.06] },
    { x: .62, y: .45, w: .055, h: .23, color: [4.3, .94, .39] },
    { x: .87, y: .26, w: .13, h: .085, color: [1.65, 1.94, 2.45] },
  ];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = 4 * (y * width + x);
      pixels.set([.035, .031, .031, 1], index);
      for (const light of lights) {
        const dx = (x / width - light.x) / light.w;
        const dy = (y / height - light.y) / light.h;
        const level = Math.exp(-2 * (dx * dx + dy * dy));
        for (let channel = 0; channel < 3; channel++) pixels[index + channel] += light.color[channel] * level;
      }
    }
  }
  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.FloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  const generator = new THREE.PMREMGenerator(renderer);
  const environment = generator.fromEquirectangular(texture);
  texture.dispose();
  generator.dispose();
  return environment;
}

export function createHeroModel(host, section, motion) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const environment = studioEnvironment(renderer);
  scene.environment = environment.texture;
  scene.add(new THREE.HemisphereLight('#f0dfd5', '#24191a', .95));

  const key = new THREE.DirectionalLight('#f9ece3', 1.85);
  key.position.set(-3, 4, 3);
  scene.add(key);
  const edge = new THREE.DirectionalLight('#ff663d', 3.7);
  edge.position.set(4, 1, -3);
  scene.add(edge);
  const fill = new THREE.DirectionalLight('#bac8e3', .76);
  fill.position.set(-2, -2, 1);
  scene.add(fill);

  const material = new THREE.MeshPhysicalMaterial({
    color: '#4b4a4c', roughness: .37, metalness: .08, clearcoat: .11,
    clearcoatRoughness: .25, side: THREE.DoubleSide, envMapIntensity: 1.25,
  });
  const inside = new THREE.MeshStandardMaterial({ color: '#655552', roughness: .55, side: THREE.DoubleSide });
  const elbow = makeTube(new ElbowPath(), .53, .415, true, material, inside);
  const shortPipePath = new THREE.LineCurve3(new THREE.Vector3(.91, 1.2, 0), new THREE.Vector3(.91, 2.18, 0));
  const shortPipe = makeTube(shortPipePath, .408, .34, false, material, inside);
  const parts = new THREE.Group();
  parts.position.set(.14, -.5, 0);
  parts.add(elbow, shortPipe);

  const assembly = new THREE.Group();
  assembly.add(parts);
  scene.add(assembly);
  const camera = new THREE.PerspectiveCamera(33, 1, .1, 40);
  let visible = true;
  let exploded = false;
  let separation = 0;
  let paused = false;
  let frame = 0;
  let phase = 0;
  let previous = 0;
  let pointerX = 0;

  function draw() {
    const scroll = Math.max(0, -section.getBoundingClientRect().top) / Math.max(1, section.clientHeight);
    const mobile = host.clientWidth < 580;
    const moving = !motion.matches && !paused;
    const sway = Math.sin(phase * .66);
    const scrollOffset = moving ? Math.min(scroll, .8) : 0;
    shortPipe.position.y = -.21 + separation * .64;
    parts.position.y = -.49 - separation * .17;
    assembly.rotation.set(.35 + sway * .10, .77 + sway * .28 + pointerX * .13 + scrollOffset * .6, -.37 + sway * .07);
    assembly.position.y = (mobile ? .14 : .29) + Math.sin(phase) * .045;
    renderer.render(scene, camera);
  }

  function paint(time) {
    frame = 0;
    if (previous) phase += Math.min(48, time - previous) / 1000;
    previous = time;
    separation += (Number(exploded) - separation) * .16;
    draw();
    updateLoop();
  }

  function updateLoop() {
    if (!visible || motion.matches || paused) {
      previous = 0;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      return;
    }
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function resize() {
    const { clientWidth, clientHeight } = host;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.position.set(0, .18, Math.max(7.05, 6.0 / camera.aspect));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    draw();
  }

  function pointerMove(event) {
    if (event.pointerType !== 'mouse' || motion.matches || paused) return;
    pointerX = (event.clientX / window.innerWidth - .5) * 2;
  }
  function pointerLeave() { pointerX = 0; }
  function motionChanged() { updateLoop(); draw(); }
  const sizing = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateLoop();
  });
  section.addEventListener('pointermove', pointerMove);
  section.addEventListener('pointerleave', pointerLeave);
  sizing.observe(host);
  visibility.observe(section);
  motion.addEventListener('change', motionChanged);

  resize();
  updateLoop();
  return {
    dispose() {
      cancelAnimationFrame(frame);
      sizing.disconnect();
      visibility.disconnect();
      motion.removeEventListener('change', motionChanged);
      section.removeEventListener('pointermove', pointerMove);
      section.removeEventListener('pointerleave', pointerLeave);
      environment.dispose();
      disposeScene(scene, renderer);
    },
    setExploded(value) {
      exploded = value;
      if (paused || motion.matches) separation = Number(value);
      draw();
    },
    setPaused(value) {
      paused = value;
      if (value) separation = Number(exploded);
      updateLoop();
      draw();
    },
  };
}
