
export type NodeType = 'root' | 'category' | 'content';
export type Theme = 'light' | 'dark';

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface MapNode {
  id: string;
  type: NodeType;
  title: string;
  content?: string;
  image?: string;
  parentId?: string;
  position: { x: number; y: number };
  expanded: boolean;
  category?: string;
  sources?: GroundingSource[];
}

export interface User {
  name: string;
  email: string;
  avatar: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  image: string | null;
  nodes: MapNode[];
  createdAt: number;
}

export interface MindMapState {
  isAuthenticated: boolean;
  user: User | null;
  projects: Project[];
  currentProjectId: string | null;
  nodes: MapNode[];
  view: 'login' | 'projects' | 'upload' | 'generating' | 'canvas';
  productName: string;
  productDesc: string;
  productImage: string | null;
  zoom: number;
  offset: { x: number; y: number };
  theme: Theme;
}
