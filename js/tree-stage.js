/**
 * 宇见萱光 · WebGL stage
 * Ported from Starlit Christmas Tree (site/dream-gold.html), Copyright 2026
 * wangxj26, licensed under the Apache License 2.0. Modified 2026-12-24:
 * - split the 1,589-line single-file scene into a reusable, disposable module;
 * - colours, bloom and background come from the single sakura theme;
 * - added a linked companion star, a heart constellation and a date plaque;
 * - focus photos are sized to fit portrait phones;
 * - explicit touch/hand input instead of desktop-only mouse and keyboard;
 * - graceful context-loss reporting and reduced-motion friendly stepping.
 *
 * Licensed under the Apache License, Version 2.0. See ../LICENSE and ../NOTICE.
 */

import * as THREE from '../vendor/three/core/three.module.js';
import { EffectComposer } from '../vendor/three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from '../vendor/three/addons/environments/RoomEnvironment.js';
import { hexNumber } from './themes.js';

const TREE_HEIGHT = 23;
const TREE_RADIUS = 9.2;
const TAU = Math.PI * 2;
const random = (min, max) => Math.random() * (max - min) + min;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const damp = (current, target, lambda, dt) => current + (target - current) * (1 - Math.exp(-lambda * dt));
const easeOutCubic = (value) => 1 - Math.pow(1 - value, 3);

export function prefersMobileProfile() {
  if (typeof window === 'undefined') return false;
  const coarse = typeof window.matchMedia === 'function'
    && window.matchMedia('(pointer: coarse)').matches;
  const width = Number.isFinite(window.innerWidth) ? window.innerWidth : 1280;
  const height = Number.isFinite(window.innerHeight) ? window.innerHeight : 800;
  const narrow = Math.min(width, height) < 620;
  // The original project uses the same minimum-dimension signal. Keeping the
  // coarse-pointer check also lowers the particle budget on touch laptops.
  return coarse || narrow;
}

function makeGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.12, 'rgba(255,255,255,0.92)');
  gradient.addColorStop(0.28, 'rgba(255,255,255,0.48)');
  gradient.addColorStop(0.55, 'rgba(255,255,255,0.12)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function makeSkyTexture(world) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 1024);
  world.sky.forEach((color, index) => {
    sky.addColorStop([0, 0.28, 0.55, 0.8, 1][index], color);
  });
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 1024);
  const mist = ctx.createRadialGradient(512, 1080, 30, 512, 1080, 760);
  world.skyMist.forEach((color, index) => {
    mist.addColorStop([0, 0.46, 1][index], color);
  });
  ctx.fillStyle = mist;
  ctx.fillRect(0, 0, 1024, 1024);
  return new THREE.CanvasTexture(canvas);
}

function makeGroundTexture(theme) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  theme.world.ground.forEach((color, index) => {
    gradient.addColorStop(index / (theme.world.ground.length - 1), color);
  });
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function makeStarGeometry(outer, inner, depth) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (i / 10) * TAU - Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: false, curveSegments: 1,
  });
  geometry.center();
  return geometry;
}

function makeHeartGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.68);
  shape.bezierCurveTo(-0.36, -0.36, -1.06, -0.05, -1.06, 0.42);
  shape.bezierCurveTo(-1.06, 0.86, -0.5, 1.02, -0.2, 0.78);
  shape.bezierCurveTo(-0.09, 0.69, 0, 0.6, 0, 0.48);
  shape.bezierCurveTo(0, 0.6, 0.09, 0.69, 0.2, 0.78);
  shape.bezierCurveTo(0.5, 1.02, 1.06, 0.86, 1.06, 0.42);
  shape.bezierCurveTo(1.06, -0.05, 0.36, -0.36, 0, -0.68);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.17,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.055,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geometry.center();
  return geometry;
}

function makeTreeField(theme, count, mobile) {
  const palette = {};
  for (const [key, value] of Object.entries(theme.tree.palette)) palette[key] = new THREE.Color(value);
  const nearBands = theme.tree.nearBands;
  const innerBands = theme.tree.innerBands;
  const pickKey = (near) => {
    const roll = Math.random();
    for (const [key, threshold] of near ? nearBands : innerBands) {
      if (roll < threshold) return key;
    }
    return near ? nearBands[nearBands.length - 1][0] : innerBands[innerBands.length - 1][0];
  };

  const positions = new Float32Array(count * 3);
  const scatterPositions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const delays = new Float32Array(count);
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const t = Math.pow(Math.random(), 1.22);
    const y = TREE_HEIGHT * t;
    const rMax = Math.max(1.15, TREE_RADIUS * Math.pow(1 - t, 0.94));
    const tiers = 7;
    const skirt = 1 - 0.34 * ((t * tiers) % 1);
    const shellF = 0.34 + 0.66 * Math.pow(Math.random(), 0.52);
    const near = shellF > 0.70;
    const frond = Math.pow(Math.random(), 2.6) * (near ? 1.9 : 0.7);
    const radius = rMax * shellF * skirt + frond;
    const angle = Math.random() * TAU;
    positions[i3] = Math.cos(angle) * radius;
    positions[i3 + 1] = y - frond * 0.62 + random(-0.11, 0.11);
    positions[i3 + 2] = Math.sin(angle) * radius;

    const scatterRadius = 7 + Math.pow(Math.random(), 1.55) * 21;
    const scatterAngle = Math.random() * TAU;
    const scatterTilt = random(-1, 1);
    scatterPositions[i3] = Math.cos(scatterAngle) * Math.sqrt(1 - scatterTilt * scatterTilt) * scatterRadius;
    scatterPositions[i3 + 1] = scatterTilt * scatterRadius * 0.74 + 2;
    scatterPositions[i3 + 2] = Math.sin(scatterAngle) * Math.sqrt(1 - scatterTilt * scatterTilt) * scatterRadius;

    let size = near ? 2 + 2 * Math.random() : 1 + 0.9 * Math.random();
    let key = pickKey(near);
    if (Math.random() < 0.009) {
      size = 3.6 + 2.8 * Math.random();
      key = Math.random() < 0.55 ? 'warm' : 'gold';
    } else if (key === 'violet') size = 2.6 + 1.8 * Math.random();
    else if (key === 'rose') size = 2 + 1.2 * Math.random();
    color.copy(palette[key]);
    colors[i3] = color.r;
    colors[i3 + 1] = color.g;
    colors[i3 + 2] = color.b;
    sizes[i] = size;
    phases[i] = Math.random();
    delays[i] = Math.random() * 0.68;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aPosScatter', new THREE.BufferAttribute(scatterPositions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 70);

  const uniforms = {
    uTime: { value: 0 },
    uSizeScale: { value: mobile ? 0.94 : 1 },
    uPixelRatio: { value: 1 },
    uMorph: { value: 0 },
    uAlpha: { value: 1 },
    uMaxSize: { value: mobile ? 26 : 40 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSizeScale;
      uniform float uPixelRatio;
      uniform float uMorph;
      uniform float uMaxSize;
      attribute vec3 aPosScatter;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aDelay;
      varying vec3 vColor;
      varying float vTw;
      void main() {
        float m = smoothstep(aDelay, aDelay + 0.42, uMorph);
        vec3 p = mix(position, aPosScatter, m);
        float drift = 0.05 + m * 0.95;
        p.x += sin(uTime * 0.55 + aPhase * 31.0) * drift;
        p.y += cos(uTime * 0.42 + aPhase * 24.0 + 1.7) * drift;
        p.z += sin(uTime * 0.37 + aPhase * 18.0 + 3.1) * drift;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = pow(0.5 + 0.5 * sin(uTime * 2.4 + aPhase * 12.566), 1.9);
        vTw = 0.16 + tw * 0.84;
        gl_PointSize = min(
          aSize * uSizeScale * uPixelRatio * (74.0 / max(-mv.z, 0.001))
            * (0.82 + 0.34 * tw) * (1.0 + m * 0.45),
          uMaxSize
        );
        vColor = aColor;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uAlpha;
      varying vec3 vColor;
      varying float vTw;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p);
        if (d > 0.5) discard;
        float core = smoothstep(0.28, 0.0, d);
        float halo = smoothstep(0.5, 0.12, d) * 0.35;
        float cross = max(0.0, 1.0 - abs(p.x) * 18.0) * max(0.0, 1.0 - abs(p.y) * 2.2)
                    + max(0.0, 1.0 - abs(p.y) * 18.0) * max(0.0, 1.0 - abs(p.x) * 2.2);
        float a = (core + halo + min(cross, 1.0) * 0.22) * vTw * uAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vColor + vec3(pow(core, 4.0) * 0.55), a * 0.20);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 3;
  return { points, uniforms };
}

class PhotoParticle {
  constructor(stage, mesh, id) {
    this.stage = stage;
    this.mesh = mesh;
    this.id = id;
    this.baseScale = mesh.scale.x;
    this.baseW = mesh.userData.baseW;
    const t = Math.pow(Math.random(), 1.5);
    const y = TREE_HEIGHT * t - TREE_HEIGHT / 2;
    const rMax = Math.max(0.5, TREE_RADIUS * (1 - t));
    const radius = rMax * (0.2 + 0.8 * Math.sqrt(Math.random()));
    const angle = t * Math.PI * 60 + Math.random() * TAU;
    this.posTree = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    const scatterRadius = 10 + 15 * Math.random();
    const scatterAngle = Math.random() * TAU;
    const scatterTilt = random(-1, 1);
    const ring = Math.sqrt(1 - scatterTilt * scatterTilt);
    this.posScatter = new THREE.Vector3(
      Math.cos(scatterAngle) * ring * scatterRadius,
      scatterTilt * scatterRadius * 0.72 + 2,
      Math.sin(scatterAngle) * ring * scatterRadius,
    );
    this.spinSpeed = random(-4, 4);
    this.phase = Math.random() * TAU;
    this.baseRotation = new THREE.Euler(random(-0.12, 0.12), random(-0.2, 0.2), random(-0.1, 0.1));
    this.mesh.position.copy(this.posTree);
    this.mesh.rotation.copy(this.baseRotation);
    this.tempScale = new THREE.Vector3();
    this.tempPosition = new THREE.Vector3();
    this.tempWorld = new THREE.Vector3();
    this.tempInverse = new THREE.Matrix4();
  }

  update(dt, frozen = false) {
    const stage = this.stage;
    let target = this.posTree;
    let targetScale = this.baseScale;
    let focusScale = 0;
    const ambientDelta = frozen ? 0 : dt;

    if (stage.mode === 'SCATTER') {
      target = this.posScatter;
      targetScale = this.baseScale * 2.5;
      this.mesh.rotation.y += this.spinSpeed * ambientDelta;
      this.mesh.rotation.x = frozen ? 0 : Math.sin(stage.elapsed * 0.5 + this.phase) * 0.08;
    } else if (stage.mode === 'FOCUS') {
      if (stage.focusTarget === this.mesh) {
        const distance = 18;
        const visibleH = 2 * Math.tan(THREE.MathUtils.degToRad(stage.camera.fov / 2)) * distance;
        const visibleW = visibleH * stage.camera.aspect;
        focusScale = Math.min(4.5, (visibleW * 0.82) / this.baseW, (visibleH * 0.62) / 1.25);
        targetScale = this.baseScale * focusScale;
        target = stage.photoFocusLocal(this.tempWorld);
        this.mesh.lookAt(stage.camera.position);
      } else {
        target = this.posScatter;
        targetScale = this.baseScale * 2;
        this.mesh.rotation.y += this.spinSpeed * 0.5 * ambientDelta;
        this.mesh.rotation.x = frozen ? 0 : Math.sin(stage.elapsed * 0.4 + this.phase) * 0.08;
      }
    } else {
      this.mesh.rotation.z = damp(this.mesh.rotation.z, this.baseRotation.z, 1.2, dt);
      this.mesh.rotation.x = damp(this.mesh.rotation.x, this.baseRotation.x, 1.2, dt);
      this.mesh.rotation.y = damp(this.mesh.rotation.y, this.baseRotation.y, 1.2, dt);
    }

    const positionK = 1 - Math.exp(-2.5 * dt);
    this.mesh.position.lerp(target, positionK);
    this.tempScale.setScalar(targetScale);
    this.mesh.scale.lerp(this.tempScale, 1 - Math.exp(-4 * dt));
  }
}

export class TreeStage {
  constructor({ canvas, container, theme, mobile = false, reducedMotion = false }) {
    this.canvas = canvas;
    this.container = container;
    this.theme = theme;
    this.mobile = mobile;
    this.reducedMotion = reducedMotion;
    this.disposed = false;
    this.suspended = false;
    this.elapsed = 0;
    this.width = 1;
    this.height = 1;
    this.mode = 'TREE';
    this.focusTarget = null;
    this.focusId = null;
    this.hand = { detected: false, x: 0, y: 0 };
    this.yaw = 0;
    this.pitch = 0;
    this.targetYaw = 0;
    this.targetPitch = 0;
    this.lastManual = -10000;
    this.zoom = 1;
    this.targetZoom = 1;
    this.baseDistance = 50;
    this.frameLookY = 0;
    this.lookY = 0;
    this.focusMix = 0;
    this.tempInverse = new THREE.Matrix4();
    this.photos = [];
    this.textures = [];
    this.onContextLost = null;
    this.onPhotoError = null;
    this.handleContextLost = (event) => {
      event.preventDefault();
      if (!this.disposed) this.onContextLost?.();
    };
    this.canvas.addEventListener('webglcontextlost', this.handleContextLost);
    this.build();
  }

  build() {
    const theme = this.theme;
    const world = theme.world;
    const tree = theme.tree;
    this.scene = new THREE.Scene();
    const skyTexture = makeSkyTexture(world);
    const glowTexture = makeGlowTexture();
    const groundTexture = makeGroundTexture(theme);
    this.textures.push(skyTexture, glowTexture, groundTexture);
    this.glowTexture = glowTexture;
    this.scene.background = skyTexture;
    this.scene.fog = new THREE.FogExp2(hexNumber(world.fog), 0.0045);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 1200);
    this.camera.position.set(0, 2, 50);
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(1, 1), theme.bloom.strength, theme.bloom.radius, theme.bloom.threshold,
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.scene.add(new THREE.AmbientLight(hexNumber(world.ambient), 1.15));
    const keyLight = new THREE.SpotLight(hexNumber(world.key), 900, 0, 0.6, 0.7, 2);
    keyLight.position.set(26, 34, 38);
    this.scene.add(keyLight, keyLight.target);
    const rimLight = new THREE.SpotLight(hexNumber(world.rim), 420, 0, 0.7, 0.8, 2);
    rimLight.position.set(-30, 18, -28);
    this.scene.add(rimLight, rimLight.target);

    // Image-based reflections for the ornaments. The PMREM target is staged
    // for the life of the stage and released in dispose().
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.environmentTarget = pmrem.fromScene(room, 0.04);
    this.scene.environment = this.environmentTarget.texture;
    room.dispose?.();
    pmrem.dispose();

    this.mainGroup = new THREE.Group();
    this.mainGroup.position.y = -1.5;
    this.scene.add(this.mainGroup);
    this.buildSky();
    this.buildGround(groundTexture);
    this.buildTree();
    this.buildOrnaments();
    this.buildHearts();
    this.buildTopStar();
    this.buildSnow();
  }

  buildSky() {
    const world = this.theme.world;
    const starBands = world.stars.map((value) => new THREE.Color(value));
    const makeStars = (count, size, opacity, radius) => {
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * TAU;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = radius * (0.92 + Math.random() * 0.16);
        let y = Math.cos(phi) * r;
        if (y < -40) y *= 0.2;
        positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
        const color = starBands[Math.floor(Math.random() * starBands.length)];
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
      }
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const material = new THREE.PointsMaterial({
        size,
        map: this.glowTexture,
        vertexColors: true,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: false,
        fog: false,
      });
      const points = new THREE.Points(geometry, material);
      points.frustumCulled = false;
      points.renderOrder = -5;
      this.scene.add(points);
    };
    makeStars(1500, 1.5, 0.85, 210);
    makeStars(180, 3.2, 0.95, 200);

    const fogSprites = [
      { position: [-95, 46, -170], scale: 210, opacity: 0.11, color: world.nebula[0].color },
      { position: [105, 22, -190], scale: 230, opacity: 0.09, color: world.nebula[1].color },
      { position: [10, -60, -160], scale: 250, opacity: 0.07, color: world.nebula[2].color },
    ];
    for (const item of fogSprites) {
      const material = new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: hexNumber(item.color),
        transparent: true,
        opacity: item.opacity * 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      });
      const sprite = new THREE.Sprite(material);
      sprite.position.set(...item.position);
      sprite.scale.setScalar(item.scale);
      this.scene.add(sprite);
    }
  }

  buildGround(groundTexture) {
    const makePlane = (size, opacity, y) => {
      const material = new THREE.MeshBasicMaterial({
        map: groundTexture,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
      plane.rotation.x = -Math.PI / 2;
      plane.position.y = y;
      plane.renderOrder = -2;
      this.scene.add(plane);
    };
    makePlane(46, 0.17, -TREE_HEIGHT / 2 - 2.2);
    makePlane(17, 0.085, -TREE_HEIGHT / 2 - 2.1);
  }

  buildTree() {
    const tree = this.theme.tree;
    const count = this.mobile ? 20000 : 42000;
    const field = makeTreeField(this.theme, count, this.mobile);
    this.treePoints = field.points;
    this.treeUniforms = field.uniforms;
    this.mainGroup.add(field.points);

    this.innerGlows = [
      { baseOpacity: 0.10, color: tree.innerGlow[0], position: [0, -2, -2.5], scale: [19, 24, 1] },
      { baseOpacity: 0.07, color: tree.innerGlow[1], position: [0, -2, -3.0], scale: [30, 30, 1] },
    ].map((entry) => {
      const material = new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: hexNumber(entry.color),
        transparent: true,
        opacity: entry.baseOpacity,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      });
      const sprite = new THREE.Sprite(material);
      sprite.position.set(...entry.position);
      sprite.scale.set(...entry.scale);
      this.mainGroup.add(sprite);
      return { sprite, baseOpacity: entry.baseOpacity };
    });

    // A spiral garland from the lower skirt to the crown.
    const points = [];
    const ribbonPoints = 700;
    for (let i = 0; i < ribbonPoints; i++) {
      const t = 0.05 + i / (ribbonPoints - 1) * 0.89;
      const radius = TREE_RADIUS * Math.pow(1 - t, 0.94) * 0.73;
      const angle = (t - 0.05) * 4.6 * TAU;
      points.push(new THREE.Vector3(
        Math.cos(angle) * radius,
        TREE_HEIGHT * t - TREE_HEIGHT / 2 + 0.15,
        Math.sin(angle) * radius,
      ));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const tubeMaterial = new THREE.MeshBasicMaterial({
      color: hexNumber(tree.ribbon.tube),
      transparent: true,
      opacity: 0.20,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 640, 0.034, 6, false), tubeMaterial);
    tube.renderOrder = 2;
    this.mainGroup.add(tube);
    this.ribbonTubeMaterial = tubeMaterial;

    const dotCount = 460;
    const dotGeometry = new THREE.BufferGeometry();
    const dotPositions = new Float32Array(dotCount * 3);
    for (let i = 0; i < dotCount; i++) {
      const point = curve.getPoint(i / (dotCount - 1));
      dotPositions[i * 3] = point.x;
      dotPositions[i * 3 + 1] = point.y;
      dotPositions[i * 3 + 2] = point.z;
    }
    dotGeometry.setAttribute('position', new THREE.BufferAttribute(dotPositions, 3));
    const dotMaterial = new THREE.PointsMaterial({
      color: hexNumber(tree.ribbon.dots),
      size: 0.30,
      map: this.glowTexture,
      transparent: true,
      opacity: 0.60,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      fog: false,
    });
    const dots = new THREE.Points(dotGeometry, dotMaterial);
    dots.renderOrder = 2;
    this.mainGroup.add(dots);
    this.ribbonDotMaterial = dotMaterial;
  }

  buildOrnaments() {
    const tree = this.theme.tree;
    const count = this.mobile ? 46 : 72;
    const geometry = new THREE.SphereGeometry(1, 16, 12);
    const materialA = new THREE.MeshStandardMaterial({
      ...tree.baubleA,
      color: hexNumber(tree.baubleA.color),
      emissive: hexNumber(tree.baubleA.emissive),
      emissiveIntensity: 0.35,
      envMapIntensity: 1.6,
      transparent: true,
    });
    const materialB = new THREE.MeshStandardMaterial({
      ...tree.baubleB,
      color: hexNumber(tree.baubleB.color),
      emissive: hexNumber(tree.baubleB.emissive),
      emissiveIntensity: 0.35,
      envMapIntensity: 2.0,
      transparent: true,
    });
    this.baubleMaterials = [materialA, materialB];
    this.baubleGroup = new THREE.Group();
    this.baubleGroup.renderOrder = 2;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geometry, i % 5 < 3 ? materialA : materialB);
      const t = Math.pow(Math.random(), 0.9);
      const y = TREE_HEIGHT * t - TREE_HEIGHT / 2;
      const radius = TREE_RADIUS * Math.pow(1 - t, 0.94) * (0.73 + Math.random() * 0.24);
      const angle = Math.random() * TAU;
      mesh.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      mesh.scale.setScalar((this.mobile ? 0.17 : 0.2) + Math.random() * 0.14);
      mesh.rotation.set(Math.random() * TAU, Math.random() * TAU, Math.random() * TAU);
      this.baubleGroup.add(mesh);
    }
    this.mainGroup.add(this.baubleGroup);
  }

  buildHearts() {
    const palette = this.theme.tree.palette;
    const heartColors = this.theme.tree.heart;
    const geometry = makeHeartGeometry();
    const specs = [
      {
        color: heartColors.berry, emissive: palette.pine,
        metalness: 0.56, roughness: 0.20, envMapIntensity: 1.9, emissiveIntensity: 0.62,
      },
      {
        color: heartColors.pearl, emissive: palette.mid,
        metalness: 0.82, roughness: 0.18, envMapIntensity: 2.1, emissiveIntensity: 0.32,
      },
      {
        color: heartColors.lilac, emissive: palette.deep,
        metalness: 0.55, roughness: 0.25, envMapIntensity: 1.7, emissiveIntensity: 0.44,
      },
    ];
    this.heartBaseEmissive = specs.map((spec) => spec.emissiveIntensity);
    this.heartMaterials = specs.map((spec) => new THREE.MeshStandardMaterial({
      color: hexNumber(spec.color),
      emissive: hexNumber(spec.emissive),
      metalness: spec.metalness,
      roughness: spec.roughness,
      envMapIntensity: spec.envMapIntensity,
      emissiveIntensity: spec.emissiveIntensity,
      transparent: true,
    }));

    // Deterministic positions keep the constellation stable across reloads.
    // Each row: [height 0..1, angle around the tree, scale, material index].
    const layout = [
      [0.18, 1.25, 0.50, 0], [0.24, 1.75, 0.42, 2], [0.30, 1.42, 0.52, 0],
      [0.36, 2.02, 0.40, 1], [0.42, 1.15, 0.46, 2], [0.48, 1.63, 0.56, 0],
      [0.54, 1.28, 0.42, 1], [0.60, 1.90, 0.48, 0], [0.66, 1.48, 0.50, 2],
      [0.72, 1.10, 0.44, 0], [0.78, 1.82, 0.42, 1], [0.83, 1.38, 0.44, 0],
      [0.88, 1.66, 0.36, 2],
    ];
    this.heartGroup = new THREE.Group();
    for (const [height, angle, scale, tone] of layout) {
      const mesh = new THREE.Mesh(geometry, this.heartMaterials[tone]);
      const y = TREE_HEIGHT * height - TREE_HEIGHT / 2;
      const radius = TREE_RADIUS * Math.pow(1 - height, 0.94) * (0.90 + 0.05 * ((tone + 1) % 3));
      mesh.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      mesh.rotation.set(0, Math.PI / 2 - angle, (height - 0.5) * 0.32);
      mesh.scale.setScalar(scale);
      this.heartGroup.add(mesh);
    }
    this.mainGroup.add(this.heartGroup);
  }

  buildTopStar() {
    const top = this.theme.tree.topStar;
    const material = new THREE.MeshBasicMaterial({
      color: hexNumber(top.star), transparent: true, fog: false, toneMapped: false,
    });
    this.topStar = new THREE.Mesh(makeStarGeometry(2.45, 0.96, 0.22), material);
    this.topStar.position.y = TREE_HEIGHT / 2 + 1.3;
    this.mainGroup.add(this.topStar);

    const companionY = TREE_HEIGHT / 2 + 0.12;
    const companionMaterial = new THREE.MeshBasicMaterial({
      color: hexNumber(top.companion), transparent: true, fog: false, toneMapped: false,
    });
    this.companionStar = new THREE.Mesh(makeStarGeometry(0.78, 0.31, 0.14), companionMaterial);
    this.companionStar.position.set(3.35, companionY, 0.72);
    this.companionStar.rotation.z = 0.16;
    this.mainGroup.add(this.companionStar);

    const makeHalo = (color, scale, opacity, x, y, z) => {
      const mat = new THREE.SpriteMaterial({
        map: this.glowTexture,
        color: hexNumber(color),
        transparent: true,
        opacity,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(x, y, z);
      sprite.scale.set(scale, scale, 1);
      this.mainGroup.add(sprite);
      return sprite;
    };
    this.halo1 = makeHalo(top.halo1, 5, 0.16, 0, this.topStar.position.y, 0);
    this.halo2 = makeHalo(top.halo2, 2.9, 0.20, 0, this.topStar.position.y, 0);
    this.companionHalo1 = makeHalo(top.companionHalo1, 2.8, 0.12, 3.35, companionY, 0.72);
    this.companionHalo2 = makeHalo(top.companionHalo2, 1.9, 0.20, 3.35, companionY, 0.72);

    // A quiet orbit-like dotted arc links the big star to its smaller companion.
    const arc = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(2.35, 12.3, 0.35),
      new THREE.Vector3(3.75, 13.45, 0.65),
      new THREE.Vector3(3.35, companionY + 0.55, 0.72),
    );
    const arcGeometry = new THREE.BufferGeometry().setFromPoints(arc.getPoints(32));
    this.connectionLine = new THREE.Line(arcGeometry, new THREE.LineBasicMaterial({
      color: hexNumber(top.connection),
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      fog: false,
    }));
    this.connectionLine.renderOrder = 3;
    this.mainGroup.add(this.connectionLine);
    const dotGeometry = new THREE.BufferGeometry().setFromPoints(arc.getPoints(15).slice(1, -1));
    this.connectionDots = new THREE.Points(dotGeometry, new THREE.PointsMaterial({
      color: hexNumber(top.connectionDots),
      size: 0.24,
      map: this.glowTexture,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      toneMapped: false,
      fog: false,
    }));
    this.connectionDots.renderOrder = 4;
    this.mainGroup.add(this.connectionDots);

    this.starLight = new THREE.PointLight(hexNumber(top.light), 300, 90, 2);
    this.starLight.position.copy(this.topStar.position);
    this.mainGroup.add(this.starLight);
  }

  buildSnow() {
    const count = 480;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = random(-45, 45);
      positions[i * 3 + 1] = random(-22, 26);
      positions[i * 3 + 2] = random(-45, 45);
      velocities[i] = -(Math.random() * 0.5 + 0.4);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: hexNumber(this.theme.world.snow),
      size: 0.38,
      map: this.glowTexture,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      fog: false,
    });
    this.snow = new THREE.Points(geometry, material);
    this.snow.frustumCulled = false;
    this.snowVelocities = velocities;
    this.mainGroup.add(this.snow);
  }

  /** Add an already object-URL-backed image to the tree. Returns the stage id. */
  addPhoto({ id, url, aspect = 1 }) {
    if (this.disposed) return;
    const safeAspect = clamp(Number(aspect) || 1, 0.4, 3);
    const baseH = 1.25;
    const baseW = baseH * Math.min(safeAspect, 2.2);
    const group = new THREE.Group();
    group.userData.photoId = id;
    group.userData.baseW = baseW;

    const frameMaterial = new THREE.MeshStandardMaterial({
      color: hexNumber(this.theme.tree.palette.glow),
      metalness: 1,
      roughness: 0.18,
      envMapIntensity: 2.2,
      emissive: hexNumber(this.theme.tree.palette.deep),
      emissiveIntensity: 0.6,
    });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(baseW + 0.16, baseH + 0.16, 0.05), frameMaterial);
    group.add(frame);

    const texture = new THREE.TextureLoader().load(
      url,
      () => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
        texture.needsUpdate = true;
        this.requestRender?.();
      },
      undefined,
      () => this.onPhotoError?.(id),
    );
    texture.colorSpace = THREE.SRGBColorSpace;
    const photoMaterial = new THREE.MeshBasicMaterial({ map: texture, fog: false, toneMapped: false });
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(baseW, baseH), photoMaterial);
    photo.position.z = 0.03;
    group.add(photo);
    this.mainGroup.add(group);

    const particle = new PhotoParticle(this, group, id);
    this.photos.push(particle);
    return id;
  }

  removePhoto(id) {
    const index = this.photos.findIndex((photo) => photo.id === id);
    if (index < 0) return;
    const [photo] = this.photos.splice(index, 1);
    if (this.focusTarget === photo.mesh) this.setMode('TREE');
    this.mainGroup.remove(photo.mesh);
    photo.mesh.traverse((object) => {
      object.geometry?.dispose();
      if (object.material) {
        object.material.map?.dispose();
        object.material.dispose();
      }
    });
  }

  clearPhotos() {
    for (const id of this.photos.map((photo) => photo.id)) this.removePhoto(id);
  }

  photoFocusLocal(out) {
    out.set(0, 2, Math.max(22, this.camera.position.z - 18));
    this.mainGroup.updateMatrixWorld();
    return out.applyMatrix4(this.tempInverse.copy(this.mainGroup.matrixWorld).invert());
  }

  setMode(nextMode, photoId = null) {
    if (this.disposed || !['TREE', 'SCATTER', 'FOCUS'].includes(nextMode)) return;
    if (nextMode === 'FOCUS') {
      const photo = this.photos.find((item) => item.id === photoId);
      if (!photo) {
        this.setMode('SCATTER');
        return;
      }
      this.mode = 'FOCUS';
      this.focusTarget = photo.mesh;
      this.focusId = photo.id;
      this.targetZoom = 1;
      this.zoom = 1;
      this.hand.detected = false;
    } else {
      this.mode = nextMode;
      this.focusTarget = null;
      this.focusId = null;
      if (nextMode === 'TREE') this.targetZoom = 1;
    }
  }

  getMode() {
    return this.mode;
  }

  getFocusedPhotoId() {
    return this.focusId;
  }

  setHand(x, y, detected) {
    this.hand.detected = Boolean(detected);
    if (detected) {
      this.hand.x = clamp(x, -1.2, 1.2);
      this.hand.y = clamp(y, -1.2, 1.2);
    }
  }

  rotateBy(dx, dy) {
    if (this.mode === 'FOCUS') return;
    this.targetYaw -= dx * 0.007;
    this.targetPitch = clamp(this.targetPitch + dy * 0.005, -0.34, 0.32);
    this.lastManual = performance.now();
  }

  zoomBy(factor) {
    if (this.mode === 'FOCUS') return;
    this.targetZoom = clamp(this.targetZoom * clamp(factor, 0.8, 1.25), 0.72, 1.25);
    this.lastManual = performance.now();
  }

  pickPhotoAt(x, y) {
    if (!this.photos.length) return null;
    const pointer = new THREE.Vector2(
      (x / this.width) * 2 - 1,
      -(y / this.height) * 2 + 1,
    );
    this.raycaster ??= new THREE.Raycaster();
    this.raycaster.setFromCamera(pointer, this.camera);
    const hit = this.raycaster.intersectObjects(this.photos.map((photo) => photo.mesh), true)[0];
    if (!hit) return null;
    let object = hit.object;
    while (object && object.userData.photoId === undefined) object = object.parent;
    return object?.userData.photoId ?? null;
  }

  fitCamera() {
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const halfHeight = (TREE_HEIGHT + 10) / 2;
    const halfWidth = (TREE_RADIUS * 2 + 7) / 2;
    const dH = halfHeight / Math.tan(vFov / 2);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * this.camera.aspect);
    const dW = halfWidth / Math.tan(hFov / 2);
    const aspect = this.width / this.height;
    const shortLandscape = this.height < 650 && this.width > this.height;
    const wideDesktop = this.width >= 1100 && aspect >= 1.25;
    const phonePortrait = this.width < 600 && this.height >= this.width;
    let minDistance = 60;
    let shiftFraction = 0.055;
    if (shortLandscape) {
      minDistance = 52;
      shiftFraction = 0.005;
    } else if (wideDesktop) {
      minDistance = 54;
      shiftFraction = 0;
    } else if (phonePortrait) {
      minDistance = 66;
      shiftFraction = 0.064;
    }
    this.baseDistance = Number.isFinite(dW) && dW > 0 ? Math.max(minDistance, dH, dW) : minDistance;
    const visibleHeight = 2 * Math.tan(vFov / 2) * this.baseDistance;
    // Looking slightly above the tree (positive y) moves it down the screen.
    // That leaves a quiet band for the compact title on centred layouts.
    this.frameLookY = visibleHeight * shiftFraction;
    if (this.mode !== 'FOCUS') this.lookY = this.frameLookY;
  }

  resize(width, height) {
    if (this.disposed) return;
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    const dpr = Math.min(window.devicePixelRatio || 1, this.mobile ? 1.6 : 2);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(this.width, this.height);
    this.treeUniforms.uPixelRatio.value = dpr;
    this.fitCamera();
  }

  setSuspended(value) {
    this.suspended = Boolean(value);
  }

  requestRender() {
    // Used by the reduced-motion path. Normal rendering runs every frame.
    this.needsStillRender = true;
  }

  updateSnow(dt) {
    const position = this.snow.geometry.attributes.position;
    const array = position.array;
    for (let i = 0; i < this.snowVelocities.length; i++) {
      array[i * 3] += Math.sin(this.elapsed * 0.5 + i) * 0.014 * dt * 60;
      array[i * 3 + 1] += this.snowVelocities[i] * dt * 4.2;
      if (array[i * 3 + 1] < -22) array[i * 3 + 1] = 26;
    }
    position.needsUpdate = true;
  }

  animate(dt) {
    if (this.disposed || this.suspended) return;
    const delta = Math.max(0, Math.min(dt, 0.05));
    // With reduced motion, user-driven transitions still settle, but the
    // ambient clock, auto-orbit, snow and photo spins stay still.
    if (!this.reducedMotion) this.elapsed += delta;
    const t = this.elapsed;
    const mode = this.mode;
    const treeUniformTarget = mode === 'TREE' ? 0 : 1;
    const focus = mode === 'FOCUS';
    this.focusMix = damp(this.focusMix, focus ? 1 : 0, 4, delta);
    // When a memory is pulled out of the nebula, pull the bloom back with it.
    // This keeps faces and text legible without losing the surrounding stars.
    this.bloomPass.strength = this.theme.bloom.strength * (1 - 0.72 * this.focusMix);

    this.treeUniforms.uTime.value = t;
    this.treeUniforms.uMorph.value = damp(
      this.treeUniforms.uMorph.value, treeUniformTarget, 1.9, delta,
    );
    const solid = 1 - this.treeUniforms.uMorph.value;
    this.treeUniforms.uAlpha.value = damp(
      this.treeUniforms.uAlpha.value,
      mode === 'TREE' ? 1 : (focus ? 0.42 : 0.94),
      3,
      delta,
    );
    this.ribbonTubeMaterial.opacity = 0.20 * solid;
    this.ribbonDotMaterial.opacity = 0.60 * solid;
    for (const item of this.innerGlows) item.sprite.material.opacity = item.baseOpacity * solid;
    for (const material of this.baubleMaterials) material.opacity = solid;
    this.baubleGroup.visible = solid > 0.03;

    const pulse = 0.82 + 0.18 * Math.sin(t * 1.6);
    this.starLight.intensity = 260 * solid * (1 - 0.5 * this.focusMix);
    this.halo1.material.opacity = (0.085 * pulse + 0.05) * solid;
    this.halo2.material.opacity = (0.14 * pulse + 0.07) * solid;
    this.halo1.scale.setScalar(4.9 + 0.45 * Math.sin(t * 1.1));
    this.halo2.scale.setScalar(2.9 + 0.25 * Math.sin(t * 1.35 + 0.7));
    this.topStar.rotation.y = Math.sin(t * 0.45) * 0.13;
    this.topStar.rotation.z = Math.sin(t * 0.5) * 0.04;
    this.topStar.material.opacity = Math.min(1, solid * 1.6);
    this.topStar.visible = solid > 0.03;
    this.halo1.visible = this.halo2.visible = solid > 0.03;
    const companionPulse = 0.84 + 0.16 * Math.sin(t * 1.35 + 0.8);
    this.companionStar.rotation.y = 0.12 + Math.sin(t * 0.5 + 0.6) * 0.14;
    this.companionStar.rotation.z = 0.16 + Math.sin(t * 0.42 + 0.3) * 0.05;
    this.companionStar.material.opacity = Math.min(1, solid * 1.45);
    this.companionStar.visible = solid > 0.03;
    this.companionHalo1.material.opacity = (0.10 * companionPulse + 0.045) * solid;
    this.companionHalo2.material.opacity = (0.14 * companionPulse + 0.06) * solid;
    this.companionHalo1.scale.setScalar(2.65 + 0.32 * Math.sin(t * 1.05 + 0.4));
    this.companionHalo2.scale.setScalar(1.85 + 0.2 * Math.sin(t * 1.5 + 1.1));
    this.companionHalo1.visible = this.companionHalo2.visible = solid > 0.03;
    this.connectionLine.material.opacity = (0.3 + 0.22 * pulse) * solid;
    this.connectionDots.material.opacity = (0.44 + 0.3 * companionPulse) * solid;
    this.connectionLine.visible = this.connectionDots.visible = solid > 0.03;
    for (let i = 0; i < this.heartMaterials.length; i++) {
      const material = this.heartMaterials[i];
      material.opacity = solid;
      material.emissiveIntensity = this.heartBaseEmissive[i] + 0.12 * Math.sin(t * 1.7 + i * 1.3);
    }
    this.heartGroup.visible = solid > 0.03;

    // Rotation: slow auto-orbit in tree mode, hand steering in nebula mode.
    if (mode === 'TREE') {
      if (!this.reducedMotion) this.targetYaw += 0.26 * delta;
      if (performance.now() - this.lastManual > 4000) this.targetPitch = damp(this.targetPitch, 0, 0.6, delta);
    } else if (mode === 'SCATTER') {
      if (!this.reducedMotion) this.targetYaw += 0.10 * delta;
      if (this.hand.detected) {
        this.targetYaw = damp(this.targetYaw, this.hand.x * Math.PI * 0.9, 2.2, delta);
        this.targetPitch = damp(this.targetPitch, this.hand.y * Math.PI * 0.25, 2.2, delta);
      } else if (performance.now() - this.lastManual > 4000) {
        this.targetPitch = damp(this.targetPitch, 0, 0.6, delta);
      }
    } else {
      this.targetPitch = damp(this.targetPitch, 0, 3, delta);
    }
    this.yaw = damp(this.yaw, this.targetYaw, 3.2, delta);
    this.pitch = damp(this.pitch, this.targetPitch, 3.2, delta);
    this.mainGroup.rotation.set(this.pitch, this.yaw, 0);
    this.mainGroup.updateMatrixWorld(true);

    this.zoom = damp(this.zoom, this.targetZoom, 5, delta);
    // Keep the focus camera dead-centre: even a small sideways drift would
    // push a portrait photo against the edge of a narrow phone screen.
    this.camera.position.set(
      focus ? 0 : Math.sin(t * 0.17) * 0.7,
      focus ? 2 : 2 + Math.sin(t * 0.23) * 0.38,
      this.baseDistance * this.zoom,
    );
    // A focused photo sits at (x, y) ≈ (0, 2), so the camera re-centres on it.
    this.lookY = damp(this.lookY, focus ? 2 : this.frameLookY, focus ? 5 : 3.5, delta);
    this.camera.lookAt(0, this.lookY, 0);
    this.camera.updateMatrixWorld();

    for (const photo of this.photos) photo.update(delta, this.reducedMotion);
    if (!this.reducedMotion) this.updateSnow(delta);

    this.composer.render(delta);
    this.needsStillRender = false;
  }

  renderIfNeeded() {
    if (this.reducedMotion && this.needsStillRender) this.animate(0);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.scene?.traverse((object) => {
      object.geometry?.dispose?.();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!material) continue;
        material.map?.dispose?.();
        material.dispose?.();
      }
    });
    for (const texture of this.textures) texture.dispose?.();
    this.environmentTarget?.dispose?.();
    this.bloomPass?.dispose?.();
    this.composer?.dispose?.();
    this.renderer?.dispose?.();
  }
}
