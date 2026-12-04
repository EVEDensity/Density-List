import { publicUrl } from '../publicUrl.js';

/**
 * 换模型只改这个文件。
 *
 * useGLB 默认 false：程序化 PVM 和 Betacam 开箱即用。
 * 放入 public/models/pvm_monitor.glb 与 public/models/betacam.glb 后，把 useGLB 改为 true。
 * normalizeModel() 会按包围盒居中并缩放到 targetSize（最大边，世界单位）。
 *
 * 屏幕不读取模型子网格。ScreenOverlay 永远用 screen 的位置 / 尺寸 / 曲率贴到监视器组上。
 * 磁带飞入点用 slot。换 Hi3D 网格后如果贴合不准，只改这两组数字。
 * guides 为 true 时画出屏幕与插槽线框，对准后关掉。
 *
 * 磁带材质不要开 transmission。队列用 opacity + clearcoat，靠棚拍条形光出亚克力边。
 */
export const modelConfig = {
  useGLB: true,
  guides: false,
  monitor: {
    path: publicUrl('/models/pvm_monitor.glb?v=3'),
    targetSize: 1.78,
    position: [-1.22, -0.06, 0.12],
    rotation: [0, 0.24, 0],
    // Spins only the loaded mesh, so the screen overlay can stay put.
    modelRotation: [0, 0, 0],
    chassis: {
      width: 1.72,
      height: 1.46,
      depth: 1.16,
    },
  },
  tape: {
    path: publicUrl('/models/betacam.glb?v=3'),
    targetSize: 0.9,
    forceSmoke: false,
    modelRotation: [0, 0, 0],
    // Relative to the normalized cassette's width and height.
    label: { widthRatio: 0.895, centerXRatio: 0.012, centerYRatio: 0.256 },
  },
  screen: {
    position: [0, 0.16, 0.91],
    rotation: [0, 0, 0],
    width: 1.18,
    height: 0.86,
    curvature: 0.016,
  },
  slot: {
    position: [0.92, -0.16, 0.02],
    rotation: [0, Math.PI / 2, 0],
  },
};
