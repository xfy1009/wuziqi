import { Board } from '../game/Board';
import { PieceColor, Position, WinLine } from '../types';

// Canvas 渲染器类：负责绘制棋盘和棋子
export class Renderer {
  private canvas: HTMLCanvasElement;  // Canvas 元素
  private ctx: CanvasRenderingContext2D; // 2D 渲染上下文
  private cellSize: number = 40;      // 每个格子的大小
  private padding: number = 30;       // 棋盘边距
  private boardSize: number = 15;     // 棋盘大小

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('无法获取 Canvas 2D 上下文');
    }
    this.ctx = ctx;

    // 设置高 DPI 显示
    this.setupHighDPI();
  }

  // 设置高 DPI 显示支持
  private setupHighDPI(): void {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();

    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;

    this.ctx.scale(dpr, dpr);

    this.canvas.style.width = `${rect.width}px`;
    this.canvas.style.height = `${rect.height}px`;
  }

  // 设置棋盘大小
  setBoardSize(size: number): void {
    this.boardSize = size;
  }

  // 调整 Canvas 大小
  resize(): void {
    this.setupHighDPI();
  }

  // 渲染整个棋盘
  render(board: Board, lastMove: Position | null, winLine: WinLine | null): void {
    // 清空画布
    this.clear();

    // 绘制棋盘背景
    this.drawBackground();

    // 绘制网格
    this.drawGrid();

    // 绘制坐标标识
    this.drawCoordinates();

    // 绘制所有棋子
    this.drawPieces(board);

    // 高亮最后落子位置
    if (lastMove) {
      this.highlightLastMove(lastMove);
    }

    // 绘制获胜连线
    if (winLine) {
      this.drawWinLine(winLine);
    }
  }

  // 清空画布
  private clear(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.ctx.clearRect(0, 0, rect.width, rect.height);
  }

  // 绘制棋盘背景
  private drawBackground(): void {
    const rect = this.canvas.getBoundingClientRect();

    // 木纹背景色
    this.ctx.fillStyle = '#daa520';
    this.ctx.fillRect(0, 0, rect.width, rect.height);

    // 棋盘区域
    const boardWidth = this.cellSize * (this.boardSize - 1);
    this.ctx.fillStyle = '#f4a460';
    this.ctx.fillRect(
      this.padding - 10,
      this.padding - 10,
      boardWidth + 20,
      boardWidth + 20
    );
  }

  // 绘制网格线
  private drawGrid(): void {
    this.ctx.strokeStyle = '#000000';
    this.ctx.lineWidth = 1;

    const boardWidth = this.cellSize * (this.boardSize - 1);

    // 绘制横线
    for (let i = 0; i < this.boardSize; i++) {
      const y = this.padding + i * this.cellSize;
      this.ctx.beginPath();
      this.ctx.moveTo(this.padding, y);
      this.ctx.lineTo(this.padding + boardWidth, y);
      this.ctx.stroke();
    }

    // 绘制竖线
    for (let i = 0; i < this.boardSize; i++) {
      const x = this.padding + i * this.cellSize;
      this.ctx.beginPath();
      this.ctx.moveTo(x, this.padding);
      this.ctx.lineTo(x, this.padding + boardWidth);
      this.ctx.stroke();
    }

    // 绘制天元和星位
    this.drawStarPoints();
  }

  // 绘制星位（天元和四个角星）
  private drawStarPoints(): void {
    this.ctx.fillStyle = '#000000';

    const points: Position[] = [];

    // 天元（中心点）
    const center = Math.floor(this.boardSize / 2);
    points.push({ row: center, col: center });

    // 如果是 15x15 棋盘，添加四个角星
    if (this.boardSize === 15) {
      const offset = 3;
      points.push(
        { row: offset, col: offset },
        { row: offset, col: this.boardSize - 1 - offset },
        { row: this.boardSize - 1 - offset, col: offset },
        { row: this.boardSize - 1 - offset, col: this.boardSize - 1 - offset }
      );
    }

    // 绘制星位
    for (const point of points) {
      const x = this.padding + point.col * this.cellSize;
      const y = this.padding + point.row * this.cellSize;

      this.ctx.beginPath();
      this.ctx.arc(x, y, 4, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  // 绘制坐标标识
  private drawCoordinates(): void {
    this.ctx.fillStyle = '#000000';
    this.ctx.font = '12px Arial';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';

    // 绘制列坐标（A-O）
    for (let i = 0; i < this.boardSize; i++) {
      const x = this.padding + i * this.cellSize;
      const label = String.fromCharCode(65 + i); // A-O

      // 上方
      this.ctx.fillText(label, x, this.padding - 20);
      // 下方
      const boardWidth = this.cellSize * (this.boardSize - 1);
      this.ctx.fillText(label, x, this.padding + boardWidth + 20);
    }

    // 绘制行坐标（1-15）
    this.ctx.textAlign = 'right';
    for (let i = 0; i < this.boardSize; i++) {
      const y = this.padding + i * this.cellSize;
      const label = String(this.boardSize - i); // 1-15（从上到下）

      // 左侧
      this.ctx.fillText(label, this.padding - 15, y);
      // 右侧
      this.ctx.textAlign = 'left';
      const boardWidth = this.cellSize * (this.boardSize - 1);
      this.ctx.fillText(label, this.padding + boardWidth + 15, y);
      this.ctx.textAlign = 'right';
    }
  }

  // 绘制所有棋子
  private drawPieces(board: Board): void {
    for (let row = 0; row < this.boardSize; row++) {
      for (let col = 0; col < this.boardSize; col++) {
        const piece = board.getPiece({ row, col });
        if (piece !== PieceColor.EMPTY) {
          this.drawPiece({ row, col }, piece);
        }
      }
    }
  }

  // 绘制单个棋子
  private drawPiece(position: Position, color: PieceColor): void {
    const x = this.padding + position.col * this.cellSize;
    const y = this.padding + position.row * this.cellSize;
    const radius = this.cellSize * 0.4;

    // 棋子主体
    this.ctx.beginPath();
    this.ctx.arc(x, y, radius, 0, Math.PI * 2);

    if (color === PieceColor.BLACK) {
      // 黑棋
      const gradient = this.ctx.createRadialGradient(x - 2, y - 2, 0, x, y, radius);
      gradient.addColorStop(0, '#666666');
      gradient.addColorStop(1, '#000000');
      this.ctx.fillStyle = gradient;
    } else {
      // 白棋
      const gradient = this.ctx.createRadialGradient(x - 2, y - 2, 0, x, y, radius);
      gradient.addColorStop(0, '#ffffff');
      gradient.addColorStop(1, '#dddddd');
      this.ctx.fillStyle = gradient;
    }

    this.ctx.fill();

    // 棋子边框
    this.ctx.strokeStyle = '#000000';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();
  }

  // 高亮最后落子位置
  private highlightLastMove(position: Position): void {
    const x = this.padding + position.col * this.cellSize;
    const y = this.padding + position.row * this.cellSize;
    const size = 6;

    this.ctx.strokeStyle = '#ff0000';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.rect(x - size, y - size, size * 2, size * 2);
    this.ctx.stroke();
  }

  // 绘制获胜连线
  private drawWinLine(winLine: WinLine): void {
    const { start, end } = winLine;

    const startX = this.padding + start.col * this.cellSize;
    const startY = this.padding + start.row * this.cellSize;
    const endX = this.padding + end.col * this.cellSize;
    const endY = this.padding + end.row * this.cellSize;

    this.ctx.strokeStyle = '#ff0000';
    this.ctx.lineWidth = 4;
    this.ctx.beginPath();
    this.ctx.moveTo(startX, startY);
    this.ctx.lineTo(endX, endY);
    this.ctx.stroke();
  }

  // 将屏幕坐标转换为棋盘坐标
  screenToBoard(screenX: number, screenY: number): Position | null {
    const rect = this.canvas.getBoundingClientRect();

    // 转换为相对于 canvas 的坐标
    const x = screenX - rect.left;
    const y = screenY - rect.top;

    // 计算最近的交叉点
    const col = Math.round((x - this.padding) / this.cellSize);
    const row = Math.round((y - this.padding) / this.cellSize);

    // 检查是否在有效范围内
    if (row < 0 || row >= this.boardSize || col < 0 || col >= this.boardSize) {
      return null;
    }

    // 检查点击是否足够接近交叉点
    const actualX = this.padding + col * this.cellSize;
    const actualY = this.padding + row * this.cellSize;
    const distance = Math.sqrt((x - actualX) ** 2 + (y - actualY) ** 2);

    if (distance > this.cellSize / 2) {
      return null;
    }

    return { row, col };
  }
}
