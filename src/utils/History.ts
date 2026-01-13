import { Move, Position, PieceColor } from '../types';

// 历史记录管理类：记录和管理游戏的每一步棋
export class History {
  private moves: Move[] = [];  // 所有落子记录

  // 添加一步棋到历史记录
  addMove(position: Position, color: PieceColor): void {
    const move: Move = {
      position,
      color,
      timestamp: Date.now(),
    };
    this.moves.push(move);
  }

  // 撤销最后一步棋（悔棋）
  undoLastMove(): Move | null {
    if (this.moves.length === 0) {
      return null;
    }
    return this.moves.pop() || null;
  }

  // 获取最后一步棋
  getLastMove(): Move | null {
    if (this.moves.length === 0) {
      return null;
    }
    return this.moves[this.moves.length - 1];
  }

  // 获取所有历史记录
  getAllMoves(): Move[] {
    return [...this.moves];
  }

  // 获取历史记录数量
  getMovesCount(): number {
    return this.moves.length;
  }

  // 清空历史记录
  clear(): void {
    this.moves = [];
  }

  // 导出棋谱数据（JSON 格式）
  exportData(): string {
    return JSON.stringify(this.moves, null, 2);
  }

  // 导入棋谱数据
  importData(data: string): boolean {
    try {
      const moves = JSON.parse(data) as Move[];

      // 验证数据格式
      if (!Array.isArray(moves)) {
        return false;
      }

      for (const move of moves) {
        if (
          !move.position ||
          typeof move.position.row !== 'number' ||
          typeof move.position.col !== 'number' ||
          !move.color ||
          typeof move.timestamp !== 'number'
        ) {
          return false;
        }
      }

      this.moves = moves;
      return true;
    } catch {
      return false;
    }
  }

  // 获取指定索引的落子记录
  getMoveAt(index: number): Move | null {
    if (index < 0 || index >= this.moves.length) {
      return null;
    }
    return this.moves[index];
  }

  // 撤销到指定步数（用于棋谱回放）
  undoToStep(step: number): Move[] {
    if (step < 0 || step > this.moves.length) {
      return [];
    }

    const removedMoves: Move[] = [];
    while (this.moves.length > step) {
      const move = this.moves.pop();
      if (move) {
        removedMoves.unshift(move);
      }
    }

    return removedMoves;
  }
}
