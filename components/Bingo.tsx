
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import type { BingoCard, BingoNumber } from '../types';
import { GameStatus } from '../types';
import { BINGO_RANGES } from '../constants';

interface BingoProps {
  coins: number;
  updateCoins: (amount: number) => void;
  onGameStart?: () => void;
}

const generateNumbersInRange = (min: number, max: number, count: number): number[] => {
    const arr: number[] = [];
    while (arr.length < count) {
        const r = Math.floor(Math.random() * (max - min + 1)) + min;
        if (arr.indexOf(r) === -1) arr.push(r);
    }
    return arr;
};

const generateBingoCard = (): BingoCard => {
    const card: BingoCard = Array(5).fill(null).map(() => Array(5).fill(0)) as BingoCard;
    const b_col = generateNumbersInRange(BINGO_RANGES.B.min, BINGO_RANGES.B.max, BINGO_RANGES.B.count);
    const i_col = generateNumbersInRange(BINGO_RANGES.I.min, BINGO_RANGES.I.max, BINGO_RANGES.I.count);
    const n_col = generateNumbersInRange(BINGO_RANGES.N.min, BINGO_RANGES.N.max, BINGO_RANGES.N.count);
    const g_col = generateNumbersInRange(BINGO_RANGES.G.min, BINGO_RANGES.G.max, BINGO_RANGES.G.count);
    const o_col = generateNumbersInRange(BINGO_RANGES.O.min, BINGO_RANGES.O.max, BINGO_RANGES.O.count);

    for (let i = 0; i < 5; i++) {
        card[i][0] = b_col[i];
        card[i][1] = i_col[i];
        card[i][2] = i === 2 ? 'FREE' : n_col[i > 2 ? i-1 : i];
        card[i][3] = g_col[i];
        card[i][4] = o_col[i];
    }
    return card;
};


const Bingo: React.FC<BingoProps> = ({ coins, updateCoins, onGameStart }) => {
    const [cards, setCards] = useState<BingoCard[]>([]);
    const [calledNumbers, setCalledNumbers] = useState<Set<number>>(new Set());
    const [currentNumber, setCurrentNumber] = useState<number | null>(null);
    const [gameStatus, setGameStatus] = useState<GameStatus>(GameStatus.Idle);
    const [message, setMessage] = useState("Buy cards to start a new game!");
    
    const COST_PER_CARD = 25;
    const WIN_PRIZE = 250;
    
    const uncalledNumbers = useMemo(() => {
        const all = Array.from({length: 75}, (_, i) => i + 1);
        return all.filter(n => !calledNumbers.has(n));
    }, [calledNumbers]);
    
    const checkWin = useCallback((card: BingoCard, daubed: Set<number | 'FREE'>): boolean => {
      // Rows
      for (let i = 0; i < 5; i++) {
        if (card[i].every(num => daubed.has(num))) return true;
      }
      // Cols
      for (let i = 0; i < 5; i++) {
        if (card.every(row => daubed.has(row[i]))) return true;
      }
      // Diagonals
      if (card.every((row, idx) => daubed.has(row[idx]))) return true;
      if (card.every((row, idx) => daubed.has(row[4 - idx]))) return true;
      
      return false;
    }, []);

    useEffect(() => {
        if (gameStatus !== GameStatus.Playing) return;

        const interval = setInterval(() => {
            if (uncalledNumbers.length === 0) {
                setGameStatus(GameStatus.Idle);
                setMessage("All numbers called! Game over.");
                return;
            }
            const randomIndex = Math.floor(Math.random() * uncalledNumbers.length);
            const newNumber = uncalledNumbers[randomIndex];
            
            setCurrentNumber(newNumber);
            const newCalledNumbers = new Set(calledNumbers);
            newCalledNumbers.add(newNumber);
            setCalledNumbers(newCalledNumbers);
            
            const daubedWithFree = new Set(newCalledNumbers);
            daubedWithFree.add('FREE');
            
            for (const card of cards) {
                if(checkWin(card, daubedWithFree)) {
                    setGameStatus(GameStatus.Bingo);
                    setMessage(`BINGO! You won ${WIN_PRIZE} coins!`);
                    updateCoins(WIN_PRIZE);
                    break;
                }
            }
        }, 2000);

        return () => clearInterval(interval);
    }, [gameStatus, calledNumbers, cards, checkWin, updateCoins, uncalledNumbers]);

    const buyAndStartGame = (numCards: number) => {
        const cost = numCards * COST_PER_CARD;
        if (coins < cost) {
            setMessage("Not enough coins to buy cards!");
            return;
        }
        updateCoins(-cost);
        onGameStart?.();
        setCards(Array.from({ length: numCards }, generateBingoCard));
        setCalledNumbers(new Set());
        setCurrentNumber(null);
        setGameStatus(GameStatus.Playing);
        setMessage("Game started! Good luck!");
    };
    
    return (
        <div className="bg-brand-dark p-4 sm:p-6 rounded-2xl shadow-2xl max-w-7xl mx-auto flex flex-col items-center gap-6">
            <div className="w-full bg-gray-800 p-4 rounded-lg text-center">
                <h2 className="text-2xl font-bold text-brand-teal">{message}</h2>
                {gameStatus === GameStatus.Playing && currentNumber && (
                    <p className="text-4xl mt-2 font-black text-brand-gold animate-pulse">
                        {currentNumber}
                    </p>
                )}
                 {gameStatus === GameStatus.Bingo && (
                    <div className="text-5xl animate-bounce">🎉</div>
                 )}
            </div>
            
            {gameStatus === GameStatus.Idle && (
                <div className="flex flex-wrap justify-center gap-4">
                    {[1, 2, 3, 4].map(n => (
                        <button key={n} onClick={() => buyAndStartGame(n)} className="bg-brand-green text-brand-dark font-bold px-6 py-3 rounded-lg hover:bg-brand-teal transition-colors">
                            Play {n} Card{n > 1 ? 's' : ''} ({n * COST_PER_CARD} coins)
                        </button>
                    ))}
                </div>
            )}

            <div className="flex flex-wrap justify-center gap-6 w-full">
            {cards.map((card, cardIndex) => (
                <div key={cardIndex} className="min-w-[280px] max-w-sm flex-grow bg-gray-800 p-4 rounded-lg shadow-lg">
                    <div className="grid grid-cols-5 gap-1 text-center font-bold">
                        {['B', 'I', 'N', 'G', 'O'].map(letter => <div key={letter} className="text-brand-teal text-xl">{letter}</div>)}
                        {card.flat().map((num, numIndex) => {
                            const isDaubed = (num === 'FREE') || calledNumbers.has(num as number);
                            return (
                                <div key={numIndex} className={`w-12 h-12 sm:w-16 sm:h-16 flex items-center justify-center rounded-md text-lg sm:text-xl transition-all duration-300 ${isDaubed ? 'bg-brand-teal text-brand-dark scale-110' : 'bg-brand-bg text-brand-light'}`}>
                                    {num}
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}
            </div>
        </div>
    );
};

export default Bingo;