import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { SparkRenderer, SplatMesh } from '@sparkjsdev/spark';
import type {
  BuiltinSceneStyle,
  CameraConfig,
  ProjectedHotspot,
  ShopHotspot,
} from '@/types/cafe';
import { buildBuiltinCafeScene, disposeObject3D } from '@/utils/cafeSceneBuilder';
import { fetchSplatWithCache } from '@/utils/splatCache';

export interface CafeViewerCallbacks {
  onProjectHotspots?: (projected: ProjectedHotspot[]) => void;
  onLoadProgress?: (percent: number, label: string) => void;
  onModeChange?: (mode: 'builtin' | 'splat', label: string) => void;
  onLoaded?: (info: { mode: 'builtin' | 'splat'; fromCache: boolean; elapsedMs: number; sizeKb: number }) => void;
  onError?: (message: string) => void;
  onTargetMove?: (target: [number, number, number], camPos: [number, number, number]) => void;
}

export interface CafeViewerController {
  flyTo: (pos: [number, number, number], target: [number, number, number], durationMs?: number) => void;
  setHotspots: (hotspots: ShopHotspot[]) => void;
  loadSplatUrl: (url: string) => Promise<void>;
  loadLocalSplatFile: (file: File) => Promise<void>;
  switchToBuiltinScene: (style: BuiltinSceneStyle) => void;
  toggleFlipY: () => boolean;
  recenterSplat: () => void;
  walkMove: (forwardMeters: number, rightMeters: number) => void;
  setBackgroundColor: (hex: number) => void;
  getAnchorSnapshot: () => { target: [number, number, number]; camPos: [number, number, number] };
  setEditorMode: (enabled: boolean) => void;
  requestRender: () => void;
  dispose: () => void;
}

export interface CreateCafeViewerOptions {
  container: HTMLElement;
  bounds: CameraConfig;
  hotspots: ShopHotspot[];
  initialStyle: BuiltinSceneStyle;
  splatUrl?: string;
  editorMode?: boolean;
  callbacks?: CafeViewerCallbacks;
}

/**
 * 咖星图核心 3D 渲染器（严格遵循架构文档第 5 章）：
 * - Three.js (r180+) + @sparkjsdev/spark
 * - 按需渲染调度（onDirty / OrbitControls change / 相机过渡动画结束后自动停止 GPU 渲染）
 * - 像素比强制 <= 1.5，防止移动高刷屏过热
 * - 相机边界围栏 + 俯仰角限制，防止穿墙穿帮
 * - 双模式：默认内置可交互 3D 咖啡馆预览场景 + 随时加载远端/本地 .sog/.spz/.ply 真实 3DGS
 * - 编辑模式：controls.target 焦点发光辅助球（1 分钟 3D 打点后台）
 */
export function createCafeViewer(options: CreateCafeViewerOptions): CafeViewerController {
  const { container, bounds, callbacks = {} } = options;
  let currentHotspots: ShopHotspot[] = [...options.hotspots];
  let disposed = false;

  const scene = new THREE.Scene();
  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);

  const calcResponsiveFov = (w: number, h: number) => {
    const aspect = w / Math.max(h, 1);
    // 手机竖屏下若沿用 58° 垂直 FOV，水平视角会被裁成 29° 长焦特写；适配 iPhone 竖屏广角体验
    return aspect < 1 ? 78 : 58;
  };

  const camera = new THREE.PerspectiveCamera(calcResponsiveFov(width, height), width / height, 0.05, 500);
  camera.position.set(...bounds.initialPos);

  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: 'high-performance',
    alpha: false,
  });
  // 限制像素比上限 <= 1.5，降低移动 GPU 填充率与发烫
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...bounds.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.68;
  controls.zoomSpeed = 0.85;
  controls.panSpeed = 0.65;
  controls.enablePan = Boolean(options.editorMode);
  controls.minDistance = bounds.minDistance ?? 1.25;
  controls.maxDistance = bounds.maxDistance ?? 8.5;
  controls.minPolarAngle = bounds.minPolarAngle ?? Math.PI * 0.16;
  controls.maxPolarAngle = bounds.maxPolarAngle ?? Math.PI * 0.49;

  let activeMode: 'builtin' | 'splat' = 'builtin';
  let activeFileName = '';
  let splatFlippedY = false;

  const applyModeControlConstraints = (mode: 'builtin' | 'splat') => {
    activeMode = mode;
    if (mode === 'splat') {
      // 真实 3DGS 实拍空间：放宽相机移动与俯仰角，允许自由双指平移/缩放环视房间全貌
      controls.enablePan = true;
      controls.minDistance = 0.15;
      controls.maxDistance = 35;
      controls.minPolarAngle = 0.05;
      controls.maxPolarAngle = Math.PI - 0.05;
    } else {
      controls.enablePan = Boolean(options.editorMode);
      controls.minDistance = bounds.minDistance ?? 1.25;
      controls.maxDistance = bounds.maxDistance ?? 8.5;
      controls.minPolarAngle = bounds.minPolarAngle ?? Math.PI * 0.16;
      controls.maxPolarAngle = bounds.maxPolarAngle ?? Math.PI * 0.49;
    }
  };

  // 相机边界围栏：仅在内置标准咖啡馆场景下限制 target 在合法室内空间内，避免穿墙
  const clampBounds = () => {
    if (activeMode === 'splat') return;
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, -3.0, 3.0);
    controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.35, 2.35);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, -2.6, 2.6);
  };

  // --- 按需渲染调度器 ---
  let rafId = 0;
  let dirty = false;
  let dampingFrames = 0;

  interface FlyAnimation {
    startTime: number;
    durationMs: number;
    fromPos: THREE.Vector3;
    toPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
  }
  let activeFly: FlyAnimation | null = null;

  // --- 编辑模式焦点辅助球（挂在 controls.target 处）---
  const helperGroup = new THREE.Group();
  const helperCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 20, 20),
    new THREE.MeshBasicMaterial({
      color: 0xf4d48e,
      transparent: true,
      opacity: 0.72,
      depthTest: false,
    })
  );
  const helperHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.14, 0.185, 32),
    new THREE.MeshBasicMaterial({
      color: 0xd6b26e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthTest: false,
    })
  );
  helperGroup.add(helperCore, helperHalo);
  helperGroup.visible = Boolean(options.editorMode);
  helperGroup.renderOrder = 999;
  scene.add(helperGroup);

  // --- SparkRenderer 延迟按需动态导入（仅加载真实 .sog/.spz/.ply 时才拉取 Spark WASM，首屏零开销）---
  let sparkRenderer: SparkRenderer | null = null;
  let activeSplatMesh: SplatMesh | null = null;
  let builtinRoot: THREE.Group | null = null;
  let sparkModulePromise: Promise<typeof import('@sparkjsdev/spark')> | null = null;

  const loadSparkModule = () => {
    if (!sparkModulePromise) {
      sparkModulePromise = import('@sparkjsdev/spark');
    }
    return sparkModulePromise;
  };

  const ensureSparkRenderer = async (): Promise<typeof import('@sparkjsdev/spark')> => {
    const sparkMod = await loadSparkModule();
    if (!sparkRenderer) {
      sparkRenderer = new sparkMod.SparkRenderer({
        renderer,
        onDirty: () => scheduleRender(4),
      });
      scene.add(sparkRenderer);
    }
    return sparkMod;
  };

  const removeActiveSplat = () => {
    if (activeSplatMesh) {
      scene.remove(activeSplatMesh);
      const disposable = activeSplatMesh as unknown as { dispose?: () => void };
      disposable.dispose?.();
      activeSplatMesh = null;
    }
  };

  const removeBuiltinScene = () => {
    if (builtinRoot) {
      scene.remove(builtinRoot);
      disposeObject3D(builtinRoot);
      builtinRoot = null;
    }
  };

  const tmpVec = new THREE.Vector3();

  const projectHotspots = () => {
    if (!callbacks.onProjectHotspots) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    const list: ProjectedHotspot[] = currentHotspots.map((hotspot) => {
      tmpVec.set(hotspot.pos_x, hotspot.pos_y, hotspot.pos_z);
      tmpVec.project(camera);
      const inFront = tmpVec.z >= -1 && tmpVec.z <= 1;
      const x = (tmpVec.x * 0.5 + 0.5) * w;
      const y = (-tmpVec.y * 0.5 + 0.5) * h;
      const withinViewport = x >= -40 && x <= w + 40 && y >= -40 && y <= h + 40;
      return {
        hotspot,
        x,
        y,
        visible: inFront && withinViewport,
        depth: tmpVec.z,
      };
    });
    callbacks.onProjectHotspots(list);
  };

  const renderFrame = (now: number) => {
    rafId = 0;
    dirty = false;
    if (disposed) return;

    let needsMoreFrames = false;

    if (activeFly) {
      const elapsed = now - activeFly.startTime;
      const rawT = Math.min(1, elapsed / activeFly.durationMs);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - rawT, 3);
      camera.position.lerpVectors(activeFly.fromPos, activeFly.toPos, eased);
      controls.target.lerpVectors(activeFly.fromTarget, activeFly.toTarget, eased);
      if (rawT < 1) {
        needsMoreFrames = true;
      } else {
        activeFly = null;
      }
    }

    controls.update();
    clampBounds();

    if (helperGroup.visible) {
      helperGroup.position.copy(controls.target);
      helperHalo.lookAt(camera.position);
      callbacks.onTargetMove?.(
        [controls.target.x, controls.target.y, controls.target.z],
        [camera.position.x, camera.position.y, camera.position.z]
      );
    }

    renderer.render(scene, camera);
    projectHotspots();

    if (dampingFrames > 0) {
      dampingFrames -= 1;
      needsMoreFrames = true;
    }

    if (needsMoreFrames) {
      scheduleRender(0);
    }
  };

  const scheduleRender = (extraDampingFrames = 0) => {
    if (disposed) return;
    if (extraDampingFrames > dampingFrames) {
      dampingFrames = extraDampingFrames;
    }
    if (!dirty && rafId === 0) {
      dirty = true;
      rafId = window.requestAnimationFrame(renderFrame);
    }
  };

  const onControlsChange = () => {
    scheduleRender(16);
  };
  const onControlsStart = () => {
    activeFly = null;
    scheduleRender(20);
  };
  controls.addEventListener('change', onControlsChange);
  controls.addEventListener('start', onControlsStart);

  const handleResize = () => {
    if (disposed) return;
    const nextW = Math.max(container.clientWidth, 1);
    const nextH = Math.max(container.clientHeight, 1);
    camera.fov = calcResponsiveFov(nextW, nextH);
    camera.aspect = nextW / nextH;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(nextW, nextH);
    scheduleRender(2);
  };

  const resizeObserver = new ResizeObserver(handleResize);
  resizeObserver.observe(container);

  const switchToBuiltinScene = (style: BuiltinSceneStyle) => {
    const start = performance.now();
    removeActiveSplat();
    removeBuiltinScene();
    applyModeControlConstraints('builtin');
    const built = buildBuiltinCafeScene(style);
    builtinRoot = built.root;
    scene.background = built.background;
    scene.fog = built.fog;
    scene.add(builtinRoot);

    callbacks.onLoadProgress?.(100, '内置实景预览已就绪');
    callbacks.onModeChange?.('builtin', '内置 3D 咖啡馆实景');
    callbacks.onLoaded?.({
      mode: 'builtin',
      fromCache: true,
      elapsedMs: Math.round(performance.now() - start),
      sizeKb: 0,
    });
    scheduleRender(12);
  };

  const frameActiveSplat = () => {
    if (!activeSplatMesh) return;
    const isSpz = activeFileName.toLowerCase().endsWith('.spz');
    try {
      activeSplatMesh.updateMatrixWorld(true);
      const total = activeSplatMesh.splats?.getNumSplats?.() ?? 0;
      const xs: number[] = [];
      const ys: number[] = [];
      const zs: number[] = [];
      let frontCount = 0;
      let backCount = 0;
      const stride = Math.max(1, Math.floor(total / 3000));
      const worldPt = new THREE.Vector3();

      if (total > 0 && typeof activeSplatMesh.forEachSplat === 'function') {
        activeSplatMesh.forEachSplat((idx, pt) => {
          if (idx % stride !== 0) return;
          if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y) || !Number.isFinite(pt.z)) return;
          worldPt.copy(pt).applyMatrix4(activeSplatMesh!.matrixWorld);
          if (Math.abs(worldPt.x) > 15 || Math.abs(worldPt.y) > 15 || Math.abs(worldPt.z) > 15) return;
          xs.push(worldPt.x);
          ys.push(worldPt.y);
          zs.push(worldPt.z);
          if (worldPt.z < 0) frontCount += 1;
          else backCount += 1;
        });
      }

      // Scaniverse / Niantic .spz 标准坐标系：拍摄起点在 (0, 0, 0)，自动判断客厅纵深在 -Z 还是 +Z，
      // 将相机直接放在室内起点望向房间纵深，绝不卡在背墙杂点里
      if (isSpz && !splatFlippedY && xs.length >= 16) {
        const towardPosZ = backCount > frontCount;
        const dirZ = towardPosZ ? 1 : -1;
        // 计算前方 0.5m ~ 4.5m 内核心点云的横向/纵向中位数，对准客厅视觉中心
        const lookXs: number[] = [];
        const lookYs: number[] = [];
        for (let k = 0; k < xs.length; k++) {
          const depth = zs[k] * dirZ;
          if (depth > 0.5 && depth < 4.5) {
            lookXs.push(xs[k]);
            lookYs.push(ys[k]);
          }
        }
        lookXs.sort((a, b) => a - b);
        lookYs.sort((a, b) => a - b);
        const aimX = lookXs.length > 8 ? lookXs[Math.floor(lookXs.length * 0.5)] * 0.55 : 0;
        const aimY = lookYs.length > 8 ? THREE.MathUtils.clamp(lookYs[Math.floor(lookYs.length * 0.5)], -0.35, 0.35) : -0.05;
        camera.position.set(aimX * 0.25, Math.max(-0.15, aimY + 0.08), dirZ * 0.22);
        controls.target.set(aimX, aimY, dirZ * 1.95);
        controls.update();
        scheduleRender(48);
        return;
      }

      if (xs.length >= 16) {
        xs.sort((a, b) => a - b);
        ys.sort((a, b) => a - b);
        zs.sort((a, b) => a - b);
        const q50 = Math.floor(xs.length * 0.5);
        const center = new THREE.Vector3(xs[q50], ys[q50], zs[q50]);
        const q25 = Math.floor(xs.length * 0.25);
        const q75 = Math.floor(xs.length * 0.75);
        const spread = Math.hypot(
          xs[q75] - xs[q25],
          ys[q75] - ys[q25],
          zs[q75] - zs[q25]
        );
        const radius = THREE.MathUtils.clamp(spread * 0.35, 0.65, 1.8);
        controls.target.copy(center);
        camera.position.set(center.x, center.y + radius * 0.1, center.z + radius);
        controls.update();
        scheduleRender(40);
        return;
      }
    } catch {
      // 回退默认室内机位
    }
    camera.position.set(0, 0, 0.05);
    controls.target.set(0, 0, -1.6);
    controls.update();
    scheduleRender(40);
  };

  const mountSplatBytes = async (
    buffer: ArrayBuffer,
    fileName: string,
    fromCache: boolean,
    elapsedMs: number
  ) => {
    const sparkMod = await ensureSparkRenderer();
    removeActiveSplat();
    removeBuiltinScene();
    activeFileName = fileName;
    applyModeControlConstraints('splat');
    scene.background = new THREE.Color(0x14110f);
    scene.fog = null;

    const bytes = new Uint8Array(buffer);
    const splat = new sparkMod.SplatMesh({
      fileBytes: bytes,
      fileName,
      onLoad: () => {
        frameActiveSplat();
        scheduleRender(48);
      },
    });

    // 多数手机扫描 App (Scaniverse/Polycam/KIRI/Luma) 导出的 .ply/.splat 为 OpenCV 坐标系(Y轴向下)，自动翻转校正；用户也可随时一键切换
    const lower = fileName.toLowerCase();
    splatFlippedY = lower.endsWith('.ply') || lower.endsWith('.splat') || lower.endsWith('.ksplat');
    splat.rotation.set(splatFlippedY ? Math.PI : 0, 0, 0);
    splat.position.set(0, 0, 0);
    activeSplatMesh = splat;
    scene.add(splat);

    await splat.initialized;
    frameActiveSplat();
    // 主动驱动一次 Spark 排序与首帧上传，避免静止画面等待交互才出图
    if (sparkRenderer) {
      await sparkRenderer.update({ scene, camera });
    }
    const splatCount = splat.splats?.getNumSplats?.() ?? 0;
    const countLabel = splatCount > 0 ? ` · ${Math.round(splatCount / 1000)}K 点` : '';
    callbacks.onModeChange?.('splat', `3DGS 实拍 · ${fileName}${countLabel}`);
    callbacks.onLoaded?.({
      mode: 'splat',
      fromCache,
      elapsedMs,
      sizeKb: Math.round(buffer.byteLength / 1024),
    });
    scheduleRender(60);
  };

  const loadSplatUrl = async (url: string) => {
    if (!url || url.startsWith('builtin://')) {
      const style = (url?.replace('builtin://', '') || options.initialStyle) as BuiltinSceneStyle;
      switchToBuiltinScene(style);
      return;
    }

    try {
      callbacks.onLoadProgress?.(8, '正在连接 3D 资产缓存...');
      const cached = await fetchSplatWithCache(url, (pct) => {
        callbacks.onLoadProgress?.(
          pct,
          pct < 100 ? `正在加载 3D 实景 (${pct}%)` : '正在解码高斯点云...'
        );
      });
      const fileName = url.split('?')[0].split('/').pop() || 'cafe.sog';
      await mountSplatBytes(cached.buffer, fileName, cached.fromCache, cached.elapsedMs);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '3DGS 文件加载失败，已自动回退到内置实景';
      callbacks.onError?.(msg);
      switchToBuiltinScene(options.initialStyle);
    }
  };

  const loadLocalSplatFile = async (file: File) => {
    const start = performance.now();
    try {
      callbacks.onLoadProgress?.(25, `正在读取 ${file.name}...`);
      const buffer = await file.arrayBuffer();
      callbacks.onLoadProgress?.(75, 'Spark 正在解析高斯点云...');
      await mountSplatBytes(buffer, file.name, true, Math.round(performance.now() - start));
      callbacks.onLoadProgress?.(100, '实拍 3D 空间加载完成');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '本地 3DGS 文件解析失败，请确认格式为 .sog/.spz/.ply/.splat';
      callbacks.onError?.(msg);
      callbacks.onLoadProgress?.(100, '');
    }
  };

  // 默认先加载内置 3D 咖啡馆实景（或指定的有效 URL），保证 0 黑屏秒开体验
  if (options.splatUrl && !options.splatUrl.startsWith('builtin://')) {
    void loadSplatUrl(options.splatUrl);
  } else {
    switchToBuiltinScene(options.initialStyle);
  }

  return {
    flyTo(pos, target, durationMs = 680) {
      activeFly = {
        startTime: performance.now(),
        durationMs,
        fromPos: camera.position.clone(),
        toPos: new THREE.Vector3(...pos),
        fromTarget: controls.target.clone(),
        toTarget: new THREE.Vector3(...target),
      };
      scheduleRender(12);
    },
    setHotspots(hotspots) {
      currentHotspots = [...hotspots];
      scheduleRender(2);
    },
    loadSplatUrl,
    loadLocalSplatFile,
    switchToBuiltinScene,
    toggleFlipY() {
      if (!activeSplatMesh) return splatFlippedY;
      splatFlippedY = !splatFlippedY;
      activeSplatMesh.rotation.set(splatFlippedY ? Math.PI : 0, 0, 0);
      frameActiveSplat();
      scheduleRender(16);
      return splatFlippedY;
    },
    recenterSplat() {
      frameActiveSplat();
    },
    walkMove(forwardMeters: number, rightMeters: number) {
      activeFly = null;
      const forward = new THREE.Vector3();
      camera.getWorldDirection(forward);
      forward.y = 0;
      if (forward.lengthSq() < 1e-6) {
        forward.set(0, 0, -1);
      } else {
        forward.normalize();
      }
      const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
      const delta = new THREE.Vector3()
        .addScaledVector(forward, forwardMeters)
        .addScaledVector(right, rightMeters);
      camera.position.add(delta);
      controls.target.add(delta);
      controls.update();
      scheduleRender(12);
    },
    setBackgroundColor(hex: number) {
      scene.background = new THREE.Color(hex);
      scheduleRender(4);
    },
    getAnchorSnapshot() {
      return {
        target: [
          Number(controls.target.x.toFixed(3)),
          Number(controls.target.y.toFixed(3)),
          Number(controls.target.z.toFixed(3)),
        ],
        camPos: [
          Number(camera.position.x.toFixed(3)),
          Number(camera.position.y.toFixed(3)),
          Number(camera.position.z.toFixed(3)),
        ],
      };
    },
    setEditorMode(enabled) {
      controls.enablePan = activeMode === 'splat' ? true : enabled;
      helperGroup.visible = enabled;
      scheduleRender(4);
    },
    requestRender() {
      scheduleRender(4);
    },
    dispose() {
      disposed = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      resizeObserver.disconnect();
      controls.removeEventListener('change', onControlsChange);
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      removeActiveSplat();
      removeBuiltinScene();
      if (sparkRenderer) {
        scene.remove(sparkRenderer);
        const disposableSpark = sparkRenderer as unknown as { dispose?: () => void };
        disposableSpark.dispose?.();
        sparkRenderer = null;
      }
      disposeObject3D(helperGroup);
      scene.remove(helperGroup);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
