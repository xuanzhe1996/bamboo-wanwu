
import * as THREE from 'three';

export interface 篾组参数 {
  id: string;
  名称: string;
  旋角: number;    // 角度 (0-180)
  间距: number;    // 篾条间距
  数量: number;    // 篾条根数
  偏移: number;    // 平面内的垂直偏移
  色泽: string;    // 颜色
  篾宽: number;    // 该组篾条宽度
  篾厚: number;    // 该组篾条厚度
  长度: number;    // 篾条基础延展系数 (0.1 - 2.0)
}

export interface 竹编参数 {
  柔韧度: number;
  光泽度: number;
  纹理密度: number;
}

export interface 交汇点 {
  id: string;     
  位置: THREE.Vector3;
  压挑状态: number; // 1为上，-1为下
}

export interface 部件定义 {
  id: string;
  名称: string;
  篾组列表: 篾组参数[];
  骨架偏移数据: Record<string, {x: number, y: number, z: number}>;
  压挑覆盖数据: Record<string, number>;
  篾条长度数据: Record<string, number>; // 新增：每根篾条的额外长度偏移
}

export interface 部件实例 {
  instanceId: string;
  templateId: string;
  位置: THREE.Vector3;
  旋转: THREE.Euler;
  缩放: THREE.Vector3;
}
