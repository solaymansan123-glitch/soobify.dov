
import React, { useState } from 'react';
import { MapNode, GroundingSource } from '../types';
import { refineContentWithGrounding } from '../services/geminiService';
import { 
  Type, 
  Video, 
  Share2, 
  Mail, 
  Lightbulb, 
  ChevronRight, 
  ChevronDown,
  Edit2,
  Trash2,
  Target,
  Zap,
  ExternalLink,
  Loader2
} from 'lucide-react';

interface NodeProps {
  node: MapNode;
  onToggle: () => void;
  onDelete: () => void;
  onDragStart: () => void;
  onContentUpdate: (val: string, sources?: GroundingSource[]) => void;
}

const getIcon = (title: string) => {
  const t = title.toLowerCase();
  if (t.includes('ad')) return <Type size={18} />;
  if (t.includes('video')) return <Video size={18} />;
  if (t.includes('social')) return <Share2 size={18} />;
  if (t.includes('email')) return <Mail size={18} />;
  return <Target size={18} />;
};

export const NodeComponent: React.FC<NodeProps> = ({ node, onToggle, onDelete, onDragStart, onContentUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isRefining, setIsRefining] = useState(false);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isEditing || isRefining || (e.target as HTMLElement).closest('button')) return;
    onDragStart();
  };

  const handleRefine = async () => {
    const instruction = prompt("How should AI refine this content? (e.g., 'Make it more aggressive', 'Include recent market trends')");
    if (!instruction) return;

    setIsRefining(true);
    try {
      const result = await refineContentWithGrounding(node.content || '', instruction);
      onContentUpdate(result.text || node.content || '', result.sources);
    } catch (e) {
      alert("Refinement failed. Check connection.");
    } finally {
      setIsRefining(false);
    }
  };

  const renderContent = () => {
    switch (node.type) {
      case 'root':
        return (
          <div className="w-72 bg-white dark:bg-[#1a1b1e] border-2 border-brand rounded-[32px] overflow-hidden shadow-2xl dark:shadow-[0_24px_48px_-12px_rgba(130,217,88,0.15)] group relative transition-colors">
            {node.image && <img src={node.image} className="w-full h-48 object-cover border-b border-zinc-100 dark:border-white/5" alt="product" />}
            <div className="p-6">
              <input 
                value={node.title} 
                onChange={(e) => onContentUpdate(e.target.value)}
                className="bg-transparent text-zinc-900 dark:text-white font-black text-xl outline-none w-full italic tracking-tight"
              />
              <p className="text-zinc-400 dark:text-zinc-500 text-[11px] font-medium mt-2 line-clamp-2 leading-relaxed uppercase tracking-wider">{node.content}</p>
            </div>
            <button 
                onClick={(e) => { e.stopPropagation(); onToggle(); }}
                className="absolute -right-3 top-1/2 -translate-y-1/2 bg-brand rounded-full p-2 border-4 border-white dark:border-[#1a1b1e] hover:scale-110 transition shadow-xl z-10 text-white"
            >
                {node.expanded ? <ChevronDown size={16} strokeWidth={3} /> : <ChevronRight size={16} strokeWidth={3} />}
            </button>
          </div>
        );

      case 'category':
        return (
          <div className="w-56 bg-white dark:bg-[#1a1b1e] border border-zinc-200 dark:border-white/5 rounded-2xl p-5 shadow-lg hover:border-brand transition-all group relative">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-zinc-50 dark:bg-zinc-900/50 rounded-xl text-brand shadow-inner">
                {getIcon(node.title)}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-black text-zinc-900 dark:text-white truncate italic">{node.title}</h3>
                <span className="text-[9px] text-zinc-400 dark:text-zinc-600 font-black uppercase tracking-[0.2em]">Intel Cluster</span>
              </div>
              <button 
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
                className="p-1.5 text-zinc-300 dark:text-zinc-700 hover:text-red-500 transition active:scale-90 opacity-0 group-hover:opacity-100"
              >
                <Trash2 size={16} />
              </button>
            </div>
            <button 
                onClick={(e) => { e.stopPropagation(); onToggle(); }}
                className="absolute -right-3 top-1/2 -translate-y-1/2 bg-white dark:bg-[#1a1b1e] rounded-full p-1.5 border border-zinc-100 dark:border-white/5 text-zinc-400 dark:text-zinc-600 hover:bg-brand hover:text-white transition shadow-md z-10"
            >
                {node.expanded ? <ChevronDown size={14} strokeWidth={3} /> : <ChevronRight size={14} strokeWidth={3} />}
            </button>
          </div>
        );

      case 'content':
        return (
          <div className="w-80 bg-white dark:bg-[#1a1b1e] border border-zinc-100 dark:border-white/5 rounded-[24px] overflow-hidden shadow-2xl hover:border-brand/40 transition-all flex flex-col group/content">
            <div className="p-4 bg-zinc-50/50 dark:bg-zinc-900/30 border-b border-zinc-100 dark:border-white/5 flex justify-between items-center">
              <h4 className="text-[10px] font-black text-zinc-400 dark:text-zinc-600 uppercase tracking-[0.3em] truncate max-w-[50%]">{node.title}</h4>
              <div className="flex gap-1">
                <button 
                  onClick={(e) => { e.stopPropagation(); handleRefine(); }} 
                  disabled={isRefining}
                  className="p-2 text-brand hover:bg-brand/10 rounded-lg transition active:scale-90 disabled:opacity-30"
                  title="Refine with Neural Search"
                >
                  {isRefining ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); setIsEditing(!isEditing); }} 
                  className="p-2 text-zinc-300 dark:text-zinc-700 hover:text-zinc-900 dark:hover:text-white transition active:scale-90"
                >
                  <Edit2 size={14} />
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); onDelete(); }} 
                  className="p-2 text-zinc-300 dark:text-zinc-700 hover:text-red-500 transition active:scale-90"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            <div className="p-6 min-h-[120px] max-h-[350px] overflow-y-auto custom-scrollbar flex flex-col gap-4">
              {isEditing ? (
                <textarea 
                  className="w-full h-full min-h-[150px] bg-zinc-50 dark:bg-zinc-900/50 rounded-xl p-3 text-sm text-zinc-700 dark:text-zinc-300 outline-none resize-none leading-relaxed border border-zinc-100 dark:border-white/5 focus:border-brand transition"
                  value={node.content}
                  onChange={(e) => onContentUpdate(e.target.value)}
                  autoFocus
                />
              ) : (
                <p className="text-[13px] text-zinc-600 dark:text-zinc-400 font-medium leading-relaxed whitespace-pre-wrap">{node.content}</p>
              )}
              
              {node.sources && node.sources.length > 0 && (
                <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-white/5 space-y-2">
                  <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest block mb-2">Intelligence Sources</span>
                  <div className="flex flex-wrap gap-2">
                    {node.sources.map((source, idx) => (
                      <a 
                        key={idx} 
                        href={source.uri} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-2 py-1 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/5 rounded-md text-[9px] text-zinc-500 hover:text-brand transition max-w-full overflow-hidden"
                      >
                        <ExternalLink size={10} className="shrink-0" />
                        <span className="truncate">{source.title}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
    }
  };

  return (
    <div 
      className={`absolute node-card cursor-grab active:cursor-grabbing transition-transform`}
      style={{ left: node.position.x, top: node.position.y }}
      onMouseDown={handleMouseDown}
    >
      {renderContent()}
    </div>
  );
};
