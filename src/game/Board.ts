import { PieceColor, Position, WinLine } from '../types';

// 棋盘类：管理棋盘状态和判断胜负
export class Board {
  private size: number;                     // 棋盘大小
  private grid: PieceColor[][];             // 棋盘格子数组
  private lastMove: Position | null = null; // 最后一步落子位置

  constructor(size: number = 15) {
    this.size = size;
    this.grid = this.createEmptyGrid();
  }

  // 创建空棋盘
  private createEmptyGrid(): PieceColor[][] {
    return Array.from({ length: this.size }, () =>
      Array(this.size).fill(PieceColor.EMPTY)
    );
  }

  // 获取棋盘大小
  getSize(): number {
    return this.size;
  }

  // 获取指定位置的棋子颜色
  getPiece(position: Position): PieceColor {
    const { row, col } = position;
    if (!this.isValidPosition(position)) {
      return PieceColor.EMPTY;
    }
    return this.grid[row][col];
  }

  // 在指定位置落子
  placePiece(position: Position, color: PieceColor): boolean {
    const { row, col } = position;

    // 检查位置是否合法且为空
    if (!this.isValidPosition(position) || this.grid[row][col] !== PieceColor.EMPTY) {
      return false;
    }

    // 落子
    this.grid[row][col] = color;
    this.lastMove = position;
    return true;
  }

  // 移除指定位置的棋子（用于悔棋）
  removePiece(position: Position): boolean {
    const { row, col } = position;

    if (!this.isValidPosition(position)) {
      return false;
    }

    this.grid[row][col] = PieceColor.EMPTY;

    // 如果移除的是最后一步，清除最后一步记录
    if (this.lastMove && this.lastMove.row === row && this.lastMove.col === col) {
      this.lastMove = null;
    }

    return true;
  }

  // 检查位置是否在棋盘范围内
  isValidPosition(position: Position): boolean {
    const { row, col } = position;
    return row >= 0 && row < this.size && col >= 0 && col < this.size;
  }

  // 检查指定位置是否为空
  isEmpty(position: Position): boolean {
    return this.getPiece(position) === PieceColor.EMPTY;
  }

  // 获取最后一步落子位置
  getLastMove(): Position | null {
    return this.lastMove;
  }

  // 设置最后一步落子位置
  setLastMove(position: Position | null): void {
    this.lastMove = position;
  }

  // 检查是否获胜（五子连珠）
  checkWin(position: Position): WinLine | null {
    const color = this.getPiece(position);
    if (color === PieceColor.EMPTY) {
      return null;
    }

    // 四个方向：横、竖、斜、反斜
    const directions = [
      { dr: 0, dc: 1 },   // 横向
      { dr: 1, dc: 0 },   // 纵向
      { dr: 1, dc: 1 },   // 斜向（左上到右下）
      { dr: 1, dc: -1 },  // 反斜向（右上到左下）
    ];

    // 检查每个方向
    for (const { dr, dc } of directions) {
      const line = this.checkDirection(position, color, dr, dc);
      if (line) {
        return line;
      }
    }

    return null;
  }

  // 检查指定方向是否有五子连珠
  private checkDirection(
    position: Position,
    color: PieceColor,
    dr: number,
    dc: number
  ): WinLine | null {
    const { row, col } = position;
    let count = 1;  // 计数包含当前位置
    let start = { row, col };
    let end = { row, col };

    // 向正方向检查
    let r = row + dr;
    let c = col + dc;
    while (
      this.isValidPosition({ row: r, col: c }) &&
      this.grid[r][c] === color
    ) {
      count++;
      end = { row: r, col: c };
      r += dr;
      c += dc;
    }

    // 向反方向检查
    r = row - dr;
    c = col - dc;
    while (
      this.isValidPosition({ row: r, col: c }) &&
      this.grid[r][c] === color
    ) {
      count++;
      start = { row: r, col: c };
      r -= dr;
      c -= dc;
    }

    // 如果连成五子或以上，返回连线
    if (count >= 5) {
      return { start, end };
    }

    return null;
  }

  // 检查棋盘是否已满（平局判断）
  isFull(): boolean {
    for (let row = 0; row < this.size; row++) {
      for (let col = 0; col < this.size; col++) {
        if (this.grid[row][col] === PieceColor.EMPTY) {
          return false;
        }
      }
    }
    return true;
  }

  // 重置棋盘
  reset(): void {
    this.grid = this.createEmptyGrid();
    this.lastMove = null;
  }

  // 获取棋盘副本（用于 AI 计算）
  clone(): Board {
    const newBoard = new Board(this.size);
    for (let row = 0; row < this.size; row++) {
      for (let col = 0; col < this.size; col++) {
        newBoard.grid[row][col] = this.grid[row][col];
      }
    }
    newBoard.lastMove = this.lastMove;
    return newBoard;
  }

  // 获取所有空位
  getEmptyPositions(): Position[] {
    const positions: Position[] = [];
    for (let row = 0; row < this.size; row++) {
      for (let col = 0; col < this.size; col++) {
        if (this.grid[row][col] === PieceColor.EMPTY) {
          positions.push({ row, col });
        }
      }
    }
    return positions;
  }

  // 获取已有棋子周围的空位（用于 AI 优化搜索范围）
  getEmptyPositionsNearPieces(range: number = 2): Position[] {
    const positions = new Set<string>();

    for (let row = 0; row < this.size; row++) {
      for (let col = 0; col < this.size; col++) {
        if (this.grid[row][col] !== PieceColor.EMPTY) {
          // 搜索周围 range 格范围内的空位
          for (let dr = -range; dr <= range; dr++) {
            for (let dc = -range; dc <= range; dc++) {
              const newRow = row + dr;
              const newCol = col + dc;
              const pos = { row: newRow, col: newCol };

              if (this.isValidPosition(pos) && this.isEmpty(pos)) {
                positions.add(`${newRow},${newCol}`);
              }
            }
          }
        }
      }
    }

    // 如果棋盘为空，返回中心位置
    if (positions.size === 0) {
      const center = Math.floor(this.size / 2);
      return [{ row: center, col: center }];
    }

    // 将 Set 转换为数组
    return Array.from(positions).map((str) => {
      const [row, col] = str.split(',').map(Number);
      return { row, col };
    });
  }
}
