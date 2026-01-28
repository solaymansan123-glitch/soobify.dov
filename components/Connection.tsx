
import React from 'react';
import { NodeType } from '../types';

interface ConnectionProps {
  from: { x: number; y: number };
  to: { x: number; y: number };
  parentType: NodeType;
}

export const Connection: React.FC<ConnectionProps> = ({ from, to, parentType }) => {
  const isDark = document.documentElement.classList.contains('dark');
  
  const fromX = from.x + (parentType === 'root' ? 144 : 112);
  const fromY = from.y + (parentType === 'root' ? 130 : 45);
  const toX = to.x;
  const toY = to.y + (parentType === 'category' ? 45 : 55);

  const dx = toX - fromX;
  const dy = toY - fromY;
  
  const midX = fromX + dx * 0.5;
  const path = `M ${fromX} ${fromY} C ${midX} ${fromY}, ${midX} ${toY}, ${toX} ${toY}`;

  return (
    <g>
      <path
        d={path}
        fill="none"
        stroke={isDark ? "rgba(130, 217, 88, 0.35)" : "rgba(130, 217, 88, 0.45)"}
        strokeWidth="3"
        className="connection-line"
      />
      <circle cx={fromX} cy={fromY} r="4" fill="#82d958" stroke={isDark ? "#1a1b1e" : "white"} strokeWidth="2" />
      <circle cx={toX} cy={toY} r="4" fill="#82d958" stroke={isDark ? "#1a1b1e" : "white"} strokeWidth="2" />
    </g>
  );
};
