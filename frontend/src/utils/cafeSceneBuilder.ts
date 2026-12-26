import * as THREE from 'three';
import type { BuiltinSceneStyle } from '@/types/cafe';

interface StylePalette {
  bg: number;
  fog: number;
  wall: number;
  floorBase: string;
  floorGrain: string;
  woodDark: number;
  woodLight: number;
  metal: number;
  brass: number;
  sunColor: number;
  sunIntensity: number;
  ambientColor: number;
  ambientIntensity: number;
  lampColor: number;
  lampIntensity: number;
  accentFabric: number;
  windowGlow: number;
}

const PALETTES: Record<BuiltinSceneStyle, StylePalette> = {
  warm_oak: {
    bg: 0x1d1612,
    fog: 0x1d1612,
    wall: 0xe6dac7,
    floorBase: '#8c6240',
    floorGrain: '#6f4a2d',
    woodDark: 0x4f311d,
    woodLight: 0xb68657,
    metal: 0x2b2623,
    brass: 0xd6b26e,
    sunColor: 0xffd79e,
    sunIntensity: 2.35,
    ambientColor: 0xf7e6cf,
    ambientIntensity: 0.92,
    lampColor: 0xffb86b,
    lampIntensity: 2.0,
    accentFabric: 0x7c5439,
    windowGlow: 0xfff0d4,
  },
  daylight_studio: {
    bg: 0x22201e,
    fog: 0x22201e,
    wall: 0xf2eee7,
    floorBase: '#c5b197',
    floorGrain: '#a99376',
    woodDark: 0x74583f,
    woodLight: 0xd7c1a3,
    metal: 0x2e2e30,
    brass: 0xcab07b,
    sunColor: 0xfff5e4,
    sunIntensity: 2.7,
    ambientColor: 0xffffff,
    ambientIntensity: 1.15,
    lampColor: 0xffdfae,
    lampIntensity: 1.4,
    accentFabric: 0x4c5a52,
    windowGlow: 0xfaf7f0,
  },
  midnight_vinyl: {
    bg: 0x120e0c,
    fog: 0x120e0c,
    wall: 0x3a2a22,
    floorBase: '#4c3222',
    floorGrain: '#321f14',
    woodDark: 0x2c1b12,
    woodLight: 0x72492c,
    metal: 0x1e1a18,
    brass: 0xe0a958,
    sunColor: 0xffad63,
    sunIntensity: 1.45,
    ambientColor: 0xd5a882,
    ambientIntensity: 0.58,
    lampColor: 0xff9a44,
    lampIntensity: 2.8,
    accentFabric: 0x8b4a26,
    windowGlow: 0xffbe7b,
  },
};

function createWoodPlankTexture(base: string, grain: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    // 绘制木地板拼接缝与细腻木纹
    const plankCount = 8;
    const plankHeight = 512 / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const y = i * plankHeight;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(0, y, 512, plankHeight);

      ctx.strokeStyle = grain;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();

      // 细木纹丝
      ctx.strokeStyle = 'rgba(0,0,0,0.07)';
      ctx.lineWidth = 1;
      for (let s = 0; s < 5; s++) {
        const sy = y + 10 + s * 10;
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.bezierCurveTo(170, sy + 2, 340, sy - 2, 512, sy);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 构建高颜值可交互内置 3D 精品咖啡馆实景预览（无黑屏兜底模式）
 * 所有家具坐标与 mockShops.ts 中的 3D 交互锚点精准对齐
 */
export function buildBuiltinCafeScene(style: BuiltinSceneStyle): {
  root: THREE.Group;
  background: THREE.Color;
  fog: THREE.Fog;
} {
  const p = PALETTES[style] ?? PALETTES.warm_oak;
  const root = new THREE.Group();
  root.name = `builtin-cafe-${style}`;

  // --- 1. 光照体系（暖阳方向光 + 半球环境光 + 吧台钨丝吊灯点光源）---
  const hemiLight = new THREE.HemisphereLight(p.ambientColor, 0x261a12, p.ambientIntensity);
  hemiLight.position.set(0, 5, 0);
  root.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(p.sunColor, p.sunIntensity);
  sunLight.position.set(5.2, 4.4, 1.4);
  root.add(sunLight);

  const barLamp1 = new THREE.PointLight(p.lampColor, p.lampIntensity, 6.5, 1.6);
  barLamp1.position.set(-1.15, 2.25, -1.1);
  root.add(barLamp1);

  const barLamp2 = new THREE.PointLight(p.lampColor, p.lampIntensity * 0.85, 6.5, 1.6);
  barLamp2.position.set(0.85, 2.2, 1.4);
  root.add(barLamp2);

  // --- 2. 材质库 ---
  const floorTex = createWoodPlankTexture(p.floorBase, p.floorGrain);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.72,
    metalness: 0.05,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: p.wall,
    roughness: 0.9,
    metalness: 0.02,
  });
  const woodDarkMat = new THREE.MeshStandardMaterial({
    color: p.woodDark,
    roughness: 0.52,
    metalness: 0.08,
  });
  const woodLightMat = new THREE.MeshStandardMaterial({
    color: p.woodLight,
    roughness: 0.58,
    metalness: 0.06,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: p.metal,
    roughness: 0.32,
    metalness: 0.78,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: p.brass,
    roughness: 0.28,
    metalness: 0.82,
  });
  const fabricMat = new THREE.MeshStandardMaterial({
    color: p.accentFabric,
    roughness: 0.85,
    metalness: 0.04,
  });
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xf6f1e8,
    roughness: 0.25,
    metalness: 0.05,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: p.windowGlow,
  });

  // --- 3. 空间壳体（地面、后墙、左侧黑胶/设备墙、右侧落地窗墙）---
  const floor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 6.6), floorMat);
  floor.position.set(0, -0.07, 0);
  root.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.3, 0.16), wallMat);
  backWall.position.set(0, 1.65, -3.22);
  root.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.3, 6.6), wallMat);
  leftWall.position.set(-3.52, 1.65, 0);
  root.add(leftWall);

  // 右侧阳光落地窗框架 + 暖色发光窗面 + 木质百叶光栅
  const rightWallTop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 6.6), wallMat);
  rightWallTop.position.set(3.52, 3.02, 0);
  root.add(rightWallTop);

  const rightWallBottom = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.65, 6.6), wallMat);
  rightWallBottom.position.set(3.52, 0.32, 0);
  root.add(rightWallBottom);

  const windowGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 2.1),
    new THREE.MeshBasicMaterial({ color: p.windowGlow, transparent: true, opacity: 0.82 })
  );
  windowGlow.rotation.y = -Math.PI / 2;
  windowGlow.position.set(3.45, 1.72, -0.2);
  root.add(windowGlow);

  for (let i = -2; i <= 2; i++) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.15, 0.07), woodDarkMat);
    mullion.position.set(3.42, 1.72, i * 1.25 - 0.1);
    root.add(mullion);
  }

  // 柔和地面阳光投射光斑
  const sunPatch = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 3.4),
    new THREE.MeshBasicMaterial({
      color: p.sunColor,
      transparent: true,
      opacity: style === 'midnight_vinyl' ? 0.09 : 0.19,
      depthWrite: false,
    })
  );
  sunPatch.rotation.x = -Math.PI / 2;
  sunPatch.position.set(1.65, 0.012, -0.3);
  root.add(sunPatch);

  // --- 4. U 型 / L 型精品咖啡吧台（对齐手冲吧台与设备锚点）---
  const barMain = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.96, 0.92), woodDarkMat);
  barMain.position.set(-1.15, 0.48, -1.25);
  root.add(barMain);

  const barCounterTop = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.08, 1.04), woodLightMat);
  barCounterTop.position.set(-1.15, 1.0, -1.25);
  root.add(barCounterTop);

  // 吧台黄铜踢脚线装饰
  const barKick = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.08, 0.94), brassMat);
  barKick.position.set(-1.15, 0.04, -1.25);
  root.add(barKick);

  // 意式咖啡机 / 冲煮台组合（位于 x = -1.7 ~ -1.4, y = 1.04 ~ 1.5, z = -1.3）
  const espressoBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.46), metalMat);
  espressoBody.position.set(-1.72, 1.25, -1.32);
  root.add(espressoBody);

  const espressoTrim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.48), brassMat);
  espressoTrim.position.set(-1.72, 1.45, -1.32);
  root.add(espressoTrim);

  // EK43S 磨豆机剪影（对齐 equipment 锚点）
  const grinderBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.24), metalMat);
  grinderBase.position.set(-2.22, 1.28, -1.34);
  root.add(grinderBase);

  const grinderHopper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.06, 0.22, 16),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      roughness: 0.15,
    })
  );
  grinderHopper.position.set(-2.22, 1.62, -1.34);
  root.add(grinderHopper);

  // 手冲滤杯、分享壶与手冲细口壶（对齐 menu 吧台锚点）
  for (let i = 0; i < 2; i++) {
    const server = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 0.13, 14),
      new THREE.MeshStandardMaterial({ color: 0x3b2314, transparent: true, opacity: 0.78 })
    );
    server.position.set(-1.05 + i * 0.28, 1.11, -1.15);
    root.add(server);

    const dripper = new THREE.Mesh(
      new THREE.ConeGeometry(0.075, 0.09, 14, 1, true),
      ceramicMat
    );
    dripper.rotation.x = Math.PI;
    dripper.position.set(-1.05 + i * 0.28, 1.22, -1.15);
    root.add(dripper);
  }

  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.15, 16), metalMat);
  kettle.position.set(-0.48, 1.12, -1.12);
  root.add(kettle);

  // 甜点玻璃罩
  const pastryBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 20), woodLightMat);
  pastryBase.position.set(-0.08, 1.06, -1.15);
  root.add(pastryBase);

  const pastryDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.3,
      roughness: 0.1,
    })
  );
  pastryDome.position.set(-0.08, 1.08, -1.15);
  root.add(pastryDome);

  // 后墙豆单木架与咖啡豆罐
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.06, 0.28), woodLightMat);
  shelf.position.set(-1.1, 1.88, -3.0);
  root.add(shelf);

  const menuBoard = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.05), metalMat);
  menuBoard.position.set(-1.1, 2.48, -3.1);
  root.add(menuBoard);

  for (let i = 0; i < 5; i++) {
    const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.19, 14), brassMat);
    canister.position.set(-2.05 + i * 0.45, 2.0, -2.98);
    root.add(canister);
  }

  // 吧台上方三盏黄铜吊灯
  for (let i = 0; i < 3; i++) {
    const lx = -1.9 + i * 0.85;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 6), metalMat);
    cord.position.set(lx, 2.75, -1.2);
    root.add(cord);

    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 16, 1, true), brassMat);
    shade.position.set(lx, 2.28, -1.2);
    root.add(shade);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), glowMat);
    bulb.position.set(lx, 2.2, -1.2);
    root.add(bulb);
  }

  // --- 5. 靠窗办公长台 + 插座面板 + 笔记本电脑（对齐靠窗插座锚点）---
  const windowDesk = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.07, 3.2), woodLightMat);
  windowDesk.position.set(2.82, 0.78, -0.45);
  root.add(windowDesk);

  for (const lz of [-1.85, 0.95]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.06), metalMat);
    leg.position.set(2.58, 0.38, lz);
    root.add(leg);
  }

  // 插座排插（金色金属边框 + 指示灯）
  const outletStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.44), brassMat);
  outletStrip.position.set(3.12, 0.84, -0.45);
  root.add(outletStrip);

  // 窗边电脑与咖啡杯
  const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.015, 0.36), metalMat);
  laptopBase.position.set(2.74, 0.83, -0.5);
  root.add(laptopBase);

  const laptopScreen = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.22, 0.36), metalMat);
  laptopScreen.position.set(2.89, 0.93, -0.5);
  laptopScreen.rotation.z = -0.18;
  root.add(laptopScreen);

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.09, 14), ceramicMat);
  cup.position.set(2.68, 0.86, -0.05);
  root.add(cup);

  // 窗边高脚凳 3 张
  for (const sz of [-1.3, -0.45, 0.4]) {
    const stoolTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.05, 16), woodDarkMat);
    stoolTop.position.set(2.18, 0.56, sz);
    root.add(stoolTop);

    const stoolStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.55, 10), metalMat);
    stoolStem.position.set(2.18, 0.28, sz);
    root.add(stoolStem);
  }

  // --- 6. 客座区：根据 3 种门店风格定制差异化家具 ---
  if (style === 'daylight_studio') {
    // 落地窗办公友好馆：4 米白橡木中央共享长桌 + 弹出插座 + 椅子
    const sharedTable = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 2.6), woodLightMat);
    sharedTable.position.set(1.55, 0.76, 0.35);
    root.add(sharedTable);

    const popupSocket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.56), brassMat);
    popupSocket.position.set(1.55, 0.81, 0.25);
    root.add(popupSocket);

    for (const [tx, tz] of [
      [1.08, -0.82],
      [2.02, -0.82],
      [1.08, 1.52],
      [2.02, 1.52],
    ]) {
      const tleg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.06), metalMat);
      tleg.position.set(tx, 0.37, tz);
      root.add(tleg);
    }
  } else if (style === 'midnight_vinyl') {
    // 巷子复古特调馆：左墙黑胶唱盘柜 + 右前焦糖皮沙发 + 矮木茶几
    const vinylCabinet = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.92, 1.65), woodDarkMat);
    vinylCabinet.position.set(-2.85, 0.46, 0.65);
    root.add(vinylCabinet);

    const turntable = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.48), metalMat);
    turntable.position.set(-2.82, 0.97, 0.65);
    root.add(turntable);

    const vinylDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 24), metalMat);
    vinylDisc.position.set(-2.82, 1.025, 0.65);
    root.add(vinylDisc);

    const discLabel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.015, 16), brassMat);
    discLabel.position.set(-2.82, 1.028, 0.65);
    root.add(discLabel);

    // 焦糖复古皮沙发
    const sofaSeat = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.36, 0.84), fabricMat);
    sofaSeat.position.set(2.05, 0.32, 0.85);
    sofaSeat.rotation.y = -0.35;
    root.add(sofaSeat);

    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.48, 0.22), fabricMat);
    sofaBack.position.set(2.2, 0.65, 1.15);
    sofaBack.rotation.y = -0.35;
    root.add(sofaBack);

    const coffeeTable = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.44, 0.05, 24), woodLightMat);
    coffeeTable.position.set(1.4, 0.42, 0.15);
    root.add(coffeeTable);
  } else {
    // 暖木手冲馆：原木双人日光卡座 + 盆栽绿植
    const roundTable = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 28), woodLightMat);
    roundTable.position.set(0.9, 0.74, 1.55);
    root.add(roundTable);

    const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, 0.72, 16), metalMat);
    tableBase.position.set(0.9, 0.36, 1.55);
    root.add(tableBase);

    for (const dx of [-0.62, 0.62]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), fabricMat);
      seat.position.set(0.9 + dx, 0.46, 1.55);
      root.add(seat);

      const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.42), woodDarkMat);
      back.position.set(0.9 + dx + (dx > 0 ? 0.19 : -0.19), 0.66, 1.55);
      root.add(back);
    }
  }

  // 角落龟背竹盆栽（增添自然呼吸感）
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.34, 16), ceramicMat);
  pot.position.set(2.65, 0.17, -2.5);
  root.add(pot);

  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x3b593f, roughness: 0.75 });
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), foliageMat);
    leaf.scale.set(1.2, 0.35, 0.85);
    leaf.position.set(2.65 + Math.cos(angle) * 0.22, 0.56 + (i % 2) * 0.18, -2.5 + Math.sin(angle) * 0.22);
    leaf.rotation.y = angle;
    leaf.rotation.z = 0.25;
    root.add(leaf);
  }

  // --- 7. 空气微光星尘粒子（营造 3DGS 空间层次感）---
  const particleCount = 120;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 6.2;
    positions[i * 3 + 1] = 0.4 + Math.random() * 2.4;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 5.4;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: p.brass,
    size: 0.032,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const dust = new THREE.Points(particleGeo, particleMat);
  root.add(dust);

  return {
    root,
    background: new THREE.Color(p.bg),
    fog: new THREE.Fog(p.fog, 6.5, 16),
  };
}

export function disposeObject3D(object: THREE.Object3D): void {
  object.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of materials) {
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        mat.dispose();
      }
    }
  });
}
