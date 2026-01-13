import { Board } from './Board';
import { History } from '../utils/History';
import { PieceColor, Position, GameMode, GameStatus, GameConfig, WinLine } from '../types';

// 游戏控制类：管理游戏流程和状态
export class Game {
  private board: Board;                         // 棋盘
  private history: History;                     // 历史记录
  private mode: GameMode;                       // 游戏模式
  private status: GameStatus;                   // 游戏状态
  private currentPlayer: PieceColor;            // 当前玩家
  private winLine: WinLine | null = null;       // 获胜连线
  private aiColor: PieceColor = PieceColor.WHITE; // AI 棋子颜色（默认白棋）

  constructor(config: GameConfig) {
    this.board = new Board(config.boardSize);
    this.history = new History();
    this.mode = config.mode;
    this.status = GameStatus.PLAYING;
    this.currentPlayer = PieceColor.BLACK; // 黑棋先手

    // 如果是人机模式且 AI 先手
    if (config.mode === GameMode.PVE && config.aiFirst) {
      this.aiColor = PieceColor.BLACK;
      this.currentPlayer = PieceColor.BLACK;
    }
  }

  // 获取棋盘
  getBoard(): Board {
    return this.board;
  }

  // 获取历史记录
  getHistory(): History {
    return this.history;
  }

  // 获取游戏模式
  getMode(): GameMode {
    return this.mode;
  }

  // 获取游戏状态
  getStatus(): GameStatus {
    return this.status;
  }

  // 获取当前玩家
  getCurrentPlayer(): PieceColor {
    return this.currentPlayer;
  }

  // 获取获胜连线
  getWinLine(): WinLine | null {
    return this.winLine;
  }

  // 获取 AI 颜色
  getAiColor(): PieceColor {
    return this.aiColor;
  }

  // 判断是否是 AI 回合
  isAiTurn(): boolean {
    return this.mode === GameMode.PVE && this.currentPlayer === this.aiColor;
  }

  // 尝试在指定位置落子
  makeMove(position: Position): boolean {
    // 检查游戏是否结束
    if (this.status !== GameStatus.PLAYING) {
      return false;
    }

    // 尝试落子
    if (!this.board.placePiece(position, this.currentPlayer)) {
      return false;
    }

    // 记录到历史
    this.history.addMove(position, this.currentPlayer);

    // 检查是否获胜
    const winLine = this.board.checkWin(position);
    if (winLine) {
      this.winLine = winLine;
      this.status =
        this.currentPlayer === PieceColor.BLACK
          ? GameStatus.BLACK_WIN
          : GameStatus.WHITE_WIN;
      return true;
    }

    // 检查是否平局
    if (this.board.isFull()) {
      this.status = GameStatus.DRAW;
      return true;
    }

    // 切换玩家
    this.switchPlayer();
    return true;
  }

  // 切换当前玩家
  private switchPlayer(): void {
    this.currentPlayer =
      this.currentPlayer === PieceColor.BLACK
        ? PieceColor.WHITE
        : PieceColor.BLACK;
  }

  // 悔棋（撤销上一步或上两步）
  undo(steps: number = 1): boolean {
    // 检查是否可以悔棋
    if (this.history.getMovesCount() < steps) {
      return false;
    }

    // 人机模式下，悔棋需要撤销两步（玩家和 AI 各一步）
    if (this.mode === GameMode.PVE && steps === 1) {
      steps = 2;
    }

    // 撤销指定步数
    for (let i = 0; i < steps; i++) {
      const lastMove = this.history.undoLastMove();
      if (!lastMove) {
        return false;
      }

      // 从棋盘移除棋子
      this.board.removePiece(lastMove.position);

      // 恢复当前玩家
      this.currentPlayer = lastMove.color;
    }

    // 重置游戏状态
    this.status = GameStatus.PLAYING;
    this.winLine = null;

    // 更新最后一步位置
    const lastMove = this.history.getLastMove();
    if (lastMove) {
      this.board.setLastMove(lastMove.position);
    } else {
      this.board.setLastMove(null);
    }

    return true;
  }

  // 重新开始游戏
  restart(): void {
    this.board.reset();
    this.history.clear();
    this.status = GameStatus.PLAYING;
    this.currentPlayer = PieceColor.BLACK;
    this.winLine = null;
  }

  // 切换游戏模式
  switchMode(mode: GameMode): void {
    this.mode = mode;
    this.restart();
  }

  // 导出棋谱
  exportGame(): string {
    return this.history.exportData();
  }

  // 导入棋谱并重放
  importGame(data: string): boolean {
    // 清空当前游戏
    this.restart();

    // 导入历史记录
    if (!this.history.importData(data)) {
      return false;
    }

    // 重放所有步骤
    const moves = this.history.getAllMoves();
    this.history.clear(); // 清空后重新添加

    for (const move of moves) {
      if (!this.makeMove(move.position)) {
        // 如果重放失败，重置游戏
        this.restart();
        return false;
      }
    }

    return true;
  }

  // 获取当前回合数
  getRound(): number {
    return Math.floor(this.history.getMovesCount() / 2) + 1;
  }

  // 判断游戏是否结束
  isGameOver(): boolean {
    return this.status !== GameStatus.PLAYING;
  }
}
