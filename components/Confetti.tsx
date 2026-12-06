import React from 'react';

interface ConfettiPieceProps {
  delay: number;
  color: string;
  left: string;
  top: string;
}

const ConfettiPiece: React.FC<ConfettiPieceProps> = ({ delay, color, left, top }) => (
  <div
    className="absolute w-2 h-2 rounded-full"
    style={{
      backgroundColor: color,
      animation: `confetti-drop 2s ${delay}s forwards ease-out`,
      left: left,
      top: top,
    }}
  ></div>
);

const Confetti: React.FC = () => {
  const colors = ['#f6e05e', '#4fd1c5', '#68d391', '#f7fafc', '#ff5733', '#8e44ad']; // Added more vibrant colors
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-10">
      {Array.from({ length: 80 }).map((_, i) => ( // Increased confetti count
        <ConfettiPiece
          key={i}
          delay={i * 0.03} // Faster sequence
          color={colors[Math.floor(Math.random() * colors.length)]}
          left={`${Math.random() * 100}%`}
          top={`${Math.random() * -30}%`} // Start higher
        />
      ))}
    </div>
  );
};

export default Confetti;