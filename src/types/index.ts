// 棋子颜色枚举
export enum PieceColor {
  EMPTY = 0,  // 空位
  BLACK = 1,  // 黑棋
  WHITE = 2,  // 白棋
}

// 游戏模式枚举
export enum GameMode {
  PVP = 'pvp',    // 双人对战
  PVE = 'pve',    // 人机对战
}

// 游戏状态枚举
export enum GameStatus {
  PLAYING = 'playing',      // 游戏进行中
  BLACK_WIN = 'black_win',  // 黑棋胜利
  WHITE_WIN = 'white_win',  // 白棋胜利
  DRAW = 'draw',            // 平局
}

// 坐标位置类型
export interface Position {
  row: number;    // 行坐标
  col: number;    // 列坐标
}

// 落子记录类型
export interface Move {
  position: Position;     // 落子位置
  color: PieceColor;      // 棋子颜色
  timestamp: number;      // 落子时间戳
}

// 胜利连线类型
export interface WinLine {
  start: Position;  // 连线起点
  end: Position;    // 连线终点
}

// 游戏配置类型
export interface GameConfig {
  boardSize: number;      // 棋盘大小（默认 15）
  mode: GameMode;         // 游戏模式
  aiFirst?: boolean;      // AI 是否先手（仅 PVE 模式）
}
