// 关卡配置：地形/刷怪几何与元信息（名称 / Boss / 难度）合并在同一份数据里
export interface ILevel {
  id: string;
  name: string;
  description: string;
  bossName: string;
  difficulty: 'easy' | 'normal' | 'hard';
  width: number;
  height: number;
  groundY: number;
  bossTriggerX: number;
  enemySpawnPoints: number[];
  imageUrl: string;
}

export const LEVELS: ILevel[] = [
  {
    id: '1',
    name: '丛林基地',
    description: '经典开局，穿越密林摧毁敌方前哨',
    bossName: '炮台守卫',
    difficulty: 'easy',
    width: 3200,
    height: 600,
    groundY: 500,
    bossTriggerX: 2800,
    enemySpawnPoints: [400, 800, 1200, 1600, 2000, 2400],
    imageUrl: '',
  },
  {
    id: '2',
    name: '废弃工厂',
    description: '锈蚀厂房与高温管道，小心掩体后的狙击手',
    bossName: '装甲坦克',
    difficulty: 'normal',
    width: 4000,
    height: 700,
    groundY: 600,
    bossTriggerX: 3600,
    enemySpawnPoints: [500, 900, 1400, 1900, 2500, 3000],
    imageUrl: '',
  },
  {
    id: '3',
    name: '外星母舰',
    description: '深入敌营腹地，迎战最终机械首领',
    bossName: '异形母体',
    difficulty: 'hard',
    width: 4800,
    height: 800,
    groundY: 700,
    bossTriggerX: 4400,
    enemySpawnPoints: [600, 1100, 1700, 2300, 2900, 3500, 4000],
    imageUrl: '',
  },
];
