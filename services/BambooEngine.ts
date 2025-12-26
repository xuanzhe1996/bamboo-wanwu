
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { 竹编参数, 篾组参数, 交汇点, 部件定义, 部件实例 } from '../types';

export class BambooEngine {
  private 场景: THREE.Scene;
  private 相机: THREE.PerspectiveCamera;
  private 渲染器: THREE.WebGLRenderer;
  private 控制器: OrbitControls;
  private 容器: HTMLDivElement;
  
  private 模板库: Map<string, 部件定义> = new Map();
  private 实例列表: Map<string, { 数据: 部件实例, 对象: THREE.Group }> = new Map();
  private 节点映射: Map<string, Map<string, 交汇点>> = new Map(); 
  
  private 缓存参数: 竹编参数 = { 柔韧度: 0.45, 光泽度: 0.9, 纹理密度: 4.2 };
  private 竹皮纹理: THREE.CanvasTexture;
  private 模式: '塑形' | '组装' | '视角' | '待选镜像' = '塑形';
  private 选中实例ID: string | null = null;
  private 选中篾条ID: string | null = null;
  private 选中节点ID: string | null = null;
  
  private 镜像开启: boolean = false;
  private 正在内部更新: boolean = false;
  private 状态更新监听器: () => void;

  constructor(容器: HTMLDivElement, 状态更新回调: () => void) {
    this.容器 = 容器;
    this.状态更新监听器 = 状态更新回调;
    this.场景 = new THREE.Scene();
    this.场景.background = new THREE.Color(0xf6f2e9);

    this.相机 = new THREE.PerspectiveCamera(22, 容器.clientWidth / 容器.clientHeight, 1, 10000);
    this.相机.position.set(700, 500, 700);

    this.渲染器 = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.渲染器.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.渲染器.setSize(容器.clientWidth, 容器.clientHeight);
    this.渲染器.shadowMap.enabled = true;
    this.渲染器.shadowMap.type = THREE.VSMShadowMap;
    this.渲染器.toneMapping = THREE.ACESFilmicToneMapping;
    this.渲染器.toneMappingExposure = 1.1;
    容器.appendChild(this.渲染器.domElement);

    const 环境光 = new THREE.AmbientLight(0xfffef5, 0.6);
    this.场景.add(环境光);
    
    const 烛火 = new THREE.PointLight(0xffaa55, 2.2, 1500);
    烛火.position.set(-200, 300, -100);
    烛火.castShadow = true;
    烛火.shadow.bias = -0.001;
    this.场景.add(烛火);

    const 窗影 = new THREE.DirectionalLight(0xffffff, 0.8);
    窗影.position.set(400, 800, 200);
    窗影.castShadow = true;
    this.场景.add(窗影);

    this.控制器 = new OrbitControls(this.相机, this.渲染器.domElement);
    this.控制器.enableDamping = true;
    this.控制器.dampingFactor = 0.04;

    this.竹皮纹理 = this.生成竹质纹理();
    this.循环渲染();
  }

  private 循环渲染() {
    requestAnimationFrame(() => this.循环渲染());
    this.控制器.update();
    this.渲染器.render(this.场景, this.相机);
  }

  private 生成竹质纹理() {
    const size = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    
    ctx.fillStyle = '#e5d1a2'; 
    ctx.fillRect(0, 0, size, size);
    
    for(let i=0; i<6000; i++) {
      ctx.strokeStyle = `rgba(60, 40, 10, ${0.03 + Math.random() * 0.12})`;
      ctx.lineWidth = 0.2 + Math.random() * 0.6;
      const x = Math.random() * size;
      ctx.beginPath();
      ctx.moveTo(x, 0); 
      ctx.lineTo(x + (Math.random()-0.5)*10, size);
      ctx.stroke();
    }

    for(let i=0; i<200; i++){
        ctx.fillStyle = `rgba(100, 70, 30, ${Math.random() * 0.05})`;
        ctx.beginPath();
        ctx.ellipse(Math.random()*size, Math.random()*size, 1+Math.random()*5, 0.5+Math.random()*2, Math.random()*Math.PI, 0, Math.PI*2);
        ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 16;
    return tex;
  }

  public 重绘实例(id: string) {
    this.正在内部更新 = true;
    try {
      const inst = this.实例列表.get(id);
      if (!inst) return;
      const tpl = this.模板库.get(inst.数据.templateId);
      if (!tpl) return;

      [...inst.对象.children].forEach(c => {
        if (!c.userData.isNode) {
          if ((c as THREE.Mesh).geometry) (c as THREE.Mesh).geometry.dispose();
          inst.对象.remove(c);
        }
      });

      let nodeMap = this.节点映射.get(id) || new Map();
      nodeMap.clear();
      this.节点映射.set(id, nodeMap);
      
      tpl.篾组列表.forEach((gA, i) => {
        tpl.篾组列表.slice(i + 1).forEach(gB => {
          for (let m = 0; m < gA.数量; m++) {
            for (let n = 0; n < gB.数量; n++) {
              const nid = `${gA.id}_${m}-${gB.id}_${n}`;
              const base = this.求直线交点(gA, m, gB, n);
              if (base) {
                const off = tpl.骨架偏移数据[nid] || {x:0,y:0,z:0};
                const inter = tpl.压挑覆盖数据[nid] || ((m+n)%2===0?1:-1);
                nodeMap.set(nid, { id: nid, 位置: base.clone().add(new THREE.Vector3(off.x, off.y, off.z)), 压挑状态: inter });
              }
            }
          }
        });
      });

      tpl.篾组列表.forEach(组 => {
        for (let i = 0; i < 组.数量; i++) {
          const sid = `${组.id}_${i}`;
          const r = (组.旋角 * Math.PI) / 180;
          const dir = new THREE.Vector3(Math.cos(r), 0, Math.sin(r)).normalize();
          const 额外长度 = tpl.篾条长度数据?.[sid] ?? 0;
          const len = 100 * (组.长度 + 额外长度);
          ['头', '尾'].forEach(type => {
            const nid = `${sid}-${type}`;
            const off = tpl.骨架偏移数据[nid] || {x:0,y:0,z:0};
            const basePos = dir.clone().multiplyScalar(type === '头' ? -len/2 : len/2);
            nodeMap.set(nid, { id: nid, 位置: basePos.clone().add(new THREE.Vector3(off.x, off.y, off.z)), 压挑状态: 0 });
          });
        }
      });

      tpl.篾组列表.forEach(组 => {
        for (let i = 0; i < 组.数量; i++) {
          const mesh = this.生成仿生篾条(id, 组, i);
          if (mesh) inst.对象.add(mesh);
        }
      });

      this.同步手柄(id);
      inst.对象.position.copy(inst.数据.位置);
      inst.对象.rotation.copy(inst.数据.旋转);
    } finally {
      this.正在内部更新 = false;
    }
  }

  private 生成仿生篾条(instId: string, 组: 篾组参数, idx: number): THREE.Mesh | null {
    const nodeMap = this.节点映射.get(instId)!;
    const sid = `${组.id}_${idx}`;
    const sortedNodes = Array.from(nodeMap.values())
      .filter(p => p.id.includes(sid))
      .sort((a, b) => {
        const r = (组.旋角 * Math.PI) / 180;
        const dir = new THREE.Vector3(Math.cos(r), 0, Math.sin(r));
        return a.位置.dot(dir) - b.位置.dot(dir);
      });
    if (sortedNodes.length < 2) return null;

    const curvePoints = sortedNodes.map(p => {
      const pos = p.位置.clone();
      if (!p.id.includes('头') && !p.id.includes('尾')) {
        const order = p.id.startsWith(组.id) ? p.压挑状态 : -p.压挑状态;
        pos.y += order * (组.篾厚 * 1.6);
      }
      return pos;
    });

    const curve = new THREE.CatmullRomCurve3(curvePoints, false, 'centripetal', this.缓存参数.柔韧度);
    const geometry = new THREE.TubeGeometry(curve, 100, 组.篾宽 / 2, 8, false);
    geometry.scale(1, 组.篾厚 / 组.篾宽, 1);
    
    const material = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(组.色泽),
      map: this.竹皮纹理,
      roughness: 0.25, 
      metalness: 0.05,
      clearcoat: 0.5,
      clearcoatRoughness: 0.1,
      side: THREE.DoubleSide,
      flatShading: false
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData = { instanceId: instId, stripId: sid };
    return mesh;
  }

  private 求直线交点(gA: 篾组参数, m: number, gB: 篾组参数, n: number): THREE.Vector3 | null {
    if (!gA || !gB) return null;
    const rA = (gA.旋角 * Math.PI) / 180, rB = (gB.旋角 * Math.PI) / 180;
    const sinDiff = Math.sin(rA - rB);
    if (Math.abs(sinDiff) < 0.001) return null;
    const d1 = (m - (gA.数量 - 1) / 2) * gA.间距 + gA.偏移;
    const d2 = (n - (gB.数量 - 1) / 2) * gB.间距 + gB.偏移;
    const x = (d1 * Math.cos(rB) - d2 * Math.cos(rA)) / sinDiff;
    const z = (d1 * Math.sin(rB) - d2 * Math.sin(rA)) / sinDiff;
    return new THREE.Vector3(x, 0, z);
  }

  private 同步手柄(instId: string) {
    const inst = this.实例列表.get(instId);
    if (!inst) return;
    const nodeMap = this.节点映射.get(instId);
    if (!nodeMap || (this.模式 !== '塑形' && this.模式 !== '组装')) {
      inst.对象.children.filter(c => c.userData.isNode).forEach(h => h.visible = false);
      return;
    }
    nodeMap.forEach(node => {
      const isRelatedToStrip = this.选中篾条ID ? node.id.includes(this.选中篾条ID) : false;
      let mesh = inst.对象.children.find(c => c.userData.isNode && c.userData.nodeId === node.id) as THREE.Mesh;
      if (!mesh) {
        const isEnd = node.id.includes('头') || node.id.includes('尾');
        const geo = new THREE.SphereGeometry(2.5, 12, 12);
        const mat = new THREE.MeshBasicMaterial({ 
          color: isEnd ? 0xa62c2b : 0xc6a052, 
          transparent: true, 
          opacity: 0.8, 
          depthTest: false 
        });
        mesh = new THREE.Mesh(geo, mat);
        mesh.renderOrder = 999;
        mesh.userData = { isNode: true, instanceId: instId, nodeId: node.id };
        inst.对象.add(mesh);
      }
      mesh.position.copy(node.位置);
      mesh.visible = this.模式 === '塑形' && (isRelatedToStrip || this.选中节点ID === node.id);
      if (this.选中节点ID === node.id) {
        (mesh.material as THREE.MeshBasicMaterial).opacity = 1.0;
        mesh.scale.set(1.5, 1.5, 1.5);
      } else {
        (mesh.material as THREE.MeshBasicMaterial).opacity = 0.8;
        mesh.scale.set(1, 1, 1);
      }
    });
  }

  public 执行节点位移(instId: string, nodeId: string, pos: THREE.Vector3) {
    const inst = this.实例列表.get(instId);
    if (!inst) return;
    const tpl = this.模板库.get(inst.数据.templateId);
    if (!tpl) return;
    let basePos = new THREE.Vector3();
    
    if (nodeId.includes('头') || nodeId.includes('尾')) {
      const parts = nodeId.split('-');
      if (parts.length < 2) return;
      const sid = parts[0], gid = sid.split('_')[0];
      const 组 = tpl.篾组列表.find(g => g.id === gid);
      if (!组) return;
      const r = (组.旋角 * Math.PI) / 180, dir = new THREE.Vector3(Math.cos(r), 0, Math.sin(r)).normalize();
      const 额外长度 = tpl.篾条长度数据?.[sid] ?? 0;
      const len = 100 * (组.长度 + 额外长度);
      basePos.addScaledVector(dir, nodeId.includes('头') ? -len/2 : len/2);
    } else {
      const parts = nodeId.split('-');
      if (parts.length < 2) return;
      const [pA, pB] = parts;
      const [idA, idxA] = pA.split('_'), [idB, idxB] = pB.split('_');
      const 组A = tpl.篾组列表.find(g => g.id === idA);
      const 组B = tpl.篾组列表.find(g => g.id === idB);
      if (!组A || !组B) return;
      const intersection = this.求直线交点(组A, parseInt(idxA), 组B, parseInt(idxB));
      if (!intersection) return;
      basePos.copy(intersection);
    }
    
    const offset = { x: pos.x - basePos.x, y: pos.y - basePos.y, z: pos.z - basePos.z };
    tpl.骨架偏移数据[nodeId] = offset;
    if (this.镜像开启) this.执行镜像同步(tpl, nodeId, offset);
    this.重绘实例(instId);
  }

  private 执行镜像同步(tpl: 部件定义, nodeId: string, offset: {x:number, y:number, z:number}) {
    const parts = nodeId.split('-');
    if (parts.length === 2 && !nodeId.includes('头') && !nodeId.includes('尾')) {
      const [pA, pB] = parts;
      const [gA, iA] = pA.split('_'), [gB, iB] = pB.split('_');
      const grpA = tpl.篾组列表.find(g => g.id === gA);
      const grpB = tpl.篾组列表.find(g => g.id === gB);
      if (!grpA || !grpB) return;
      
      const mIdA = `${gA}_${iA}-${gB}_${grpB.数量 - 1 - parseInt(iB)}`;
      if (mIdA !== nodeId) tpl.骨架偏移数据[mIdA] = { x: -offset.x, y: offset.y, z: -offset.z };
      const mIdB = `${gA}_${grpA.数量 - 1 - parseInt(iA)}-${gB}_${iB}`;
      if (mIdB !== nodeId) tpl.骨架偏移数据[mIdB] = { x: -offset.x, y: offset.y, z: -offset.z };
    } else if (parts.length === 2) {
      const [sid, type] = parts;
      const [gid] = sid.split('_');
      const 组 = tpl.篾组列表.find(g => g.id === gid);
      if (!组) return;
      const mId = `${sid}-${type === '头' ? '尾' : '头'}`;
      tpl.骨架偏移数据[mId] = { x: -offset.x, y: offset.y, z: -offset.z };
    }
  }

  public 附着(obj: THREE.Object3D | null) {
    if (obj) {
      if (obj.userData.isNode) {
        this.选中节点ID = obj.userData.nodeId;
        this.选中实例ID = obj.userData.instanceId;
      } else if (obj.userData.stripId) {
        this.选中实例ID = obj.userData.instanceId;
        this.选中篾条ID = obj.userData.stripId;
        this.选中节点ID = null;
      } else if (obj.userData.instanceId) {
        this.选中实例ID = obj.userData.instanceId;
        this.选中篾条ID = null;
        this.选中节点ID = null;
      }
    } else {
      this.选中实例ID = null;
      this.选中篾条ID = null;
      this.选中节点ID = null;
    }
    this.实例列表.forEach((_, id) => this.同步手柄(id));
    this.状态更新监听器();
  }

  public 拾取(x: number, y: number): THREE.Object3D | null {
    const rect = this.容器.getBoundingClientRect();
    const mouse = new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.相机);
    const intersects = raycaster.intersectObjects(this.场景.children, true);
    
    for (const hit of intersects) {
      if (hit.object.userData.isNode && hit.object.visible) return hit.object;
    }
    for (const hit of intersects) {
      if (hit.object.userData.stripId) return hit.object;
    }
    for (const hit of intersects) {
      let curr: any = hit.object;
      while (curr && !curr.userData.instanceId) curr = curr.parent;
      if (curr) return curr;
    }
    return null;
  }

  public 实例化部件(tplId: string): string {
    const tpl = this.模板库.get(tplId);
    if (!tpl) return '';
    const id = `inst_${Math.random().toString(36).substr(2, 9)}`;
    const group = new THREE.Group();
    group.userData = { instanceId: id };
    this.场景.add(group);
    this.实例列表.set(id, { 数据: { instanceId: id, templateId: tplId, 位置: new THREE.Vector3(), 旋转: new THREE.Euler(), 缩放: new THREE.Vector3(1,1,1) }, 对象: group });
    this.重绘实例(id);
    return id;
  }

  public 保存模板(tpl: 部件定义) { 
    this.模板库.set(tpl.id, JSON.parse(JSON.stringify(tpl))); 
  }
  public 适配(w: number, h: number) { this.相机.aspect = w / h; this.相机.updateProjectionMatrix(); this.渲染器.setSize(w, h); }
  public 设置模式(m: '塑形' | '组装' | '视角' | '待选镜像') { 
    if (m === '待选镜像') {
      this.镜像开启 = !this.镜像开启;
      this.状态更新监听器();
      return;
    }
    this.模式 = m; 
    this.选中节点ID = null;
    this.实例列表.forEach((_, id) => this.同步手柄(id)); 
    this.状态更新监听器(); 
  }
  public 切换压挑(instId: string, nodeId: string) {
    const inst = this.实例列表.get(instId);
    if (!inst) return;
    const tpl = this.模板库.get(inst.数据.templateId)!;
    const current = tpl.压挑覆盖数据[nodeId] || (this.节点映射.get(instId)?.get(nodeId)?.压挑状态 || 1);
    tpl.压挑覆盖数据[nodeId] = current * -1;
    this.重绘实例(instId);
  }
  public 获取选中ID() { return this.选中实例ID; }
  public 获取选中篾条() { return this.选中篾条ID; }
  public 获取选中节点() { return this.选中节点ID; }
  public 获取当前模式() { return this.模式; }
  public 获取镜像状态() { return { 开启: this.镜像开启 }; }
  public 获取节点坐标(instId: string, nodeId: string) { return this.节点映射.get(instId)?.get(nodeId)?.位置; }
  public 获取实例数据(id: string) { return this.实例列表.get(id)?.数据; }
  public 更新全局参数(p: 竹编参数) { this.缓存参数 = { ...this.缓存参数, ...p }; this.实例列表.forEach((_, id) => this.重绘实例(id)); }
}
