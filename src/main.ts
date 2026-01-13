import { Game } from './game/Game';
import { Renderer } from './ui/Renderer';
import { Controls } from './ui/Controls';
import { GameMode } from './types';

// 五子棋游戏入口文件

// 等待 DOM 加载完成
window.addEventListener('DOMContentLoaded', () => {
  // 初始化游戏
  initGame();
});

// 初始化游戏函数
function initGame(): void {
  // 获取 Canvas 元素
  const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;

  if (!canvas) {
    console.error('找不到 Canvas 元素');
    return;
  }

  // 创建游戏实例（默认人机模式）
  const game = new Game({
    boardSize: 15,
    mode: GameMode.PVE,
    aiFirst: false, // 玩家先手
  });

  // 创建渲染器
  const renderer = new Renderer(canvas);
  renderer.setBoardSize(15);

  // 创建 UI 控制器（会自动绑定事件和初始化界面）
  new Controls(game, renderer);

  console.log('五子棋游戏初始化完成！');
}
