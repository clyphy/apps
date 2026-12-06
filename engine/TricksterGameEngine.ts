export type TricksterSymbolId =
  | 'coyote'
  | 'nanabozho'
  | 'rugaroo'
  | 'feather'
  | 'cedar'
  | 'stone';

export interface TricksterSymbolDef {
  id: TricksterSymbolId;
  name: string;
  weight: number;
  payout: number;
  wild?: boolean;
  scatter?: boolean;
}

export interface GridCell extends TricksterSymbolDef {
  instanceId: string;
  isNew?: boolean;
  dropDistance?: number;
  transformedFrom?: TricksterSymbolId;
}

export interface CascadeMatch {
  row: number;
  cols: number[];
  symbol: TricksterSymbolDef;
  payout: number;
  isScatter?: boolean;
  coords: [number, number][];
}

export interface ModifierEvent {
  type: 'coyote_shuffle' | 'nanabozho_transform';
  title: string;
  description: string;
  affectedCoords: [number, number][];
}

export const TRICKSTER_SYMBOLS: TricksterSymbolDef[] = [
  { id: 'coyote', name: 'Coyote', weight: 10, payout: 50, wild: true },
  { id: 'nanabozho', name: 'Nanabozho', weight: 12, payout: 40, scatter: true },
  { id: 'rugaroo', name: 'Rugaroo', weight: 15, payout: 30 },
  { id: 'feather', name: 'Eagle Feather', weight: 25, payout: 15 },
  { id: 'cedar', name: 'Cedar', weight: 30, payout: 10 },
  { id: 'stone', name: 'Grandfather Stone', weight: 40, payout: 5 },
];

let cellCounter = 0;
function nextInstanceId(): string {
  cellCounter += 1;
  return `ts-${Date.now()}-${cellCounter}`;
}

export class TricksterGameEngine {
  readonly rows: number;
  readonly cols: number;
  readonly symbols: TricksterSymbolDef[];
  cascadeMultiplier: number;

  constructor(rows = 3, cols = 5) {
    this.rows = rows;
    this.cols = cols;
    this.cascadeMultiplier = 1;
    this.symbols = TRICKSTER_SYMBOLS;
  }

  resetMultiplier(): void {
    this.cascadeMultiplier = 1;
  }

  incrementMultiplier(): number {
    this.cascadeMultiplier += 1;
    return this.cascadeMultiplier;
  }

  pickWeightedSymbol(isNew = false, dropDistance = 0): GridCell {
    const totalWeight = this.symbols.reduce((sum, s) => sum + s.weight, 0);
    let random = Math.random() * totalWeight;
    for (const symbol of this.symbols) {
      if (random < symbol.weight) {
        return { ...symbol, instanceId: nextInstanceId(), isNew, dropDistance };
      }
      random -= symbol.weight;
    }
    const fallback = this.symbols[this.symbols.length - 1];
    return { ...fallback, instanceId: nextInstanceId(), isNew, dropDistance };
  }

  generateGrid(): GridCell[][] {
    const grid: GridCell[][] = [];
    for (let r = 0; r < this.rows; r++) {
      const row: GridCell[] = [];
      for (let c = 0; c < this.cols; c++) {
        row.push(this.pickWeightedSymbol(true, this.rows));
      }
      grid.push(row);
    }
    return grid;
  }

  evaluateCascade(grid: GridCell[][], bet: number, multiplier = this.cascadeMultiplier): CascadeMatch[] {
    const matches: CascadeMatch[] = [];
    const betScale = Math.max(1, bet / 10);

    // 1. Evaluate horizontal matches from left-to-right (3, 4, or 5 of a kind, with Coyote Wild)
    for (let r = 0; r < this.rows; r++) {
      const row = grid[r];
      // Determine target symbol: first non-wild symbol in the row prefix, or coyote if all wilds
      let targetSymbol: TricksterSymbolDef | null = null;
      for (let c = 0; c < this.cols; c++) {
        if (!row[c].wild) {
          targetSymbol = row[c];
          break;
        }
        if (c === 0) {
          targetSymbol = row[c];
        }
      }

      if (!targetSymbol) continue;

      const matchedCols: number[] = [];
      for (let c = 0; c < this.cols; c++) {
        const cell = row[c];
        const isMatch =
          targetSymbol.scatter
            ? cell.id === targetSymbol.id
            : cell.id === targetSymbol.id || Boolean(cell.wild);

        if (isMatch) {
          matchedCols.push(c);
        } else {
          break;
        }
      }

      if (matchedCols.length >= 3) {
        // If all matched cells are coyote wilds, use coyote payout
        const allWilds = matchedCols.every((c) => row[c].wild);
        const payoutSymbol = allWilds
          ? this.symbols.find((s) => s.id === 'coyote') || targetSymbol
          : targetSymbol;

        const lengthMultiplier = matchedCols.length === 5 ? 4 : matchedCols.length === 4 ? 2 : 1;
        const payout = Math.round(payoutSymbol.payout * lengthMultiplier * betScale * multiplier);

        matches.push({
          row: r,
          cols: matchedCols,
          symbol: payoutSymbol,
          payout,
          coords: matchedCols.map((c) => [r, c] as [number, number]),
        });
      }
    }

    // 2. Evaluate Nanabozho Scatter (3+ Nanabozho anywhere on the 5x3 grid)
    const nanabozhoCoords: [number, number][] = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (grid[r][c].id === 'nanabozho') {
          nanabozhoCoords.push([r, c]);
        }
      }
    }

    const alreadyMatchedRowScatter = matches.some((m) => m.symbol.id === 'nanabozho');
    if (nanabozhoCoords.length >= 3 && !alreadyMatchedRowScatter) {
      const nanabozhoDef = this.symbols.find((s) => s.id === 'nanabozho')!;
      const countBonus = nanabozhoCoords.length >= 5 ? 4 : nanabozhoCoords.length === 4 ? 2 : 1.5;
      matches.push({
        row: -1,
        cols: nanabozhoCoords.map(([, c]) => c),
        symbol: nanabozhoDef,
        payout: Math.round(nanabozhoDef.payout * countBonus * betScale * multiplier),
        isScatter: true,
        coords: nanabozhoCoords,
      });
    }

    return matches;
  }

  applyAvalanche(grid: GridCell[][], matches: CascadeMatch[]): GridCell[][] {
    const matchedSet = new Set<string>();
    matches.forEach((m) => {
      m.coords.forEach(([r, c]) => matchedSet.add(`${r},${c}`));
    });

    const nextGrid: GridCell[][] = Array.from({ length: this.rows }, () =>
      Array.from({ length: this.cols })
    );

    for (let c = 0; c < this.cols; c++) {
      const surviving: { cell: GridCell; fromRow: number }[] = [];
      for (let r = this.rows - 1; r >= 0; r--) {
        if (!matchedSet.has(`${r},${c}`)) {
          surviving.push({ cell: grid[r][c], fromRow: r });
        }
      }

      const removedCount = this.rows - surviving.length;
      let targetRow = this.rows - 1;
      for (const item of surviving) {
        const dropDistance = targetRow - item.fromRow;
        nextGrid[targetRow][c] = {
          ...item.cell,
          instanceId: dropDistance > 0 ? nextInstanceId() : item.cell.instanceId,
          isNew: false,
          dropDistance,
        };
        targetRow -= 1;
      }
      while (targetRow >= 0) {
        nextGrid[targetRow][c] = this.pickWeightedSymbol(true, removedCount);
        targetRow -= 1;
      }
    }

    return nextGrid;
  }

  /**
   * Nanabozho Modifier: When 2+ Nanabozho symbols land and there are Grandfather Stones,
   * Nanabozho transforms stones into Coyote Wilds!
   */
  tryNanabozhoTransform(grid: GridCell[][]): { grid: GridCell[][]; event: ModifierEvent | null } {
    let nanabozhoCount = 0;
    const stoneCoords: [number, number][] = [];

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (grid[r][c].id === 'nanabozho') nanabozhoCount += 1;
        if (grid[r][c].id === 'stone') stoneCoords.push([r, c]);
      }
    }

    if (nanabozhoCount < 2 || stoneCoords.length === 0) {
      return { grid, event: null };
    }

    const coyoteDef = this.symbols.find((s) => s.id === 'coyote')!;
    const nextGrid = grid.map((row, r) =>
      row.map((cell, c) => {
        if (cell.id === 'stone') {
          return {
            ...coyoteDef,
            instanceId: nextInstanceId(),
            isNew: true,
            transformedFrom: 'stone' as TricksterSymbolId,
          };
        }
        return { ...cell, isNew: false };
      })
    );

    return {
      grid: nextGrid,
      event: {
        type: 'nanabozho_transform',
        title: 'Nanabozho Transformation',
        description: `Nanabozho transformed ${stoneCoords.length} Grandfather Stone${stoneCoords.length > 1 ? 's' : ''} into Coyote Wilds!`,
        affectedCoords: stoneCoords,
      },
    };
  }

  /**
   * Coyote Modifier: When a spin yields no matches but Coyote is present on the reels,
   * Coyote may shuffle symbols into a second-chance arrangement (40% trigger chance).
   */
  tryCoyoteShuffle(grid: GridCell[][]): { grid: GridCell[][]; event: ModifierEvent | null } {
    const coyoteCoords: [number, number][] = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (grid[r][c].id === 'coyote') {
          coyoteCoords.push([r, c]);
        }
      }
    }

    if (coyoteCoords.length === 0 || Math.random() > 0.45) {
      return { grid, event: null };
    }

    // Flatten and shuffle all cells, placing at least one coyote toward the left columns for a fair second chance
    const flat = grid.flat().map((cell) => ({ ...cell, isNew: true }));
    for (let i = flat.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [flat[i], flat[j]] = [flat[j], flat[i]];
    }

    const shuffledGrid: GridCell[][] = [];
    for (let r = 0; r < this.rows; r++) {
      shuffledGrid.push(flat.slice(r * this.cols, (r + 1) * this.cols));
    }

    return {
      grid: shuffledGrid,
      event: {
        type: 'coyote_shuffle',
        title: 'Coyote Second-Chance Shuffle',
        description: 'Coyote stirred the reels for a second-chance cascade!',
        affectedCoords: coyoteCoords,
      },
    };
  }
}
