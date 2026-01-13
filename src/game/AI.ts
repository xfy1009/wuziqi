import { Board } from './Board';
import { PieceColor, Position } from '../types';

// 连子模式评分
const SCORE = {
  FIVE: 100000,      // 连五
  LIVE_FOUR: 10000,  // 活四
  RUSH_FOUR: 1000,   // 冲四
  LIVE_THREE: 1000,  // 活三
  DEAD_THREE: 100,   // 死三
  LIVE_TWO: 100,     // 活二
  DEAD_TWO: 10,      // 死二
};

// AI 算法类：基于评分系统的五子棋 AI
export class AI {
  private aiColor: PieceColor;       // AI 棋子颜色
  private opponentColor: PieceColor; // 对手棋子颜色

  constructor(aiColor: PieceColor) {
    this.aiColor = aiColor;
    this.opponentColor =
      aiColor === PieceColor.BLACK ? PieceColor.WHITE : PieceColor.BLACK;
  }

  // 获取最佳落子位置
  getBestMove(board: Board): Position | null {
    // 获取所有候选位置（已有棋子周围 2 格范围内）
    const candidates = board.getEmptyPositionsNearPieces(2);

    if (candidates.length === 0) {
      return null;
    }

    // 评估每个候选位置的得分
    let bestScore = -Infinity;
    let bestMove: Position | null = null;

    for (const position of candidates) {
      const score = this.evaluatePosition(board, position);
      if (score > bestScore) {
        bestScore = score;
        bestMove = position;
      }
    }

    return bestMove;
  }

  // 评估某个位置的得分
  private evaluatePosition(board: Board, position: Position): number {
    // 计算 AI 在该位置的得分（进攻）
    const aiScore = this.getPositionScore(board, position, this.aiColor);

    // 计算对手在该位置的得分（防守）
    const opponentScore = this.getPositionScore(board, position, this.opponentColor);

    // 综合评分：优先考虑防守对手的强势棋型
    // 如果对手有活四或冲四，必须防守
    if (opponentScore >= SCORE.RUSH_FOUR) {
      return opponentScore + aiScore * 0.1;
    }

    // 如果自己能形成五连，优先进攻
    if (aiScore >= SCORE.FIVE) {
      return aiScore;
    }

    // 否则攻防兼备，但稍微偏重进攻
    return aiScore * 1.2 + opponentScore;
  }

  // 计算某个位置对于指定颜色的得分
  private getPositionScore(
    board: Board,
    position: Position,
    color: PieceColor
  ): number {
    let totalScore = 0;

    // 四个方向：横、竖、斜、反斜
    const directions = [
      { dr: 0, dc: 1 },   // 横向
      { dr: 1, dc: 0 },   // 纵向
      { dr: 1, dc: 1 },   // 斜向
      { dr: 1, dc: -1 },  // 反斜向
    ];

    // 累加四个方向的得分
    for (const { dr, dc } of directions) {
      totalScore += this.evaluateDirection(board, position, color, dr, dc);
    }

    return totalScore;
  }

  // 评估某个方向的得分
  private evaluateDirection(
    board: Board,
    position: Position,
    color: PieceColor,
    dr: number,
    dc: number
  ): number {
    const { row, col } = position;

    // 统计该方向的连子情况
    let count = 1; // 包含当前位置
    let leftBlocked = false;  // 左侧是否被堵
    let rightBlocked = false; // 右侧是否被堵
    let leftEmpty = 0;  // 左侧空格数
    let rightEmpty = 0; // 右侧空格数

    // 向正方向搜索
    let r = row + dr;
    let c = col + dc;
    let emptyCount = 0;

    for (let i = 0; i < 5; i++) {
      if (!board.isValidPosition({ row: r, col: c })) {
        rightBlocked = true;
        break;
      }

      const piece = board.getPiece({ row: r, col: c });

      if (piece === color) {
        count++;
        rightEmpty = emptyCount;
      } else if (piece === PieceColor.EMPTY) {
        emptyCount++;
        if (emptyCount > 1) break; // 超过一个空格就停止
      } else {
        rightBlocked = true;
        break;
      }

      r += dr;
      c += dc;
    }

    // 向反方向搜索
    r = row - dr;
    c = col - dc;
    emptyCount = 0;

    for (let i = 0; i < 5; i++) {
      if (!board.isValidPosition({ row: r, col: c })) {
        leftBlocked = true;
        break;
      }

      const piece = board.getPiece({ row: r, col: c });

      if (piece === color) {
        count++;
        leftEmpty = emptyCount;
      } else if (piece === PieceColor.EMPTY) {
        emptyCount++;
        if (emptyCount > 1) break;
      } else {
        leftBlocked = true;
        break;
      }

      r -= dr;
      c -= dc;
    }

    // 根据连子数和两端是否被堵来评分
    return this.calculateScore(count, leftBlocked, rightBlocked, leftEmpty, rightEmpty);
  }

  // 根据连子情况计算得分
  private calculateScore(
    count: number,
    leftBlocked: boolean,
    rightBlocked: boolean,
    leftEmpty: number,
    rightEmpty: number
  ): number {
    // 连五
    if (count >= 5) {
      return SCORE.FIVE;
    }

    // 两端都被堵
    const bothBlocked = leftBlocked && rightBlocked;

    // 一端被堵
    const oneBlocked = leftBlocked || rightBlocked;

    // 两端都开放
    const bothOpen = !leftBlocked && !rightBlocked;

    // 连四
    if (count === 4) {
      if (bothOpen) {
        return SCORE.LIVE_FOUR; // 活四
      }
      if (!bothBlocked) {
        return SCORE.RUSH_FOUR; // 冲四
      }
      return 0; // 死四，无价值
    }

    // 连三
    if (count === 3) {
      if (bothOpen) {
        return SCORE.LIVE_THREE; // 活三
      }
      if (!bothBlocked && (leftEmpty > 0 || rightEmpty > 0)) {
        return SCORE.DEAD_THREE; // 死三但有延伸空间
      }
      return 0;
    }

    // 连二
    if (count === 2) {
      if (bothOpen) {
        return SCORE.LIVE_TWO; // 活二
      }
      if (oneBlocked && !bothBlocked) {
        return SCORE.DEAD_TWO; // 死二
      }
      return 0;
    }

    return 0;
  }
}
