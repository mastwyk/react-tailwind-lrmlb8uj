import React, { useState, useRef, useEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import './style.css';
import { Plus, X, Music, Clock, Trash2, Palette, Printer, ArrowLeft, Activity, Edit3, Save, FileText, MoreVertical, Layout, Eye, Settings, Minus, FolderOpen, Link as LinkIcon, Check, Share2, Copy, GripVertical, Droplet, RefreshCw, AlertTriangle } from 'lucide-react';

// --- HELPER: GET PROJECT ID ---
const getProjectID = () => {
  if (typeof window === 'undefined') return 'server';
  return window.location.hostname.split('.')[0];
};
const PROJECT_ID = getProjectID();

// --- Constants & Helper Functions ---

const MUSICAL_KEYS = [
  'C', 'Cm', 'C#', 'Db', 'D', 'Dm', 'Eb', 'E', 'Em', 'F', 'Fm', 
  'F#', 'Gb', 'G', 'Gm', 'Ab', 'A', 'Am', 'Bb', 'B', 'Bm'
];

const MOODS = {
  chill:      { label: 'Chill',      intensity: 0.05 }, 
  acoustic:   { label: 'Acoustic',   intensity: 0.15 }, 
  romantic:   { label: 'Romantic',   intensity: 0.25 },
  neutral:    { label: 'Neutral',    intensity: 0.35 },
  happy:      { label: 'Happy',      intensity: 0.50 }, 
  party:      { label: 'Party',      intensity: 0.65 },
  moody:      { label: 'Moody',      intensity: 0.75 },
  hype:       { label: 'Hype',       intensity: 0.85 },
  aggressive: { label: 'Aggressive', intensity: 1.00 }, 
};

const DEFAULT_MOOD = 'neutral';

// --- THEME CONFIGURATION ---
const THEME_PALETTES = {
  default: [ // Fire
    { pct: 0.0, color: { r: 255, g: 215, b: 0 } },    
    { pct: 0.4, color: { r: 255, g: 140, b: 0 } },    
    { pct: 0.7, color: { r: 220, g: 20,  b: 60 } },   
    { pct: 1.0, color: { r: 80,  g: 0,   b: 20 } }    
  ],
  blue: [ // Ice
    { pct: 0.0, color: { r: 200, g: 255, b: 255 } },    
    { pct: 0.4, color: { r: 100, g: 200, b: 255 } },    
    { pct: 0.7, color: { r: 0,   g: 100, b: 200 } },   
    { pct: 1.0, color: { r: 0,   g: 20,  b: 80 } }    
  ],
  pink: [ // Neon
    { pct: 0.0, color: { r: 255, g: 200, b: 220 } },    
    { pct: 0.4, color: { r: 255, g: 100, b: 180 } },    
    { pct: 0.7, color: { r: 180, g: 0,   b: 140 } },   
    { pct: 1.0, color: { r: 60,  g: 0,   b: 60 } }    
  ]
};

const getIntensityColor = (intensity, theme) => {
  if (theme === 'contrast') {
    return { bg: 'white', text: 'black', border: '1px solid #e5e7eb' };
  }

  const stops = THEME_PALETTES[theme] || THEME_PALETTES.default;
  let lower = stops[0];
  let upper = stops[stops.length - 1];

  for (let i = 0; i < stops.length - 1; i++) {
    if (intensity >= stops[i].pct && intensity <= stops[i+1].pct) {
      lower = stops[i];
      upper = stops[i+1];
      break;
    }
  }

  const range = upper.pct - lower.pct;
  const rangePct = (intensity - lower.pct) / range;
  const pctLower = 1 - rangePct;
  const pctUpper = rangePct;

  const r = Math.round(lower.color.r * pctLower + upper.color.r * pctUpper);
  const g = Math.round(lower.color.g * pctLower + upper.color.g * pctUpper);
  const b = Math.round(lower.color.b * pctLower + upper.color.b * pctUpper);

  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const textColor = luminance > 0.5 ? 'black' : 'white';

  return { bg: `rgb(${r}, ${g}, ${b})`, text: textColor, border: 'none' };
};

const parseDuration = (str) => {
  if (!str) return 0;
  if (str.includes(':')) {
    const [m, s] = str.split(':').map(Number);
    return (m || 0) * 60 + (s || 0);
  }
  const val = parseFloat(str);
  return isNaN(val) ? 0 : val * 60;
};

const formatTimeCompact = (totalSeconds) => {
  if (!totalSeconds && totalSeconds !== 0) return '0:00';
  const m = Math.floor(totalSeconds / 60);
  const s = Math.round(totalSeconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const formatDetailLine = (stats) => {
  const mainText = `${stats.mainCount} Songs • ${formatTimeCompact(stats.mainDuration)}`;
  if (stats.encoreCount > 0) {
    return `${mainText} + ${formatTimeCompact(stats.encoreDuration)}`;
  }
  return mainText;
};

// --- Initial Data ---
const INITIAL_ITEMS = [
    { id: '1', title: 'Livin’ on Gold Street', key: 'G', duration: '3:20', mood: 'happy', bpm: '118', notes: 'Start with chorus acapella' },
    { id: '2', title: 'One of those things', key: 'Am', duration: '3:30', mood: 'acoustic', bpm: '94', notes: '' },
    { id: '3', title: 'Linger on my lips', key: 'F', duration: '3:10', mood: 'romantic', bpm: '82', notes: 'Capo 2' },
    { id: '4', title: 'Helplessly Hoping', key: 'C', duration: '3:20', mood: 'chill', bpm: '76' },
    { id: '5', title: 'Video Games', key: 'F#', duration: '4:10', mood: 'moody', bpm: '68' },
    { id: '6', title: 'Drive', key: 'A', duration: '3:50', mood: 'chill', bpm: '90' },
    { id: '7', title: 'The Rest', key: 'Em', duration: '3:10', mood: 'neutral', bpm: '105' },
    { id: '8', title: 'Not up for making up', key: 'D', duration: '3:10', mood: 'hype', bpm: '128' },
    { id: '9', title: 'Quit your coming round', key: 'Bm', duration: '4:20', mood: 'aggressive', bpm: '140' },
    { id: '10', title: 'Golden Firelight', key: 'E', duration: '4:00', mood: 'happy', bpm: '112' },
    { id: '11', title: 'Breathe', key: 'C', duration: '3:50', mood: 'acoustic', bpm: '85' },
    { id: 'divider-1', isDivider: true }, 
    { id: '12', title: 'Leave a little something', key: 'G', duration: '4:20', mood: 'party', bpm: '124' },
    { id: '13', title: 'Speed of the sound of loneliness', key: 'D', duration: '3:20', mood: 'chill', bpm: '98' },
    { id: '14', title: 'Devil I Know', key: 'Am', duration: '3:15', mood: 'hype', bpm: '132' },
    { id: '15', title: 'San Francisco', key: 'F', duration: '4:30', mood: 'chill', bpm: '108' },
    { id: '16', title: 'Forever’s only holding on', key: 'Bb', duration: '3:40', mood: 'moody', bpm: '72' },
];

const SetlistAppV2 = () => {
  const [gigName, setGigName] = useState('My Setlist');
  const [items, setItems] = useState(INITIAL_ITEMS);
  const [currentTheme, setCurrentTheme] = useState('default'); 
  const [isLoaded, setIsLoaded] = useState(false);

  const [isEditMode, setIsEditMode] = useState(false); 
  const [isPrintView, setIsPrintView] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false); 
  const [newItemText, setNewItemText] = useState(''); 
  
  const [windowHeight, setWindowHeight] = useState(800);
  const [editingItem, setEditingItem] = useState(null); 

  const dragItemRef = useRef(null);
  const [reorderOffset, setReorderOffset] = useState(0);
  const [dragIndex, setDragIndex] = useState(null);

  const [draggingId, setDraggingId] = useState(null);
  const [swipedId, setSwipedId] = useState(null);
  const [swipeOffset, setSwipeOffset] = useState(0);

  // --- DEV TOOLS: FORCE RELOAD ---
  const forceReload = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('t', Date.now());
    window.location.href = url.toString();
  };

  // --- Persistence & Sharing Logic ---
  useEffect(() => {
    if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const sharedData = params.get('data');
        const sharedName = params.get('name');
        
        const savedTheme = localStorage.getItem('setlist_theme');
        if (savedTheme) setCurrentTheme(savedTheme);

        if (sharedData) {
            try {
                const parsedItems = JSON.parse(atob(sharedData));
                setItems(parsedItems);
                if (sharedName) setGigName(decodeURIComponent(sharedName));
                setIsLoaded(true);
                return;
            } catch (e) {
                console.error("Failed to parse shared data", e);
            }
        }
        const savedItems = localStorage.getItem('setlist_items');
        const savedName = localStorage.getItem('setlist_name');
        if (savedItems) setItems(JSON.parse(savedItems));
        if (savedName) setGigName(savedName);
        setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (isLoaded) {
        localStorage.setItem('setlist_items', JSON.stringify(items));
        localStorage.setItem('setlist_name', gigName);
        localStorage.setItem('setlist_theme', currentTheme);
    }
  }, [items, gigName, currentTheme, isLoaded]);

  // --- SHARE LOGIC ---
  const handleShare = async () => {
      const dataString = btoa(JSON.stringify(items));
      const url = `${window.location.origin}${window.location.pathname}?data=${dataString}&name=${encodeURIComponent(gigName)}`;

      if (navigator.share) {
        try {
          await navigator.share({
            title: gigName,
            text: `Setlist: ${gigName}`,
            url: url,
          });
          setMenuOpen(false);
        } catch (err) {
          if (err.name !== 'AbortError') {
             console.error("Share failed, falling back to clipboard", err);
             fallbackCopy(url);
          }
        }
      } else {
        fallbackCopy(url);
      }
  };

  const fallbackCopy = (text) => {
    navigator.clipboard.writeText(text).then(() => {
        alert("Link copied to clipboard! (Share sheet not available)");
        setMenuOpen(false);
    }).catch(err => {
        alert("Could not copy link. Please manually copy the URL.");
    });
  }

  const handlePaste = async (field) => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setEditingItem(prev => ({ ...prev, [field]: text }));
      } else {
        alert("Clipboard is empty or access denied.");
      }
    } catch (err) {
      console.error('Failed to read clipboard contents: ', err);
      alert("Could not access clipboard. Please paste manually.");
    }
  };

  const timeStats = useMemo(() => {
    let mainDuration = 0;
    let mainCount = 0;
    let encoreDuration = 0;
    let encoreCount = 0;
    let passedDivider = false;

    items.forEach(item => {
      if (item.isDivider) {
        passedDivider = true;
        return;
      }
      const duration = parseDuration(item.duration);
      if (!passedDivider) {
        mainDuration += duration;
        mainCount++;
      } else {
        encoreDuration += duration;
        encoreCount++;
      }
    });

    return { mainDuration, mainCount, encoreDuration, encoreCount };
  }, [items]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
        setWindowHeight(window.innerHeight);
        const handleResize = () => setWindowHeight(window.innerHeight);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }
  }, []);

  const headerHeight = isEditMode ? 160 : 100; 
  
  const rowHeight = useMemo(() => {
    if (isPrintView) return 'auto';
    if (!isEditMode && items.length > 0) {
      const availableHeight = windowHeight - headerHeight;
      return Math.max(40, availableHeight / items.length); 
    }
    return 60; 
  }, [isEditMode, windowHeight, items.length, isPrintView, headerHeight]);

  const addItem = (e) => {
    e.preventDefault();
    if (!newItemText.trim()) return;
    const newItem = {
      id: Date.now().toString(),
      title: newItemText,
      key: 'C',
      duration: '',
      bpm: '120',
      mood: DEFAULT_MOOD,
      notes: ''
    };
    const dividerIndex = items.findIndex(i => i.isDivider);
    if (dividerIndex !== -1) {
      const newItems = [...items];
      newItems.splice(dividerIndex, 0, newItem);
      setItems(newItems);
    } else {
      setItems([...items, newItem]);
    }
    setNewItemText('');
  };

  const deleteItem = (id) => {
    setItems(items.filter(item => item.id !== id));
    setSwipedId(null);
    setSwipeOffset(0);
  };

  const updateItem = (id, field, value) => {
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const startEditing = (item) => {
    setEditingItem({ ...item }); 
    setSwipedId(null);
  };

  const saveEditing = () => {
    if (editingItem) {
      setItems(items.map(i => i.id === editingItem.id ? editingItem : i));
      setEditingItem(null);
    }
  };

  const toggleEditMode = () => {
    setIsEditMode(!isEditMode);
    setMenuOpen(false); 
  };

  const handlePrintView = () => {
      setIsPrintView(true);
      setMenuOpen(false);
  }

  // --- Pointer Logic (Original Manual Drag) ---
  const handlePointerDown = (e, index, id, isHandle = false) => {
    if (!isEditMode) return; 
    if (isPrintView || editingItem) return; 
    if (['INPUT', 'SELECT', 'BUTTON', 'TEXTAREA'].includes(e.target.tagName)) return;

    if (isHandle) {
        e.preventDefault(); 
        const startX = e.clientX;
        const startY = e.clientY;
        dragItemRef.current = { startX, startY, index, id, initialSwipeOffset: 0, isReorder: true };
        setDraggingId(id);
        setDragIndex(index);
        setSwipedId(null);
        setSwipeOffset(0);
        document.body.style.userSelect = 'none';
        document.body.style.overflow = 'hidden';
        return;
    }

    if (swipedId && swipedId !== id) {
      setSwipedId(null);
      setSwipeOffset(0);
      return;
    }

    const startX = e.clientX;
    const startY = e.clientY;
    dragItemRef.current = { startX, startY, index, id, initialSwipeOffset: (swipedId === id) ? -100 : 0, isReorder: false };
  };

  const handlePointerMove = (e) => {
    if (!dragItemRef.current || isPrintView || editingItem || !isEditMode) return;

    const currentX = e.clientX;
    const currentY = e.clientY;
    const deltaX = currentX - dragItemRef.current.startX;
    const deltaY = currentY - dragItemRef.current.startY;

    if (dragItemRef.current.isReorder) {
      e.preventDefault();
      setReorderOffset(deltaY);
      const h = typeof rowHeight === 'number' ? rowHeight : 60;
      const movedRows = Math.round(deltaY / h);
      const newIndex = Math.max(0, Math.min(items.length - 1, dragItemRef.current.index + movedRows));
      if (newIndex !== dragIndex) setDragIndex(newIndex);
      return;
    }

    if (!dragItemRef.current.isReorder) {
        if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 5) return; 
        e.preventDefault(); 
        let newOffset = dragItemRef.current.initialSwipeOffset + deltaX;
        newOffset = Math.min(0, Math.max(-120, newOffset));
        if (swipedId !== dragItemRef.current.id && newOffset < -5) setSwipedId(dragItemRef.current.id);
        if (swipedId === dragItemRef.current.id || newOffset < -5) setSwipeOffset(newOffset);
    }
  };

  const handlePointerUp = (e) => {
    if (dragItemRef.current) {
        if (dragItemRef.current.isReorder && draggingId) {
            if (dragIndex !== null) {
                const oldIndex = dragItemRef.current.index;
                const newIndex = dragIndex;
                if (oldIndex !== newIndex) {
                    const newItems = [...items];
                    const [movedItem] = newItems.splice(oldIndex, 1);
                    newItems.splice(newIndex, 0, movedItem);
                    setItems(newItems);
                }
            }
            setDraggingId(null);
            setReorderOffset(0);
            setDragIndex(null);
        } else if (!dragItemRef.current.isReorder && swipedId) {
            if (swipeOffset < -60) setSwipeOffset(-100);
            else { setSwipedId(null); setSwipeOffset(0); }
        }
        
        document.body.style.userSelect = '';
        document.body.style.overflow = '';
        dragItemRef.current = null;
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [draggingId, dragIndex, items, swipedId, swipeOffset, isPrintView, rowHeight, editingItem, isEditMode]);

  const itemIsDivider = (id) => items.find(i => i.id === id)?.isDivider;

  // --- Render ---

  const appBg = currentTheme === 'contrast' ? 'bg-white' : 'bg-black';
  const appText = currentTheme === 'contrast' ? 'text-black' : 'text-white';
  
  const printSheetClass = isPrintView
    ? "bg-white text-black w-[210mm] min-h-[297mm] shadow-2xl p-10 mx-auto box-border"
    : "w-full h-full flex flex-col";

  const containerClass = isPrintView 
    ? "min-h-screen bg-gray-100 flex justify-center items-start pt-8 pb-32" 
    : `h-[100dvh] ${appBg} ${appText} font-sans selection:bg-white selection:text-black touch-none flex flex-col overflow-hidden`;

  if (!isLoaded) return <div className="h-screen bg-black" />;

  return (
    <>
      <style>
        {`
          @media print {
            @page { size: A4; margin: 10mm; }
            body { -webkit-print-color-adjust: exact; background: white !important; }
            .no-print { display: none !important; }
            .print-reset { 
              background: white !important; color: black !important; 
              width: 100% !important; max-width: none !important; height: auto !important; 
              margin: 0 !important; padding: 0 !important; box-shadow: none !important; overflow: visible !important; 
            }
            input { border: none !important; background: transparent !important; }
            ::placeholder { color: transparent !important; }
            input[type=number]::-webkit-inner-spin-button, input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
          }
        `}
      </style>

      {!isPrintView && (
        <div className="fixed top-0 left-0 w-full flex justify-center pointer-events-none z-50 no-print">
           <button onClick={forceReload} className="pointer-events-auto bg-black/10 backdrop-blur-md px-2 py-0.5 rounded-b-lg text-[8px] font-mono text-gray-500 hover:text-white hover:bg-red-900/50 transition-colors" title="Force Reload">
              ID: {PROJECT_ID}
           </button>
        </div>
      )}

      {/* EDIT MODAL */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-gray-900 text-white flex flex-col overflow-y-auto no-print">
          {/* UPDATED HEADER WITH SAVE BUTTON */}
          <div className="sticky top-0 bg-gray-900 border-b border-gray-800 p-4 flex justify-between items-center z-10">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Edit3 size={20} className="text-blue-400"/> Edit Song
            </h2>
            <div className="flex items-center gap-3">
               <button 
                 onClick={saveEditing}
                 className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 shadow-lg"
               >
                 <Save size={16} /> Save
               </button>
               <button 
                 onClick={() => setEditingItem(null)}
                 className="p-2 hover:bg-gray-800 rounded-full transition-colors text-gray-400"
               >
                 <X size={24} />
               </button>
            </div>
          </div>

          <div className="p-6 max-w-2xl mx-auto w-full space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-wider text-gray-500 font-bold">Song Title</label>
                <input
                  value={editingItem.title}
                  onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                  className="w-full bg-gray-800 border-none rounded-lg p-4 text-2xl font-bold focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter song name..."
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-wider text-gray-500 font-bold">Short Note / Cue</label>
                <input
                  value={editingItem.notes || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, notes: e.target.value })}
                  className="w-full bg-gray-800 border-none rounded-lg p-3 text-sm font-normal text-gray-300 focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. 'Start acapella', 'Capo 2', 'Opening line...'"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-wider text-gray-500 font-bold">Key</label>
                <select
                  value={editingItem.key}
                  onChange={(e) => setEditingItem({ ...editingItem, key: e.target.value })}
                  className="w-full bg-gray-800 border-none rounded-lg p-3 font-bold text-center appearance-none"
                >
                  {MUSICAL_KEYS.map(k => <option key={k} value={k}>{k}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-wider text-gray-500 font-bold">BPM</label>
                <input
                  type="number"
                  value={editingItem.bpm}
                  onChange={(e) => setEditingItem({ ...editingItem, bpm: e.target.value })}
                  className="w-full bg-gray-800 border-none rounded-lg p-3 font-bold text-center"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-wider text-gray-500 font-bold">Time</label>
                <input
                  value={editingItem.duration}
                  onChange={(e) => setEditingItem({ ...editingItem, duration: e.target.value })}
                  className="w-full bg-gray-800 border-none rounded-lg p-3 font-bold text-center"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-wider text-gray-500 font-bold">Mood Intensity</label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                {Object.entries(MOODS).map(([key, data]) => {
                  const intensity = data.intensity;
                  const colorObj = getIntensityColor(intensity, currentTheme);
                  const isSelected = editingItem.mood === key;
                  return (
                    <button
                      key={key}
                      onClick={() => setEditingItem({ ...editingItem, mood: key })}
                      className={`h-12 rounded-lg flex items-center justify-center text-xs font-bold transition-all border-2 ${isSelected ? 'border-white scale-105' : 'border-transparent opacity-60 hover:opacity-100'}`}
                      style={{ 
                        backgroundColor: colorObj.bg, 
                        color: colorObj.text,
                        border: isSelected ? '2px solid white' : (colorObj.border !== 'none' ? colorObj.border : '2px solid transparent') 
                      }}
                    >
                      {data.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-wider text-gray-500 font-bold flex items-center gap-2">
                  <Music size={14} /> Audio Link (Spotify / Dropbox)
                </label>
                <div className="flex gap-2">
                  <input
                    value={editingItem.audioLink || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, audioLink: e.target.value })}
                    className="flex-grow bg-gray-800 border-none rounded-lg p-3 text-sm text-blue-300 placeholder-gray-600 truncate"
                    placeholder="Paste link here..."
                  />
                  <button onClick={() => handlePaste('audioLink')} className="bg-gray-800 hover:bg-gray-700 text-blue-400 px-4 rounded-lg transition-colors flex items-center gap-2 font-bold text-xs uppercase whitespace-nowrap">
                    <LinkIcon size={16} /> Paste
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                 <label className="text-xs uppercase tracking-wider text-gray-500 font-bold flex items-center gap-2">
                  <FileText size={14} /> Chart Link (Drive / Dropbox PDF)
                </label>
                <div className="flex gap-2">
                  <input
                    value={editingItem.chartLink || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, chartLink: e.target.value })}
                    className="flex-grow bg-gray-800 border-none rounded-lg p-3 text-sm text-blue-300 placeholder-gray-600 truncate"
                    placeholder="Paste link here..."
                  />
                  <button onClick={() => handlePaste('chartLink')} className="bg-gray-800 hover:bg-gray-700 text-blue-400 px-4 rounded-lg transition-colors flex items-center gap-2 font-bold text-xs uppercase whitespace-nowrap">
                    <LinkIcon size={16} /> Paste
                  </button>
                </div>
              </div>
            </div>
            
            <div className="space-y-2 h-40 flex flex-col">
              <label className="text-xs uppercase tracking-wider text-gray-500 font-bold">Full Lyrics / Extended Notes</label>
              <textarea
                value={editingItem.lyrics || ''}
                onChange={(e) => setEditingItem({ ...editingItem, lyrics: e.target.value })}
                className="flex-grow w-full bg-gray-800 border-none rounded-lg p-4 font-mono text-sm leading-relaxed resize-none focus:ring-2 focus:ring-blue-500"
                placeholder="Type full lyrics or long notes here (not shown in list)..."
              />
            </div>
          </div>
        </div>
      )}

      {/* MAIN APP */}
      <div className={isPrintView ? "min-h-screen bg-gray-100 print-reset" : containerClass}>
        <div className={isPrintView ? `print-reset ${printSheetClass}` : "w-full h-full flex flex-col"}>
          
          {/* HEADER */}
          {isPrintView ? (
            <div className="mb-4 border-b-2 border-black pb-2">
              <h1 className="text-2xl font-bold mb-1 uppercase tracking-wider">{gigName}</h1>
              <div className="text-xs font-mono text-gray-500 uppercase tracking-wide">
                {formatDetailLine(timeStats)}
              </div>
            </div>
          ) : (
            <div className={`${currentTheme === 'contrast' ? 'bg-white border-gray-300' : 'bg-black border-gray-900'} sticky top-0 z-20 pt-6 pb-2 border-b shadow-2xl flex-shrink-0 transition-all flex justify-between items-start`}>
              <div className="px-4 flex-grow min-w-0">
                <input
                  value={gigName}
                  readOnly={!isEditMode}
                  onChange={(e) => setGigName(e.target.value)}
                  className={`text-3xl font-bold tracking-tighter ${currentTheme === 'contrast' ? 'text-black' : 'text-white'} bg-transparent border-none focus:outline-none focus:ring-0 w-full p-0 mb-1 ${!isEditMode && 'cursor-default pointer-events-none'}`}
                  placeholder="Gig Name"
                />
                <div className="flex items-center text-sm font-medium text-gray-500 mb-4 font-mono">
                 {formatDetailLine(timeStats)}
                </div>
                {isEditMode && (
                  <form onSubmit={addItem} className="relative mb-2">
                    <input
                      type="text"
                      value={newItemText}
                      onChange={(e) => setNewItemText(e.target.value)}
                      placeholder="Add next song..."
                      className={`w-full ${currentTheme === 'contrast' ? 'bg-gray-100 text-black border-gray-300' : 'bg-gray-900 text-white border-gray-800'} pl-4 pr-12 py-3 rounded-lg border focus:outline-none focus:border-gray-600 transition-colors placeholder-gray-600`}
                    />
                    <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-gray-800 rounded-md text-gray-400 hover:text-white hover:bg-gray-700 transition-all">
                      <Plus size={20} />
                    </button>
                  </form>
                )}
              </div>

              {/* --- TOP RIGHT BUTTONS --- */}
              <div className="px-4 relative">
                 {isEditMode ? (
                   <button
                    onClick={toggleEditMode}
                    className="bg-green-600 hover:bg-green-500 text-white p-3 rounded-full shadow-lg transition-all active:scale-95"
                  >
                    <Check size={24} />
                  </button>
                 ) : (
                   <div className="relative">
                      <button
                        onClick={() => setMenuOpen(!menuOpen)}
                        className={`${currentTheme === 'contrast' ? 'bg-gray-200 text-black border-gray-300 hover:bg-gray-300' : 'bg-gray-900 text-white border-gray-800 hover:bg-gray-800'} border p-3 rounded-full shadow-lg transition-all active:scale-95`}
                      >
                        {menuOpen ? <X size={24} /> : <Settings size={24} />}
                      </button>
                      
                      {/* DROPDOWN MENU */}
                      {menuOpen && (
                        <div className="absolute right-0 top-full mt-2 flex flex-col gap-2 w-56 z-50 animate-in slide-in-from-top-2 duration-200">
                          <div className="bg-gray-900 border border-gray-800 p-3 rounded-xl shadow-xl flex justify-between items-center">
                              <span className="text-white text-xs font-bold uppercase tracking-wider mr-2">Theme</span>
                              <div className="flex gap-2">
                                <button onClick={() => setCurrentTheme('default')} className={`w-6 h-6 rounded-full bg-red-600 border-2 ${currentTheme === 'default' ? 'border-white' : 'border-transparent'}`} title="Fire" />
                                <button onClick={() => setCurrentTheme('blue')} className={`w-6 h-6 rounded-full bg-blue-500 border-2 ${currentTheme === 'blue' ? 'border-white' : 'border-transparent'}`} title="Ice" />
                                <button onClick={() => setCurrentTheme('pink')} className={`w-6 h-6 rounded-full bg-pink-500 border-2 ${currentTheme === 'pink' ? 'border-white' : 'border-transparent'}`} title="Neon" />
                                <button onClick={() => setCurrentTheme('contrast')} className={`w-6 h-6 rounded-full bg-white border-2 ${currentTheme === 'contrast' ? 'border-gray-400' : 'border-transparent'}`} title="Contrast" />
                              </div>
                          </div>

                          <button onClick={handleShare} className="bg-gray-900 border border-gray-800 p-3 rounded-xl text-white shadow-xl hover:bg-gray-800 transition-all flex items-center gap-3">
                             <div className="w-6 h-6 flex items-center justify-center rounded-full bg-indigo-500"><Share2 size={12} /></div>
                             <span className="text-xs font-bold">Share</span>
                          </button>
                          <button onClick={handlePrintView} className="bg-gray-900 border border-gray-800 p-3 rounded-xl text-white shadow-xl hover:bg-gray-800 transition-all flex items-center gap-3">
                             <div className="w-6 h-6 flex items-center justify-center rounded-full bg-blue-600"><Printer size={12} /></div>
                             <span className="text-xs font-bold">Print</span>
                          </button>
                          <button onClick={toggleEditMode} className="bg-gray-900 border border-gray-800 p-3 rounded-xl text-white shadow-xl hover:bg-gray-800 transition-all flex items-center gap-3">
                             <div className="w-6 h-6 flex items-center justify-center rounded-full bg-orange-600"><Edit3 size={12} /></div>
                             <span className="text-xs font-bold">Edit Setlist</span>
                          </button>
                        </div>
                      )}
                   </div>
                 )}
              </div>
            </div>
          )}

          {/* SONG LIST */}
          <div className="relative flex-grow" style={{ overflowY: (isEditMode || isPrintView) ? 'auto' : 'hidden', overflowX: 'hidden', height: (isEditMode || isPrintView) ? 'auto' : '100%' }}>
            {items.map((item, index) => {
              const isDragging = draggingId === item.id;
              const isSwiped = swipedId === item.id;

              let translateY = 0;
              let zIndex = 0;
              let scale = 1;

              if (draggingId && !isPrintView) {
                const h = typeof rowHeight === 'number' ? rowHeight : 60;
                if (isDragging) {
                  translateY = reorderOffset;
                  zIndex = 50;
                  scale = 1.02;
                } else {
                  const draggedOriginalIndex = items.findIndex(i => i.id === draggingId);
                  if (dragIndex > draggedOriginalIndex && index > draggedOriginalIndex && index <= dragIndex) {
                    translateY = -h; 
                  } else if (dragIndex < draggedOriginalIndex && index < draggedOriginalIndex && index >= dragIndex) {
                    translateY = h; 
                  }
                }
              }

              const translateX = isSwiped ? swipeOffset : 0;

              // --- RENDER DIVIDER ---
              if (item.isDivider) {
                return (
                  <div key={item.id} className={`relative w-full ${isPrintView ? 'py-4' : ''}`} style={{ height: `${typeof rowHeight === 'number' ? rowHeight : 60}px` }}>
                    {!isPrintView && isEditMode && (
                      <div className="absolute inset-0 bg-red-600 flex justify-end items-center pr-6 z-0">
                        <button onClick={() => deleteItem(item.id)} className="flex items-center gap-2 font-bold text-white">
                          <Trash2 size={20} /> Delete
                        </button>
                      </div>
                    )}
                    <div
                      onPointerDown={(e) => handlePointerDown(e, index, item.id)}
                      style={{
                        transform: isPrintView ? 'none' : `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale})`,
                        zIndex: isDragging ? 50 : 10,
                        transition: (isDragging || isPrintView) || (isSwiped && Math.abs(swipeOffset) < 100) ? 'none' : 'transform 0.3s cubic-bezier(0.2, 0, 0.2, 1)',
                        height: `${typeof rowHeight === 'number' ? rowHeight : 60}px`
                      }}
                      className={`absolute inset-0 w-full flex items-center px-4 select-none ${isPrintView ? 'relative' : `shadow-sm ${currentTheme === 'contrast' ? 'bg-white' : 'bg-black'}`}`}
                    >
                       {isEditMode && !isPrintView && (
                          <div 
                            onPointerDown={(e) => { e.stopPropagation(); handlePointerDown(e, index, item.id, true); }}
                            className="mr-3 cursor-grab text-gray-500 hover:text-black touch-none"
                          >
                            <GripVertical size={20} />
                          </div>
                       )}
                       <div className={`w-full h-px relative flex items-center justify-center ${currentTheme === 'contrast' ? 'bg-black/20' : 'bg-white/20'}`}>
                          <div className={isPrintView || currentTheme === 'contrast' ? "bg-white px-4 text-xs font-bold uppercase tracking-widest text-black border border-black py-1" : "bg-black px-4 text-xs font-bold uppercase tracking-widest text-white/50 flex items-center gap-2"}>
                             {isEditMode && !isPrintView && <MoreVertical size={12} />} Encore / Extras
                          </div>
                       </div>
                    </div>
                  </div>
                );
              }

              // --- RENDER SONG ---
              const moodKey = item.mood || DEFAULT_MOOD;
              const intensity = MOODS[moodKey] ? MOODS[moodKey].intensity : MOODS[DEFAULT_MOOD].intensity;
              const { bg: rowColor, text: textColor, border: rowBorder } = getIntensityColor(intensity, currentTheme);
              
              const finalBg = isPrintView ? 'transparent' : rowColor;
              const finalColor = isPrintView ? 'black' : textColor;
              const finalHeight = isPrintView ? 'auto' : `${rowHeight}px`;
              const finalPadding = isPrintView ? 'py-1' : '';
              
              const placeholderClass = isPrintView ? '' : (finalColor === 'black' ? 'placeholder-black/40' : 'placeholder-white/40');
              const inputPointerEvents = isEditMode ? 'auto' : 'none'; 

              // --- DEDICATED PRINT VIEW LAYOUT ---
              if (isPrintView) {
                return (
                  <div key={item.id} className="w-full flex items-start py-1 border-b border-gray-100">
                    {/* Number */}
                    <div className="w-8 flex-shrink-0 pt-1.5 text-right pr-3">
                      <span className="font-mono text-gray-500 text-xs">
                        {String(items.slice(0, index + 1).filter(i => !i.isDivider).length).padStart(2, '0')}
                      </span>
                    </div>
                    
                    {/* Title & Notes */}
                    <div className="flex-1 min-w-0 flex flex-col">
                      <div className="font-bold text-lg leading-none text-black uppercase tracking-tight">
                        {item.title}
                      </div>
                      {item.notes && (
                        <div className="text-xs font-mono text-gray-500 italic leading-tight mt-0.5">
                          {item.notes}
                        </div>
                      )}
                    </div>

                    {/* Right Side (Time & Key) */}
                    <div className="flex items-start gap-3 pl-4 pt-0.5">
                      <span className="font-mono text-gray-500 text-xs mt-1">{item.duration}</span>
                      <span className="font-bold text-black text-sm">{item.key}</span>
                    </div>
                  </div>
                )
              }

              // --- NORMAL INTERACTIVE LAYOUT ---
              return (
                <div key={item.id} className={`relative w-full ${finalPadding}`} style={{ height: finalHeight }}>
                  {!isPrintView && isEditMode && (
                    <div className="absolute inset-0 bg-red-600 flex justify-end items-center pr-6 z-0">
                      <button onClick={() => deleteItem(item.id)} className="flex items-center gap-2 font-bold text-white">
                        <Trash2 size={20} /> Delete
                      </button>
                    </div>
                  )}
                  <div
                    onPointerDown={(e) => handlePointerDown(e, index, item.id)}
                    style={{
                      backgroundColor: finalBg,
                      color: finalColor,
                      borderBottom: rowBorder,
                      transform: isPrintView ? 'none' : `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale})`,
                      zIndex: isDragging ? 50 : 10,
                      transition: (isDragging || isPrintView) || (isSwiped && Math.abs(swipeOffset) < 100) ? 'none' : 'transform 0.3s cubic-bezier(0.2, 0, 0.2, 1)',
                      height: finalHeight,
                      alignItems: 'center'
                    }}
                    className={`absolute inset-0 w-full flex px-4 select-none ${isPrintView ? 'relative px-0' : 'shadow-sm items-center'}`}
                  >
                    {isEditMode && !isPrintView && (
                        <div 
                          onPointerDown={(e) => { e.stopPropagation(); handlePointerDown(e, index, item.id, true); }}
                          className="mr-3 cursor-grab opacity-60 hover:opacity-100 touch-none flex items-center justify-center h-full"
                          style={{ color: finalColor }}
                        >
                          <GripVertical size={24} />
                        </div>
                    )}

                    <div className={`w-8 flex-shrink-0 flex justify-start mr-2 items-center`}>
                      <span className={`font-mono ${isPrintView ? 'text-black font-light text-[10px]' : 'text-xs font-light opacity-60'}`}>
                        {String(items.slice(0, index + 1).filter(i => !i.isDivider).length).padStart(2, '0')}
                      </span>
                    </div>
                    
                    {/* TITLE & NOTES (Interactive) */}
                    <div className={`flex-1 min-w-0 flex items-center gap-4`}>
                      <div className="flex-1 min-w-0 flex flex-col justify-center relative">
                        <input
                          value={item.title}
                          readOnly={!isEditMode}
                          onChange={(e) => updateItem(item.id, 'title', e.target.value)}
                          style={{ color: finalColor, pointerEvents: inputPointerEvents }}
                          className={`w-full bg-transparent border-none font-bold text-lg leading-tight focus:outline-none focus:ring-0 ${placeholderClass}`}
                          placeholder="Song Name"
                        />
                        {item.notes && (
                          <div 
                            className="text-xs font-sans opacity-60 truncate leading-tight mt-0.5"
                            style={{ color: finalColor }}
                          >
                            {item.notes}
                          </div>
                        )}
                      </div>
                      
                      <div className={`flex items-center gap-2 shrink-0 ${isPrintView ? 'justify-end' : ''}`}>
                        <div className="flex items-center gap-1 text-right">
                           <input
                            value={item.duration}
                            readOnly={!isEditMode}
                            onChange={(e) => updateItem(item.id, 'duration', e.target.value)}
                            style={{ color: finalColor, pointerEvents: inputPointerEvents }}
                            className={`w-10 text-right bg-transparent border-none font-mono focus:outline-none ${isPrintView ? 'text-[10px]' : 'text-xs opacity-80'} ${placeholderClass}`}
                            placeholder="0:00"
                          />
                        </div>
                        {/* KEY DISPLAY (Fixed: Text only, no select) */}
                        <div 
                          className="font-bold w-8 text-center"
                          style={{ color: finalColor }}
                        >
                          {item.key}
                        </div>

                        {!isEditMode && !isPrintView && (item.audioLink || item.chartLink) && (
                            <div className="flex gap-1">
                                {item.chartLink && (
                                    <a href={item.chartLink} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-full bg-black/20 hover:bg-black/40 text-white transition-colors" title="Open Chart">
                                        <FileText size={14} />
                                    </a>
                                )}
                                {item.audioLink && (
                                    <a href={item.audioLink} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-full bg-black/20 hover:bg-black/40 text-white transition-colors" title="Play Audio">
                                        <Music size={14} />
                                    </a>
                                )}
                            </div>
                        )}
                        {isEditMode && !isPrintView && (
                          <button onClick={() => startEditing(item)} className="p-1 rounded-full hover:bg-black/20 transition-colors flex-shrink-0" style={{ color: finalColor }} aria-label="Edit song details">
                            <Edit3 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            {isEditMode && <div className="h-40 w-full" />}
          </div>
        </div>

        {/* BOTTOM CONTROLS (Only Print PDF Save button remains here) */}
        {isPrintView && (
          <div className="fixed bottom-6 right-6 z-50 flex gap-4 no-print">
             <button onClick={() => setIsPrintView(false)} className="bg-gray-800 text-white p-4 rounded-full shadow-xl hover:bg-gray-700 transition-all flex items-center gap-2">
                  <ArrowLeft size={20} /> Back to Edit
                </button>
                <button onClick={() => window.print()} className="bg-blue-600 text-white p-4 rounded-full shadow-xl hover:bg-blue-500 transition-all flex items-center gap-2 font-bold">
                  <Printer size={20} /> Save as PDF
                </button>
          </div>
        )}

        {/* --- DEV TOOLS BAR (Bottom Left) --- */}
        {!isPrintView && !isEditMode && (
          <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 opacity-30 hover:opacity-100 transition-opacity no-print">
            <div className="bg-black/50 backdrop-blur text-[10px] font-mono text-white px-2 py-1 rounded border border-white/10">
              ID: {PROJECT_ID}
            </div>
            <button 
              onClick={forceReload}
              className="bg-red-900/50 hover:bg-red-600 text-white p-2 rounded-full border border-white/10 transition-colors"
              title="Force Reload (Clear Cache)"
            >
              <RefreshCw size={14} />
            </button>
          </div>
        )}

      </div>
    </>
  );
};

// --- RENDER COMMAND (Standard/Legacy) ---
ReactDOM.render(<SetlistAppV2 />, document.getElementById('root'));