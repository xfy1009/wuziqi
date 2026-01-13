import { Game } from '../game/Game';
import { AI } from '../game/AI';
import { Renderer } from './Renderer';
import { GameMode, GameStatus, PieceColor, Move } from '../types';

// UI 控制器类：管理用户交互和界面更新
export class Controls {
  private game: Game;           // 游戏实例
  private renderer: Renderer;   // 渲染器
  private ai: AI | null = null; // AI 实例
  private isProcessing = false; // 是否正在处理（防止重复点击）

  // UI 元素
  private elements = {
    canvas: document.getElementById('gameCanvas') as HTMLCanvasElement,
    currentPlayer: document.getElementById('currentPlayer') as HTMLElement,
    roundNumber: document.getElementById('roundNumber') as HTMLElement,
    gameStatus: document.getElementById('gameStatus') as HTMLElement,
    restartBtn: document.getElementById('restartBtn') as HTMLButtonElement,
    undoBtn: document.getElementById('undoBtn') as HTMLButtonElement,
    pvpBtn: document.getElementById('pvpBtn') as HTMLButtonElement,
    pveBtn: document.getElementById('pveBtn') as HTMLButtonElement,
    historyList: document.getElementById('historyList') as HTMLElement,
    exportBtn: document.getElementById('exportBtn') as HTMLButtonElement,
    importBtn: document.getElementById('importBtn') as HTMLButtonElement,
  };

  constructor(game: Game, renderer: Renderer) {
    this.game = game;
    this.renderer = renderer;

    // 如果是人机模式，创建 AI
    if (game.getMode() === GameMode.PVE) {
      this.ai = new AI(game.getAiColor());
    }

    // 绑定事件
    this.bindEvents();

    // 初始化界面
    this.updateUI();

    // 如果是 AI 先手，让 AI 下第一步
    if (this.game.isAiTurn()) {
      setTimeout(() => this.makeAiMove(), 500);
    }
  }

  // 绑定事件监听器
  private bindEvents(): void {
    // Canvas 点击事件
    this.elements.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));

    // 重新开始按钮
    this.elements.restartBtn.addEventListener('click', () => this.restart());

    // 悔棋按钮
    this.elements.undoBtn.addEventListener('click', () => this.undo());

    // 模式切换按钮
    this.elements.pvpBtn.addEventListener('click', () => this.switchMode(GameMode.PVP));
    this.elements.pveBtn.addEventListener('click', () => this.switchMode(GameMode.PVE));

    // 导出棋谱按钮
    this.elements.exportBtn.addEventListener('click', () => this.exportGame());

    // 导入棋谱按钮
    this.elements.importBtn.addEventListener('click', () => this.importGame());

    // 窗口大小调整
    window.addEventListener('resize', () => {
      this.renderer.resize();
      this.render();
    });
  }

  // 处理 Canvas 点击
  private handleCanvasClick(e: MouseEvent): void {
    // 如果正在处理或游戏结束，忽略点击
    if (this.isProcessing || this.game.isGameOver()) {
      return;
    }

    // 如果是 AI 回合，忽略点击
    if (this.game.isAiTurn()) {
      return;
    }

    // 转换坐标
    const position = this.renderer.screenToBoard(e.clientX, e.clientY);
    if (!position) {
      return;
    }

    // 尝试落子
    if (this.game.makeMove(position)) {
      this.updateUI();

      // 如果游戏未结束且是人机模式，让 AI 下棋
      if (!this.game.isGameOver() && this.game.getMode() === GameMode.PVE) {
        setTimeout(() => this.makeAiMove(), 300);
      }
    }
  }

  // AI 下棋
  private makeAiMove(): void {
    if (!this.ai || this.isProcessing || this.game.isGameOver()) {
      return;
    }

    this.isProcessing = true;

    // 获取最佳落子位置
    const position = this.ai.getBestMove(this.game.getBoard());

    if (position) {
      // 落子
      this.game.makeMove(position);
      this.updateUI();
    }

    this.isProcessing = false;
  }

  // 重新开始游戏
  private restart(): void {
    if (this.isProcessing) {
      return;
    }

    this.game.restart();
    this.updateUI();

    // 如果是 AI 先手，让 AI 下第一步
    if (this.game.isAiTurn()) {
      setTimeout(() => this.makeAiMove(), 500);
    }
  }

  // 悔棋
  private undo(): void {
    if (this.isProcessing || this.game.getHistory().getMovesCount() === 0) {
      return;
    }

    this.game.undo();
    this.updateUI();
  }

  // 切换游戏模式
  private switchMode(mode: GameMode): void {
    if (this.isProcessing) {
      return;
    }

    this.game.switchMode(mode);

    // 更新 AI 实例
    if (mode === GameMode.PVE) {
      this.ai = new AI(this.game.getAiColor());
    } else {
      this.ai = null;
    }

    this.updateUI();

    // 如果是 AI 先手，让 AI 下第一步
    if (this.game.isAiTurn()) {
      setTimeout(() => this.makeAiMove(), 500);
    }
  }

  // 导出棋谱
  private exportGame(): void {
    const data = this.game.exportGame();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `wuziqi_${Date.now()}.json`;
    a.click();

    URL.revokeObjectURL(url);
  }

  // 导入棋谱
  private importGame(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) {
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const data = event.target?.result as string;
        if (this.game.importGame(data)) {
          this.updateUI();
          alert('棋谱导入成功！');
        } else {
          alert('棋谱格式错误！');
        }
      };
      reader.readAsText(file);
    };

    input.click();
  }

  // 更新界面
  private updateUI(): void {
    // 渲染棋盘
    this.render();

    // 更新游戏信息
    this.updateGameInfo();

    // 更新按钮状态
    this.updateButtons();

    // 更新历史记录列表
    this.updateHistoryList();
  }

  // 渲染棋盘
  private render(): void {
    const board = this.game.getBoard();
    const lastMove = board.getLastMove();
    const winLine = this.game.getWinLine();

    this.renderer.render(board, lastMove, winLine);
  }

  // 更新游戏信息
  private updateGameInfo(): void {
    const currentPlayer = this.game.getCurrentPlayer();
    const status = this.game.getStatus();
    const round = this.game.getRound();

    // 当前玩家
    if (status === GameStatus.PLAYING) {
      const playerText = currentPlayer === PieceColor.BLACK ? '黑棋' : '白棋';
      this.elements.currentPlayer.textContent = playerText;
      this.elements.currentPlayer.style.color =
        currentPlayer === PieceColor.BLACK ? '#000000' : '#ffffff';
      this.elements.currentPlayer.style.textShadow =
        currentPlayer === PieceColor.WHITE ? '0 0 2px #000' : 'none';
    }

    // 回合数
    this.elements.roundNumber.textContent = String(round);

    // 游戏状态
    let statusText = '';
    let statusColor = '#333333';

    switch (status) {
      case GameStatus.PLAYING:
        statusText = '进行中';
        break;
      case GameStatus.BLACK_WIN:
        statusText = '黑棋获胜！';
        statusColor = '#ff0000';
        break;
      case GameStatus.WHITE_WIN:
        statusText = '白棋获胜！';
        statusColor = '#ff0000';
        break;
      case GameStatus.DRAW:
        statusText = '平局';
        statusColor = '#0000ff';
        break;
    }

    this.elements.gameStatus.textContent = statusText;
    this.elements.gameStatus.style.color = statusColor;
  }

  // 更新按钮状态
  private updateButtons(): void {
    const mode = this.game.getMode();
    const historyCount = this.game.getHistory().getMovesCount();

    // 模式按钮
    this.elements.pvpBtn.classList.toggle('active', mode === GameMode.PVP);
    this.elements.pveBtn.classList.toggle('active', mode === GameMode.PVE);

    // 悔棋按钮
    this.elements.undoBtn.disabled = historyCount === 0 || this.game.isGameOver();
  }

  // 更新历史记录列表
  private updateHistoryList(): void {
    const moves = this.game.getHistory().getAllMoves();

    // 清空列表
    this.elements.historyList.innerHTML = '';

    // 如果没有记录
    if (moves.length === 0) {
      this.elements.historyList.innerHTML = '<div class="empty-history">暂无记录</div>';
      return;
    }

    // 添加每一步记录
    moves.forEach((move: Move, index: number) => {
      const item = document.createElement('div');
      item.className = 'history-item';

      const colorText = move.color === PieceColor.BLACK ? '黑' : '白';
      const col = String.fromCharCode(65 + move.position.col); // A-O
      const row = 15 - move.position.row; // 1-15

      item.textContent = `${index + 1}. ${colorText} ${col}${row}`;

      this.elements.historyList.appendChild(item);
    });

    // 滚动到底部
    this.elements.historyList.scrollTop = this.elements.historyList.scrollHeight;
  }
}
