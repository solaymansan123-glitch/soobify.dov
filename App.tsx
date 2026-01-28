
import React, { useState, useCallback, useEffect } from 'react';
import { MindMapState, MapNode, Project, User, Theme, GroundingSource } from './types';
import { Canvas } from './components/Canvas';
import { generateMarketingMap } from './services/geminiService';
import { 
  auth, 
  googleProvider, 
  db, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  collection,
  doc,
  setDoc,
  getDocs,
  query,
  where,
  deleteDoc,
  orderBy
} from './services/firebaseService';
import { 
  Upload, 
  RefreshCcw, 
  LayoutGrid, 
  ArrowRight, 
  Plus, 
  Trash2, 
  ChevronLeft,
  LogOut,
  Fingerprint,
  Globe,
  Cpu,
  AlertTriangle,
  Zap,
  ShieldCheck,
  Cloud,
  CloudOff,
  Database,
  Activity,
  ArrowRightCircle,
  Sun,
  Moon,
  ExternalLink,
  Settings,
  Globe2,
  Copy,
  CheckCircle2,
  Lock,
  Terminal,
  Info,
  ShieldAlert
} from 'lucide-react';

const Logo = ({ size = "md" }: { size?: "sm" | "md" | "lg" }) => {
  const dimensions = size === "sm" ? "w-8 h-8" : size === "lg" ? "w-16 h-16" : "w-10 h-10";
  const fontSize = size === "sm" ? "text-lg" : size === "lg" ? "text-4xl" : "text-xl";
  const shadow = size === "sm" ? "shadow-[0_0_10px_rgba(130,217,88,0.2)]" : "shadow-[0_0_40px_rgba(130,217,88,0.3)]";
  
  return (
    <div className={`${dimensions} bg-[#82d958] rounded-2xl flex items-center justify-center text-white font-serif font-bold ${fontSize} ${shadow} select-none`}>
      S
    </div>
  );
};

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

const INITIAL_STATE: MindMapState = {
  isAuthenticated: false,
  user: null,
  projects: [],
  currentProjectId: null,
  nodes: [],
  view: 'login',
  productName: '',
  productDesc: '',
  productImage: null,
  zoom: 1,
  offset: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
  theme: (localStorage.getItem('mindmark_theme') as Theme) || 'light'
};

export default function App() {
  const [state, setState] = useState<MindMapState>(() => {
    const savedUser = localStorage.getItem('mindmark_user');
    let user = null;
    if (savedUser) {
        try { user = JSON.parse(savedUser); } catch (e) { user = null; }
    }
    return { ...INITIAL_STATE, user, isAuthenticated: !!user, view: user ? 'projects' : 'login' };
  });

  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [authError, setAuthError] = useState<{code: string, message: string, isConfigIssue: boolean, targetUrl?: string} | null>(null);

  useEffect(() => {
    const root = window.document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('mindmark_theme', state.theme);
  }, [state.theme]);

  const toggleTheme = () => {
    setState(prev => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  };

  const fetchProjects = useCallback(async (userEmail: string) => {
    if (userEmail === 'demo@mindmark.ai') {
      const saved = localStorage.getItem('mindmark_projects');
      if (saved) {
        try {
          setState(prev => ({ ...prev, projects: JSON.parse(saved) }));
        } catch (e) {
          console.error("Local storage parse error", e);
        }
      }
      return;
    }
    
    setIsSyncing(true);
    try {
      const q = query(collection(db, "projects"), where("owner", "==", userEmail), orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      const projects: Project[] = [];
      querySnapshot.forEach((doc) => {
        projects.push({ ...doc.data(), id: doc.id } as Project);
      });
      setState(prev => ({ ...prev, projects }));
    } catch (e) {
      console.warn("Cloud Fetch Failed:", e);
      const saved = localStorage.getItem('mindmark_projects');
      if (saved) setState(prev => ({ ...prev, projects: JSON.parse(saved) }));
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    if (state.user) {
      localStorage.setItem('mindmark_user', JSON.stringify(state.user));
      fetchProjects(state.user.email);
    } else {
      localStorage.removeItem('mindmark_user');
    }
  }, [state.user, fetchProjects]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser: any) => {
      if (firebaseUser) {
        const userData: User = {
          name: firebaseUser.displayName || 'Strategy Lead',
          email: firebaseUser.email || '',
          avatar: firebaseUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${firebaseUser.uid}`
        };
        setState(prev => ({ ...prev, isAuthenticated: true, user: userData, view: prev.view === 'login' ? 'projects' : prev.view }));
        setAuthError(null);
      } else {
        setState(prev => {
          if (prev.user?.email === 'demo@mindmark.ai') return prev;
          return { ...prev, isAuthenticated: false, user: null, view: 'login', currentProjectId: null, nodes: [] };
        });
      }
    });
    return () => unsubscribe();
  }, []);

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.error("Neural Sync Protocol Failure:", error);
      
      let errorMessage = "Cloud cluster handshake failed. Domain authorization required.";
      let isConfigIssue = false;
      let targetUrl = undefined;

      const projectId = auth.app.options.projectId;

      switch (error.code) {
        case 'auth/unauthorized-domain':
          errorMessage = `Domain '${window.location.hostname}' is not whitelisted. Cloud sync is currently disabled for this instance.`;
          isConfigIssue = true;
          targetUrl = `https://console.firebase.google.com/project/${projectId}/authentication/settings`;
          break;
        case 'auth/operation-not-allowed':
          errorMessage = "Login protocol blocked. Enable Google Provider in the Firebase Console.";
          isConfigIssue = true;
          targetUrl = `https://console.firebase.google.com/project/${projectId}/authentication/providers`;
          break;
        case 'auth/popup-closed-by-user':
          errorMessage = "Auth portal closed. Handshake interrupted.";
          break;
        default:
          errorMessage = error.message || "Cloud handshake failed. Neural protocol interrupt.";
      }
      
      setAuthError({ 
        code: error.code || 'SYNC_ERR', 
        message: errorMessage, 
        isConfigIssue, 
        targetUrl 
      });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const copyHostname = () => {
    const hostname = window.location.hostname;
    navigator.clipboard.writeText(hostname);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const enterNeuralBypass = () => {
    const mockUser: User = { 
      name: "Strategy Lead", 
      email: "demo@mindmark.ai", 
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=BypassCore" 
    };
    setState(prev => ({ ...prev, isAuthenticated: true, user: mockUser, view: 'projects' }));
    setAuthError(null);
  };

  const saveToCloud = async (project: Project) => {
    const currentLocal = localStorage.getItem('mindmark_projects');
    let projects = currentLocal ? JSON.parse(currentLocal) : [];
    const index = projects.findIndex((p: any) => p.id === project.id);
    if (index >= 0) projects[index] = project;
    else projects.unshift(project);
    localStorage.setItem('mindmark_projects', JSON.stringify(projects));

    if (!state.user || state.user.email === 'demo@mindmark.ai') return;
    
    setIsSyncing(true);
    try {
      await setDoc(doc(db, "projects", project.id), { ...project, owner: state.user.email });
    } catch (e) {
      console.error("Firestore Save Error:", e);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setState(prev => ({ ...prev, productImage: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const startGeneration = async () => {
    if (!state.productImage || !state.productName) return;
    setState(prev => ({ ...prev, view: 'generating' }));
    
    try {
      const data = await generateMarketingMap(state.productImage, state.productName, state.productDesc);
      
      const newNodes: MapNode[] = [];
      const rootPos = { x: 0, y: 0 };
      newNodes.push({ id: 'root', type: 'root', title: state.productName, content: state.productDesc, image: state.productImage, position: rootPos, expanded: true });

      data.categories.forEach((cat: any, i: number) => {
        const angle = (i / data.categories.length) * Math.PI * 2;
        const radius = 400;
        const catId = `cat-${i}`;
        newNodes.push({ id: catId, parentId: 'root', type: 'category', title: cat.title, position: { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius }, expanded: true });
        cat.contents.forEach((content: any, j: number) => {
          const subAngle = angle + (j - (cat.contents.length - 1) / 2) * 0.4;
          newNodes.push({ id: `content-${catId}-${j}`, parentId: catId, type: 'content', title: content.title, content: content.body, position: { x: Math.cos(angle) * radius + Math.cos(subAngle) * 250, y: Math.sin(angle) * radius + Math.sin(subAngle) * 250 }, expanded: false });
        });
      });

      const newProjectId = crypto.randomUUID();
      const newProject: Project = { id: newProjectId, name: state.productName, description: state.productDesc, image: state.productImage, nodes: newNodes, createdAt: Date.now() };
      
      await saveToCloud(newProject);
      setState(prev => ({ ...prev, projects: [newProject, ...prev.projects], currentProjectId: newProjectId, nodes: newNodes, view: 'canvas', offset: { x: window.innerWidth / 2, y: window.innerHeight / 2 } }));
    } catch (err) {
      alert("Synthesis interrupted. Check connectivity.");
      setState(prev => ({ ...prev, view: 'upload' }));
    }
  };

  const saveCurrentProject = async () => {
    if (!state.currentProjectId) return;
    const project = state.projects.find(p => p.id === state.currentProjectId);
    if (project) {
      const updatedProject = { ...project, nodes: state.nodes };
      await saveToCloud(updatedProject);
      setState(prev => ({ ...prev, projects: prev.projects.map(p => p.id === state.currentProjectId ? updatedProject : p) }));
    }
  };

  const deleteProject = useCallback(async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Permanently deconstruct this strategy architecture?')) return;
    
    const currentLocal = localStorage.getItem('mindmark_projects');
    if (currentLocal) {
      const projects = JSON.parse(currentLocal).filter((p: any) => p.id !== id);
      localStorage.setItem('mindmark_projects', JSON.stringify(projects));
    }

    if (state.user?.email !== 'demo@mindmark.ai') {
      setIsSyncing(true);
      try { await deleteDoc(doc(db, "projects", id)); } catch (e) { console.warn("Delete failed:", e); } finally { setIsSyncing(false); }
    }
    
    setState(prev => ({ ...prev, projects: prev.projects.filter(p => p.id !== id), ...(prev.currentProjectId === id ? { currentProjectId: null, nodes: [], view: 'projects' } : {}) }));
  }, [state.user]);

  const loadProject = (project: Project) => {
    setState(prev => ({ ...prev, view: 'canvas', currentProjectId: project.id, nodes: project.nodes, productName: project.name, productDesc: project.description, productImage: project.image, zoom: 1, offset: { x: window.innerWidth / 2, y: window.innerHeight / 2 } }));
  };

  const updateNode = useCallback((id: string, updates: Partial<MapNode>) => {
    setState(prev => ({ ...prev, nodes: prev.nodes.map(n => n.id === id ? { ...n, ...updates } : n) }));
  }, []);

  const handleLogout = async () => {
    localStorage.removeItem('mindmark_user');
    setState(prev => ({ ...prev, view: 'login', isAuthenticated: false, user: null }));
    try { await signOut(auth); } catch (e) { /* ignore */ }
  };

  if (state.view === 'login') {
    return (
      <div className="min-h-screen w-screen bg-[#F8FAFC] dark:bg-[#0f1012] flex items-center justify-center relative overflow-hidden transition-colors duration-300">
        <div className="absolute top-[-20%] left-[-15%] w-[60%] h-[60%] bg-[#82d958]/10 rounded-full blur-[180px] animate-pulse" />
        
        <div className="max-w-md w-full px-6 relative z-10">
          <div className="bg-white/80 dark:bg-[#1a1b1e]/60 backdrop-blur-3xl border border-zinc-200 dark:border-white/5 rounded-[48px] p-8 md:p-10 shadow-2xl space-y-10 text-center transition-colors">
            <div className="flex flex-col items-center space-y-6">
              <Logo size="lg" />
              <div className="space-y-2">
                <h1 className="text-4xl font-black tracking-tighter text-zinc-900 dark:text-white uppercase italic leading-none">MindMark AI</h1>
                <p className="text-zinc-500 dark:text-zinc-400 text-[10px] font-black uppercase tracking-[0.4em] opacity-80">Neural Strategic Protocol</p>
              </div>
            </div>

            <div className="space-y-5">
              {!authError?.isConfigIssue && (
                <button 
                  onClick={handleGoogleLogin}
                  disabled={isLoggingIn}
                  className="w-full h-16 bg-zinc-900 dark:bg-white text-white dark:text-black rounded-2xl font-black uppercase tracking-widest text-[11px] flex items-center justify-center gap-3 transition-all hover:bg-zinc-800 dark:hover:bg-zinc-100 active:scale-[0.98] disabled:opacity-50 shadow-xl group"
                >
                  {isLoggingIn ? (
                    <RefreshCcw size={20} className="animate-spin text-zinc-400" />
                  ) : (
                    <>
                      <GoogleIcon />
                      <span>Sync with Google Cloud</span>
                    </>
                  )}
                </button>
              )}

              {authError && (
                <div className={`p-6 rounded-3xl border flex flex-col gap-6 text-left animate-in fade-in slide-in-from-bottom-2 duration-500 ${
                  authError.isConfigIssue ? 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-900/20 shadow-[0_0_40px_rgba(217,119,6,0.25)]' : 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-900/20 shadow-[0_0_40px_rgba(220,38,38,0.25)]'
                }`}>
                  <div className="flex gap-4 items-start">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg ${
                      authError.isConfigIssue ? 'bg-amber-100 dark:bg-amber-900/20 text-amber-600 dark:text-amber-500' : 'bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-500'
                    }`}>
                      {authError.code === 'auth/unauthorized-domain' ? <ShieldAlert size={28} /> : <Terminal size={28} />}
                    </div>
                    <div className="space-y-1 flex-1">
                      <h4 className={`text-[11px] font-black uppercase tracking-widest flex items-center gap-2 ${
                        authError.isConfigIssue ? 'text-amber-700 dark:text-amber-400' : 'text-red-700 dark:text-red-400'
                      }`}>
                        {authError.code === 'auth/unauthorized-domain' ? 'Cloud Handshake Blocked' : 'Neural Protocol Alert'}
                      </h4>
                      <p className="text-[12px] text-zinc-600 dark:text-zinc-300 font-bold leading-relaxed pr-2">
                        {authError.message}
                      </p>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <button 
                      onClick={enterNeuralBypass}
                      className="w-full bg-zinc-900 dark:bg-brand text-white dark:text-black h-16 rounded-2xl text-[12px] font-black uppercase tracking-[0.2em] transition flex items-center justify-center gap-3 hover:opacity-90 active:scale-95 shadow-xl group"
                    >
                      <Zap size={20} className="animate-pulse" />
                      <span>Proceed in Local Bypass Mode</span>
                      <ArrowRightCircle size={20} className="group-hover:translate-x-1 transition" />
                    </button>
                    
                    <p className="text-[9px] text-center text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-[0.1em] leading-relaxed italic">
                      AI Mind-Mapping is fully operational. Strategy is saved to local storage.
                    </p>
                  </div>

                  {authError.code === 'auth/unauthorized-domain' && (
                    <div className="bg-white/60 dark:bg-black/40 p-5 rounded-2xl border border-amber-200/50 dark:border-amber-900/30 space-y-5">
                      <div className="flex items-center gap-2 text-amber-600 dark:text-amber-500">
                        <Settings size={14} strokeWidth={3} />
                        <span className="text-[10px] font-black uppercase tracking-widest">Administrative Fix Required:</span>
                      </div>
                      
                      <div className="grid grid-cols-1 gap-3">
                        <div className="space-y-1.5">
                           <span className="text-[9px] text-zinc-400 uppercase font-black tracking-tighter">1. Copy this Domain:</span>
                           <button 
                              onClick={copyHostname}
                              className="w-full h-12 bg-white dark:bg-zinc-900 border border-amber-200 dark:border-amber-900/50 text-zinc-900 dark:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition flex items-center justify-center gap-2 group hover:border-brand/50 shadow-sm active:scale-95"
                           >
                              {copied ? <CheckCircle2 size={14} className="text-brand" /> : <Copy size={14} />}
                              {copied ? 'Domain Copied' : window.location.hostname}
                           </button>
                        </div>

                        <div className="space-y-1.5">
                           <span className="text-[9px] text-zinc-400 uppercase font-black tracking-tighter">2. Add to Firebase Console:</span>
                           <a 
                              href={authError.targetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full h-12 bg-amber-600 text-white dark:bg-amber-500 dark:text-black rounded-xl text-[10px] font-black uppercase tracking-widest transition flex items-center justify-center gap-2 group hover:opacity-95 shadow-md active:scale-95"
                           >
                              Open Auth Settings
                              <ExternalLink size={14} />
                           </a>
                        </div>
                      </div>
                      
                      <div className="p-3 bg-amber-100/30 dark:bg-amber-500/5 rounded-xl border border-amber-200/20 flex gap-3">
                        <Info size={16} className="text-amber-600 shrink-0 mt-0.5" />
                        <p className="text-[9px] text-amber-800/80 dark:text-amber-400/80 font-bold leading-relaxed uppercase tracking-tight">
                          Paste hostname into "Authorized Domains" settings. This enables cloud database sync.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              {!authError && (
                <>
                  <div className="relative py-2">
                    <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-zinc-200 dark:border-white/5" /></div>
                    <div className="relative flex justify-center text-[9px] font-black uppercase tracking-[0.4em]"><span className="bg-[#F8FAFC] dark:bg-[#1c1d21] px-4 text-zinc-400 dark:text-zinc-600 font-bold">OR</span></div>
                  </div>

                  <button 
                    onClick={enterNeuralBypass} 
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/5 text-zinc-900 dark:text-white h-16 rounded-2xl font-black uppercase tracking-widest text-[11px] flex items-center justify-center gap-3 transition-all hover:bg-zinc-50 dark:hover:bg-zinc-800 active:scale-[0.98] group shadow-sm"
                  >
                    <Fingerprint size={20} className="text-brand opacity-60 group-hover:opacity-100 transition" />
                    <span>Neural Strategy Access (Guest)</span>
                  </button>
                </>
              )}
            </div>
          </div>
          <p className="mt-8 text-center text-zinc-400 dark:text-zinc-700 text-[10px] font-black uppercase tracking-[0.6em]">Protocol V3.2.9 • Intelligence Active</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-white dark:bg-[#0f1012] flex flex-col overflow-hidden transition-colors duration-300">
      <header className="flex items-center justify-between px-10 py-5 border-b border-zinc-100 dark:border-zinc-800 bg-white/80 dark:bg-[#0f1012]/95 backdrop-blur-3xl z-50 transition-colors">
        <div className="flex items-center gap-8">
          <button onClick={() => { saveCurrentProject(); setState(prev => ({ ...prev, view: 'projects' })); }} className="hover:scale-105 transition"><Logo size="sm" /></button>
          <div className="h-6 w-px bg-zinc-100 dark:bg-zinc-800" />
          <div className="flex flex-col">
            <span className="text-zinc-900 dark:text-white text-[10px] font-black uppercase tracking-widest italic">{state.view === 'projects' ? 'Strategy Terminal' : state.productName}</span>
            <span className="text-zinc-400 dark:text-zinc-600 text-[8px] font-bold uppercase tracking-[0.3em]">
              {state.view === 'projects' ? 'Project Hub' : 'Live Extraction'}
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          <button 
            onClick={toggleTheme}
            className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-500 dark:text-zinc-400 transition"
          >
            {state.theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>

          {state.view === 'canvas' && <button onClick={saveCurrentProject} className="h-11 px-8 bg-brand hover:bg-[#74c44e] text-black text-[10px] font-black uppercase tracking-[0.4em] rounded-xl transition shadow-lg">Commit Sync</button>}
          {state.view === 'projects' && <button onClick={() => setState(prev => ({ ...prev, view: 'upload', productName: '', productDesc: '', productImage: null }))} className="bg-zinc-900 dark:bg-brand hover:bg-zinc-800 dark:hover:bg-[#74c44e] text-white dark:text-black font-black uppercase tracking-[0.2em] text-[10px] h-11 px-6 rounded-xl flex items-center gap-2 transition shadow-md"><Plus size={16} /> New Intelligence</button>}
          
          <div className="flex items-center gap-4 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-800 rounded-xl px-4 py-2">
            <div className="flex items-center gap-3">
              <img src={state.user?.avatar} className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-white/5" alt="user" />
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-zinc-900 dark:text-white leading-tight italic uppercase tracking-tighter truncate max-w-[80px]">{state.user?.name.split(' ')[0]}</span>
                <span className="text-[8px] text-zinc-400 dark:text-zinc-600 font-bold uppercase tracking-widest">{state.user?.email === 'demo@mindmark.ai' ? 'Guest Bypass' : 'Sync Active'}</span>
              </div>
            </div>
            <button onClick={handleLogout} className="text-zinc-400 hover:text-red-500 transition ml-2"><LogOut size={16} /></button>
          </div>
        </div>
      </header>

      <main className="flex-1 relative">
        {state.view === 'projects' && (
          <div className="p-10 max-w-7xl mx-auto">
            {state.projects.length === 0 ? (
              <div className="h-[60vh] flex flex-col items-center justify-center text-center space-y-8">
                <div className="w-20 h-20 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-3xl flex items-center justify-center text-zinc-300 dark:text-zinc-700">
                  <LayoutGrid size={32} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-black text-zinc-900 dark:text-white uppercase italic">Hub Empty</h3>
                  <p className="text-zinc-400 dark:text-zinc-600 text-xs font-black uppercase tracking-widest">No active strategy extractions found.</p>
                </div>
                <button onClick={() => setState(prev => ({ ...prev, view: 'upload' }))} className="text-brand font-black uppercase text-[10px] tracking-[0.3em] flex items-center gap-2 hover:translate-x-1 transition">
                  Begin First Protocol <ArrowRight size={16} />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {state.projects.map(project => (
                  <div key={project.id} onClick={() => loadProject(project)} className="group bg-white dark:bg-[#1a1b1e] border border-zinc-100 dark:border-zinc-800/50 rounded-[32px] overflow-hidden cursor-pointer hover:border-brand/30 transition-all flex flex-col relative shadow-[0_4px_24px_-4px_rgba(0,0,0,0.05)] dark:shadow-2xl">
                    <div className="h-40 bg-zinc-50 dark:bg-zinc-900 relative overflow-hidden">
                      {project.image && <img src={project.image} className="w-full h-full object-cover transition duration-1000 group-hover:scale-110 grayscale-[0.2] group-hover:grayscale-0" alt={project.name} />}
                      <div className="absolute inset-0 bg-gradient-to-t from-white/90 dark:from-[#1a1b1e] to-transparent" />
                    </div>
                    <button onClick={(e) => deleteProject(project.id, e)} className="absolute top-4 right-4 w-10 h-10 bg-white/90 dark:bg-zinc-900/90 hover:bg-red-500 hover:text-white rounded-xl text-zinc-400 opacity-0 group-hover:opacity-100 transition shadow-lg flex items-center justify-center transform translate-y-2 group-hover:translate-y-0">
                      <Trash2 size={16} />
                    </button>
                    <div className="p-6">
                      <h3 className="text-zinc-900 dark:text-white font-black truncate uppercase italic tracking-tight text-md group-hover:text-brand transition">{project.name}</h3>
                      <div className="mt-6 flex justify-between items-center text-[9px] font-black text-zinc-400 dark:text-zinc-600 uppercase tracking-widest">
                        <span>{new Date(project.createdAt).toLocaleDateString()}</span>
                        <span className="bg-zinc-50 dark:bg-zinc-900 px-2 py-1 rounded-md border border-zinc-100 dark:border-zinc-800">{project.nodes.length} Clusters</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {state.view === 'upload' && (
          <div className="h-full flex flex-col items-center justify-center p-6 bg-canvas-grid transition-colors">
            <button onClick={() => setState(prev => ({ ...prev, view: 'projects' }))} className="absolute top-10 left-10 flex items-center gap-2 text-zinc-400 dark:text-zinc-700 hover:text-zinc-900 dark:hover:text-white transition font-black text-[10px] uppercase tracking-[0.4em]">
              <ChevronLeft size={18} /> Terminal
            </button>
            <div className="max-w-md w-full space-y-10 text-center">
              <div className="space-y-4">
                <h2 className="text-5xl font-black italic uppercase text-zinc-900 dark:text-white tracking-tighter">Extraction</h2>
                <p className="text-zinc-400 dark:text-zinc-600 text-[10px] font-black uppercase tracking-[0.5em]">Upload Product Intel</p>
              </div>
              <label className="block w-full aspect-square rounded-[48px] border-2 border-dashed border-zinc-200 dark:border-zinc-800 bg-white/40 dark:bg-zinc-900/40 backdrop-blur-xl hover:border-brand transition cursor-pointer overflow-hidden shadow-xl relative group">
                <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                {state.productImage ? (
                  <img src={state.productImage} className="w-full h-full object-cover transition duration-700 group-hover:scale-105" alt="p" />
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-zinc-300 dark:text-zinc-700 gap-4 group-hover:text-brand transition">
                    <Upload size={40} className="animate-bounce" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Feed Visual Data</span>
                  </div>
                )}
                {state.productImage && <div className="absolute inset-0 bg-white/40 dark:bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center"><p className="text-zinc-900 dark:text-white font-black text-[10px] uppercase tracking-widest">Replace Visual</p></div>}
              </label>
              <div className="space-y-4">
                <input placeholder="CAMPAIGN_ID" className="w-full h-14 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl px-6 text-zinc-900 dark:text-white text-xs font-black uppercase tracking-widest outline-none focus:border-brand shadow-sm text-center" value={state.productName} onChange={(e) => setState(prev => ({ ...prev, productName: e.target.value }))} />
                <button disabled={!state.productImage || !state.productName} onClick={startGeneration} className="w-full h-16 bg-zinc-900 dark:bg-brand hover:bg-zinc-800 dark:hover:bg-[#74c44e] text-white dark:text-black rounded-2xl font-black uppercase tracking-[0.4em] text-xs transition shadow-xl disabled:opacity-20 active:scale-95">Initialize Synthesis</button>
              </div>
            </div>
          </div>
        )}

        {state.view === 'generating' && (
          <div className="h-full flex flex-col items-center justify-center gap-10 bg-white dark:bg-[#0f1012] transition-colors">
            <div className="relative">
              <div className="absolute inset-0 bg-brand/10 blur-3xl animate-pulse" />
              <div className="animate-[spin_4s_linear_infinite] text-brand relative z-10"><Cpu size={64} /></div>
            </div>
            <div className="text-center space-y-4">
              <h3 className="text-4xl font-black italic uppercase text-zinc-900 dark:text-white tracking-tighter animate-pulse">Mapping Neural Clusters</h3>
              <p className="text-zinc-400 dark:text-zinc-600 text-[10px] font-black uppercase tracking-[0.8em]">Strategy synthesis in progress</p>
            </div>
            <div className="w-full max-w-sm h-1 bg-zinc-100 dark:bg-zinc-900 rounded-full overflow-hidden">
              <div className="h-full bg-brand animate-progress" />
            </div>
          </div>
        )}

        {state.view === 'canvas' && (
          <Canvas 
            nodes={state.nodes} zoom={state.zoom} offset={state.offset}
            onUpdateNode={(id, updates) => setState(prev => ({ ...prev, nodes: prev.nodes.map(n => n.id === id ? { ...n, ...updates } : n) }))}
            onDeleteNode={(id) => setState(prev => ({ ...prev, nodes: prev.nodes.filter(n => n.id !== id) }))} 
            onMoveNode={(id, dx, dy) => setState(prev => ({ ...prev, nodes: prev.nodes.map(n => n.id === id ? { ...n, position: { x: n.position.x + dx, y: n.position.y + dy } } : n) }))}
            onPan={(dx, dy) => setState(prev => ({ ...prev, offset: { x: prev.offset.x + dx, y: prev.offset.y + dy } }))} 
            onZoom={(delta, fx, fy) => {
              const factor = Math.pow(0.999, delta);
              const newZoom = Math.min(Math.max(state.zoom * factor, 0.1), 3);
              const x = fx || window.innerWidth/2; const y = fy || window.innerHeight/2;
              const wx = (x - state.offset.x) / state.zoom; const wy = (y - state.offset.y) / state.zoom;
              setState(prev => ({ ...prev, zoom: newZoom, offset: { x: x - wx * newZoom, y: y - wy * newZoom } }));
            }}
          />
        )}
      </main>

      <footer className="px-12 py-4 border-t border-zinc-100 dark:border-zinc-800 bg-white/95 dark:bg-[#0f1012]/95 flex justify-between items-center text-[9px] font-black text-zinc-400 dark:text-zinc-700 uppercase tracking-[0.5em] z-50 transition-colors">
        <div className="flex gap-10 items-center">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isSyncing ? 'bg-amber-500 animate-bounce' : 'bg-brand'} shadow-[0_0_8px_currentColor]`} />
            {isSyncing ? "Neural Sync..." : "Protocol Stable"}
          </div>
          {state.user?.email !== 'demo@mindmark.ai' ? (
            <span className="flex items-center gap-2 text-brand"><Cloud size={12} /> Sync Link Active</span>
          ) : (
            <span className="flex items-center gap-2 text-amber-600/60 dark:text-amber-500/40"><CloudOff size={12} /> Buffer Mode (Local)</span>
          )}
        </div>
        <div className="flex items-center gap-4 italic opacity-40 hover:opacity-100 transition">
           <Database size={10} /> {state.currentProjectId || 'TERMINAL_CORE'}
        </div>
      </footer>
    </div>
  );
}
