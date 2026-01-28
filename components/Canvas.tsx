
import React, { useState, useRef, useEffect } from 'react';
import { MapNode, NodeType } from '../types';
import { NodeComponent } from './Node';
import { Connection } from './Connection';

interface CanvasProps {
  nodes: MapNode[];
  zoom: number;
  offset: { x: number; y: number };
  onUpdateNode: (id: string, updates: Partial<MapNode>) => void;
  onDeleteNode: (id: string) => void;
  onMoveNode: (id: string, x: number, y: number) => void;
  onPan: (dx: number, dy: number) => void;
  onZoom: (delta: number, focalX?: number, focalY?: number) => void;
}

export const Canvas: React.FC<CanvasProps> = ({ 
  nodes, zoom, offset, onUpdateNode, onDeleteNode, onMoveNode, onPan, onZoom 
}) => {
  const [isPanning, setIsPanning] = useState(false);
  const [draggedNode, setDraggedNode] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.node-card')) return;
    setIsPanning(true);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      onPan(e.movementX, e.movementY);
    } else if (draggedNode) {
      onMoveNode(draggedNode, e.movementX / zoom, e.movementY / zoom);
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    setDraggedNode(null);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      onZoom(e.deltaY, e.clientX, e.clientY);
      e.preventDefault();
    } else {
      onPan(-e.deltaX, -e.deltaY);
    }
  };

  return (
    <div 
      ref={canvasRef}
      className="w-full h-full relative overflow-hidden mind-map-canvas select-none bg-white dark:bg-[#0f1012] transition-colors"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
    >
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: document.documentElement.classList.contains('dark') 
            ? 'radial-gradient(circle, #27272a 1.5px, transparent 1.5px)'
            : 'radial-gradient(circle, #e2e8f0 1.5px, transparent 1.5px)',
          backgroundSize: `${30 * zoom}px ${30 * zoom}px`,
          backgroundPosition: `${offset.x}px ${offset.y}px`
        }}
      />
      
      <div 
        style={{ 
          transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
        className="absolute"
      >
        <svg className="absolute overflow-visible pointer-events-none">
          {nodes.map(node => {
            if (!node.parentId) return null;
            const parent = nodes.find(n => n.id === node.parentId);
            if (!parent || !parent.expanded) return null;
            return (
              <Connection 
                key={`conn-${node.id}`}
                from={parent.position}
                to={node.position}
                parentType={parent.type}
              />
            );
          })}
        </svg>

        {nodes.map(node => {
          const isVisible = !node.parentId || nodes.find(n => n.id === node.parentId)?.expanded;
          if (!isVisible) return null;

          return (
            <NodeComponent
              key={node.id}
              node={node}
              onToggle={() => onUpdateNode(node.id, { expanded: !node.expanded })}
              onDelete={() => onDeleteNode(node.id)}
              onDragStart={() => setDraggedNode(node.id)}
              onContentUpdate={(val) => onUpdateNode(node.id, { content: val })}
            />
          );
        })}
      </div>

      <div className="absolute bottom-6 right-6 flex flex-col gap-3 pointer-events-none">
        <div className="bg-white/90 dark:bg-[#1a1b1e]/90 backdrop-blur-xl border border-zinc-200 dark:border-white/5 p-2 rounded-2xl flex gap-2 pointer-events-auto shadow-xl transition-colors">
          <button 
            onClick={() => onZoom(-100)} 
            className="w-10 h-10 flex items-center justify-center bg-zinc-50 dark:bg-zinc-800 border border-zinc-100 dark:border-white/5 rounded-xl text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-700 transition shadow-sm font-bold"
          >+</button>
          <div className="text-xs font-black text-zinc-900 dark:text-white flex items-center min-w-[3.5rem] justify-center italic">{Math.round(zoom * 100)}%</div>
          <button 
            onClick={() => onZoom(100)} 
            className="w-10 h-10 flex items-center justify-center bg-zinc-50 dark:bg-zinc-800 border border-zinc-100 dark:border-white/5 rounded-xl text-zinc-900 dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-700 transition shadow-sm font-bold"
          >-</button>
        </div>
        <div className="bg-white/80 dark:bg-[#1a1b1e]/80 backdrop-blur-xl border border-zinc-200 dark:border-white/5 px-5 py-3 rounded-2xl text-[10px] text-zinc-400 dark:text-zinc-600 font-black uppercase tracking-widest text-center shadow-lg transition-colors">
            Cmd + Wheel to Zoom • Drag Canvas
        </div>
      </div>
    </div>
  );
};
