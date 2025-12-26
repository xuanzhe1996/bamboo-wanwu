
import React, { useEffect, useRef, useState } from 'react';
import { BambooEngine } from './services/BambooEngine';
import { 部件定义, 篾组参数 } from './types';
import * as THREE from 'three';

const 大明赞语 = [
  { 题头: "天工开物", 批注: "凡竹器之用，利用其韧。此造物经纬错落，深得造化精髓，实为大明营造之典范。" },
  { 题头: "格物致知", 批注: "阳明先生云：心外无物。此篾条转折起伏，正如知行合一，丝丝入扣，尽显造物本心。" },
  { 题头: "营造精微", 批注: "计成《园冶》之髓，皆在借景与结构。此构造如窗棂交翠，虽由人作，宛自天开，大明雅士之案头必有之。" }
];

const App: React.FC = () => {
  const 容器 = useRef<HTMLDivElement>(null);
  const 引擎 = useRef<BambooEngine | null>(null);
  const 初始模板 = useRef<string>("");
  
  const [工作区, 设工作区] = useState<'营造' | '藏经阁' | '万象'>('营造');
  const [模式, 设模式] = useState<'塑形' | '组装' | '视角' | '待选镜像'>('塑形');
  const [选中状态, 设选中状态] = useState<{instId: string, stripId?: string, nodeId?: string} | null>(null);
  const [存照, 设存照] = useState<string | null>(null);
  const [镜像开启, 设镜像开启] = useState(false);
  const [强制刷新, 设强制刷新] = useState(0);
  
  const [历史栈, 设历史栈] = useState<部件定义[]>([]);

  const [编辑中模板, 设编辑中模板] = useState<部件定义>({
    id: 'tpl_ming', 名称: '万历缠枝纹',
    篾组列表: [
      { id: '经', 名称: '经篾', 旋角: 0, 间距: 20, 数量: 6, 偏移: 0, 色泽: '#d4a345', 篾宽: 12.0, 篾厚: 1.0, 长度: 1.8 },
      { id: '纬', 名称: '纬篾', 旋角: 90, 间距: 20, 数量: 6, 偏移: 0, 色泽: '#c6a052', 篾宽: 12.0, 篾厚: 1.0, 长度: 1.8 }
    ],
    骨架偏移数据: {}, 压挑覆盖数据: {}, 篾条长度数据: {}
  });

  const 保存历史 = () => {
    设历史栈(prev => [...prev, JSON.parse(JSON.stringify(编辑中模板))].slice(-50));
  };

  const 撤回 = () => {
    if (历史栈.length === 0) return;
    const 上一状态 = 历史栈[历史栈.length - 1];
    设历史栈(prev => prev.slice(0, -1));
    设编辑中模板(上一状态);
  };

  const 添设新篾 = () => {
    保存历史();
    const 新ID = `组_${Math.random().toString(36).substr(2, 4)}`;
    const 新组: 篾组参数 = {
      id: 新ID,
      名称: `斜篾 ${编辑中模板.篾组列表.length + 1}`,
      旋角: 45,
      间距: 20,
      数量: 4,
      偏移: 0,
      色泽: '#3a4a42',
      篾宽: 10,
      篾厚: 0.8,
      长度: 1.5
    };
    设编辑中模板(prev => ({
      ...prev,
      篾组列表: [...prev.篾组列表, 新组]
    }));
  };

  const 删减篾组 = (id: string) => {
    保存历史();
    设编辑中模板(prev => ({
      ...prev,
      篾组列表: prev.篾组列表.filter(g => g.id !== id)
    }));
  };

  useEffect(() => {
    if (容器.current && !引擎.current) {
      初始模板.current = JSON.stringify(编辑中模板);
      引擎.current = new BambooEngine(容器.current, () => {
        if (!引擎.current) return;
        const instId = 引擎.current.获取选中ID();
        const stripId = 引擎.current.获取选中篾条();
        const nodeId = 引擎.current.获取选中节点();
        设模式(引擎.current.获取当前模式());
        设镜像开启(引擎.current.获取镜像状态().开启);
        if (nodeId) 设选中状态({ instId: instId!, nodeId, stripId: stripId || undefined });
        else if (instId) 设选中状态({ instId, stripId: stripId || undefined });
        else 设选中状态(null);
        设强制刷新(v => v + 1);
      });
      引擎.current.保存模板(编辑中模板);
      引擎.current.实例化部件(编辑中模板.id);
      const handleResize = () => 引擎.current?.适配(容器.current!.clientWidth, 容器.current!.clientHeight);
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, []);

  useEffect(() => {
    if (引擎.current) {
      引擎.current.保存模板(编辑中模板);
      if (选中状态?.instId) 引擎.current.重绘实例(选中状态.instId);
    }
  }, [编辑中模板]);

  return (
    <div className="flex h-screen w-full bg-[#f6f2e9] font-serif overflow-hidden relative selection:bg-[#a62c2b] selection:text-white">
      {/* 侧边营造栏 */}
      <aside className="w-96 h-full border-r border-[#1a1a1a]/15 bg-[#f6f2e9] shadow-2xl z-20 flex flex-col 入场动画">
        <header className="p-10 border-b border-[#1a1a1a]/5 text-center relative overflow-hidden">
          <div className="absolute top-4 right-4 朱印 text-xs">大明<br/>营造</div>
          <h1 className="text-3xl font-black tracking-[0.4em] text-[#1a1a1a]">大明篾匠</h1>
          <p className="text-[9px] mt-2 text-[#a62c2b] font-bold tracking-[0.25em] opacity-80">格物 · 灵髓构造系统</p>
        </header>

        <nav className="flex bg-[#1a1a1a]/5">
          {(['营造', '藏经阁', '万象'] as const).map(tab => (
            <button key={tab} onClick={() => 设工作区(tab)} className={`flex-1 py-4 text-[10px] font-bold tracking-widest transition-all ${工作区 === tab ? 'text-[#a62c2b] bg-white/50 border-b-2 border-[#a62c2b]' : 'text-gray-400 hover:text-[#1a1a1a]'}`}>
              {tab}
            </button>
          ))}
        </nav>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
          {工作区 === '营造' && (
            <div className="space-y-6">
              {选中状态?.nodeId ? (
                <section className="p-6 border border-[#a62c2b]/20 bg-white/40 space-y-5 rounded-sm 纸质阴影">
                  <div className="flex justify-between items-center border-b border-[#a62c2b]/10 pb-3">
                    <h3 className="text-xs font-black text-[#a62c2b]">灵髓微调 · {选中状态.nodeId.includes('-') ? '交汇' : '端点'}</h3>
                    <div className="flex gap-2">
                       <button onClick={撤回} disabled={历史栈.length === 0} className={`text-[9px] border border-[#1a1a1a] px-2 py-1 ${历史栈.length === 0 ? 'opacity-20' : 'hover:bg-gray-100'}`}>撤回</button>
                       <button onClick={() => { 保存历史(); 引擎.current?.切换压挑(选中状态.instId, 选中状态.nodeId!); }} className="text-[9px] bg-[#1a1a1a] text-white px-2 py-1 朱印按钮">易位压挑</button>
                    </div>
                  </div>
                  <div className="space-y-5">
                    {[{l:'横 · 纬', k:'x'}, {l:'纵 · 升', k:'y'}, {l:'深 · 经', k:'z'}].map(axis => (
                      <div key={axis.k} className="space-y-2">
                        <div className="flex justify-between text-[9px] font-bold opacity-50">
                          <span>{axis.l}</span>
                          <span className="font-mono">{(编辑中模板.骨架偏移数据[选中状态.nodeId!]?.[axis.k as 'x'|'y'|'z'] ?? 0).toFixed(0)}</span>
                        </div>
                        <input type="range" min="-100" max="100" step="1" onMouseDown={保存历史} value={编辑中模板.骨架偏移数据[选中状态.nodeId!]?.[axis.k as 'x'|'y'|'z'] ?? 0}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            const current = 编辑中模板.骨架偏移数据[选中状态.nodeId!] || {x:0, y:0, z:0};
                            const nodePos = 引擎.current!.获取节点坐标(选中状态.instId, 选中状态.nodeId!);
                            if (nodePos) {
                               const delta = val - current[axis.k as 'x'|'y'|'z'];
                               const newWorldPos = nodePos.clone();
                               newWorldPos[axis.k as 'x'|'y'|'z'] += delta;
                               引擎.current!.执行节点位移(选中状态.instId, 选中状态.nodeId!, newWorldPos);
                               设编辑中模板(prev => ({...prev, 骨架偏移数据: {...prev.骨架偏移数据, [选中状态.nodeId!]: {...current, [axis.k]: val}}}));
                            }
                          }}
                          className="w-full 如意滑杆" />
                      </div>
                    ))}
                  </div>
                </section>
              ) : 选中状态?.stripId ? (
                <section className="p-6 border border-[#c6a052]/30 bg-white/40 space-y-4 rounded-sm">
                  <h3 className="text-xs font-black text-[#c6a052]">篾身延展：{选中状态.stripId}</h3>
                  <div className="space-y-3">
                    <input type="range" min="-1" max="1" step="0.01" onMouseDown={保存历史} value={编辑中模板.篾条长度数据[选中状态.stripId] ?? 0}
                      onChange={(e) => 设编辑中模板(prev => ({...prev, 篾条长度数据: {...prev.篾条长度数据, [选中状态.stripId!]: parseFloat(e.target.value)}}))}
                      className="w-full 如意滑杆" />
                  </div>
                </section>
              ) : (
                <div className="py-8 text-center opacity-20 text-[9px] tracking-widest border border-dashed border-[#1a1a1a]/20">点击画布中节点或篾身开启微调</div>
              )}

              <section className="space-y-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-3 bg-[#a62c2b]"></div>
                    <h3 className="text-xs font-black">营造法式 (篾组列表)</h3>
                  </div>
                  <button onClick={添设新篾} className="text-[10px] 朱印按钮 px-3 py-1 font-bold">+ 添设新篾</button>
                </div>
                
                {编辑中模板.篾组列表.map(组 => (
                  <div key={组.id} className="p-5 border border-[#1a1a1a]/10 bg-white/30 space-y-4 relative group hover:bg-white/50 transition-colors">
                    <div className="flex justify-between items-center text-[10px] font-bold">
                      <input value={组.名称} onChange={e => 设编辑中模板({...编辑中模板, 篾组列表: 编辑中模板.篾组列表.map(g => g.id === 组.id ? {...g, 名称: e.target.value} : g)})} className="bg-transparent border-none outline-none text-[#1a1a1a] w-24" />
                      <div className="flex items-center gap-2">
                        <input type="color" value={组.色泽} onChange={e => 设编辑中模板({...编辑中模板, 篾组列表: 编辑中模板.篾组列表.map(g => g.id === 组.id ? {...g, 色泽: e.target.value} : g)})} className="w-4 h-4 cursor-pointer" />
                        <button onClick={() => 删减篾组(组.id)} className="opacity-0 group-hover:opacity-40 hover:!opacity-100 text-xs text-[#a62c2b]">×</button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                      {[{l:'旋角', k:'旋角', m:0, M:180}, {l:'篾宽', k:'篾宽', m:2, M:30}, {l:'篾厚', k:'篾厚', m:0.1, M:5}, {l:'间距', k:'间距', m:5, M:80}, {l:'数量', k:'数量', m:1, M:20}, {l:'长度', k:'长度', m:0.5, M:5}].map(p => (
                        <div key={p.k} className="space-y-1">
                          <div className="flex justify-between text-[8px] opacity-40 font-bold">
                            <span>{p.l}</span>
                            <span>{(组 as any)[p.k]}</span>
                          </div>
                          <input type="range" min={p.m} max={p.M} step={p.k==='数量'?1:0.1} onMouseDown={保存历史} value={(组 as any)[p.k]} onChange={e => {
                            const v = parseFloat(e.target.value);
                            设编辑中模板({...编辑中模板, 篾组列表: 编辑中模板.篾组列表.map(g => g.id === 组.id ? {...g, [p.k]: v} : g)});
                          }} className="w-full 如意滑杆" />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            </div>
          )}
        </div>

        <footer className="p-8 border-t border-[#1a1a1a]/5 bg-white/20 backdrop-blur-md space-y-4">
          <div className="grid grid-cols-2 gap-3">
             <button onClick={() => 引擎.current?.设置模式('塑形')} className={`py-3 text-[10px] font-black border transition-all ${模式==='塑形'?'bg-[#1a1a1a] text-white shadow-lg':'border-[#1a1a1a] text-[#1a1a1a] hover:bg-[#1a1a1a]/5'}`}>执手塑形</button>
             <button onClick={() => 引擎.current?.设置模式('视角')} className={`py-3 text-[10px] font-black border transition-all ${模式==='视角'?'bg-[#1a1a1a] text-white shadow-lg':'border-[#1a1a1a] text-[#1a1a1a] hover:bg-[#1a1a1a]/5'}`}>静观气韵</button>
          </div>
          <button onClick={() => 引擎.current?.设置模式('待选镜像')} className={`w-full py-3 text-[10px] font-bold border transition-all ${镜像开启 ? 'bg-[#c6a052] text-white border-[#c6a052]' : 'border-[#c6a052] text-[#c6a052] hover:bg-[#c6a052]/10'}`}>
            {镜像开启 ? '镜像已开 · 中线对称' : '镜像未启 · 自由构造'}
          </button>
          <button onClick={() => {
            const canvas = 容器.current?.querySelector('canvas');
            if (canvas) 设存照(canvas.toDataURL('image/png'));
          }} className="w-full py-4 bg-[#a62c2b] text-white text-sm font-black tracking-[0.8em] hover:brightness-110 active:scale-95 transition-all 纸质阴影">
            存照留念
          </button>
        </footer>
      </aside>

      {/* 主画布区域 */}
      <main ref={容器} onPointerDown={(e) => {
        if (!引擎.current || 模式 === '视角') return;
        const hit = 引擎.current.拾取(e.clientX, e.clientY);
        引擎.current.附着(hit);
      }} className="flex-1 relative overflow-hidden">
        <div className="absolute top-10 left-1/2 -translate-x-1/2 px-10 py-3 bg-white/40 border border-[#1a1a1a]/5 text-[10px] tracking-[1em] z-10 shadow-sm backdrop-blur-md">
           {模式 === '塑形' ? '格物 · 提拉灵髓' : 模式 === '视角' ? '静观 · 气韵流转' : '调整 · 万象生成'}
        </div>
        <div className="absolute bottom-10 right-10 竖书 text-[#1a1a1a]/5 text-9xl font-black pointer-events-none select-none">
          大明匠心
        </div>
      </main>

      {存照 && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1a1815]/95 backdrop-blur-2xl p-10 animate-in fade-in duration-700">
           <div className="bg-[#f6f2e9] border border-[#1a1a1a] p-8 flex flex-col lg:flex-row max-w-6xl w-full shadow-[0_0_100px_rgba(0,0,0,0.6)] relative">
              <div className="flex-1 bg-white relative overflow-hidden border border-[#1a1a1a]/5 shadow-inner">
                 <img src={存照} alt="存照" className="w-full h-auto relative z-10 grayscale-[0.05] sepia-[0.1]" />
                 <div className="absolute bottom-8 right-8 w-20 h-20 朱印 flex flex-col items-center justify-center text-lg rotate-[12deg] z-20">大明<br/>篾匠</div>
                 <div className="absolute inset-0 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/paper-fibers.png')] opacity-30"></div>
              </div>
              <div className="w-full lg:w-80 p-10 flex flex-col items-center justify-between text-[#1a1a1a]">
                 <div className="w-px h-16 bg-[#a62c2b]"></div>
                 <div className="flex flex-col items-center">
                    <h2 className="竖书 text-5xl font-black tracking-[0.4em] text-[#a62c2b] mb-8">{大明赞语[0].题头}</h2>
                    <p className="竖书 text-base leading-loose tracking-[0.2em] font-serif h-72 opacity-60 text-justify">{大明赞语[0].批注}</p>
                 </div>
                 <button onClick={() => 设存照(null)} className="w-full py-3 mt-8 bg-[#1a1a1a] text-white font-black text-[10px] tracking-widest hover:bg-[#a62c2b] transition-all">合卷归去</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;
