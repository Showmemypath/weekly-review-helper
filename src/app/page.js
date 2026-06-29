'use client';

import React, { useState, useEffect, useRef } from 'react';

export default function App() {
  // Config & settings states
  const [settings, setSettings] = useState({
    rawLogsFolder: "./raw_logs",
    trimmedLogsFolder: "./trimmed_logs",
    reflectionsFolder: "./reflections",
    todosFolder: "./todos",
    aiProvider: "Gemini",
    geminiApiKey: "",
    geminiModel: "gemini-2.5-flash",
    openaiApiKey: "",
    openaiModel: "gpt-4o-mini",
    ollamaUrl: "http://localhost:11434",
    ollamaModel: "llama3",
    sarvamApiKey: "",
    sarvamUrl: "https://api.sarvam.ai",
    ragMode: "full_file",
    absolutePath: ""
  });

  // Folder Files lists
  const [rawFiles, setRawFiles] = useState([]);
  const [trimmedFiles, setTrimmedFiles] = useState([]);
  const [reflectionFiles, setReflectionFiles] = useState([]);
  const [todoFiles, setTodoFiles] = useState([]);

  // Editor states
  const [openTabs, setOpenTabs] = useState(['dashboard', 'multi-log', 'weekly-synthesis', 'graph-view', 'sql-console']);
  const [activeTab, setActiveTab] = useState('dashboard');

  // SQL Console states
  const [sqlQuery, setSqlQuery] = useState('SELECT * FROM started_items;');
  const [sqlResult, setSqlResult] = useState(null);
  const [sqlError, setSqlError] = useState(null);
  const [sqlHistory, setSqlHistory] = useState(['SELECT * FROM started_items;', 'SELECT * FROM project_backlog;']);
  const [isSqlExecuting, setIsSqlExecuting] = useState(false);

  // Wrapped Recap states
  const [isRecapOpen, setIsRecapOpen] = useState(false);
  const [recapData, setRecapData] = useState(null);
  const [isGeneratingRecap, setIsGeneratingRecap] = useState(false);
  const [currentRecapSlide, setCurrentRecapSlide] = useState(0);

  // Obsidian graph states
  const [graphNodes, setGraphNodes] = useState([]);
  const [graphLinks, setGraphLinks] = useState([]);
  const [hoveredGraphNode, setHoveredGraphNode] = useState(null);
  const [draggedNodeId, setDraggedNodeId] = useState(null);
  const [graphScale, setGraphScale] = useState(1);
  const [graphPan, setGraphPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const svgRef = useRef(null);
  const hasInitializedSynthesisFiles = useRef(false);

  // Weekly view mode state
  const [weeklyViewMode, setWeeklyViewMode] = useState('edit'); // edit or preview

  // Weekly custom date ranges & file selection
  const [useCustomRange, setUseCustomRange] = useState(false);
  const [selectedSynthesisFiles, setSelectedSynthesisFiles] = useState([]);
  const [isCustomDropdownOpen, setIsCustomDropdownOpen] = useState(false);

  // Correlation analysis states
  const [hoveredCorrelationPoint, setHoveredCorrelationPoint] = useState(null);
  const [activeSidebarTab, setActiveSidebarTab] = useState('explorer'); // explorer, chat, notebook, settings
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Todo states
  const [todosData, setTodosData] = useState([]);
  const [todosStats, setTodosStats] = useState({ completed: 0, total: 0, percent: 0 });
  const [selectedTodoDate, setSelectedTodoDate] = useState('');
  const [newTodoText, setNewTodoText] = useState('');

  // Report & insights states
  const [reportInsights, setReportInsights] = useState([]);
  const [reportWidgets, setReportWidgets] = useState([]);
  const [reportHabits, setReportHabits] = useState([]);
  const [showDashboardConfig, setShowDashboardConfig] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);

  // Active view file state
  const [viewedFileContent, setViewedFileContent] = useState('');
  const [viewedFileName, setViewedFileName] = useState('');
  const [viewedFileFolder, setViewedFileFolder] = useState('');
  const [isEditingFile, setIsEditingFile] = useState(false);

  // Lightbox zoom states
  const [lightboxLogIndex, setLightboxLogIndex] = useState(-1);
  const [lightboxFontSize, setLightboxFontSize] = useState(14);
  const [lightboxViewMode, setLightboxViewMode] = useState('timeline'); // timeline, raw
  const [lightboxNoteFileName, setLightboxNoteFileName] = useState('');
  const [lightboxNoteContent, setLightboxNoteContent] = useState('');
  const [rawLogTextContent, setRawLogTextContent] = useState(''); // Raw log file text for lightbox

  // Collapsible Explorer folders
  const [isRootCollapsed, setIsRootCollapsed] = useState(false);
  const [isRawCollapsed, setIsRawCollapsed] = useState(false);
  const [isTrimmedCollapsed, setIsTrimmedCollapsed] = useState(false);
  const [isReflectionsCollapsed, setIsReflectionsCollapsed] = useState(false);
  const [isTodosCollapsed, setIsTodosCollapsed] = useState(false);

  // Resizable sidebar states
  const [sidebarWidth, setSidebarWidth] = useState(280);
  const [isSidebarFullscreen, setIsSidebarFullscreen] = useState(false);

  // Reflection Notebook states
  const [noteFileName, setNoteFileName] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [isCreatingNewNote, setIsCreatingNewNote] = useState(false);

  // Chat states
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    { role: 'assistant', text: 'Hello! I am your Weekly Review AI assistant. How can I help you analyze your journals, edit reflections, or update tasks today?' }
  ]);
  const [chatMode, setChatMode] = useState('full_file'); // full_file, semantic_search
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatSendContext, setChatSendContext] = useState(true); // whether to attach log files as RAG context
  const [chatSendDbContext, setChatSendDbContext] = useState(false); // whether to attach dashboard config context

  // App notification state
  const [notification, setNotification] = useState(null);

  // AI Queue & Rate Limiting states
  const [analysisQueue, setAnalysisQueue] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [queueDelayActive, setQueueDelayActive] = useState(false);
  const [hasAutoEnqueued, setHasAutoEnqueued] = useState(false);

  // Weekly Synthesis states
  const [weeksList, setWeeksList] = useState([]);
  const [selectedWeek, setSelectedWeek] = useState(''); // "start|end"
  const [weeklyReport, setWeeklyReport] = useState('');
  const [weeklyStats, setWeeklyStats] = useState(null);
  const [isGeneratingWeekly, setIsGeneratingWeekly] = useState(false);
  const [weeklySaveFileName, setWeeklySaveFileName] = useState('');

  // Custom Confirmation Dialog state
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null
  });

  // Custom Prompt Dialog state
  const [promptDialog, setPromptDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    defaultValue: '',
    value: '',
    onConfirm: null
  });

  // Sort Orders state
  const [sortOrders, setSortOrders] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('helper_sort_orders');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) {}
      }
    }
    return {
      rawLogsFolder: 'name-desc',
      trimmedLogsFolder: 'name-desc',
      reflectionsFolder: 'name-desc',
      todosFolder: 'name-desc'
    };
  });

  // Pinned Actions state
  const [pinnedActions, setPinnedActions] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('helper_pinned_actions');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) {}
      }
    }
    return {
      rawLogsFolder: ['import', 'newFile', 'deleteAll'],
      trimmedLogsFolder: ['newFile', 'deleteAll'],
      reflectionsFolder: ['newFile', 'deleteAll'],
      todosFolder: ['newFile', 'generate', 'deleteAll']
    };
  });

  // Open Ellipsis Folder state
  const [openEllipsisFolder, setOpenEllipsisFolder] = useState(null);

  // Open Tabs Management Menu state
  const [isTabMenuOpen, setIsTabMenuOpen] = useState(false);

  // Widget expansion state
  const [expandedWidgetId, setExpandedWidgetId] = useState(null);

  // Batch selection states
  const [batchSelectModes, setBatchSelectModes] = useState({
    rawLogsFolder: false,
    trimmedLogsFolder: false,
    reflectionsFolder: false,
    todosFolder: false
  });

  const [selectedFiles, setSelectedFiles] = useState({
    rawLogsFolder: [],
    trimmedLogsFolder: [],
    reflectionsFolder: [],
    todosFolder: []
  });

  // Persistence Effects
  useEffect(() => {
    localStorage.setItem('helper_sort_orders', JSON.stringify(sortOrders));
  }, [sortOrders]);

  useEffect(() => {
    localStorage.setItem('helper_pinned_actions', JSON.stringify(pinnedActions));
  }, [pinnedActions]);

  // Auto-select all files by default for synthesis when trimmed files load
  useEffect(() => {
    if (trimmedFiles && trimmedFiles.length > 0) {
      if (!hasInitializedSynthesisFiles.current) {
        setSelectedSynthesisFiles(trimmedFiles.map(f => f.name));
        hasInitializedSynthesisFiles.current = true;
      } else {
        const allNames = trimmedFiles.map(f => f.name);
        setSelectedSynthesisFiles(prev => prev.filter(name => allNames.includes(name)));
      }
    }
  }, [trimmedFiles]);

  // Click-Outside Listener to close active dropdowns
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (openEllipsisFolder && !e.target.closest('.folder-header-container') && !e.target.closest('.glass-dropdown-menu')) {
        setOpenEllipsisFolder(null);
      }
      if (isTabMenuOpen && !e.target.closest('.tab-bar-container') && !e.target.closest('.glass-dropdown-menu')) {
        setIsTabMenuOpen(false);
      }
      if (isCustomDropdownOpen && !e.target.closest('.custom-select-container')) {
        setIsCustomDropdownOpen(false);
      }
    };
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, [openEllipsisFolder, isTabMenuOpen, isCustomDropdownOpen]);

  // Bulk tab close functions
  const closeAllFileTabs = () => {
    setOpenTabs(['dashboard', 'multi-log', 'weekly-synthesis', 'graph-view', 'sql-console']);
    setActiveTab('dashboard');
    setIsTabMenuOpen(false);
    showNotification('Closed all file tabs');
  };

  const closeOtherFileTabs = () => {
    const defaults = ['dashboard', 'multi-log', 'weekly-synthesis', 'graph-view', 'sql-console'];
    const updated = defaults.includes(activeTab) ? defaults : [...defaults, activeTab];
    setOpenTabs(updated);
    setIsTabMenuOpen(false);
    showNotification('Closed other tabs');
  };

  // Filename date parsing helper
  const parseFilenameDate = (name) => {
    const months = {
      january: 0, jan: 0,
      february: 1, feb: 1,
      march: 2, mar: 2,
      april: 3, apr: 3,
      may: 4,
      june: 5, jun: 5,
      july: 6, jul: 6,
      august: 7, aug: 7,
      september: 8, sep: 8, sept: 8,
      october: 9, oct: 9,
      november: 10, nov: 10,
      december: 11, dec: 11
    };
    const match = name.match(/^([a-zA-Z]+)\s+(\d+)/);
    if (match) {
      const monthStr = match[1].toLowerCase();
      const dayNum = parseInt(match[2], 10);
      if (monthStr in months && !isNaN(dayNum)) {
        return { month: months[monthStr], day: dayNum, valid: true };
      }
    }
    return { valid: false };
  };

  // File Sorting helper function
  const sortFiles = (files, order) => {
    if (!files) return [];
    const sorted = [...files];

    const compareNames = (aName, bName) => {
      const da = parseFilenameDate(aName);
      const db = parseFilenameDate(bName);

      if (da.valid && db.valid) {
        if (da.month !== db.month) {
          return da.month - db.month;
        }
        if (da.day !== db.day) {
          return da.day - db.day;
        }
      } else if (da.valid) {
        return -1;
      } else if (db.valid) {
        return 1;
      }
      
      return aName.localeCompare(bName, undefined, { numeric: true, sensitivity: 'base' });
    };

    if (order === 'name-asc') {
      sorted.sort((a, b) => compareNames(a.name, b.name));
    } else if (order === 'name-desc') {
      sorted.sort((a, b) => compareNames(b.name, a.name));
    } else if (order === 'mtime-asc') {
      sorted.sort((a, b) => new Date(a.mtime) - new Date(b.mtime));
    } else if (order === 'mtime-desc') {
      sorted.sort((a, b) => new Date(b.mtime) - new Date(a.mtime));
    }
    return sorted;
  };

  // Dark/Light Theme state
  const [appTheme, setAppTheme] = useState('dark');

  // Todo widget view state (list or chart)
  const [todoWidgetView, setTodoWidgetView] = useState('list');

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Auto-grow chat textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(200, textareaRef.current.scrollHeight)}px`;
    }
  }, [chatInput]);

  // Trigger brief alert notification
  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // Initial Load
  useEffect(() => {
    fetchSettings();
    loadAllDirectories();
    loadReportInsights();
    loadTodos();
    fetchWeeksList();
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('helper_app_theme') || 'dark';
      setAppTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
      
      const savedSize = localStorage.getItem('helper_lightbox_font_size');
      if (savedSize) {
        setLightboxFontSize(parseInt(savedSize, 10));
      }
    }
  }, []);

  // Keyboard navigation for Lightbox
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (lightboxLogIndex === -1) return;
      if (e.key === 'ArrowLeft') {
        navigateLightbox(-1);
      } else if (e.key === 'ArrowRight') {
        navigateLightbox(1);
      } else if (e.key === 'Escape') {
        setLightboxLogIndex(-1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxLogIndex, reportInsights]);

  // Keyboard navigation for Daily To-do date when active tab is dashboard
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (activeTab !== 'dashboard') return;
      if (lightboxLogIndex !== -1) return;
      
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      if (e.key === 'ArrowLeft') {
        // Older todo (index + 1 in todosData, since sorted descending)
        const currentIndex = todosData.findIndex(d => d.date === selectedTodoDate);
        if (currentIndex !== -1 && currentIndex < todosData.length - 1) {
          setSelectedTodoDate(todosData[currentIndex + 1].date);
        }
      } else if (e.key === 'ArrowRight') {
        // Newer todo (index - 1 in todosData, since sorted descending)
        const currentIndex = todosData.findIndex(d => d.date === selectedTodoDate);
        if (currentIndex > 0) {
          setSelectedTodoDate(todosData[currentIndex - 1].date);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, lightboxLogIndex, todosData, selectedTodoDate]);

  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // AI Queue Processor effect
  useEffect(() => {
    if (!isAnalyzing || analysisQueue.length === 0 || queueDelayActive) return;

    let active = true;
    const nextFile = analysisQueue[0];

    const processQueueItem = async () => {
      try {
        const url = `/api/report?forceAI=true&file=${nextFile}`;
        const res = await fetch(url);
        const data = await res.json();
        
        if (!active) return;

        if (res.status === 429) {
          showNotification("Gemini rate limit hit. Pausing for 60 seconds before retrying...", "warning");
          setQueueDelayActive(true);
          setTimeout(() => {
            setQueueDelayActive(false);
          }, 60000);
          return;
        }

        if (!res.ok) {
          throw new Error(data.error || 'Server error occurred');
        }

        // Success: Remove from queue
        setAnalysisQueue(prev => prev.slice(1));
        
        // Refresh insights
        if (data.dailyInsights) {
          setReportInsights(data.dailyInsights);
        }
        if (data.reportConfig?.widgets) {
          setReportWidgets(data.reportConfig.widgets);
        }
        if (data.reportConfig?.habits) {
          setReportHabits(data.reportConfig.habits);
        }

        showNotification(`AI analyzed: ${nextFile}`, 'success');

        // Introduce 5-second delay to stay well within 15 RPM
        setQueueDelayActive(true);
        setTimeout(() => {
          setQueueDelayActive(false);
        }, 5000);

      } catch (err) {
        if (!active) return;
        console.error("Queue analysis error:", nextFile, err);
        showNotification(`Failed to analyze ${nextFile}: ${err.message}`, 'error');
        // Prevent getting stuck: dequeue item and add a short cooling delay
        setAnalysisQueue(prev => prev.slice(1));
        setQueueDelayActive(true);
        setTimeout(() => {
          setQueueDelayActive(false);
        }, 2000);
      }
    };

    processQueueItem();

    return () => {
      active = false;
    };
  }, [isAnalyzing, analysisQueue, queueDelayActive]);

  // Stop analysis when queue is empty
  useEffect(() => {
    if (isAnalyzing && analysisQueue.length === 0 && !queueDelayActive) {
      setIsAnalyzing(false);
      showNotification('All queued AI analyses complete!', 'success');
    }
  }, [analysisQueue, isAnalyzing, queueDelayActive]);

  // Background Auto-enqueue for fallback files
  useEffect(() => {
    if (reportInsights.length > 0 && !hasAutoEnqueued) {
      const fallbackFiles = reportInsights
        .filter(d => d.isFallback)
        .map(d => d.fileName)
        .filter(Boolean);
      
      if (fallbackFiles.length > 0) {
        setHasAutoEnqueued(true);
        setAnalysisQueue(prev => {
          const newFiles = fallbackFiles.filter(f => !prev.includes(f));
          if (newFiles.length === 0) return prev;
          return [...prev, ...newFiles];
        });
        setIsAnalyzing(true);
        showNotification(`Auto-enqueued ${fallbackFiles.length} fallback logs for background AI analysis`, 'info');
      } else {
        setHasAutoEnqueued(true);
      }
    }
  }, [reportInsights, hasAutoEnqueued]);

  // Obsidian graph initializer
  const initializeGraph = () => {
    if (reportInsights.length === 0) return;

    // 1. Gather all dates
    const dateNodes = reportInsights.map(d => ({
      id: d.date,
      label: d.date.substring(5),
      type: 'date',
      x: 100 + Math.random() * 600,
      y: 100 + Math.random() * 400,
      vx: 0,
      vy: 0
    }));

    // 2. Gather unique habits completed in the dataset
    const habitKeys = new Set();
    reportInsights.forEach(d => {
      if (d.habits) {
        Object.keys(d.habits).forEach(k => {
          if (d.habits[k]) habitKeys.add(k);
        });
      }
    });

    const habitNodes = Array.from(habitKeys).map(k => {
      const habitDef = reportHabits.find(h => h.key === k);
      return {
        id: `habit-${k}`,
        label: habitDef ? `${habitDef.icon} ${habitDef.name}` : `⭐ ${k}`,
        type: 'habit',
        x: 100 + Math.random() * 600,
        y: 100 + Math.random() * 400,
        vx: 0,
        vy: 0
      };
    });

    // 3. Gather unique focus areas
    const focusKeys = new Set();
    reportInsights.forEach(d => {
      if (d.focusAreas) {
        Object.keys(d.focusAreas).forEach(k => {
          if (d.focusAreas[k] > 0) focusKeys.add(k);
        });
      }
    });

    const focusNodes = Array.from(focusKeys).map(k => ({
      id: `focus-${k}`,
      label: k.toUpperCase(),
      type: 'focus',
      x: 100 + Math.random() * 600,
      y: 100 + Math.random() * 400,
      vx: 0,
      vy: 0
    }));

    const nodes = [...dateNodes, ...habitNodes, ...focusNodes];

    // 4. Create links
    const links = [];
    reportInsights.forEach(d => {
      if (d.habits) {
        Object.keys(d.habits).forEach(k => {
          if (d.habits[k]) {
            links.push({ source: d.date, target: `habit-${k}` });
          }
        });
      }
      if (d.focusAreas) {
        Object.keys(d.focusAreas).forEach(k => {
          if (d.focusAreas[k] > 0) {
            links.push({ source: d.date, target: `focus-${k}` });
          }
        });
      }
    });

    setGraphNodes(nodes);
    setGraphLinks(links);
  };

  useEffect(() => {
    if (activeTab === 'graph-view') {
      initializeGraph();
    }
  }, [activeTab, reportInsights, reportHabits]);

  // Physics simulation loop
  useEffect(() => {
    if (activeTab !== 'graph-view' || graphNodes.length === 0) return;

    let animId;
    let localNodes = JSON.parse(JSON.stringify(graphNodes));
    const center = { x: 400, y: 300 };

    const tick = () => {
      // Repulsion force
      for (let i = 0; i < localNodes.length; i++) {
        const nodeA = localNodes[i];
        for (let j = i + 1; j < localNodes.length; j++) {
          const nodeB = localNodes[j];
          const dx = nodeB.x - nodeA.x;
          const dy = nodeB.y - nodeA.y;
          const distSq = dx * dx + dy * dy + 0.01;
          const dist = Math.sqrt(distSq);
          
          if (dist < 250) {
            const repForce = 80 / distSq;
            const fx = (dx / dist) * repForce;
            const fy = (dy / dist) * repForce;
            
            nodeA.vx -= fx;
            nodeA.vy -= fy;
            nodeB.vx += fx;
            nodeB.vy += fy;
          }
        }
      }

      // Attraction force along links
      graphLinks.forEach(link => {
        const sourceNode = localNodes.find(n => n.id === link.source);
        const targetNode = localNodes.find(n => n.id === link.target);
        if (sourceNode && targetNode) {
          const dx = targetNode.x - sourceNode.x;
          const dy = targetNode.y - sourceNode.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
          const restLength = 120;
          const k = 0.04;
          const force = k * (dist - restLength);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;

          sourceNode.vx += fx;
          sourceNode.vy += fy;
          targetNode.vx -= fx;
          targetNode.vy -= fy;
        }
      });

      // Gravity pull to center
      localNodes.forEach(node => {
        const dx = center.x - node.x;
        const dy = center.y - node.y;
        const centerPull = 0.005;
        node.vx += dx * centerPull;
        node.vy += dy * centerPull;
      });

      // Update positions with damping
      localNodes.forEach(node => {
        // If it's the node currently being dragged, don't update from physics velocity
        if (node.id !== draggedNodeId) {
          node.x += node.vx;
          node.y += node.vy;
          node.vx *= 0.85;
          node.vy *= 0.85;
        }

        // Bound to container
        node.x = Math.max(20, Math.min(780, node.x));
        node.y = Math.max(20, Math.min(580, node.y));
      });

      setGraphNodes([...localNodes]);
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [activeTab, graphLinks.length, draggedNodeId]);

  const handleSvgWheel = (e) => {
    e.preventDefault();
    const zoomFactor = 1.1;
    let nextScale = graphScale;
    if (e.deltaY < 0) {
      nextScale = Math.min(4, graphScale * zoomFactor);
    } else {
      nextScale = Math.max(0.2, graphScale / zoomFactor);
    }
    setGraphScale(nextScale);
  };

  const handleSvgMouseDown = (e) => {
    const isBackground = e.target.tagName === 'svg' || e.target.tagName === 'line';
    if (isBackground) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - graphPan.x, y: e.clientY - graphPan.y });
    }
  };

  const handleSvgMouseMove = (e) => {
    if (isPanning) {
      setGraphPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      });
    } else if (draggedNodeId && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const relativeX = e.clientX - rect.left;
      const relativeY = e.clientY - rect.top;
      
      const scaleX = 800 / rect.width;
      const scaleY = 600 / rect.height;
      const mouseX = (relativeX * scaleX - graphPan.x) / graphScale;
      const mouseY = (relativeY * scaleY - graphPan.y) / graphScale;

      setGraphNodes(prev => prev.map(n => {
        if (n.id === draggedNodeId) {
          return { ...n, x: mouseX, y: mouseY, vx: 0, vy: 0 };
        }
        return n;
      }));
    }
  };

  const handleSvgMouseUp = () => {
    setIsPanning(false);
    setDraggedNodeId(null);
  };

  const loadAllDirectories = async () => {
    fetchFolderFiles('rawLogsFolder', setRawFiles);
    fetchFolderFiles('trimmedLogsFolder', setTrimmedFiles);
    fetchFolderFiles('reflectionsFolder', setReflectionFiles);
    fetchFolderFiles('todosFolder', setTodoFiles);
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      if (data && !data.error) {
        setSettings(data);
        setChatMode(data.ragMode || 'full_file');
      }
    } catch (err) {
      showNotification('Failed to load settings: ' + err.message, 'error');
    }
  };

  const saveSettings = async (updated) => {
    try {
      const active = updated.activeProfile || 'default';
      const updatedProfiles = {
        ...(updated.profiles || { default: {} }),
        [active]: {
          rawLogsFolder: updated.rawLogsFolder,
          trimmedLogsFolder: updated.trimmedLogsFolder,
          reflectionsFolder: updated.reflectionsFolder,
          todosFolder: updated.todosFolder,
          aiProvider: updated.aiProvider,
          geminiApiKey: updated.geminiApiKey,
          geminiModel: updated.geminiModel,
          openaiApiKey: updated.openaiApiKey,
          openaiModel: updated.openaiModel,
          ollamaUrl: updated.ollamaUrl,
          ollamaModel: updated.ollamaModel,
          sarvamApiKey: updated.sarvamApiKey,
          sarvamUrl: updated.sarvamUrl,
          ragMode: updated.ragMode
        }
      };

      const toSend = {
        ...updated,
        profiles: updatedProfiles
      };

      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toSend)
      });
      const data = await res.json();
      if (data.success) {
        setSettings(data.settings);
        showNotification('Settings saved successfully!');
        loadAllDirectories();
      } else {
        showNotification(data.error, 'error');
      }
    } catch (err) {
      showNotification('Error saving settings: ' + err.message, 'error');
    }
  };

  const fetchFolderFiles = async (folderKey, setter) => {
    try {
      const res = await fetch(`/api/files?folder=${folderKey}`);
      const data = await res.json();
      if (data.files) {
        setter(data.files);
      }
    } catch (err) {
      console.error(`Error loading folder ${folderKey}:`, err);
    }
  };

  const loadReportInsights = async () => {
    try {
      const res = await fetch('/api/report');
      const data = await res.json();
      if (data.dailyInsights) {
        setReportInsights(data.dailyInsights);
      }
      if (data.reportConfig?.widgets) {
        setReportWidgets(data.reportConfig.widgets);
      }
      if (data.reportConfig?.habits) {
        setReportHabits(data.reportConfig.habits);
      }
    } catch (err) {
      console.error('Error loading report insights:', err);
    }
  };

  const saveReportConfig = async (widgets, habits) => {
    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ widgets, habits })
      });
      const data = await res.json();
      if (data.success) {
        setReportWidgets(data.reportConfig.widgets || []);
        setReportHabits(data.reportConfig.habits || []);
        showNotification('Report config updated!');
        loadReportInsights(); // Re-parse logs with new habits/widgets context
      }
    } catch (err) {
      showNotification('Failed to save report config: ' + err.message, 'error');
    }
  };

  const saveReportWidgets = async (widgets) => {
    await saveReportConfig(widgets, reportHabits);
  };

  const generateTodosFromLogs = async () => {
    showNotification('Generating Todo files from log dates...', 'info');
    try {
      const res = await fetch('/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generate' })
      });
      const data = await res.json();
      if (data.success) {
        showNotification(`Generated ${data.count} new Todo files!`, 'success');
        loadAllDirectories();
        loadTodos();
      } else {
        showNotification(data.error || 'Failed to generate todos', 'error');
      }
    } catch (err) {
      showNotification('Error generating todos: ' + err.message, 'error');
    }
  };

  const loadTodos = async () => {
    try {
      const res = await fetch('/api/todos');
      const data = await res.json();
      if (data.todos) {
        setTodosData(data.todos);
        setTodosStats(data.stats);
        if (data.todos.length > 0 && !selectedTodoDate) {
          setSelectedTodoDate(data.todos[0].date);
        }
      }
    } catch (err) {
      console.error('Error loading todos:', err);
    }
  };

  const fetchWeeksList = async () => {
    try {
      const res = await fetch('/api/report/weekly');
      const data = await res.json();
      if (data.weeks) {
        setWeeksList(data.weeks);
        if (data.weeks.length > 0) {
          const first = data.weeks[0];
          setSelectedWeek(`${first.start}|${first.end}`);
          setWeeklySaveFileName(`weekly_synthesis_${first.end.replace(/-/g, '_')}.md`);
        }
      }
    } catch (err) {
      console.error('Error fetching weeks list:', err);
    }
  };

  const parseFilenameToDate = (fileName) => {
    const name = fileName.replace(/^d_/, '').replace(/\.md$/, '').trim();
    const ymdMatch = name.match(/^(\d{4})[-_](\d{1,2})[-_](\d{1,2})/);
    if (ymdMatch) {
      const y = ymdMatch[1];
      const m = String(parseInt(ymdMatch[2], 10)).padStart(2, '0');
      const d = String(parseInt(ymdMatch[3], 10)).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    const monthMap = {
      january: '01', february: '02', march: '03', april: '04', may: '05', june: '06',
      july: '07', august: '08', september: '09', october: '10', november: '11', december: '12',
      jan: '01', feb: '02', mar: '03', apr: '04', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
    };

    const monthDayMatch = name.match(/^([a-zA-Z]+)\s+(\d+)/);
    if (monthDayMatch) {
      const mName = monthDayMatch[1].toLowerCase();
      const day = monthDayMatch[2];
      if (mName in monthMap) {
        const m = monthMap[mName];
        const d = String(parseInt(day, 10)).padStart(2, '0');
        const yearMatch = name.match(/\b(20\d{2})\b/);
        const y = yearMatch ? yearMatch[1] : '2026';
        return `${y}-${m}-${d}`;
      }
    }
    return name.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9-]/g, '');
  };

  const updateCustomReportFileName = (filesList) => {
    if (!filesList || filesList.length === 0) {
      setWeeklySaveFileName('synthesis_report_empty.md');
      return;
    }
    
    const allNames = trimmedFiles.map(f => f.name);
    const isAllSelected = allNames.length > 0 && allNames.every(name => filesList.includes(name));
    
    if (isAllSelected) {
      setWeeklySaveFileName('synthesis_report_all.md');
      return;
    }

    // Find min and max dates
    const dates = filesList.map(f => parseFilenameToDate(f)).filter(d => d).sort();
    if (dates.length === 0) {
      setWeeklySaveFileName('synthesis_report_custom.md');
      return;
    }
    const minDate = dates[0].replace(/-/g, '_');
    const maxDate = dates[dates.length - 1].replace(/-/g, '_');
    
    if (minDate === maxDate) {
      setWeeklySaveFileName(`synthesis_report_${minDate}.md`);
    } else {
      setWeeklySaveFileName(`synthesis_report_${minDate}_to_${maxDate}.md`);
    }
  };

  const generateWeeklyReport = async () => {
    let start, end, filesToSend;
    if (useCustomRange) {
      if (selectedSynthesisFiles.length === 0) {
        showNotification('Please select at least one file for synthesis', 'warning');
        return;
      }
      filesToSend = selectedSynthesisFiles;
    } else {
      if (!selectedWeek) return;
      [start, end] = selectedWeek.split('|');
    }

    setIsGeneratingWeekly(true);
    showNotification('Aggregating logs and calling AI synthesis...', 'info');
    try {
      const res = await fetch('/api/report/weekly', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ start, end, files: filesToSend })
      });
      const data = await res.json();
      if (data.error) {
        throw new Error(data.error);
      }
      setWeeklyReport(data.report);
      setWeeklyStats(data.stats);
      showNotification('AI Synthesis report generated successfully!', 'success');
    } catch (err) {
      showNotification(`AI synthesis failed: ${err.message}`, 'error');
      alert(`Synthesis Failed!\n\nReason: ${err.message}`);
    } finally {
      setIsGeneratingWeekly(false);
    }
  };

  const saveWeeklyReport = async () => {
    if (!weeklyReport.trim() || !weeklySaveFileName.trim()) {
      showNotification('No report content or filename specified', 'error');
      return;
    }
    try {
      const res = await fetch('/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folder: 'reflectionsFolder',
          file: weeklySaveFileName,
          content: weeklyReport
        })
      });
      const data = await res.json();
      if (data.success) {
        showNotification(`Weekly synthesis report saved as ${weeklySaveFileName}!`, 'success');
        fetchFolderFiles('reflectionsFolder', setReflectionFiles);
      } else {
        showNotification(data.error || 'Failed to save weekly report', 'error');
      }
    } catch (err) {
      showNotification('Error saving report: ' + err.message, 'error');
    }
  };

  const executeSqlQuery = async (queryToRun = sqlQuery) => {
    if (!queryToRun.trim()) {
      showNotification('SQL query is empty', 'warning');
      return;
    }
    setIsSqlExecuting(true);
    setSqlError(null);
    setSqlResult(null);
    try {
      const res = await fetch('/api/db/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: queryToRun })
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to execute query');
      }
      setSqlResult(data);
      // Append to history if it's not already the most recent query in history
      setSqlHistory(prev => {
        if (prev[0] === queryToRun) return prev;
        return [queryToRun, ...prev.filter(q => q !== queryToRun)].slice(0, 10);
      });
      showNotification('SQL executed successfully', 'success');
    } catch (err) {
      setSqlError(err.message);
      showNotification('SQL error: ' + err.message, 'error');
    } finally {
      setIsSqlExecuting(false);
    }
  };

  const generateWrappedRecap = async () => {
    let start, end, filesToSend;
    if (useCustomRange) {
      if (selectedSynthesisFiles.length === 0) {
        showNotification('Please select at least one file for recap', 'warning');
        return;
      }
      filesToSend = selectedSynthesisFiles;
    } else {
      if (!selectedWeek) {
        showNotification('Please select a week for the recap', 'warning');
        return;
      }
      [start, end] = selectedWeek.split('|');
    }

    setIsGeneratingRecap(true);
    showNotification('Creating your Wrapped performance story...', 'info');
    try {
      const res = await fetch('/api/report/weekly/recap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ start, end, files: filesToSend })
      });
      const data = await res.json();
      if (data.error) {
        throw new Error(data.error);
      }
      setRecapData(data);
      setCurrentRecapSlide(0);
      setIsRecapOpen(true);
      showNotification('Your review Wrapped is ready! ✨', 'success');
    } catch (err) {
      showNotification(`Wrapped generation failed: ${err.message}`, 'error');
      alert(`Recap Failed!\n\nReason: ${err.message}`);
    } finally {
      setIsGeneratingRecap(false);
    }
  };

  const toggleTodoTask = async (fileName, taskIndex, currentStatus) => {
    try {
      const res = await fetch('/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName,
          taskIndex,
          completed: !currentStatus
        })
      });
      const data = await res.json();
      if (data.success) {
        showNotification('Task status synchronized!');
        loadTodos();
        loadReportInsights(); // Re-render todo widget stats
      }
    } catch (err) {
      showNotification('Error updating task: ' + err.message, 'error');
    }
  };

  const createDailyTodoFile = async (dateStr) => {
    const formattedDate = dateStr.replace(/-/g, '_');
    const fileName = `todo_${formattedDate}.md`;
    const defaultContent = `# To-dos - ${dateStr}\n- [ ] Write tasks from Discord here...\n`;

    try {
      const res = await fetch('/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folder: 'todosFolder',
          file: fileName,
          content: defaultContent
        })
      });
      const data = await res.json();
      if (data.success) {
        showNotification(`Created task file for ${dateStr}!`);
        loadTodos();
        fetchFolderFiles('todosFolder', setTodoFiles);
      }
    } catch (err) {
      showNotification('Failed to create to-do file: ' + err.message, 'error');
    }
  };

  const addTodoTaskDirectly = async (fileName, text) => {
    if (!text.trim()) return;
    try {
      // Find existing file content
      const fileRes = await fetch(`/api/files?folder=todosFolder&file=${fileName}`);
      const fileData = await fileRes.json();
      
      if (fileData.content) {
        const updatedContent = fileData.content.trim() + `\n- [ ] ${text}\n`;
        const writeRes = await fetch('/api/files', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            folder: 'todosFolder',
            file: fileName,
            content: updatedContent
          })
        });
        const writeData = await writeRes.json();
        if (writeData.success) {
          setNewTodoText('');
          showNotification('Task added!');
          loadTodos();
        }
      }
    } catch (err) {
      showNotification('Failed to append task: ' + err.message, 'error');
    }
  };

  const runTrimmer = async () => {
    try {
      showNotification('Running log trimmer...', 'info');
      const res = await fetch('/api/trim', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        showNotification(`Successfully trimmed ${data.count} daily logs!`, 'success');
        setHasAutoEnqueued(false); // Check for new fallback files on next insights refresh
        loadAllDirectories();
        loadReportInsights();
      } else {
        showNotification(data.error, 'error');
      }
    } catch (err) {
      showNotification('Trimming failed: ' + err.message, 'error');
    }
  };

  const runAIAnalysis = (fileName = null, forceAll = false) => {
    const actualFileName = (fileName && typeof fileName === 'string') ? fileName : null;

    if (!actualFileName) {
      if (forceAll) {
        const confirmAll = window.confirm("This will FORCE re-analyze ALL daily logs with AI, regardless of cache or previous results. This may consume a lot of API quota. Are you sure you want to proceed?");
        if (!confirmAll) return;

        const allFiles = reportInsights.map(d => d.fileName).filter(Boolean);
        if (allFiles.length === 0) {
          showNotification("No logs available to analyze", "info");
          return;
        }
        
        // Stop current processing to reset queue
        setIsAnalyzing(false);
        setAnalysisQueue(allFiles);
        setHasAutoEnqueued(true);
        setIsAnalyzing(true);
        showNotification(`Enqueued all ${allFiles.length} logs for full AI re-analysis`, 'info');
      } else {
        // Smart AI Sync: Only analyze logs that are fallback (unanalyzed or changed)
        const unanalyzedFiles = reportInsights.filter(d => d.isFallback).map(d => d.fileName).filter(Boolean);
        if (unanalyzedFiles.length === 0) {
          showNotification("All logs are already analyzed by AI and up-to-date! ✨", "success");
          return;
        }

        setIsAnalyzing(false);
        setAnalysisQueue(unanalyzedFiles);
        setHasAutoEnqueued(true);
        setIsAnalyzing(true);
        showNotification(`Enqueued ${unanalyzedFiles.length} new/changed log(s) for AI analysis`, 'info');
      }
    } else {
      // Enqueue a single file
      setAnalysisQueue(prev => {
        if (prev.includes(actualFileName)) return prev;
        return [...prev, actualFileName];
      });
      setIsAnalyzing(true);
      showNotification(`Enqueued ${actualFileName} for AI analysis`, 'info');
    }
  };


  // Tab & file viewing handlers
  const openFile = async (folderKey, fileName) => {
    try {
      const res = await fetch(`/api/files?folder=${folderKey}&file=${fileName}`);
      const data = await res.json();
      if (data.content !== undefined) {
        setViewedFileContent(data.content);
        setViewedFileName(fileName);
        setViewedFileFolder(folderKey);
        setIsEditingFile(false);

        // Add to active tabs if not present
        const tabId = `${folderKey}:${fileName}`;
        if (!openTabs.includes(tabId)) {
          setOpenTabs([...openTabs, tabId]);
        }
        setActiveTab(tabId);
      }
    } catch (err) {
      showNotification('Error loading file: ' + err.message, 'error');
    }
  };

  const saveEditedFile = async () => {
    try {
      const res = await fetch('/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folder: viewedFileFolder,
          file: viewedFileName,
          content: viewedFileContent
        })
      });
      const data = await res.json();
      if (data.success) {
        showNotification('File saved successfully!');
        setIsEditingFile(false);
        loadAllDirectories();
        loadTodos();
        loadReportInsights();
      }
    } catch (err) {
      showNotification('Failed to save file: ' + err.message, 'error');
    }
  };

  const closeTab = (tabId, e) => {
    e.stopPropagation();
    const updated = openTabs.filter(t => t !== tabId);
    setOpenTabs(updated);
    if (activeTab === tabId && updated.length > 0) {
      setActiveTab(updated[updated.length - 1]);
    }
  };

  // Lightbox zoom navigator
  const openLightbox = async (index) => {
    setLightboxLogIndex(index);
    if (index === -1 || reportInsights.length === 0) return;
    
    const insight = reportInsights[index];
    
    // Fetch raw log content for the left panel.
    try {
      const res = await fetch(`/api/files?folder=trimmedLogsFolder&file=${insight.fileName}`);
      const data = await res.json();
      if (data.content !== undefined) {
        setRawLogTextContent(data.content);
      }
    } catch (err) {
      console.error('Failed to load raw log for lightbox:', err);
    }

    // Set a default save-filename for the notebook panel if none is set yet.
    // This does NOT clear note content — the notebook is a persistent scratchpad.
    setLightboxNoteFileName(prev => {
      if (prev && prev.trim()) return prev; // keep whatever the user had
      const today = new Date().toISOString().split('T')[0].replace(/-/g, '_');
      return `reflection_${today}.md`;
    });
  };

  const navigateLightbox = (direction) => {
    if (lightboxLogIndex === -1 || reportInsights.length === 0) return;
    let nextIndex = lightboxLogIndex + direction;
    if (nextIndex < 0) nextIndex = reportInsights.length - 1;
    if (nextIndex >= reportInsights.length) nextIndex = 0;
    openLightbox(nextIndex);
  };

  const saveLightboxReflectionNote = async () => {
    if (!lightboxNoteFileName.trim()) return;
    try {
      const res = await fetch('/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folder: 'reflectionsFolder',
          file: lightboxNoteFileName,
          content: lightboxNoteContent
        })
      });
      const data = await res.json();
      if (data.success) {
        showNotification('Reflection note saved directly from zoom view!', 'success');
        fetchFolderFiles('reflectionsFolder', setReflectionFiles);
      }
    } catch (err) {
      showNotification('Failed to save reflection: ' + err.message, 'error');
    }
  };

  // Reflections Notebook handlers
  const loadNoteForEditing = async (fileName) => {
    try {
      const res = await fetch(`/api/files?folder=reflectionsFolder&file=${fileName}`);
      const data = await res.json();
      if (data.content !== undefined) {
        setNoteFileName(fileName);
        setNoteContent(data.content);
        setIsCreatingNewNote(false);
      }
    } catch (err) {
      showNotification('Failed to load note: ' + err.message, 'error');
    }
  };

  const saveReflectionNote = async () => {
    if (!noteFileName.trim()) {
      showNotification('Please enter a note filename.', 'error');
      return;
    }
    const cleanFileName = noteFileName.endsWith('.md') ? noteFileName : `${noteFileName}.md`;
    try {
      const res = await fetch('/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folder: 'reflectionsFolder',
          file: cleanFileName,
          content: noteContent
        })
      });
      const data = await res.json();
      if (data.success) {
        showNotification('Reflection note saved!');
        setNoteFileName(cleanFileName);
        fetchFolderFiles('reflectionsFolder', setReflectionFiles);
      }
    } catch (err) {
      showNotification('Failed to save note: ' + err.message, 'error');
    }
  };

  const handleCreateNewNote = () => {
    setNoteFileName('');
    setNoteContent('# Reflection Note\nDate: ' + new Date().toISOString().split('T')[0] + '\n\n- Write reflections here...\n');
    setIsCreatingNewNote(true);
  };

  // AI Chat Handlers
  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = { role: 'user', text: chatInput };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg.text,
          mode: chatMode,
          noContext: !chatSendContext,
          sendDbContext: chatSendDbContext
        })
      });
      const data = await res.json();
      if (data.reply) {
        let aiText = data.reply;
        
        // Parse for WRITE_FILE instruction trigger
        const writeFileIndex = aiText.indexOf('[WRITE_FILE]:');
        if (writeFileIndex !== -1) {
          const instructionBlock = aiText.substring(writeFileIndex);
          aiText = aiText.substring(0, writeFileIndex).trim();

          const parts = instructionBlock.replace('[WRITE_FILE]:', '').split('|');
          if (parts.length >= 3) {
            const folderKey = parts[0].trim();
            const fileName = parts[1].trim();
            const content = parts.slice(2).join('|').trim();

            // Execute the local write file operation
            await executeChatWriteCallback(folderKey, fileName, content);
          }
        }

        setChatMessages(prev => [...prev, { role: 'assistant', text: aiText }]);
      } else {
        setChatMessages(prev => [...prev, { role: 'assistant', text: `Error: ${data.error || 'Unknown response format'}` }]);
      }
    } catch (err) {
      setChatMessages(prev => [...prev, { role: 'assistant', text: `Network error: ${err.message}` }]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleChatSubmit(e);
    }
  };

  const startNewChat = () => {
    setConfirmDialog({
      isOpen: true,
      title: "Start New Chat",
      message: "Start a new chat session? This will clear current messages.",
      onConfirm: () => {
        setChatMessages([
          { role: 'assistant', text: 'Hello! I am your Weekly Review AI assistant. How can I help you analyze your journals, edit reflections, or update tasks today?' }
        ]);
        setChatInput('');
      }
    });
  };

  const deleteChat = () => {
    setConfirmDialog({
      isOpen: true,
      title: "Delete Chat",
      message: "Delete this chat? All messages will be permanently cleared.",
      onConfirm: () => {
        setChatMessages([]);
        setChatInput('');
      }
    });
  };

  const executeChatWriteCallback = async (folderKey, fileName, content) => {
    try {
      const res = await fetch('/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folder: folderKey,
          file: fileName,
          content
        })
      });
      const data = await res.json();
      if (data.success) {
        showNotification(`AI updated file: ${fileName}!`, 'success');
        loadAllDirectories();
        loadTodos();
        loadReportInsights();
      }
    } catch (err) {
      console.error('Failed to run AI file write callback:', err);
    }
  };

  const handleImportFiles = async (e, folderKey) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    showNotification(`Importing ${files.length} files...`, 'info');
    let successCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();

      await new Promise((resolve) => {
        reader.onload = async (event) => {
          const content = event.target.result;
          try {
            const res = await fetch('/api/files', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                folder: folderKey,
                file: file.name,
                content
              })
            });
            const data = await res.json();
            if (data.success) {
              successCount++;
            }
          } catch (err) {
            console.error(`Failed to upload file ${file.name}:`, err);
          }
          resolve();
        };
        reader.readAsText(file);
      });
    }

    showNotification(`Successfully imported ${successCount} files!`, 'success');
    loadAllDirectories();
    loadTodos();
    loadReportInsights();
    e.target.value = '';
  };

  const triggerImportFiles = async (folderKey) => {
    if (typeof window !== 'undefined' && window.showOpenFilePicker) {
      try {
        const fileHandles = await window.showOpenFilePicker({
          multiple: true,
          id: 'weekly-review-import',
          types: [
            {
              description: 'Markdown & Text Files',
              accept: {
                'text/markdown': ['.md'],
                'text/plain': ['.txt']
              }
            }
          ]
        });

        if (!fileHandles || fileHandles.length === 0) return;

        showNotification(`Importing ${fileHandles.length} files...`, 'info');
        let successCount = 0;

        for (const handle of fileHandles) {
          try {
            const file = await handle.getFile();
            const content = await file.text();
            const res = await fetch('/api/files', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                folder: folderKey,
                file: file.name,
                content
              })
            });
            const data = await res.json();
            if (data.success) {
              successCount++;
            }
          } catch (err) {
            console.error(`Failed to upload file from handle:`, err);
          }
        }

        showNotification(`Successfully imported ${successCount} files!`, 'success');
        loadAllDirectories();
        loadTodos();
        loadReportInsights();
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('File System Access API uploader failed, falling back:', err);
          const uploader = document.getElementById('raw-file-uploader');
          if (uploader) uploader.click();
        }
      }
    } else {
      const uploader = document.getElementById('raw-file-uploader');
      if (uploader) uploader.click();
    }
  };

  const createNewFileInFolder = async (folderKey) => {
    let defaultName = 'new_file.md';
    if (folderKey === 'todosFolder') {
      const today = new Date().toISOString().split('T')[0];
      defaultName = `todo_${today.replace(/-/g, '_')}.md`;
    } else if (folderKey === 'rawLogsFolder') {
      const today = new Date().toISOString().split('T')[0];
      defaultName = `${today.replace(/-/g, '_')}.md`;
    } else if (folderKey === 'reflectionsFolder') {
      defaultName = `reflection_${new Date().toISOString().split('T')[0].replace(/-/g, '_')}.md`;
    }
    
    setPromptDialog({
      isOpen: true,
      title: "New File",
      message: "Enter filename for the new file:",
      defaultValue: defaultName,
      value: defaultName,
      onConfirm: async (fileName) => {
        if (!fileName) return;

        const cleanFileName = fileName.endsWith('.md') ? fileName : `${fileName}.md`;
        let initialContent = '# New File\n';
        if (folderKey === 'todosFolder') {
          const dateStr = cleanFileName.replace('todo_', '').replace('.md', '').replace(/_/g, '-');
          initialContent = `# To-dos - ${dateStr}\n- [ ] `;
        } else if (folderKey === 'rawLogsFolder') {
          initialContent = `# Journal\n\n### 4. Daily log:\n`;
        }

        try {
          const res = await fetch('/api/files', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              folder: folderKey,
              file: cleanFileName,
              content: initialContent
            })
          });
          const data = await res.json();
          if (data.success) {
            showNotification(`Created file "${cleanFileName}"!`, 'success');
            loadAllDirectories();
            loadTodos();
            loadReportInsights();
            openFile(folderKey, cleanFileName);
          }
        } catch (err) {
          showNotification('Failed to create file: ' + err.message, 'error');
        }
      }
    });
  };

  const deleteFileFromFolder = async (folderKey, fileName, e) => {
    e.stopPropagation();
    setConfirmDialog({
      isOpen: true,
      title: "Confirm Deletion",
      message: `Are you sure you want to delete "${fileName}"?`,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/files?folder=${folderKey}&file=${fileName}`, {
            method: 'DELETE'
          });
          const data = await res.json();
          if (data.success) {
            showNotification(`Deleted file "${fileName}"!`, 'success');
            
            const tabId = `${folderKey}:${fileName}`;
            const updatedTabs = openTabs.filter(t => t !== tabId);
            setOpenTabs(updatedTabs);
            if (activeTab === tabId) {
              if (updatedTabs.length > 0) {
                setActiveTab(updatedTabs[updatedTabs.length - 1]);
              } else {
                setActiveTab('dashboard');
              }
            }
            
            if (viewedFileName === fileName && viewedFileFolder === folderKey) {
              setViewedFileContent('');
              setViewedFileName('');
              setViewedFileFolder('');
              setIsEditingFile(false);
            }

            loadAllDirectories();
            loadTodos();
            loadReportInsights();
          }
        } catch (err) {
          showNotification('Failed to delete file: ' + err.message, 'error');
        }
      }
    });
  };

  const deleteAllFilesInFolder = async (folderKey, fileList, e) => {
    e.stopPropagation();
    if (fileList.length === 0) { showNotification('Folder is already empty.', 'info'); return; }
    setConfirmDialog({
      isOpen: true,
      title: "Confirm Folder Deletion",
      message: `Delete ALL ${fileList.length} file(s) in this folder? This cannot be undone.`,
      onConfirm: async () => {
        let deleted = 0;
        for (const file of fileList) {
          try {
            const res = await fetch(`/api/files?folder=${folderKey}&file=${file.name}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) deleted++;
          } catch {}
        }
        showNotification(`Deleted ${deleted} of ${fileList.length} file(s).`, 'success');
        loadAllDirectories();
        loadTodos();
        loadReportInsights();
      }
    });
  };

  const changeTheme = (theme) => {
    setAppTheme(theme);
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('helper_app_theme', theme);
  };

  const toggleAppTheme = () => {
    const themes = ['dark', 'light', 'oled', 'cyberpunk', 'forest'];
    const currentIndex = themes.indexOf(appTheme);
    const nextTheme = themes[currentIndex === -1 ? 0 : (currentIndex + 1) % themes.length];
    changeTheme(nextTheme);
  };

  const renderMarkdown = (md) => {
    if (!md) return '';
    let html = md
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/^### (.*$)/gim, '<h3 style="color:var(--text-white);margin:16px 0 8px 0;font-size:15px;font-weight:600">$1</h3>')
      .replace(/^## (.*$)/gim, '<h2 style="color:var(--text-white);margin:20px 0 10px 0;font-size:18px;font-weight:600;border-bottom:1px solid var(--border-color);padding-bottom:4px">$1</h2>')
      .replace(/^# (.*$)/gim, '<h1 style="color:var(--text-white);margin:24px 0 12px 0;font-size:22px;font-weight:700">$1</h1>')
      .replace(/\*\*(.*?)\*\*/g, '<strong style="color:var(--text-white)">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/^\s*-\s*\[x\]\s*(.*$)/gim, '<div style="display:flex;align-items:center;gap:6px;margin:4px 0"><i class="fas fa-check-circle" style="color:#10b981;font-size:12px"></i><span style="text-decoration:line-through;color:var(--text-muted)">$1</span></div>')
      .replace(/^\s*-\s*\[\s*\]\s*(.*$)/gim, '<div style="display:flex;align-items:center;gap:6px;margin:4px 0"><i class="far fa-circle" style="color:var(--text-muted);font-size:12px"></i><span>$1</span></div>')
      .replace(/^\s*-\s*(?!\[[ x]\])(.*$)/gim, '<li style="margin-left:16px;margin-bottom:4px">$1</li>')
      .replace(/```([\s\S]*?)```/g, '<pre style="background-color:var(--bg-sidebar);border:1px solid var(--border-color);font-family:var(--font-mono);border-radius:6px;padding:12px;font-size:12.5px;margin:12px 0;overflow-x:auto;white-space:pre">$1</pre>')
      .replace(/`(.*?)`/g, '<code style="background-color:var(--bg-sidebar);border:1px solid var(--border-color);padding:2px 4px;border-radius:3px;font-family:var(--font-mono);font-size:12px;color:var(--accent-color)">$1</code>')
      .replace(/^\s*---\s*$/gim, '<hr style="border:none;border-top:1px solid var(--border-color);margin:16px 0" />')
      .split('\n').map(line => {
        if (line.trim().startsWith('<h') || line.trim().startsWith('<li') || line.trim().startsWith('<div') || line.trim().startsWith('<pre') || line.trim().startsWith('<hr') || line.trim() === '') {
          return line;
        }
        return `<p style="margin-bottom:8px;line-height:1.6">${line}</p>`;
      }).join('\n');
    return html;
  };

  const renderFolderActionButton = (actionId, folderKey, filesList) => {
    if (actionId === 'newFile') {
      return (
        <button 
          key="newFile"
          onClick={(e) => { e.stopPropagation(); createNewFileInFolder(folderKey); }} 
          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '11px', padding: '2px 4px', borderRadius: '3px' }} 
          title="New file"
        >
          <i className="fas fa-plus"></i>
        </button>
      );
    }
    if (actionId === 'deleteAll') {
      return (
        <button 
          key="deleteAll"
          onClick={(e) => deleteAllFilesInFolder(folderKey, filesList, e)} 
          style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '11px', padding: '2px 4px', borderRadius: '3px', opacity: 0.7 }} 
          title="Delete all files"
        >
          <i className="fas fa-trash"></i>
        </button>
      );
    }
    if (actionId === 'import' && folderKey === 'rawLogsFolder') {
      return (
        <React.Fragment key="import">
          <button 
            onClick={(e) => { e.stopPropagation(); triggerImportFiles(folderKey); }} 
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '11px', padding: '2px 4px', borderRadius: '3px' }} 
            title="Import files"
          >
            <i className="fas fa-file-import"></i>
          </button>
          <input type="file" id="raw-file-uploader" multiple accept=".md,.txt" style={{ display: 'none' }} onChange={(e) => handleImportFiles(e, 'rawLogsFolder')} />
        </React.Fragment>
      );
    }
    if (actionId === 'generate' && folderKey === 'todosFolder') {
      return (
        <button 
          key="generate"
          onClick={(e) => { e.stopPropagation(); generateTodosFromLogs(); }} 
          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '11px', padding: '2px 4px', borderRadius: '3px' }} 
          title="Generate Todos from Logs"
        >
          <i className="fas fa-calendar-plus"></i>
        </button>
      );
    }
    return null;
  };

  // Batch selection handlers
  const toggleFileSelection = (folderKey, fileName, e) => {
    if (e) e.stopPropagation();
    setSelectedFiles(prev => {
      const current = prev[folderKey] || [];
      const updated = current.includes(fileName)
        ? current.filter(name => name !== fileName)
        : [...current, fileName];
      return { ...prev, [folderKey]: updated };
    });
  };

  const deleteSelectedFiles = async (folderKey, e) => {
    if (e) e.stopPropagation();
    const list = selectedFiles[folderKey] || [];
    if (list.length === 0) return;

    setConfirmDialog({
      isOpen: true,
      title: "Confirm Batch Deletion",
      message: `Are you sure you want to delete the ${list.length} selected file(s)? This cannot be undone.`,
      onConfirm: async () => {
        let deleted = 0;
        for (const fileName of list) {
          try {
            const res = await fetch(`/api/files?folder=${folderKey}&file=${fileName}`, {
              method: 'DELETE'
            });
            const data = await res.json();
            if (data.success) {
              deleted++;
              const tabId = `${folderKey}:${fileName}`;
              setOpenTabs(prev => {
                const updated = prev.filter(t => t !== tabId);
                if (activeTab === tabId) {
                  if (updated.length > 0) setActiveTab(updated[updated.length - 1]);
                  else setActiveTab('dashboard');
                }
                return updated;
              });

              if (viewedFileName === fileName && viewedFileFolder === folderKey) {
                setViewedFileContent('');
                setViewedFileName('');
                setViewedFileFolder('');
                setIsEditingFile(false);
              }
            }
          } catch (err) {
            console.error(`Failed to delete ${fileName}:`, err);
          }
        }
        showNotification(`Deleted ${deleted} of ${list.length} file(s).`, 'success');
        
        setSelectedFiles(prev => ({ ...prev, [folderKey]: [] }));
        setBatchSelectModes(prev => ({ ...prev, [folderKey]: false }));

        loadAllDirectories();
        loadTodos();
        loadReportInsights();
      }
    });
  };

  const renderFolderFileItem = (folderKey, file) => {
    const isBatchMode = batchSelectModes[folderKey];
    const isSelected = (selectedFiles[folderKey] || []).includes(file.name);

    const isTodo = folderKey === 'todosFolder';
    const todoData = isTodo ? todosData.find(t => t.fileName === file.name) : null;
    const isTodoEmpty = isTodo && todoData && todoData.stats && todoData.stats.total === 0;
    const textColor = isTodoEmpty ? '#f59e0b' : 'var(--text-main)';

    if (isBatchMode) {
      return (
        <div 
          key={file.name} 
          onClick={(e) => toggleFileSelection(folderKey, file.name, e)} 
          style={{ fontSize: '12px', cursor: 'pointer', padding: '2px 6px', borderRadius: '3px', display: 'flex', alignItems: 'center', gap: '8px' }} 
          className="file-item-hover"
        >
          <input 
            type="checkbox" 
            checked={isSelected}
            onChange={() => {}} 
            style={{ cursor: 'pointer', pointerEvents: 'none', width: '12px', height: '12px' }}
          />
          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '5px', color: textColor }}>
            <i className="far fa-file-alt" style={{ fontSize: '11px', opacity: 0.5, color: isTodoEmpty ? '#f59e0b' : 'inherit' }}></i> {file.name}
          </div>
        </div>
      );
    }

    return (
      <div 
        key={file.name} 
        onClick={() => openFile(folderKey, file.name)} 
        style={{ fontSize: '12px', cursor: 'pointer', padding: '2px 6px', borderRadius: '3px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }} 
        className="file-item-hover"
      >
        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '5px', color: textColor }}>
          <i className="far fa-file-alt" style={{ fontSize: '11px', opacity: 0.5, color: isTodoEmpty ? '#f59e0b' : 'inherit' }}></i> {file.name}
        </div>
        {folderKey !== 'root' && (
          <button 
            onClick={(e) => deleteFileFromFolder(folderKey, file.name, e)} 
            style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '11px', padding: '2px' }} 
            className="delete-btn" 
            title="Delete"
          >
            <i className="fas fa-trash-alt"></i>
          </button>
        )}
      </div>
    );
  };

  const renderFolderHeaderActions = (folderKey, filesList, allActions) => {
    const pinned = pinnedActions[folderKey] || [];
    const isOpen = openEllipsisFolder === folderKey;
    const isBatchMode = batchSelectModes[folderKey];
    const selected = selectedFiles[folderKey] || [];

    const togglePin = (actionId, e) => {
      e.stopPropagation();
      setPinnedActions(prev => {
        const current = prev[folderKey] || [];
        const updated = current.includes(actionId)
          ? current.filter(id => id !== actionId)
          : [...current, actionId];
        return { ...prev, [folderKey]: updated };
      });
    };

    const setSort = (sortMode, e) => {
      e.stopPropagation();
      setSortOrders(prev => ({ ...prev, [folderKey]: sortMode }));
    };

    const currentSort = sortOrders[folderKey] || 'name-desc';

    if (isBatchMode) {
      const allSelected = selected.length === filesList.length && filesList.length > 0;
      return (
        <div className="folder-header-container" style={{ display: 'flex', alignItems: 'center', gap: '6px' }} onClick={(e) => e.stopPropagation()}>
          <div style={{ display: 'flex', gap: '4px', alignItems: 'center', opacity: 1 }} className="folder-actions">
            <input 
              type="checkbox" 
              checked={allSelected}
              onChange={(e) => {
                e.stopPropagation();
                setSelectedFiles(prev => ({
                  ...prev,
                  [folderKey]: e.target.checked ? filesList.map(f => f.name) : []
                }));
              }}
              style={{ cursor: 'pointer', width: '12px', height: '12px' }}
              title="Select all"
            />
            <button 
              onClick={(e) => deleteSelectedFiles(folderKey, e)}
              disabled={selected.length === 0}
              style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: selected.length === 0 ? 'not-allowed' : 'pointer', fontSize: '11px', padding: '2px 4px', opacity: selected.length === 0 ? 0.4 : 1 }}
              title="Delete selected files"
            >
              <i className="fas fa-trash-alt"></i> ({selected.length})
            </button>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setBatchSelectModes(prev => ({ ...prev, [folderKey]: false }));
                setSelectedFiles(prev => ({ ...prev, [folderKey]: [] }));
              }}
              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '11px', padding: '2px 4px' }}
              title="Cancel selection"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="folder-header-container" style={{ display: 'flex', alignItems: 'center', gap: '2px' }} onClick={(e) => e.stopPropagation()}>
        {/* Render Pinned Actions */}
        <div style={{ display: 'flex', gap: '2px', alignItems: 'center', opacity: 0, transition: 'opacity 0.15s' }} className="folder-actions">
          {allActions.map(action => {
            if (pinned.includes(action.id)) {
              return renderFolderActionButton(action.id, folderKey, filesList);
            }
            return null;
          })}
          
          {/* Ellipsis Toggle Button */}
          <button 
            className="ellipsis-btn" 
            onClick={(e) => {
              e.stopPropagation();
              setOpenEllipsisFolder(isOpen ? null : folderKey);
            }}
            title="More actions & sorting"
          >
            <i className="fas fa-ellipsis-v"></i>
          </button>
        </div>

        {/* Ellipsis Dropdown Menu */}
        {isOpen && (
          <div className="glass-dropdown-menu" style={{ display: 'flex', flexDirection: 'column' }}>
            {/* Sorting Section */}
            <div className="glass-dropdown-section">Sort Order</div>
            <div className="glass-dropdown-item" onClick={(e) => setSort('name-desc', e)} style={{ color: currentSort === 'name-desc' ? 'var(--accent-color)' : 'inherit', fontWeight: currentSort === 'name-desc' ? '500' : 'normal' }}>
              <span>Name (Z-A / Latest)</span>
              {currentSort === 'name-desc' && <i className="fas fa-check"></i>}
            </div>
            <div className="glass-dropdown-item" onClick={(e) => setSort('name-asc', e)} style={{ color: currentSort === 'name-asc' ? 'var(--accent-color)' : 'inherit', fontWeight: currentSort === 'name-asc' ? '500' : 'normal' }}>
              <span>Name (A-Z)</span>
              {currentSort === 'name-asc' && <i className="fas fa-check"></i>}
            </div>
            <div className="glass-dropdown-item" onClick={(e) => setSort('mtime-desc', e)} style={{ color: currentSort === 'mtime-desc' ? 'var(--accent-color)' : 'inherit', fontWeight: currentSort === 'mtime-desc' ? '500' : 'normal' }}>
              <span>Modified (Newest)</span>
              {currentSort === 'mtime-desc' && <i className="fas fa-check"></i>}
            </div>
            <div className="glass-dropdown-item" onClick={(e) => setSort('mtime-asc', e)} style={{ color: currentSort === 'mtime-asc' ? 'var(--accent-color)' : 'inherit', fontWeight: currentSort === 'mtime-asc' ? '500' : 'normal' }}>
              <span>Modified (Oldest)</span>
              {currentSort === 'mtime-asc' && <i className="fas fa-check"></i>}
            </div>

            {/* Customize Visible Buttons Section */}
            <div className="glass-dropdown-section">Pin Actions</div>
            {allActions.map(action => {
              const isPinned = pinned.includes(action.id);
              return (
                <div 
                  key={`pin-${action.id}`}
                  className="glass-dropdown-item" 
                  onClick={(e) => togglePin(action.id, e)}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <i className={`fas ${action.icon}`} style={{ opacity: 0.6, width: '14px', textAlign: 'center' }}></i>
                    {action.label}
                  </span>
                  <input 
                    type="checkbox" 
                    checked={isPinned} 
                    onChange={() => {}} 
                    style={{ pointerEvents: 'none', cursor: 'pointer' }}
                  />
                </div>
              );
            })}

            {/* Unpinned/Collapsed Action Triggers Section */}
            {allActions.some(a => !pinned.includes(a.id)) && (
              <>
                <div className="glass-dropdown-section">Actions</div>
                {allActions.map(action => {
                  if (!pinned.includes(action.id)) {
                    return (
                      <div 
                        key={`action-${action.id}`}
                        className="glass-dropdown-item" 
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenEllipsisFolder(null); // close menu
                          if (action.id === 'newFile') createNewFileInFolder(folderKey);
                          else if (action.id === 'deleteAll') deleteAllFilesInFolder(folderKey, filesList, e);
                          else if (action.id === 'import') triggerImportFiles(folderKey);
                          else if (action.id === 'generate') generateTodosFromLogs();
                        }}
                        style={{ color: action.color || 'inherit' }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <i className={`fas ${action.icon}`} style={{ width: '14px', textAlign: 'center' }}></i>
                          {action.label}
                        </span>
                      </div>
                    );
                  }
                  return null;
                })}
              </>
            )}

            {/* Selection Section */}
            <div className="glass-dropdown-section">Selection</div>
            <div 
              className="glass-dropdown-item" 
              onClick={(e) => {
                e.stopPropagation();
                setOpenEllipsisFolder(null);
                setBatchSelectModes(prev => ({ ...prev, [folderKey]: true }));
              }}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <span><i className="fas fa-tasks" style={{ width: '14px', textAlign: 'center', opacity: 0.6 }}></i> Select Multiple Files</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderExpandedWidgetModal = () => {
    if (!expandedWidgetId) return null;

    let title = "";
    let iconClass = "";
    let iconColor = "";
    let content = null;
    let width = '600px';

    if (expandedWidgetId === 'todoChart') {
      title = "Daily Tasks Completion";
      iconClass = "fa-tasks";
      iconColor = "#10b981";
      const selectedDay = todosData.find(d => d.date === selectedTodoDate);
      content = (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ flex: 1, maxHeight: '160px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '10px', padding: '12px 8px 4px 8px', backgroundColor: 'var(--bg-main)', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
            {todosData.slice(0, 14).reverse().map(d => {
              const percent = d.stats.percent;
              const barHeightPercent = Math.max(5, Math.round((percent / 100) * 75));
              return (
                <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', position: 'relative' }} title={`${d.date}: ${percent}% completed`}>
                  <div style={{ fontSize: '8px', color: percent === 100 ? '#10b981' : 'var(--text-white)', marginBottom: '4px', fontWeight: 'bold' }}>
                    {percent}%
                  </div>
                  <div 
                    style={{ 
                      width: '100%', 
                      height: `${barHeightPercent}%`, 
                      backgroundColor: percent === 100 ? '#10b981' : 'var(--accent-color, #3b82f6)', 
                      borderRadius: '4px 4px 0 0', 
                      minHeight: '2px', 
                      transition: 'height 0.3s ease'
                    }}
                  ></div>
                  <div style={{ fontSize: '8px', color: 'var(--text-muted)', marginTop: '6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%', textAlign: 'center' }}>
                    {d.date.substring(5)}
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', marginBottom: '8px' }}>
            Last 14 days task completion rates
          </div>
          {selectedDay && (
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-white)' }}>Checklist for {selectedDay.date}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '350px', overflowY: 'auto' }}>
                {selectedDay.tasks.map((task) => (
                  <div 
                    key={task.index} 
                    onClick={() => toggleTodoTask(selectedDay.fileName, task.index, task.completed)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 10px',
                      borderRadius: '4px',
                      backgroundColor: 'var(--bg-input)',
                      cursor: 'pointer',
                      fontSize: '12px',
                      textDecoration: task.completed ? 'line-through' : 'none',
                      color: task.completed ? 'var(--text-muted)' : 'var(--text-white)',
                      borderLeft: `2.5px solid ${task.completed ? '#10b981' : '#f59e0b'}`
                    }}
                    className="file-item-hover"
                  >
                    <i className={`far ${task.completed ? 'fa-check-circle' : 'fa-circle'}`} style={{ color: task.completed ? '#10b981' : 'var(--text-muted)', fontSize: '13px' }}></i>
                    <span>{task.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    } 
    
    else if (expandedWidgetId === 'focusAreas') {
      title = "Study Focus Areas (All Available Data)";
      iconClass = "fa-bullseye";
      iconColor = "#a855f7";
      const recentLogs = reportInsights.slice(0, 30);
      const sums = { math: 0, ml: 0, programming: 0, writing: 0 };
      recentLogs.forEach(d => {
        if (d.focusAreas) {
          sums.math += d.focusAreas.math || 0;
          sums.ml += d.focusAreas.ml || 0;
          sums.programming += d.focusAreas.programming || 0;
          sums.writing += d.focusAreas.writing || 0;
        }
      });
      const maxVal = Math.max(sums.math, sums.ml, sums.programming, sums.writing, 5);
      content = (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Focus breakdown over the last 30 days.</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {[
              { label: 'Math & Linear Algebra', value: sums.math, color: '#a855f7', icon: 'fa-square-root-alt' },
              { label: 'Data Science & ML', value: sums.ml, color: '#10b981', icon: 'fa-brain' },
              { label: 'Programming & Projects', value: sums.programming, color: '#007acc', icon: 'fa-code' },
              { label: 'Writing & Planning', value: sums.writing, color: '#eab308', icon: 'fa-edit' }
            ].map(area => {
              const pct = Math.max(5, (area.value / maxVal) * 100);
              return (
                <div key={area.label} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-main)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <i className={`fas ${area.icon}`} style={{ color: area.color, fontSize: '13px' }}></i>
                      {area.label}
                    </span>
                    <span style={{ fontWeight: 'bold', color: 'var(--text-white)' }}>{area.value} references</span>
                  </div>
                  <div style={{ height: '12px', backgroundColor: 'var(--bg-main)', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                    <div style={{ width: `${pct}%`, height: '100%', backgroundColor: area.color, borderRadius: '6px', transition: 'width 0.5s' }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    } 
    
    else if (expandedWidgetId === 'habitTracker') {
      title = "Habit Streak Tracker (Last 30 Days)";
      iconClass = "fa-fire";
      iconColor = "#f97316";
      width = '800px';
      content = (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Scroll vertically to see habit history over the last 30 days.</div>
          <div style={{ overflowX: 'auto', width: '100%', paddingBottom: '6px' }}>
            <div style={{ minWidth: `${100 + reportHabits.length * 90}px`, display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', fontSize: '11px', fontWeight: 'bold', color: 'var(--text-muted)' }}>
                <span style={{ width: '100px', flexShrink: 0 }}>Date</span>
                {reportHabits.map(habit => (
                  <span key={habit.key} style={{ flex: 1, minWidth: '90px', textAlign: 'center' }}>
                    {habit.icon} {habit.name}
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '450px', overflowY: 'auto' }}>
                {reportInsights.slice(0, 30).map(d => {
                  const h = d.habits || {};
                  return (
                    <div key={d.date} style={{ display: 'flex', alignItems: 'center', fontSize: '12px', padding: '6px 0', borderBottom: '1px dashed rgba(255,255,255,0.05)' }}>
                      <span style={{ width: '100px', color: 'var(--text-muted)', fontWeight: 'bold', flexShrink: 0 }}>{d.date}</span>
                      {reportHabits.map(habit => {
                        const done = !!h[habit.key];
                        return (
                          <span key={habit.key} style={{ flex: 1, minWidth: '90px', textAlign: 'center' }}>
                            <i 
                              className={done ? "fas fa-check-circle" : "far fa-circle"} 
                              style={{ color: done ? '#10b981' : 'rgba(255,255,255,0.1)', fontSize: '14px' }}
                            ></i>
                          </span>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      );
    } 
    
    else if (expandedWidgetId === 'wordCount') {
      title = "Reflection Lengths Trend";
      iconClass = "fa-pen-nib";
      iconColor = "#007acc";
      width = '700px';
      const localMaxWords = reportInsights.length > 0 ? Math.max(...reportInsights.map(d => d.wordCount), 100) : 100;
      content = (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ flex: 1, height: '200px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '10px', padding: '16px 12px 6px 12px', backgroundColor: 'var(--bg-main)', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
            {reportInsights.slice(0, 15).reverse().map(d => {
              const barHeightPercent = Math.max(10, Math.round((d.wordCount / localMaxWords) * 75));
              return (
                <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', position: 'relative' }} title={`${d.date}: ${d.wordCount} words`}>
                  <div style={{ fontSize: '8px', color: 'var(--text-muted)', marginBottom: '4px' }}>{d.wordCount}</div>
                  <div style={{ width: '100%', height: `${barHeightPercent}%`, backgroundColor: 'var(--accent-color)', borderRadius: '3px 3px 0 0', minHeight: '4px' }}></div>
                  <div style={{ fontSize: '8px', color: 'var(--text-muted)', marginTop: '6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%', textAlign: 'center' }}>
                    {d.date.substring(5)}
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center' }}>
            Last 15 logs reflection sizes (word counts)
          </div>
        </div>
      );
    } 
    
    else if (expandedWidgetId === 'timeAllocation') {
      title = "Daily Time Distribution (Last 14 Days)";
      iconClass = "fa-chart-bar";
      iconColor = "#3b82f6";
      width = '800px';
      content = (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '450px', overflowY: 'auto', paddingRight: '4px' }}>
            {reportInsights.slice(0, 14).map(d => {
              const alloc = d.timeAllocation || { work: 4, sleep: 7, distraction: 2, necessary: 3 };
              const total = alloc.work + alloc.sleep + alloc.distraction + alloc.necessary;
              const workPct = Math.max(0, Math.min(100, (alloc.work / total) * 100));
              const sleepPct = Math.max(0, Math.min(100, (alloc.sleep / total) * 100));
              const distractionPct = Math.max(0, Math.min(100, (alloc.distraction / total) * 100));
              const necessaryPct = Math.max(0, Math.min(100, (alloc.necessary / total) * 100));

              return (
                <div key={d.date} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 'bold' }}>
                    <span style={{ color: 'var(--text-white)' }}>{d.date}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '10px' }}>
                      Work: {alloc.work}h | Sleep: {alloc.sleep}h | Distractions: {alloc.distraction}h | Necessary: {alloc.necessary}h
                    </span>
                  </div>
                  <div style={{ height: '18px', display: 'flex', borderRadius: '4px', overflow: 'hidden', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-main)' }}>
                    <div style={{ width: `${workPct}%`, backgroundColor: '#3b82f6', height: '100%' }} title={`Work: ${alloc.work} hours (${Math.round(workPct)}%)`}></div>
                    <div style={{ width: `${sleepPct}%`, backgroundColor: '#10b981', height: '100%' }} title={`Sleep: ${alloc.sleep} hours (${Math.round(sleepPct)}%)`}></div>
                    <div style={{ width: `${distractionPct}%`, backgroundColor: '#ef4444', height: '100%' }} title={`Distractions: ${alloc.distraction} hours (${Math.round(distractionPct)}%)`}></div>
                    <div style={{ width: `${necessaryPct}%`, backgroundColor: '#6b7280', height: '100%' }} title={`Necessary: ${alloc.necessary} hours (${Math.round(necessaryPct)}%)`}></div>
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', fontSize: '11px', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-main)' }}><span style={{ display: 'inline-block', width: '10px', height: '10px', backgroundColor: '#3b82f6', borderRadius: '2px' }}></span> Work</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-main)' }}><span style={{ display: 'inline-block', width: '10px', height: '10px', backgroundColor: '#10b981', borderRadius: '2px' }}></span> Sleep</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-main)' }}><span style={{ display: 'inline-block', width: '10px', height: '10px', backgroundColor: '#ef4444', borderRadius: '2px' }}></span> Distractions</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-main)' }}><span style={{ display: 'inline-block', width: '10px', height: '10px', backgroundColor: '#6b7280', borderRadius: '2px' }}></span> Necessary</span>
          </div>
        </div>
      );
    } 
    
    else if (expandedWidgetId === 'timeline') {
      title = "Timeline Events Tracker (All Days)";
      iconClass = "fa-history";
      iconColor = "#eab308";
      width = '800px';
      content = (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '550px', overflowY: 'auto' }}>
          {reportInsights.map((insight) => (
            <div key={insight.date} style={{ backgroundColor: 'var(--bg-main)', borderRadius: '8px', padding: '14px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-white)', marginBottom: '10px', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px' }}>
                {insight.date}
              </div>
              {insight.events.length === 0 ? (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No timestamps parsed inside this day's daily log.</span>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingLeft: '8px' }}>
                  {insight.events.map((e, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', fontSize: '13px' }}>
                      <span style={{ fontWeight: 'bold', color: 'var(--text-link)', minWidth: '70px', fontFamily: 'var(--font-mono)' }}>{e.time}</span>
                      <span style={{ color: 'var(--text-main)' }}>{e.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="lightbox-overlay" onClick={() => setExpandedWidgetId(null)} style={{ zIndex: 1200, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div className="lightbox-content" style={{ maxWidth: width, width: '95%', maxHeight: '85vh', display: 'flex', flexDirection: 'column', padding: '24px', position: 'relative' }} onClick={(e) => e.stopPropagation()}>
          <div className="lightbox-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '16px' }}>
            <h3 style={{ color: 'var(--text-white)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px' }}>
              <i className={`fas ${iconClass}`} style={{ color: iconColor }}></i> {title}
            </h3>
            <button className="lightbox-close" onClick={() => setExpandedWidgetId(null)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '18px' }}>
              <i className="fas fa-times"></i>
            </button>
          </div>
          <div style={{ flex: 1, overflowY: expandedWidgetId === 'habitTracker' ? 'hidden' : 'auto' }}>
            {content}
          </div>
        </div>
      </div>
    );
  };

  // Custom SVG Bar Chart calculation
  const maxWordCount = reportInsights.length > 0 ? Math.max(...reportInsights.map(d => d.wordCount), 100) : 100;
  
  return (
    <div className="app-container" style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw' }}>
      
      {/* Toast Alert Notification */}
      {notification && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          backgroundColor: notification.type === 'error' ? '#ef4444' : notification.type === 'success' ? '#10b981' : '#007acc',
          color: '#ffffff',
          padding: '10px 16px',
          borderRadius: '6px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          zIndex: 9999,
          fontSize: '13px',
          fontWeight: '500',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <i className={`fas ${notification.type === 'error' ? 'fa-exclamation-circle' : notification.type === 'success' ? 'fa-check-circle' : 'fa-info-circle'}`}></i>
          {notification.message}
        </div>
      )}

      {/* Custom Confirmation Dialog */}
      {confirmDialog.isOpen && (
        <div className="lightbox-overlay" style={{ zIndex: 1100, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div className="lightbox-content" style={{ 
            maxWidth: '420px', 
            padding: '24px', 
            textAlign: 'center', 
            display: 'flex', 
            flexDirection: 'column', 
            gap: '16px',
            backgroundColor: 'var(--bg-sidebar)',
            border: '1px solid var(--border-color)',
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
            borderRadius: '8px'
          }}>
            <h3 style={{ color: 'var(--text-white)', fontSize: '16px', fontWeight: '600', margin: 0 }}>
              {confirmDialog.title}
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: '1.5', margin: 0 }}>
              {confirmDialog.message}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '4px' }}>
              <button 
                onClick={() => setConfirmDialog({ ...confirmDialog, isOpen: false })} 
                className="settings-btn" 
                style={{ 
                  backgroundColor: 'transparent', 
                  border: '1px solid var(--border-color)', 
                  color: 'var(--text-main)', 
                  padding: '6px 14px',
                  fontSize: '12.5px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  if (confirmDialog.onConfirm) confirmDialog.onConfirm();
                  setConfirmDialog({ ...confirmDialog, isOpen: false });
                }} 
                className="settings-btn" 
                style={{ 
                  backgroundColor: '#ef4444', 
                  color: '#ffffff',
                  padding: '6px 14px',
                  fontSize: '12.5px',
                  cursor: 'pointer'
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Prompt Dialog */}
      {promptDialog.isOpen && (
        <div className="lightbox-overlay" style={{ zIndex: 1100, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              if (promptDialog.onConfirm) promptDialog.onConfirm(promptDialog.value);
              setPromptDialog({ ...promptDialog, isOpen: false });
            }}
            className="lightbox-content" 
            style={{ 
              maxWidth: '420px', 
              padding: '24px', 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '16px',
              backgroundColor: 'var(--bg-sidebar)',
              border: '1px solid var(--border-color)',
              boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
              borderRadius: '8px'
            }}
          >
            <h3 style={{ color: 'var(--text-white)', fontSize: '16px', fontWeight: '600', margin: 0, textAlign: 'center' }}>
              {promptDialog.title}
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: '1.5', margin: 0, textAlign: 'center' }}>
              {promptDialog.message}
            </p>
            <input 
              type="text" 
              value={promptDialog.value}
              onChange={(e) => setPromptDialog({ ...promptDialog, value: e.target.value })}
              className="settings-input"
              autoFocus
              style={{
                width: '100%',
                backgroundColor: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-white)',
                padding: '8px 12px',
                borderRadius: '4px',
                fontSize: '13px',
                outline: 'none'
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '4px' }}>
              <button 
                type="button"
                onClick={() => setPromptDialog({ ...promptDialog, isOpen: false })} 
                className="settings-btn" 
                style={{ 
                  backgroundColor: 'transparent', 
                  border: '1px solid var(--border-color)', 
                  color: 'var(--text-main)', 
                  padding: '6px 14px',
                  fontSize: '12.5px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="settings-btn" 
                style={{ 
                  backgroundColor: 'var(--accent-color)', 
                  color: '#ffffff',
                  padding: '6px 14px',
                  fontSize: '12.5px',
                  cursor: 'pointer'
                }}
              >
                Confirm
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Habit Keywords Editing Modal */}
      {editingHabit && (
        <div className="lightbox-overlay" style={{ zIndex: 1100, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              const keywordsRaw = formData.get('keywords')?.trim();
              const newKeywords = keywordsRaw ? keywordsRaw.split(',').map(k => k.trim()).filter(Boolean) : [editingHabit.name.toLowerCase()];
              
              const updatedHabits = reportHabits.map(h => h.key === editingHabit.key ? { ...h, keywords: newKeywords } : h);
              saveReportConfig(reportWidgets, updatedHabits);
              setEditingHabit(null);
            }}
            className="lightbox-content" 
            style={{ 
              maxWidth: '460px', 
              padding: '24px', 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '16px',
              backgroundColor: 'var(--bg-sidebar)',
              border: '1px solid var(--border-color)',
              boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
              borderRadius: '8px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
              <h3 style={{ color: 'var(--text-white)', fontSize: '16px', fontWeight: '600', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>{editingHabit.icon}</span> Edit Keywords for {editingHabit.name}
              </h3>
              <button 
                type="button"
                onClick={() => setEditingHabit(null)} 
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '16px' }}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            
            <p style={{ color: 'var(--text-muted)', fontSize: '12px', lineHeight: '1.5', margin: 0 }}>
              Specify search keywords (comma separated). When logs are analyzed, entries will be matched against these terms to calculate compliance streaks.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--text-white)' }}>Keywords</span>
              <input 
                type="text" 
                name="keywords"
                defaultValue={Array.isArray(editingHabit.keywords) ? editingHabit.keywords.join(', ') : editingHabit.keywords}
                className="settings-input"
                autoFocus
                style={{
                  width: '100%',
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-white)',
                  padding: '8px 12px',
                  borderRadius: '4px',
                  fontSize: '13px',
                  fontFamily: 'var(--font-mono)',
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
              <button 
                type="button"
                onClick={() => setEditingHabit(null)} 
                className="settings-btn" 
                style={{ 
                  backgroundColor: 'transparent', 
                  border: '1px solid var(--border-color)', 
                  color: 'var(--text-main)', 
                  padding: '6px 14px',
                  fontSize: '12.5px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="settings-btn" 
                style={{ 
                  backgroundColor: 'var(--accent-color)', 
                  color: '#ffffff',
                  padding: '6px 16px',
                  fontSize: '12.5px',
                  cursor: 'pointer',
                  fontWeight: 'bold'
                }}
              >
                Save Keywords
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Main layout pane */}
      <div className="main-layout">
        
        {/* Leftmost Activity Bar Strip */}
        <div className="activity-bar">
          <div className="activity-icons">
            <button 
              className={`activity-btn ${activeSidebarTab === 'explorer' && !isSidebarCollapsed ? 'active' : ''}`}
              title="File Explorer"
              onClick={() => {
                if (activeSidebarTab === 'explorer') {
                  setIsSidebarCollapsed(!isSidebarCollapsed);
                } else {
                  setActiveSidebarTab('explorer');
                  setIsSidebarCollapsed(false);
                }
              }}
            >
              <i className="fas fa-folder fa-lg"></i>
            </button>
            <button 
              className={`activity-btn ${activeSidebarTab === 'chat' && !isSidebarCollapsed ? 'active' : ''}`}
              title="AI RAG Assistant"
              onClick={() => {
                if (activeSidebarTab === 'chat') {
                  setIsSidebarCollapsed(!isSidebarCollapsed);
                } else {
                  setActiveSidebarTab('chat');
                  setIsSidebarCollapsed(false);
                }
              }}
            >
              <i className="fas fa-comments fa-lg"></i>
            </button>
            <button 
              className={`activity-btn ${activeSidebarTab === 'notebook' && !isSidebarCollapsed ? 'active' : ''}`}
              title="Reflection Notebook"
              onClick={() => {
                if (activeSidebarTab === 'notebook') {
                  setIsSidebarCollapsed(!isSidebarCollapsed);
                } else {
                  setActiveSidebarTab('notebook');
                  setIsSidebarCollapsed(false);
                }
              }}
            >
              <i className="fas fa-book fa-lg"></i>
            </button>
          </div>

          <div className="activity-icons">
            <button className="activity-btn" onClick={toggleAppTheme} title="Toggle Dark/Light Mode">
              <i className={`fas ${appTheme === 'dark' ? 'fa-sun' : 'fa-moon'} fa-lg`}></i>
            </button>
            <button 
              className={`activity-btn ${activeSidebarTab === 'settings' && !isSidebarCollapsed ? 'active' : ''}`}
              title="Settings Config"
              onClick={() => {
                if (activeSidebarTab === 'settings') {
                  setIsSidebarCollapsed(!isSidebarCollapsed);
                } else {
                  setActiveSidebarTab('settings');
                  setIsSidebarCollapsed(false);
                }
              }}
            >
              <i className="fas fa-cog fa-lg"></i>
            </button>
          </div>
        </div>

        {/* Collapsible Left Side Panel */}
        <div 
          className={`sidebar-panel ${isSidebarCollapsed ? 'collapsed' : ''}`}
          style={{ 
            width: isSidebarCollapsed ? 0 : (isSidebarFullscreen ? '100%' : `${sidebarWidth}px`), 
            transition: isSidebarCollapsed ? 'width 0.2s ease' : 'none' 
          }}
        >
          
          {/* Sidebar Tab 1: File Explorer */}
          {activeSidebarTab === 'explorer' && (
            <>
              <div className="sidebar-header">
                <span>File Explorer</span>
                <button 
                  onClick={runTrimmer} 
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-link)', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}
                  title="Scan raw journals and extract daily logs to Folder B"
                >
                  <i className="fas fa-cut"></i> Trim Logs
                </button>
              </div>
              <div className="sidebar-content" style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                
                {/* ── Root References ── */}
                <div>
                  <div className="folder-header-container" style={{ display: 'flex', alignItems: 'center', marginBottom: '2px', position: 'relative' }}>
                    <div
                      onClick={() => setIsRootCollapsed(!isRootCollapsed)}
                      style={{ display: 'flex', alignItems: 'center', gap: '5px', flexGrow: 1, cursor: 'pointer', padding: '3px 0', userSelect: 'none' }}
                    >
                      <i className={`fas ${isRootCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}`} style={{ fontSize: '9px', width: '10px', color: 'var(--text-muted)' }}></i>
                      <i className={`fas ${isRootCollapsed ? 'fa-folder' : 'fa-folder-open'}`} style={{ fontSize: '12px', color: 'var(--text-main)', opacity: 0.85 }}></i>
                      <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-white)', opacity: 0.85, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Root References</span>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)', opacity: 0.7 }}>(2)</span>
                    </div>
                  </div>
                  {!isRootCollapsed && (
                    <div style={{ display: 'flex', flexDirection: 'column', paddingLeft: '16px' }}>
                      {renderFolderFileItem('root', { name: 'goals_and_milestones.md' })}
                      {renderFolderFileItem('root', { name: 'daily_log_template.md' })}
                    </div>
                  )}
                </div>

                {/* ── Raw Logs ── */}
                <div>
                  <div className="folder-header-container" style={{ display: 'flex', alignItems: 'center', marginBottom: '2px', position: 'relative' }}>
                    <div
                      onClick={() => setIsRawCollapsed(!isRawCollapsed)}
                      style={{ display: 'flex', alignItems: 'center', gap: '5px', flexGrow: 1, cursor: 'pointer', padding: '3px 0', userSelect: 'none' }}
                    >
                      <i className={`fas ${isRawCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}`} style={{ fontSize: '9px', width: '10px', color: 'var(--text-muted)' }}></i>
                      <i className={`fas ${isRawCollapsed ? 'fa-folder' : 'fa-folder-open'}`} style={{ fontSize: '12px', color: 'var(--text-main)', opacity: 0.85 }}></i>
                      <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-white)', opacity: 0.85, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Raw Logs</span>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)', opacity: 0.7 }}>({rawFiles.length})</span>
                    </div>
                    {renderFolderHeaderActions('rawLogsFolder', rawFiles, [
                      { id: 'import', label: 'Import Files', icon: 'fa-file-import' },
                      { id: 'newFile', label: 'New File', icon: 'fa-plus' },
                      { id: 'deleteAll', label: 'Delete All', icon: 'fa-trash', color: '#ef4444' }
                    ])}
                  </div>
                  {!isRawCollapsed && (
                    <div style={{ display: 'flex', flexDirection: 'column', paddingLeft: '16px' }}>
                      {rawFiles.length === 0 ? (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', opacity: 0.5, padding: '2px 4px' }}>Empty</span>
                      ) : (
                        sortFiles(rawFiles, sortOrders.rawLogsFolder).map(file => renderFolderFileItem('rawLogsFolder', file))
                      )}
                    </div>
                  )}
                </div>

                {/* ── Trimmed Logs ── */}
                <div>
                  <div className="folder-header-container" style={{ display: 'flex', alignItems: 'center', marginBottom: '2px', position: 'relative' }}>
                    <div onClick={() => setIsTrimmedCollapsed(!isTrimmedCollapsed)} style={{ display: 'flex', alignItems: 'center', gap: '5px', flexGrow: 1, cursor: 'pointer', padding: '3px 0', userSelect: 'none' }}>
                      <i className={`fas ${isTrimmedCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}`} style={{ fontSize: '9px', width: '10px', color: 'var(--text-muted)' }}></i>
                      <i className={`fas ${isTrimmedCollapsed ? 'fa-folder' : 'fa-folder-open'}`} style={{ fontSize: '12px', color: 'var(--text-main)', opacity: 0.85 }}></i>
                      <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-white)', opacity: 0.85, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Trimmed Logs</span>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)', opacity: 0.7 }}>({trimmedFiles.length})</span>
                    </div>
                    {renderFolderHeaderActions('trimmedLogsFolder', trimmedFiles, [
                      { id: 'newFile', label: 'New File', icon: 'fa-plus' },
                      { id: 'deleteAll', label: 'Delete All', icon: 'fa-trash', color: '#ef4444' }
                    ])}
                  </div>
                  {!isTrimmedCollapsed && (
                    <div style={{ display: 'flex', flexDirection: 'column', paddingLeft: '16px' }}>
                      {trimmedFiles.length === 0 ? (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', opacity: 0.5, padding: '2px 4px' }}>Run Trim Logs to generate</span>
                      ) : (
                        sortFiles(trimmedFiles, sortOrders.trimmedLogsFolder).map(file => renderFolderFileItem('trimmedLogsFolder', file))
                      )}
                    </div>
                  )}
                </div>

                {/* ── Reflections ── */}
                <div>
                  <div className="folder-header-container" style={{ display: 'flex', alignItems: 'center', marginBottom: '2px', position: 'relative' }}>
                    <div onClick={() => setIsReflectionsCollapsed(!isReflectionsCollapsed)} style={{ display: 'flex', alignItems: 'center', gap: '5px', flexGrow: 1, cursor: 'pointer', padding: '3px 0', userSelect: 'none' }}>
                      <i className={`fas ${isReflectionsCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}`} style={{ fontSize: '9px', width: '10px', color: 'var(--text-muted)' }}></i>
                      <i className={`fas ${isReflectionsCollapsed ? 'fa-folder' : 'fa-folder-open'}`} style={{ fontSize: '12px', color: 'var(--text-main)', opacity: 0.85 }}></i>
                      <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-white)', opacity: 0.85, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Reflections</span>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)', opacity: 0.7 }}>({reflectionFiles.length})</span>
                    </div>
                    {renderFolderHeaderActions('reflectionsFolder', reflectionFiles, [
                      { id: 'newFile', label: 'New File', icon: 'fa-plus' },
                      { id: 'deleteAll', label: 'Delete All', icon: 'fa-trash', color: '#ef4444' }
                    ])}
                  </div>
                  {!isReflectionsCollapsed && (
                    <div style={{ display: 'flex', flexDirection: 'column', paddingLeft: '16px' }}>
                      {reflectionFiles.length === 0 ? (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', opacity: 0.5, padding: '2px 4px' }}>Empty</span>
                      ) : (
                        sortFiles(reflectionFiles, sortOrders.reflectionsFolder).map(file => renderFolderFileItem('reflectionsFolder', file))
                      )}
                    </div>
                  )}
                </div>

                {/* ── Daily To-dos ── */}
                <div>
                  <div className="folder-header-container" style={{ display: 'flex', alignItems: 'center', marginBottom: '2px', position: 'relative' }}>
                    <div onClick={() => setIsTodosCollapsed(!isTodosCollapsed)} style={{ display: 'flex', alignItems: 'center', gap: '5px', flexGrow: 1, cursor: 'pointer', padding: '3px 0', userSelect: 'none' }}>
                      <i className={`fas ${isTodosCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}`} style={{ fontSize: '9px', width: '10px', color: 'var(--text-muted)' }}></i>
                      <i className={`fas ${isTodosCollapsed ? 'fa-folder' : 'fa-folder-open'}`} style={{ fontSize: '12px', color: 'var(--text-main)', opacity: 0.85 }}></i>
                      <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--text-white)', opacity: 0.85, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Daily To-dos</span>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)', opacity: 0.7 }}>({todoFiles.length})</span>
                    </div>
                    {renderFolderHeaderActions('todosFolder', todoFiles, [
                      { id: 'newFile', label: 'New File', icon: 'fa-plus' },
                      { id: 'generate', label: 'Generate Todos', icon: 'fa-calendar-plus' },
                      { id: 'deleteAll', label: 'Delete All', icon: 'fa-trash', color: '#ef4444' }
                    ])}
                  </div>
                  {!isTodosCollapsed && (
                    <div style={{ display: 'flex', flexDirection: 'column', paddingLeft: '16px' }}>
                      {todoFiles.length === 0 ? (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', opacity: 0.5, padding: '2px 4px' }}>Empty</span>
                      ) : (
                        sortFiles(todoFiles, sortOrders.todosFolder).map(file => renderFolderFileItem('todosFolder', file))
                      )}
                    </div>
                  )}
                </div>

              </div>
            </>
          )}

          {/* Sidebar Tab 2: RAG AI Assistant */}
          {activeSidebarTab === 'chat' && (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
              <div className="sidebar-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                <span>RAG AI Assistant</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <select 
                    value={chatMode} 
                    onChange={(e) => setChatMode(e.target.value)}
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-white)',
                      fontSize: '10px',
                      borderRadius: '3px',
                      padding: '2px 4px',
                      outline: 'none'
                    }}
                  >
                    <option value="full_file">Full File</option>
                    <option value="semantic_search">Semantic</option>
                  </select>
                  {/* Context toggle */}
                  <button
                    onClick={() => setChatSendContext(v => !v)}
                    title={chatSendContext ? 'Context ON: logs are being sent. Click to disable.' : 'Context OFF: no logs attached. Click to enable.'}
                    style={{
                      background: chatSendContext ? 'rgba(0,122,204,0.18)' : 'transparent',
                      border: `1px solid ${chatSendContext ? '#007acc' : 'var(--border-color)'}`,
                      color: chatSendContext ? '#60b0ff' : 'var(--text-muted)',
                      cursor: 'pointer',
                      fontSize: '10px',
                      borderRadius: '3px',
                      padding: '2px 5px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '3px',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <i className={`fas ${chatSendContext ? 'fa-database' : 'fa-ban'}`}></i>
                    {chatSendContext ? 'Ctx' : 'No Ctx'}
                  </button>
                  {/* Db Config context toggle */}
                  <button
                    onClick={() => setChatSendDbContext(v => !v)}
                    title={chatSendDbContext ? 'Db Context ON: report config is being sent. Click to disable.' : 'Db Context OFF: no config attached. Click to enable.'}
                    style={{
                      background: chatSendDbContext ? 'rgba(168,85,247,0.18)' : 'transparent',
                      border: `1px solid ${chatSendDbContext ? '#a855f7' : 'var(--border-color)'}`,
                      color: chatSendDbContext ? '#c084fc' : 'var(--text-muted)',
                      cursor: 'pointer',
                      fontSize: '10px',
                      borderRadius: '3px',
                      padding: '2px 5px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '3px',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <i className={`fas ${chatSendDbContext ? 'fa-columns' : 'fa-ban'}`}></i>
                    {chatSendDbContext ? 'Db Ctx' : 'No Db Ctx'}
                  </button>
                  <button 
                    onClick={startNewChat}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '11px', padding: '2px' }}
                    title="Start New Chat"
                  >
                    <i className="fas fa-plus"></i>
                  </button>
                  <button 
                    onClick={deleteChat}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '11px', padding: '2px' }}
                    title="Delete Chat"
                  >
                    <i className="fas fa-trash-alt"></i>
                  </button>
                  <button 
                    onClick={() => setIsSidebarFullscreen(!isSidebarFullscreen)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '11px', padding: '2px' }}
                    title={isSidebarFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                  >
                    <i className={`fas ${isSidebarFullscreen ? 'fa-compress-alt' : 'fa-expand-alt'}`}></i>
                  </button>
                </div>
              </div>

              {/* Chat Messages */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {chatMessages.map((msg, index) => (
                  <div 
                    key={index}
                    style={{
                      alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                      maxWidth: '85%',
                      backgroundColor: msg.role === 'user' ? 'var(--accent-color)' : 'var(--bg-input)',
                      color: '#ffffff',
                      borderRadius: '8px',
                      padding: '10px 12px',
                      fontSize: '12.5px',
                      lineHeight: '1.5',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}
                  >
                    {parseMarkdownToReact(msg.text)}
                  </div>
                ))}
                {isChatLoading && (
                  <div style={{ alignSelf: 'flex-start', backgroundColor: 'var(--bg-input)', color: 'var(--text-muted)', borderRadius: '8px', padding: '10px 12px', fontSize: '12.5px' }}>
                    <i className="fas fa-spinner fa-spin" style={{ marginRight: '6px' }}></i> AI is thinking...
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input */}
              <form onSubmit={handleChatSubmit} style={{ padding: '12px', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '6px', backgroundColor: 'var(--bg-sidebar)', alignItems: 'flex-end' }}>
                <textarea 
                  ref={textareaRef}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask AI... (Enter to send, Shift+Enter for newline)"
                  rows={1}
                  style={{
                    flex: 1,
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: '#ffffff',
                    padding: '8px 10px',
                    borderRadius: '4px',
                    fontSize: '12.5px',
                    outline: 'none',
                    resize: 'none',
                    maxHeight: '200px',
                    minHeight: '34px',
                    lineHeight: '1.4',
                    fontFamily: 'inherit'
                  }}
                />
                <button 
                  type="submit" 
                  disabled={isChatLoading}
                  style={{
                    backgroundColor: 'var(--accent-color)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '4px',
                    width: '32px',
                    height: '34px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <i className="fas fa-paper-plane"></i>
                </button>
              </form>
            </div>
          )}

          {/* Sidebar Tab 3: Reflection Notebook */}
          {activeSidebarTab === 'notebook' && (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', padding: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--text-muted)' }}>Reflection Notebook</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button onClick={handleCreateNewNote} style={{ backgroundColor: 'var(--accent-color)', color: '#ffffff', border: 'none', borderRadius: '4px', fontSize: '11px', padding: '4px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <i className="fas fa-plus"></i> New Note
                  </button>
                  <button 
                    onClick={() => setIsSidebarFullscreen(!isSidebarFullscreen)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '11px', padding: '2px' }}
                    title={isSidebarFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                  >
                    <i className={`fas ${isSidebarFullscreen ? 'fa-compress-alt' : 'fa-expand-alt'}`}></i>
                  </button>
                </div>
              </div>

              {/* Saved Notes selector */}
              {reflectionFiles.length > 0 && (
                <div style={{ marginBottom: '12px' }}>
                  <select 
                    onChange={(e) => {
                      if (e.target.value) loadNoteForEditing(e.target.value);
                    }}
                    value={noteFileName}
                    style={{
                      width: '100%',
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-white)',
                      padding: '6px 10px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      outline: 'none'
                    }}
                  >
                    <option value="">-- Open Existing Note --</option>
                    {reflectionFiles.map(f => (
                      <option key={f.name} value={f.name}>{f.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Note Editor */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                <input 
                  type="text" 
                  value={noteFileName}
                  onChange={(e) => setNoteFileName(e.target.value)}
                  placeholder="Note Filename (e.g. weekly_reflection_06)"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-white)',
                    padding: '8px',
                    borderRadius: '4px',
                    fontSize: '12px',
                    outline: 'none'
                  }}
                />
                <textarea 
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Type your notes or summaries..."
                  style={{
                    flex: 1,
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-white)',
                    padding: '10px',
                    borderRadius: '4px',
                    fontSize: '12.5px',
                    fontFamily: 'var(--font-mono)',
                    resize: 'none',
                    outline: 'none'
                  }}
                />
                <button onClick={saveReflectionNote} className="settings-btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <i className="fas fa-save"></i> Save Reflection
                </button>
              </div>
            </div>
          )}

          {/* Sidebar Tab 4: App Configuration */}
          {activeSidebarTab === 'settings' && (
            <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '14px', height: '100%', overflowY: 'auto' }}>
              <span style={{ fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--text-muted)', marginBottom: '4px' }}>App Settings</span>
              
              {/* Workspace Profiles Section */}
              <div className="settings-group" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '14px', marginBottom: '4px' }}>
                <span className="settings-label">Workspace Profile</span>
                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <select 
                    className="settings-input" 
                    style={{ flex: 1 }} 
                    value={settings.activeProfile || 'default'} 
                    onChange={async (e) => {
                      const nextProfileName = e.target.value;
                      const updated = {
                        ...settings,
                        activeProfile: nextProfileName,
                        ...(settings.profiles && settings.profiles[nextProfileName] ? settings.profiles[nextProfileName] : {})
                      };
                      await saveSettings(updated);
                    }}
                  >
                    {Object.keys(settings.profiles || { default: {} }).map(name => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                  <button 
                    className="settings-btn" 
                    style={{ padding: '0 10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }} 
                    title="Create New Profile"
                    onClick={async () => {
                      const name = prompt("Enter new profile name:");
                      if (!name) return;
                      const normalized = name.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
                      if (!normalized) return;
                      if (settings.profiles && settings.profiles[normalized]) {
                        alert('Profile already exists.');
                        return;
                      }
                      
                      const newProfiles = {
                        ...(settings.profiles || {}),
                        [normalized]: {
                          rawLogsFolder: settings.rawLogsFolder || "./raw_logs",
                          trimmedLogsFolder: settings.trimmedLogsFolder || "./trimmed_logs",
                          reflectionsFolder: settings.reflectionsFolder || "./reflections",
                          todosFolder: settings.todosFolder || "./todos",
                          aiProvider: settings.aiProvider || "Gemini",
                          geminiApiKey: settings.geminiApiKey || "",
                          geminiModel: settings.geminiModel || "gemini-2.5-flash",
                          openaiApiKey: settings.openaiApiKey || "",
                          openaiModel: settings.openaiModel || "gpt-4o-mini",
                          ollamaUrl: settings.ollamaUrl || "http://localhost:11434",
                          ollamaModel: settings.ollamaModel || "llama3",
                          sarvamApiKey: settings.sarvamApiKey || "",
                          sarvamUrl: settings.sarvamUrl || "https://api.sarvam.ai",
                          ragMode: settings.ragMode || "full_file"
                        }
                      };
                      const updated = {
                        ...settings,
                        profiles: newProfiles,
                        activeProfile: normalized
                      };
                      await saveSettings(updated);
                    }}
                  >
                    <i className="fas fa-plus"></i>
                  </button>
                </div>
              </div>

              {/* Theme Selection */}
              <div className="settings-group" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '14px', marginBottom: '4px' }}>
                <span className="settings-label">App Theme Preset</span>
                <select className="settings-input" style={{ marginTop: '4px' }} value={appTheme} onChange={(e) => changeTheme(e.target.value)}>
                  <option value="dark">Dark Theme (Default)</option>
                  <option value="light">Light Theme</option>
                  <option value="oled">OLED Black</option>
                  <option value="cyberpunk">Cyberpunk Neon</option>
                  <option value="forest">Forest Green</option>
                </select>
              </div>
              
              <div className="settings-group">
                <span className="settings-label">Raw Logs Folder</span>
                <input type="text" className="settings-input" value={settings.rawLogsFolder} onChange={(e) => setSettings({...settings, rawLogsFolder: e.target.value})} />
              </div>

              <div className="settings-group">
                <span className="settings-label">Trimmed Logs Folder</span>
                <input type="text" className="settings-input" value={settings.trimmedLogsFolder} onChange={(e) => setSettings({...settings, trimmedLogsFolder: e.target.value})} />
              </div>

              <div className="settings-group">
                <span className="settings-label">Reflections Folder</span>
                <input type="text" className="settings-input" value={settings.reflectionsFolder} onChange={(e) => setSettings({...settings, reflectionsFolder: e.target.value})} />
              </div>

              <div className="settings-group">
                <span className="settings-label">To-dos Folder</span>
                <input type="text" className="settings-input" value={settings.todosFolder} onChange={(e) => setSettings({...settings, todosFolder: e.target.value})} />
              </div>

              <div className="settings-group">
                <span className="settings-label">AI Provider</span>
                <select className="settings-input" value={settings.aiProvider} onChange={(e) => setSettings({...settings, aiProvider: e.target.value})}>
                  <option value="Gemini">Google Gemini</option>
                  <option value="OpenAI">OpenAI</option>
                  <option value="Ollama">Ollama (Local)</option>
                  <option value="Sarvam AI">Sarvam AI</option>
                </select>
              </div>

               {settings.aiProvider === 'Gemini' && (
                <>
                  <div className="settings-group">
                    <span className="settings-label">Gemini API Key</span>
                    <input type="password" className="settings-input" placeholder="AI Studio Key" value={settings.geminiApiKey} onChange={(e) => setSettings({...settings, geminiApiKey: e.target.value})} />
                  </div>
                  <div className="settings-group">
                    <span className="settings-label">Gemini Model</span>
                    <select className="settings-input" value={settings.geminiModel} onChange={(e) => setSettings({...settings, geminiModel: e.target.value})}>
                      <option value="gemini-2.5-flash">Gemini 2.5 Flash (Default)</option>
                      <option value="gemini-3.5-flash">Gemini 3.5 Flash (Medium)</option>
                      <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
                      <option value="gemini-flash-latest">Gemini Flash (Latest)</option>
                    </select>
                  </div>
                </>
              )}

              {settings.aiProvider === 'OpenAI' && (
                <>
                  <div className="settings-group">
                    <span className="settings-label">OpenAI API Key</span>
                    <input type="password" className="settings-input" placeholder="sk-..." value={settings.openaiApiKey} onChange={(e) => setSettings({...settings, openaiApiKey: e.target.value})} />
                  </div>
                  <div className="settings-group">
                    <span className="settings-label">Model</span>
                    <input type="text" className="settings-input" value={settings.openaiModel} onChange={(e) => setSettings({...settings, openaiModel: e.target.value})} />
                  </div>
                </>
              )}

              {settings.aiProvider === 'Ollama' && (
                <>
                  <div className="settings-group">
                    <span className="settings-label">Ollama URL</span>
                    <input type="text" className="settings-input" value={settings.ollamaUrl} onChange={(e) => setSettings({...settings, ollamaUrl: e.target.value})} />
                  </div>
                  <div className="settings-group">
                    <span className="settings-label">Ollama Model</span>
                    <input type="text" className="settings-input" value={settings.ollamaModel} onChange={(e) => setSettings({...settings, ollamaModel: e.target.value})} />
                  </div>
                </>
              )}

              {settings.aiProvider === 'Sarvam AI' && (
                <>
                  <div className="settings-group">
                    <span className="settings-label">Sarvam API Key</span>
                    <input type="password" className="settings-input" value={settings.sarvamApiKey} onChange={(e) => setSettings({...settings, sarvamApiKey: e.target.value})} />
                  </div>
                  <div className="settings-group">
                    <span className="settings-label">Sarvam URL</span>
                    <input type="text" className="settings-input" value={settings.sarvamUrl} onChange={(e) => setSettings({...settings, sarvamUrl: e.target.value})} />
                  </div>
                </>
              )}

              <button className="settings-btn" onClick={() => saveSettings(settings)}>Save Config</button>

              {/* Cost Analyzer Widget */}
              <div style={{
                marginTop: '16px',
                padding: '12px',
                backgroundColor: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                fontSize: '12px'
              }}>
                <span style={{ fontWeight: 'bold', color: 'var(--text-white)', display: 'block', marginBottom: '8px' }}>
                  <i className="fas fa-calculator" style={{ marginRight: '6px' }}></i> AI Cost & Token Analyzer
                </span>
                {(() => {
                  const totalBytes = trimmedFiles.reduce((acc, f) => acc + (f.size || 0), 0) || rawFiles.reduce((acc, f) => acc + (f.size || 0), 0) || 0;
                  const estTokens = Math.ceil(totalBytes / 4);
                  
                  const fileCount = trimmedFiles.length || rawFiles.length || 0;
                  const promptOverhead = fileCount * 2000; 
                  const totalEstTokens = estTokens + promptOverhead;
                  
                  let ratePerMillion = 0;
                  let providerName = settings.aiProvider;
                  let modelName = "";
                  
                  if (settings.aiProvider === 'Gemini') {
                    ratePerMillion = 0.075;
                    modelName = settings.geminiModel || 'gemini-2.5-flash';
                  } else if (settings.aiProvider === 'OpenAI') {
                    ratePerMillion = 0.150;
                    modelName = settings.openaiModel || 'gpt-4o-mini';
                  } else if (settings.aiProvider === 'Ollama') {
                    ratePerMillion = 0.0;
                    modelName = settings.ollamaModel || 'local';
                  } else {
                    ratePerMillion = 1.0;
                    modelName = 'External API';
                  }
                  
                  const estCost = (totalEstTokens / 1000000) * ratePerMillion;
                  
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', color: 'var(--text-muted)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Provider / Model:</span>
                        <span style={{ color: 'var(--text-white)', fontFamily: 'var(--font-mono)' }}>{providerName} ({modelName})</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Analyzed Logs:</span>
                        <span style={{ color: 'var(--text-white)', fontFamily: 'var(--font-mono)' }}>{fileCount} files</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Estimated Tokens:</span>
                        <span style={{ color: 'var(--text-white)', fontFamily: 'var(--font-mono)' }}>{totalEstTokens.toLocaleString()} tokens</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '6px', marginTop: '2px' }}>
                        <span>Estimated Cost:</span>
                        <span style={{ 
                          color: estCost > 0 ? '#10b981' : 'var(--text-white)', 
                          fontWeight: 'bold',
                          fontFamily: 'var(--font-mono)'
                        }}>
                          {estCost > 0 ? `$${estCost.toFixed(5)}` : 'FREE'}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

        </div>

        {/* Vertical Resizer Handle */}
        {!isSidebarCollapsed && !isSidebarFullscreen && (
          <div 
            onMouseDown={(e) => {
              e.preventDefault();
              const startX = e.clientX;
              const startWidth = sidebarWidth;
              const doDrag = (moveEvent) => {
                const newWidth = Math.max(180, Math.min(800, startWidth + (moveEvent.clientX - startX)));
                setSidebarWidth(newWidth);
              };
              const stopDrag = () => {
                document.removeEventListener('mousemove', doDrag);
                document.removeEventListener('mouseup', stopDrag);
              };
              document.addEventListener('mousemove', doDrag);
              document.addEventListener('mouseup', stopDrag);
            }}
            style={{
              width: '4px',
              cursor: 'col-resize',
              backgroundColor: 'transparent',
              borderRight: '1px solid var(--border-color)',
              height: '100%',
              zIndex: 10,
              flexShrink: 0,
              transition: 'background-color 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.backgroundColor = 'var(--accent-color)'}
            onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
          />
        )}

        {/* Center Main Editor Viewport */}
        <div className="editor-container" style={{ display: (isSidebarFullscreen && !isSidebarCollapsed) ? 'none' : 'flex' }}>
          
          {/* Editor Tabs bar container */}
          <div className="tab-bar-container" style={{ display: 'flex', width: '100%', height: '38px', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-sidebar)', position: 'relative', alignItems: 'center' }}>
            <div className="tab-bar" style={{ flex: 1, height: '100%', borderBottom: 'none' }}>
              {openTabs.map(tabId => {
                let tabName = '';
                let icon = '';

                if (tabId === 'dashboard') {
                  tabName = 'Dashboard';
                  icon = 'fa-chart-bar';
                } else if (tabId === 'multi-log') {
                  tabName = 'Multi-Log Viewer';
                  icon = 'fa-columns';
                } else if (tabId === 'weekly-synthesis') {
                  tabName = 'Weekly Synthesis';
                  icon = 'fa-brain';
                } else if (tabId === 'graph-view') {
                  tabName = 'Interactive Graph';
                  icon = 'fa-project-diagram';
                } else {
                  const parts = tabId.split(':');
                  tabName = parts[1];
                  icon = 'fa-file-alt';
                }

                return (
                  <div 
                    key={tabId} 
                    className={`tab ${activeTab === tabId ? 'active' : ''}`}
                    onClick={() => {
                      setActiveTab(tabId);
                      if (tabId.includes(':')) {
                        const parts = tabId.split(':');
                        openFile(parts[0], parts[1]);
                      }
                    }}
                  >
                    <i className={`fas ${icon}`} style={{ fontSize: '11px' }}></i>
                    <span>{tabName}</span>
                    {tabId !== 'dashboard' && tabId !== 'multi-log' && tabId !== 'weekly-synthesis' && tabId !== 'graph-view' && (
                      <span className="tab-close" onClick={(e) => closeTab(tabId, e)}>
                        <i className="fas fa-times"></i>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Tabs management dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', height: '100%', padding: '0 8px', borderLeft: '1px solid var(--border-color)', backgroundColor: 'var(--bg-sidebar)', position: 'relative' }}>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setIsTabMenuOpen(!isTabMenuOpen);
                }}
                className="ellipsis-btn" 
                style={{ fontSize: '12px', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                title="Tab actions & dropdown"
              >
                <i className="fas fa-chevron-down"></i>
              </button>

              {isTabMenuOpen && (
                <div className="glass-dropdown-menu" style={{ right: '8px', top: '34px', width: '220px' }} onClick={(e) => e.stopPropagation()}>
                  <div className="glass-dropdown-section">Bulk Actions</div>
                  <div className="glass-dropdown-item" onClick={closeAllFileTabs} style={{ color: '#ef4444' }}>
                    <span><i className="fas fa-minus-circle" style={{ marginRight: '6px' }}></i> Close All Tabs</span>
                  </div>
                  <div className="glass-dropdown-item" onClick={closeOtherFileTabs}>
                    <span><i className="fas fa-circle" style={{ marginRight: '6px' }}></i> Close Other Tabs</span>
                  </div>

                  <div className="glass-dropdown-section">Open Tabs ({openTabs.length})</div>
                  <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
                    {openTabs.map(tabId => {
                      let name = '';
                      let isSpecial = false;
                      if (tabId === 'dashboard') { name = 'Dashboard'; isSpecial = true; }
                      else if (tabId === 'multi-log') { name = 'Multi-Log Viewer'; isSpecial = true; }
                      else if (tabId === 'weekly-synthesis') { name = 'Weekly Synthesis'; isSpecial = true; }
                      else if (tabId === 'graph-view') { name = 'Interactive Graph'; isSpecial = true; }
                      else { name = tabId.split(':')[1]; }

                      return (
                        <div 
                          key={tabId} 
                          className={`glass-dropdown-item ${activeTab === tabId ? 'active' : ''}`}
                          onClick={() => {
                            setActiveTab(tabId);
                            if (!isSpecial) {
                              const parts = tabId.split(':');
                              openFile(parts[0], parts[1]);
                            }
                            setIsTabMenuOpen(false);
                          }}
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
                          {!isSpecial && (
                            <span 
                              onClick={(e) => {
                                e.stopPropagation();
                                const updated = openTabs.filter(t => t !== tabId);
                                setOpenTabs(updated);
                                if (activeTab === tabId && updated.length > 0) {
                                  setActiveTab(updated[updated.length - 1]);
                                }
                              }}
                              style={{ color: 'var(--text-muted)', cursor: 'pointer', padding: '2px 4px' }}
                              onMouseEnter={(e) => e.target.style.color = '#ef4444'}
                              onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
                            >
                              <i className="fas fa-times" style={{ fontSize: '10px' }}></i>
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Active Tab viewport */}
          <div className="editor-pane">
            
            {/* TAB: Dashboard Analytics */}
            {activeTab === 'dashboard' && (
              <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h2 style={{ color: 'var(--text-white)', fontSize: '22px', fontWeight: '600' }}>Weekly Review Insights</h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Productivity summaries and habits gathered from local logs</p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {(() => {
                      const totalLogs = reportInsights.length;
                      const aiAnalyzedLogs = reportInsights.filter(d => !d.isFallback).length;
                      const pct = totalLogs > 0 ? (aiAnalyzedLogs / totalLogs) * 100 : 0;
                      return totalLogs > 0 ? (
                        <div 
                          title="AI Analysis Coverage Progress"
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px',
                            width: '120px',
                            marginRight: '8px'
                          }}
                        >
                          <div style={{
                            height: '6px',
                            width: '100%',
                            backgroundColor: 'rgba(255, 255, 255, 0.1)',
                            borderRadius: '3px',
                            overflow: 'hidden',
                            position: 'relative',
                            boxShadow: isAnalyzing 
                              ? '0 0 8px rgba(245, 158, 11, 0.4)' 
                              : pct === 100 
                                ? '0 0 8px rgba(16, 185, 129, 0.4)' 
                                : 'none'
                          }}>
                            <div style={{
                              height: '100%',
                              width: `${pct}%`,
                              borderRadius: '3px',
                              transition: 'width 0.5s ease-in-out, background-color 0.5s ease-in-out',
                              backgroundColor: isAnalyzing 
                                ? '#f59e0b' 
                                : pct === 100 
                                  ? '#10b981' 
                                  : '#3b82f6',
                              boxShadow: isAnalyzing 
                                ? '0 0 10px #f59e0b, 0 0 5px #f59e0b' 
                                : 'none'
                            }} />
                          </div>
                          <span style={{ 
                            fontSize: '9px', 
                            color: isAnalyzing 
                              ? '#f59e0b' 
                              : pct === 100 
                                ? '#10b981' 
                                : 'var(--text-muted)',
                            fontWeight: '500',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            whiteSpace: 'nowrap'
                          }}>
                            {isAnalyzing ? (queueDelayActive ? 'Rate Limit Pause' : 'Analyzing...') : (pct === 100 ? 'AI Sync Complete' : 'AI Analysis')}
                          </span>
                        </div>
                      ) : null;
                    })()}
                    <button 
                      onClick={() => setShowDashboardConfig(!showDashboardConfig)} 
                      className="settings-btn" 
                      style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: showDashboardConfig ? 'var(--accent-color)' : 'rgba(255,255,255,0.05)', color: '#ffffff' }}
                    >
                      <i className="fas fa-cog"></i> Configure Dashboard
                    </button>
                    <button 
                      onClick={() => runAIAnalysis(null, false)} 
                      className="settings-btn" 
                      style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: 'var(--accent-color)', color: '#ffffff' }}
                      title="Analyze only logs that are new, modified, or not yet analyzed by AI"
                    >
                      <i className="fas fa-magic"></i> AI Sync New & Changed
                    </button>
                    <button 
                      onClick={() => runAIAnalysis(null, true)} 
                      className="settings-btn" 
                      style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(255,255,255,0.05)', color: 'var(--text-white)', border: '1px solid var(--border-color)' }}
                      title="Force AI re-analysis on ALL logs regardless of cache"
                    >
                      <i className="fas fa-redo-alt"></i> Full AI Re-analysis
                    </button>
                    <button onClick={runTrimmer} className="settings-btn" style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <i className="fas fa-sync-alt"></i> Parse & Refresh Logs
                    </button>
                  </div>
                </div>

                {/* Dashboard Settings toggles */}
                {showDashboardConfig && (
                  <div style={{ 
                    backgroundColor: 'var(--card-bg)', 
                    border: '1px solid var(--border-color)', 
                    borderRadius: '8px', 
                    padding: '16px', 
                    display: 'flex', 
                    flexDirection: 'column',
                    gap: '12px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                  }}>
                    <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-white)', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px' }}>
                      Dashboard Widgets Visibility
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                      {reportWidgets.map(widget => (
                        <label 
                          key={widget.id} 
                          style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '8px', 
                            fontSize: '12.5px', 
                            color: 'var(--text-main)', 
                            cursor: 'pointer',
                            userSelect: 'none'
                          }}
                        >
                          <input 
                            type="checkbox" 
                            checked={widget.visible} 
                            onChange={(e) => {
                              const updated = reportWidgets.map(w => w.id === widget.id ? { ...w, visible: e.target.checked } : w);
                              saveReportWidgets(updated);
                            }}
                            style={{ accentColor: 'var(--accent-color)', cursor: 'pointer' }}
                          />
                          {widget.name}
                        </label>
                      ))}
                    </div>

                    <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-white)', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px', marginTop: '12px' }}>
                      Edit Tracked Habits
                    </div>
                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.target);
                        const name = formData.get('habitName')?.trim();
                        const icon = formData.get('habitIcon')?.trim() || '⭐';
                        const keywordsRaw = formData.get('habitKeywords')?.trim();
                        if (!name) return;
                        
                        const key = name.toLowerCase().replace(/[^a-z0-9]/g, '_');
                        const keywords = keywordsRaw ? keywordsRaw.split(',').map(k => k.trim()).filter(Boolean) : [name.toLowerCase()];
                        
                        if (reportHabits.some(h => h.key === key)) {
                          alert('A habit with this name already exists.');
                          return;
                        }

                        const newHabit = { key, name, icon, keywords };
                        const updatedHabits = [...reportHabits, newHabit];
                        saveReportConfig(reportWidgets, updatedHabits);
                        e.target.reset();
                      }}
                      style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'flex-end' }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Habit Name</span>
                        <input name="habitName" required placeholder="e.g. Reading" style={{ backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '6px 8px', fontSize: '12px', color: 'var(--text-white)' }} />
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '60px' }}>
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Emoji</span>
                        <input name="habitIcon" placeholder="📚" style={{ backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '6px 8px', fontSize: '12px', color: 'var(--text-white)', textAlign: 'center' }} />
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, minWidth: '150px' }}>
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Keywords (comma separated)</span>
                        <input name="habitKeywords" placeholder="e.g. read, book, kindle" style={{ backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '6px 8px', fontSize: '12px', color: 'var(--text-white)' }} />
                      </div>
                      <button type="submit" className="settings-btn" style={{ padding: '6px 12px', fontSize: '12px', height: '31px' }}>
                        <i className="fas fa-plus"></i> Add Habit
                      </button>
                    </form>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
                      {reportHabits.map(habit => (
                        <div key={habit.key} style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '4px 10px', fontSize: '12px' }}>
                          <span>{habit.icon} {habit.name}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', borderLeft: '1px solid var(--border-color)', paddingLeft: '6px', marginLeft: '2px' }}>
                            <button 
                              type="button"
                              onClick={() => setEditingHabit(habit)}
                              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px', display: 'flex', alignItems: 'center' }}
                              title="Edit Keywords"
                              onMouseEnter={(e) => e.currentTarget.style.color = 'var(--accent-color)'}
                              onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-muted)'}
                            >
                              <i className="fas fa-pen" style={{ fontSize: '10px' }}></i>
                            </button>
                            <button 
                              type="button"
                              onClick={() => {
                                const updatedHabits = reportHabits.filter(h => h.key !== habit.key);
                                saveReportConfig(reportWidgets, updatedHabits);
                              }}
                              style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '2px', display: 'flex', alignItems: 'center' }}
                              title="Delete Habit"
                            >
                              <i className="fas fa-times" style={{ fontSize: '11px' }}></i>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Grid layout for Dashboard Widgets */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
                  {reportWidgets.find(w => w.id === 'todoChart')?.visible && (
                    <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px 12px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-white)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <i className="fas fa-tasks" style={{ color: '#10b981' }}></i> Daily Tasks Completion
                          <button 
                            onClick={() => setExpandedWidgetId('todoChart')}
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '12px', padding: '2px 4px', display: 'inline-flex', alignItems: 'center' }} 
                            title="Expand Widget"
                          >
                            <i className="fas fa-expand-alt"></i>
                          </button>
                        </span>
                        
                        {/* Navigation and View toggles */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          {/* Chevron navigators */}
                          {todosData.length > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <button
                                onClick={() => {
                                  const currentIndex = todosData.findIndex(d => d.date === selectedTodoDate);
                                  if (currentIndex !== -1 && currentIndex < todosData.length - 1) {
                                    setSelectedTodoDate(todosData[currentIndex + 1].date);
                                  }
                                }}
                                disabled={todosData.findIndex(d => d.date === selectedTodoDate) >= todosData.length - 1}
                                style={{
                                  background: 'rgba(255,255,255,0.05)',
                                  border: '1px solid var(--border-color)',
                                  color: 'var(--text-white)',
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  fontSize: '10px',
                                  opacity: todosData.findIndex(d => d.date === selectedTodoDate) >= todosData.length - 1 ? 0.3 : 1
                                }}
                                title="Older todo (ArrowLeft)"
                              >
                                <i className="fas fa-chevron-left"></i>
                              </button>
                              <select 
                                value={selectedTodoDate} 
                                onChange={(e) => setSelectedTodoDate(e.target.value)}
                                style={{ backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-white)', fontSize: '11px', padding: '2px 4px', borderRadius: '4px', outline: 'none' }}
                              >
                                {todosData.map(d => (
                                  <option key={d.date} value={d.date}>{d.date}</option>
                                ))}
                              </select>
                              <button
                                onClick={() => {
                                  const currentIndex = todosData.findIndex(d => d.date === selectedTodoDate);
                                  if (currentIndex > 0) {
                                    setSelectedTodoDate(todosData[currentIndex - 1].date);
                                  }
                                }}
                                disabled={todosData.findIndex(d => d.date === selectedTodoDate) <= 0}
                                style={{
                                  background: 'rgba(255,255,255,0.05)',
                                  border: '1px solid var(--border-color)',
                                  color: 'var(--text-white)',
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  cursor: 'pointer',
                                  fontSize: '10px',
                                  opacity: todosData.findIndex(d => d.date === selectedTodoDate) <= 0 ? 0.3 : 1
                                }}
                                title="Newer todo (ArrowRight)"
                              >
                                <i className="fas fa-chevron-right"></i>
                              </button>
                            </div>
                          )}

                          {/* View Toggles (List vs Chart) */}
                          <div style={{ display: 'flex', gap: '2px', border: '1px solid var(--border-color)', borderRadius: '4px', overflow: 'hidden' }}>
                            <button
                              onClick={() => setTodoWidgetView('list')}
                              style={{
                                background: todoWidgetView === 'list' ? 'var(--accent-color)' : 'rgba(255,255,255,0.02)',
                                border: 'none',
                                color: todoWidgetView === 'list' ? '#ffffff' : 'var(--text-muted)',
                                padding: '3px 6px',
                                cursor: 'pointer',
                                fontSize: '10px'
                              }}
                              title="Checklist View"
                            >
                              <i className="fas fa-list-ul"></i>
                            </button>
                            <button
                              onClick={() => setTodoWidgetView('chart')}
                              style={{
                                background: todoWidgetView === 'chart' ? 'var(--accent-color)' : 'rgba(255,255,255,0.02)',
                                border: 'none',
                                color: todoWidgetView === 'chart' ? '#ffffff' : 'var(--text-muted)',
                                padding: '3px 6px',
                                cursor: 'pointer',
                                fontSize: '10px'
                              }}
                              title="7-Day Completion Rate Chart"
                            >
                              <i className="fas fa-chart-bar"></i>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Display content based on view selection */}
                      {todoWidgetView === 'chart' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', height: '100%' }}>
                          <div style={{ flex: 1, height: '160px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '10px', padding: '12px 8px 4px 8px', backgroundColor: 'var(--bg-main)', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                            {todosData.slice(0, 7).reverse().map(d => {
                              const percent = d.stats.percent;
                              const barHeightPercent = Math.max(5, Math.round((percent / 100) * 75));
                              return (
                                <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', position: 'relative' }} title={`${d.date}: ${percent}% completed (${d.stats.completed}/${d.stats.total} tasks)`}>
                                  <div style={{ fontSize: '9px', color: percent === 100 ? '#10b981' : 'var(--text-white)', marginBottom: '4px', fontWeight: 'bold' }}>
                                    {percent}%
                                  </div>
                                  <div 
                                    style={{ 
                                      width: '100%', 
                                      height: `${barHeightPercent}%`, 
                                      backgroundColor: percent === 100 ? '#10b981' : 'var(--accent-color, #3b82f6)', 
                                      borderRadius: '4px 4px 0 0', 
                                      minHeight: '2px', 
                                      transition: 'height 0.3s ease',
                                      boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                                    }}
                                  ></div>
                                  <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%', textAlign: 'center', fontWeight: 'bold' }}>
                                    {d.date.substring(5)}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center' }}>
                            Last 7 days task completion rates
                          </div>
                        </div>
                      ) : (
                        (() => {
                          const selectedDay = todosData.find(d => d.date === selectedTodoDate);
                          if (!selectedDay) {
                            return (
                              <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)' }}>
                                <p style={{ fontSize: '12.5px' }}>No to-do list found.</p>
                                <button 
                                  onClick={() => createDailyTodoFile(new Date().toISOString().split('T')[0])} 
                                  style={{ marginTop: '10px', backgroundColor: '#10b981', border: 'none', borderRadius: '4px', color: '#ffffff', padding: '6px 12px', fontSize: '11px', cursor: 'pointer' }}
                                >
                                  <i className="fas fa-plus"></i> Create Today's To-do
                                </button>
                              </div>
                            );
                          }

                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                              {/* SVG gauge progress indicator */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', backgroundColor: 'var(--bg-main)', padding: '10px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                                <svg width="40" height="40" viewBox="0 0 36 36" style={{ transform: 'rotate(-90deg)' }}>
                                  <path stroke="var(--border-color)" strokeWidth="3" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                                  <path stroke="#10b981" strokeWidth="3" strokeDasharray={`${selectedDay.stats.percent}, 100`} fill="none" strokeLinecap="round" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                                </svg>
                                <div>
                                  <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#ffffff' }}>{selectedDay.stats.percent}% Done</div>
                                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{selectedDay.stats.completed} of {selectedDay.stats.total} tasks completed</div>
                                </div>
                              </div>

                              {/* Checklist entries */}
                              {selectedDay.stats.total === 0 ? (
                                <div style={{ 
                                  padding: '12px 14px', 
                                  borderRadius: '6px', 
                                  backgroundColor: 'rgba(245, 158, 11, 0.08)', 
                                  border: '1px dashed rgba(245, 158, 11, 0.4)', 
                                  color: '#f59e0b', 
                                  fontSize: '12px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '8px',
                                  lineHeight: '1.4'
                                }}>
                                  <i className="fas fa-exclamation-triangle" style={{ fontSize: '14px', color: '#f59e0b' }}></i>
                                  <span>This to-do list is empty. Add custom tasks below to get started!</span>
                                </div>
                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '180px', overflowY: 'auto', paddingRight: '4px' }}>
                                  {selectedDay.tasks.map((task) => (
                                    <div 
                                      key={task.index} 
                                      onClick={() => toggleTodoTask(selectedDay.fileName, task.index, task.completed)}
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        padding: '6px 8px',
                                        borderRadius: '4px',
                                        backgroundColor: 'var(--bg-input)',
                                        cursor: 'pointer',
                                        fontSize: '12px',
                                        textDecoration: task.completed ? 'line-through' : 'none',
                                        color: task.completed ? 'var(--text-muted)' : 'var(--text-white)',
                                        borderLeft: `2.5px solid ${task.completed ? '#10b981' : '#f59e0b'}`
                                      }}
                                      className="file-item-hover"
                                    >
                                      <i className={`far ${task.completed ? 'fa-check-circle' : 'fa-circle'}`} style={{ color: task.completed ? '#10b981' : 'var(--text-muted)', fontSize: '13px' }}></i>
                                      <span>{task.text}</span>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Add Task Quick Box */}
                              <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                                <input 
                                  type="text"
                                  placeholder="Add custom task..."
                                  value={newTodoText}
                                  onChange={(e) => setNewTodoText(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') addTodoTaskDirectly(selectedDay.fileName, newTodoText);
                                  }}
                                  style={{ flex: 1, backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)', color: '#ffffff', fontSize: '11.5px', padding: '6px 8px', borderRadius: '4px', outline: 'none' }}
                                />
                                <button onClick={() => addTodoTaskDirectly(selectedDay.fileName, newTodoText)} style={{ backgroundColor: '#10b981', border: 'none', borderRadius: '4px', color: '#ffffff', width: '28px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  <i className="fas fa-plus"></i>
                                </button>
                              </div>

                            </div>
                          );
                        })()
                      )}
                    </div>
                  )}

                  {/* WIDGET: Focus Areas */}
                  {reportWidgets.find(w => w.id === 'focusAreas')?.visible && (() => {
                    const recentLogs = reportInsights.slice(0, 7);
                    const sums = { math: 0, ml: 0, programming: 0, writing: 0 };
                    recentLogs.forEach(d => {
                      if (d.focusAreas) {
                        sums.math += d.focusAreas.math || 0;
                        sums.ml += d.focusAreas.ml || 0;
                        sums.programming += d.focusAreas.programming || 0;
                        sums.writing += d.focusAreas.writing || 0;
                      }
                    });
                    const maxVal = Math.max(sums.math, sums.ml, sums.programming, sums.writing, 5);
                    
                    return (
                      <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-white)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <i className="fas fa-bullseye" style={{ color: '#a855f7' }}></i> Study Focus Areas (Last 7 Days)
                          </span>
                          <button 
                            onClick={() => setExpandedWidgetId('focusAreas')}
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '12px', padding: '2px 4px' }} 
                            title="Expand Widget"
                          >
                            <i className="fas fa-expand-alt"></i>
                          </button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {[
                            { label: 'Math & Linear Algebra', value: sums.math, color: '#a855f7', icon: 'fa-square-root-alt' },
                            { label: 'Data Science & ML', value: sums.ml, color: '#10b981', icon: 'fa-brain' },
                            { label: 'Programming & Projects', value: sums.programming, color: '#007acc', icon: 'fa-code' },
                            { label: 'Writing & Planning', value: sums.writing, color: '#eab308', icon: 'fa-edit' }
                          ].map(area => {
                            const pct = Math.max(5, (area.value / maxVal) * 100);
                            return (
                              <div key={area.label} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-main)' }}>
                                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <i className={`fas ${area.icon}`} style={{ color: area.color, fontSize: '11px' }}></i>
                                    {area.label}
                                  </span>
                                  <span style={{ fontWeight: 'bold', color: 'var(--text-white)' }}>{area.value} refs</span>
                                </div>
                                <div style={{ height: '8px', backgroundColor: 'var(--bg-main)', borderRadius: '4px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                                  <div style={{ width: `${pct}%`, height: '100%', backgroundColor: area.color, borderRadius: '4px', transition: 'width 0.5s' }}></div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {/* WIDGET: Habit Streak Tracker */}
                  {reportWidgets.find(w => w.id === 'habitTracker')?.visible && (
                    <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px', boxShadow: '0 4px 10px rgba(0,0,0,0.1)', minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-white)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <i className="fas fa-fire" style={{ color: '#f97316' }}></i> Habit Streak Tracker (Last 7 Days)
                        </span>
                        <button 
                          onClick={() => setExpandedWidgetId('habitTracker')}
                          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '12px', padding: '2px 4px' }} 
                          title="Expand Widget"
                        >
                          <i className="fas fa-expand-alt"></i>
                        </button>
                      </div>
                      {reportInsights.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '12.5px' }}>
                          No daily logs found. Trim logs to see metrics.
                        </div>
                      ) : (
                        <div style={{ overflowX: 'auto', width: '100%', paddingBottom: '6px' }}>
                          <div style={{ minWidth: `${60 + reportHabits.length * 80}px`, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px', fontSize: '10px', fontWeight: 'bold', color: 'var(--text-muted)' }}>
                              <span style={{ width: '60px', flexShrink: 0 }}>Date</span>
                              {reportHabits.map(habit => (
                                <span key={habit.key} style={{ flex: 1, minWidth: '80px', textAlign: 'center', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }} title={habit.name}>
                                  {habit.icon} {habit.name}
                                </span>
                              ))}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              {reportInsights.slice(0, 7).map(d => {
                                const h = d.habits || {};
                                return (
                                  <div key={d.date} style={{ display: 'flex', alignItems: 'center', fontSize: '11px', padding: '4px 0', borderBottom: '1px dashed rgba(255,255,255,0.05)' }}>
                                    <span style={{ width: '60px', color: 'var(--text-muted)', fontWeight: 'bold', flexShrink: 0 }}>{d.date.substring(5)}</span>
                                    {reportHabits.map(habit => {
                                      const done = !!h[habit.key];
                                      return (
                                        <span key={habit.key} style={{ flex: 1, minWidth: '80px', textAlign: 'center' }}>
                                          <i 
                                            className={done ? "fas fa-check-circle" : "far fa-circle"} 
                                            style={{ color: done ? '#10b981' : 'rgba(255,255,255,0.1)', fontSize: '12px' }}
                                          ></i>
                                        </span>
                                      );
                                    })}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* WIDGET: Word Count Trend */}
                  {reportWidgets.find(w => w.id === 'wordCount')?.visible && (
                    <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-white)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <i className="fas fa-pen-nib" style={{ color: '#007acc' }}></i> Daily Reflection Lengths
                        </span>
                        <button 
                          onClick={() => setExpandedWidgetId('wordCount')}
                          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '12px', padding: '2px 4px' }} 
                          title="Expand Widget"
                        >
                          <i className="fas fa-expand-alt"></i>
                        </button>
                      </div>
                      {reportInsights.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '12.5px' }}>
                          No daily logs found. Trim logs to see metrics.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', height: '100%' }}>
                          
                          {/* SVG Bar Chart */}
                          <div style={{ flex: 1, height: '140px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '8px', padding: '10px 4px 4px 4px', backgroundColor: 'var(--bg-main)', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                            {reportInsights.slice(0, 7).reverse().map(d => {
                              const barHeightPercent = Math.max(10, Math.round((d.wordCount / maxWordCount) * 75));
                              return (
                                <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', position: 'relative' }} title={`${d.date}: ${d.wordCount} words`}>
                                  <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginBottom: '4px' }}>{d.wordCount}</div>
                                  <div style={{ width: '100%', height: `${barHeightPercent}%`, backgroundColor: 'var(--accent-color)', borderRadius: '3px 3px 0 0', minHeight: '4px', transition: 'height 0.3s ease' }}></div>
                                  <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%', textAlign: 'center' }}>
                                    {d.date.substring(5)}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center' }}>
                            Last 7 logs reflection sizes (word counts)
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* WIDGET: Time Allocation Stacked Bars */}
                  {reportWidgets.find(w => w.id === 'timeAllocation')?.visible && (
                    <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px', boxShadow: '0 4px 10px rgba(0,0,0,0.1)', gridColumn: 'span 2' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-white)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <i className="fas fa-chart-bar" style={{ color: '#3b82f6' }}></i> Daily Time Distribution (Work, Sleep, Distractions)
                        </span>
                        <button 
                          onClick={() => setExpandedWidgetId('timeAllocation')}
                          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '12px', padding: '2px 4px' }} 
                          title="Expand Widget"
                        >
                          <i className="fas fa-expand-alt"></i>
                        </button>
                      </div>
                      {reportInsights.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '12.5px' }}>
                          No daily logs found. Trim logs to see metrics.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {reportInsights.slice(0, 7).reverse().map(d => {
                              const alloc = d.timeAllocation || { work: 4, sleep: 7, distraction: 2, necessary: 3 };
                              const total = alloc.work + alloc.sleep + alloc.distraction + alloc.necessary;
                              const workPct = Math.max(0, Math.min(100, (alloc.work / total) * 100));
                              const sleepPct = Math.max(0, Math.min(100, (alloc.sleep / total) * 100));
                              const distPct = Math.max(0, Math.min(100, (alloc.distraction / total) * 100));
                              const necPct = Math.max(0, Math.min(100, (alloc.necessary / total) * 100));
                              
                              return (
                                <div key={d.date} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  <span style={{ width: '50px', fontSize: '11px', color: 'var(--text-muted)', fontWeight: 'bold' }}>{d.date.substring(5)}</span>
                                  <div style={{ flex: 1, height: '22px', display: 'flex', borderRadius: '4px', overflow: 'hidden', backgroundColor: '#2d2d30' }}>
                                    {alloc.work > 0 && <div style={{ width: `${workPct}%`, backgroundColor: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '9px', fontWeight: 'bold', overflow: 'hidden' }} title={`Work: ${alloc.work} hrs`}>{alloc.work >= 1.5 ? `${alloc.work}h` : ''}</div>}
                                    {alloc.sleep > 0 && <div style={{ width: `${sleepPct}%`, backgroundColor: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '9px', fontWeight: 'bold', overflow: 'hidden' }} title={`Sleep: ${alloc.sleep} hrs`}>{alloc.sleep >= 1.5 ? `${alloc.sleep}h` : ''}</div>}
                                    {alloc.distraction > 0 && <div style={{ width: `${distPct}%`, backgroundColor: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '9px', fontWeight: 'bold', overflow: 'hidden' }} title={`Distractions: ${alloc.distraction} hrs`}>{alloc.distraction >= 1.5 ? `${alloc.distraction}h` : ''}</div>}
                                    {alloc.necessary > 0 && <div style={{ width: `${necPct}%`, backgroundColor: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '9px', fontWeight: 'bold', overflow: 'hidden' }} title={`Necessary: ${alloc.necessary} hrs`}>{alloc.necessary >= 1.5 ? `${alloc.necessary}h` : ''}</div>}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', fontSize: '10.5px', color: 'var(--text-muted)', borderTop: '1px solid var(--border-color)', paddingTop: '8px', marginTop: '4px' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><span style={{ width: '8px', height: '8px', backgroundColor: '#10b981', borderRadius: '2px' }}></span>Work/Study</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><span style={{ width: '8px', height: '8px', backgroundColor: '#3b82f6', borderRadius: '2px' }}></span>Sleep</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><span style={{ width: '8px', height: '8px', backgroundColor: '#f59e0b', borderRadius: '2px' }}></span>Distractions</span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><span style={{ width: '8px', height: '8px', backgroundColor: '#6b7280', borderRadius: '2px' }}></span>Necessary/Rest</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* WIDGET: Daily log timelines */}
                  {reportWidgets.find(w => w.id === 'timeline')?.visible && (
                    <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px', boxShadow: '0 4px 10px rgba(0,0,0,0.1)', gridColumn: 'span 2' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-white)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <i className="fas fa-history" style={{ color: '#eab308' }}></i> Timeline Events Tracker
                        </span>
                        <button 
                          onClick={() => setExpandedWidgetId('timeline')}
                          style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '12px', padding: '2px 4px' }} 
                          title="Expand Widget"
                        >
                          <i className="fas fa-expand-alt"></i>
                        </button>
                      </div>
                      
                      {reportInsights.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '12.5px' }}>
                          No daily log events generated. Trim your journals to populate timeline.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '400px', overflowY: 'auto' }}>
                          {reportInsights.map((insight) => (
                            <div key={insight.date} style={{ backgroundColor: 'var(--bg-main)', borderRadius: '8px', padding: '12px', border: '1px solid var(--border-color)' }}>
                              <div style={{ fontSize: '12.5px', fontWeight: 'bold', color: 'var(--text-white)', marginBottom: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '4px' }}>
                                {insight.date}
                              </div>
                              {insight.events.length === 0 ? (
                                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>No timestamps parsed inside this day's daily log.</span>
                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingLeft: '8px' }}>
                                  {insight.events.map((e, i) => (
                                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', fontSize: '12px' }}>
                                      <span style={{ fontWeight: 'bold', color: 'var(--text-link)', minWidth: '65px', fontFamily: 'var(--font-mono)' }}>{e.time}</span>
                                      <span style={{ color: 'var(--text-main)' }}>{e.text}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* WIDGET: Interactive Correlation Analysis */}
                  {reportWidgets.find(w => w.id === 'correlationWidget')?.visible && (
                    <div style={{ 
                      backgroundColor: 'var(--card-bg)', 
                      border: '1px solid var(--border-color)', 
                      borderRadius: '10px', 
                      padding: '18px', 
                      display: 'flex', 
                      flexDirection: 'column', 
                      gap: '14px', 
                      boxShadow: '0 4px 10px rgba(0,0,0,0.1)', 
                      gridColumn: 'span 2' 
                    }}>
                      <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-white)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <i className="fas fa-chart-line" style={{ color: '#10b981' }}></i> Interactive Correlation: Sleep vs. Work Hours
                      </span>
                      {(() => {
                        const validPoints = reportInsights
                          .filter(d => d.timeAllocation && d.timeAllocation.sleep > 0 && d.timeAllocation.work > 0)
                          .map(d => ({
                            date: d.date,
                            sleep: d.timeAllocation.sleep,
                            work: d.timeAllocation.work
                          }));

                        if (validPoints.length === 0) {
                          return (
                            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '12.5px' }}>
                              Not enough data points with sleep & work hours tracked. Trim and analyze more logs!
                            </div>
                          );
                        }

                        const paddingLeft = 40;
                        const paddingRight = 20;
                        const paddingTop = 20;
                        const paddingBottom = 40;
                        const svgWidth = 600;
                        const svgHeight = 250;
                        const plotWidth = svgWidth - paddingLeft - paddingRight;
                        const plotHeight = svgHeight - paddingTop - paddingBottom;
                        const maxSleep = 12;
                        const maxWork = 16;

                        return (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', position: 'relative' }}>
                            <div style={{ position: 'relative' }}>
                              <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
                                {/* Grid Lines & Ticks */}
                                {Array.from({ length: 7 }).map((_, i) => {
                                  const sleepVal = i * 2;
                                  const x = paddingLeft + (sleepVal / maxSleep) * plotWidth;
                                  return (
                                    <g key={`x-${sleepVal}`}>
                                      <line x1={x} y1={paddingTop} x2={x} y2={svgHeight - paddingBottom} stroke="var(--border-color)" strokeDasharray="3 3" />
                                      <text x={x} y={svgHeight - paddingBottom + 16} fill="var(--text-muted)" fontSize="9" textAnchor="middle">{sleepVal}h</text>
                                    </g>
                                  );
                                })}
                                {Array.from({ length: 9 }).map((_, i) => {
                                  const workVal = i * 2;
                                  const y = paddingTop + (1 - workVal / maxWork) * plotHeight;
                                  return (
                                    <g key={`y-${workVal}`}>
                                      <line x1={paddingLeft} y1={y} x2={svgWidth - paddingRight} y2={y} stroke="var(--border-color)" strokeDasharray="3 3" />
                                      <text x={paddingLeft - 8} y={y + 3} fill="var(--text-muted)" fontSize="9" textAnchor="end">{workVal}h</text>
                                    </g>
                                  );
                                })}

                                {/* Axes */}
                                <line x1={paddingLeft} y1={paddingTop} x2={paddingLeft} y2={svgHeight - paddingBottom} stroke="var(--text-muted)" />
                                <line x1={paddingLeft} y1={svgHeight - paddingBottom} x2={svgWidth - paddingRight} y2={svgHeight - paddingBottom} stroke="var(--text-muted)" />

                                {/* Axis Labels */}
                                <text x={paddingLeft + plotWidth / 2} y={svgHeight - 6} fill="var(--text-white)" fontSize="10" textAnchor="middle" fontWeight="bold">Sleep Duration (Hours)</text>
                                <text x={12} y={paddingTop + plotHeight / 2} fill="var(--text-white)" fontSize="10" textAnchor="middle" fontWeight="bold" transform={`rotate(-90 12 ${paddingTop + plotHeight / 2})`}>Work / Study (Hours)</text>

                                {/* Scatter Points */}
                                {validPoints.map((pt, idx) => {
                                  const cx = paddingLeft + (pt.sleep / maxSleep) * plotWidth;
                                  const cy = paddingTop + (1 - pt.work / maxWork) * plotHeight;
                                  const isHovered = hoveredCorrelationPoint && hoveredCorrelationPoint.date === pt.date;

                                  return (
                                    <circle
                                      key={`${pt.date}-${idx}`}
                                      cx={cx}
                                      cy={cy}
                                      r={isHovered ? 8 : 5}
                                      fill={isHovered ? 'var(--border-active)' : 'var(--accent-color)'}
                                      stroke="var(--bg-main)"
                                      strokeWidth="1.5"
                                      style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                                      onMouseEnter={() => setHoveredCorrelationPoint(pt)}
                                      onMouseLeave={() => setHoveredCorrelationPoint(null)}
                                    />
                                  );
                                })}
                              </svg>

                              {/* Hover Tooltip */}
                              {hoveredCorrelationPoint && (() => {
                                const cx = paddingLeft + (hoveredCorrelationPoint.sleep / maxSleep) * plotWidth;
                                const cy = paddingTop + (1 - hoveredCorrelationPoint.work / maxWork) * plotHeight;
                                return (
                                  <div style={{
                                    position: 'absolute',
                                    left: `${(cx / svgWidth) * 100}%`,
                                    top: `${(cy / svgHeight) * 100}%`,
                                    transform: 'translate(-50%, -110%)',
                                    backgroundColor: 'var(--bg-sidebar)',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '4px',
                                    padding: '6px 10px',
                                    boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
                                    zIndex: 20,
                                    pointerEvents: 'none',
                                    fontSize: '11px',
                                    whiteSpace: 'nowrap',
                                    color: 'var(--text-white)'
                                  }}>
                                    <div style={{ fontWeight: 'bold', color: 'var(--accent-color)' }}>{hoveredCorrelationPoint.date}</div>
                                    <div>Sleep: <span style={{ fontFamily: 'var(--font-mono)' }}>{hoveredCorrelationPoint.sleep} hrs</span></div>
                                    <div>Work: <span style={{ fontFamily: 'var(--font-mono)' }}>{hoveredCorrelationPoint.work} hrs</span></div>
                                  </div>
                                );
                              })()}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center' }}>
                              Hover over any data point to view date and details.
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                </div>

              </div>
            )}

            {/* TAB: Obsidian-style Multi-Log Grid */}
            {activeTab === 'multi-log' && (
              <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                <div style={{ marginBottom: '18px' }}>
                  <h2 style={{ color: 'var(--text-white)', fontSize: '20px', fontWeight: '600' }}>Multi-Log Viewer</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Grid overview matching Obsidian database cards. Click to zoom.</p>
                </div>
                
                {reportInsights.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '80px 0', border: '1px dashed var(--border-color)', borderRadius: '12px', color: 'var(--text-muted)' }}>
                    <i className="fas fa-columns fa-2x" style={{ marginBottom: '12px' }}></i>
                    <p style={{ fontSize: '13px' }}>No logs found. Trim your journals first.</p>
                  </div>
                ) : (
                  <div className="obsidian-grid">
                    {reportInsights.map((insight, idx) => (
                      <div key={insight.date} className="obsidian-card" onClick={() => openLightbox(idx)}>
                        <div>
                          <div className="obsidian-card-title">{insight.date}</div>
                          <div className="obsidian-card-body">
                            {insight.events.length > 0 ? (
                              insight.events.map((e, idx) => (
                                <div key={idx} style={{ marginBottom: '4px' }}>
                                  <strong>{e.time}</strong>: {e.text}
                                </div>
                              ))
                            ) : (
                              <span>No timeline events recorded.</span>
                            )}
                          </div>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px', borderTop: '1px solid var(--border-color)', paddingTop: '6px', display: 'flex', justifyContent: 'space-between' }}>
                          <span>{insight.wordCount} words</span>
                          <span><i className="fas fa-expand-arrows-alt"></i></span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: Weekly AI Synthesis */}
            {activeTab === 'weekly-synthesis' && (
              <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px 16px' }}>
                  <div>
                    <h2 style={{ color: 'var(--text-white)', fontSize: '20px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <i className="fas fa-brain" style={{ color: '#a855f7' }}></i> Weekly AI Synthesis
                    </h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Aggregate daily insights into a professional weekly synthesis report</p>
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    {/* Toggle Buttons */}
                    <div style={{ display: 'flex', backgroundColor: 'var(--bg-input)', padding: '2px', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                      <button
                        onClick={() => {
                          setUseCustomRange(false);
                          if (selectedWeek) {
                            const [_, end] = selectedWeek.split('|');
                            setWeeklySaveFileName(`weekly_synthesis_${end.replace(/-/g, '_')}.md`);
                          }
                        }}
                        style={{
                          padding: '4px 10px',
                          fontSize: '11px',
                          border: 'none',
                          borderRadius: '4px',
                          backgroundColor: !useCustomRange ? 'var(--accent-color)' : 'transparent',
                          color: !useCustomRange ? '#ffffff' : 'var(--text-muted)',
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        Preset Weeks
                      </button>
                      <button
                        onClick={() => {
                          setUseCustomRange(true);
                          updateCustomReportFileName(selectedSynthesisFiles);
                        }}
                        style={{
                          padding: '4px 10px',
                          fontSize: '11px',
                          border: 'none',
                          borderRadius: '4px',
                          backgroundColor: useCustomRange ? 'var(--accent-color)' : 'transparent',
                          color: useCustomRange ? '#ffffff' : 'var(--text-muted)',
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        Custom Selection
                      </button>
                    </div>

                    {!useCustomRange ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Select Week:</span>
                        <select
                          value={selectedWeek}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSelectedWeek(val);
                            if (val) {
                              const [_, end] = val.split('|');
                              setWeeklySaveFileName(`weekly_synthesis_${end.replace(/-/g, '_')}.md`);
                            }
                          }}
                          style={{ backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-white)', fontSize: '12px', padding: '6px 12px', borderRadius: '4px', outline: 'none' }}
                        >
                          {weeksList.map(w => (
                            <option key={`${w.start}|${w.end}`} value={`${w.start}|${w.end}`}>{w.label}</option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="custom-select-container" style={{ position: 'relative', display: 'inline-block' }}>
                        <button
                          onClick={() => setIsCustomDropdownOpen(!isCustomDropdownOpen)}
                          className="settings-btn"
                          style={{
                            padding: '6px 12px',
                            fontSize: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            backgroundColor: 'var(--bg-input)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-white)',
                          }}
                        >
                          <i className="far fa-calendar-check" style={{ color: 'var(--accent-color)' }}></i>
                          <span>
                            {selectedSynthesisFiles.length === trimmedFiles.length
                              ? 'All Files Selected'
                              : `${selectedSynthesisFiles.length} of ${trimmedFiles.length} Selected`}
                          </span>
                          <i className={`fas fa-chevron-${isCustomDropdownOpen ? 'up' : 'down'}`} style={{ fontSize: '10px', marginLeft: '4px' }}></i>
                        </button>
                        
                        {isCustomDropdownOpen && (
                          <div style={{
                            position: 'absolute',
                            top: '100%',
                            left: '0',
                            marginTop: '6px',
                            zIndex: 1000,
                            minWidth: '280px',
                            maxHeight: '300px',
                            overflowY: 'auto',
                            backgroundColor: 'var(--card-bg)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '8px',
                            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.3)',
                            padding: '8px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px'
                          }}>
                            {/* Select All Option */}
                            <label style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              padding: '6px 8px',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              color: 'var(--text-white)',
                              fontSize: '11.5px',
                              fontWeight: 'bold',
                              borderBottom: '1px solid var(--border-color)',
                              marginBottom: '4px',
                              backgroundColor: 'rgba(255,255,255,0.02)'
                            }}>
                              <input
                                type="checkbox"
                                checked={trimmedFiles.length > 0 && selectedSynthesisFiles.length === trimmedFiles.length}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    const all = trimmedFiles.map(f => f.name);
                                    setSelectedSynthesisFiles(all);
                                    updateCustomReportFileName(all);
                                  } else {
                                    setSelectedSynthesisFiles([]);
                                    updateCustomReportFileName([]);
                                  }
                                }}
                                style={{ accentColor: 'var(--accent-color)' }}
                              />
                              <span>[Select All Files]</span>
                            </label>

                            {/* List of Files */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', overflowY: 'auto' }}>
                              {sortFiles(trimmedFiles, 'name-desc').map(file => {
                                const isChecked = selectedSynthesisFiles.includes(file.name);
                                return (
                                  <label
                                    key={file.name}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                      padding: '5px 8px',
                                      borderRadius: '4px',
                                      cursor: 'pointer',
                                      color: isChecked ? 'var(--text-white)' : 'var(--text-muted)',
                                      fontSize: '11px',
                                      backgroundColor: isChecked ? 'rgba(255,255,255,0.03)' : 'transparent',
                                      transition: 'background-color 0.15s ease'
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.06)'}
                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = isChecked ? 'rgba(255,255,255,0.03)' : 'transparent'}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={(e) => {
                                        let updated;
                                        if (e.target.checked) {
                                          updated = [...selectedSynthesisFiles, file.name];
                                        } else {
                                          updated = selectedSynthesisFiles.filter(name => name !== file.name);
                                        }
                                        setSelectedSynthesisFiles(updated);
                                        updateCustomReportFileName(updated);
                                      }}
                                      style={{ accentColor: 'var(--accent-color)' }}
                                    />
                                    <span>{parseFilenameToDate(file.name)} ({file.name.replace(/^d_/, '')})</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <button
                      onClick={generateWeeklyReport}
                      disabled={isGeneratingWeekly || (useCustomRange ? (selectedSynthesisFiles.length === 0) : !selectedWeek)}
                      className="settings-btn"
                      style={{ 
                        padding: '6px 16px', 
                        fontSize: '12px', 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '6px', 
                        backgroundColor: 'var(--accent-color)', 
                        color: '#ffffff',
                        opacity: (isGeneratingWeekly || (useCustomRange ? (selectedSynthesisFiles.length === 0) : !selectedWeek)) ? 0.6 : 1,
                        cursor: (isGeneratingWeekly || (useCustomRange ? (selectedSynthesisFiles.length === 0) : !selectedWeek)) ? 'not-allowed' : 'pointer'
                      }}
                    >
                      <i className={isGeneratingWeekly ? "fas fa-spinner fa-spin" : "fas fa-magic"}></i> 
                      {isGeneratingWeekly ? 'Analyzing...' : 'Generate AI Synthesis'}
                    </button>

                    <button
                      onClick={generateWrappedRecap}
                      disabled={isGeneratingRecap || (useCustomRange ? (selectedSynthesisFiles.length === 0) : !selectedWeek)}
                      className="settings-btn"
                      style={{ 
                        padding: '6px 16px', 
                        fontSize: '12px', 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '6px', 
                        backgroundColor: '#10b981', 
                        color: '#ffffff',
                        opacity: (isGeneratingRecap || (useCustomRange ? (selectedSynthesisFiles.length === 0) : !selectedWeek)) ? 0.6 : 1,
                        cursor: (isGeneratingRecap || (useCustomRange ? (selectedSynthesisFiles.length === 0) : !selectedWeek)) ? 'not-allowed' : 'pointer'
                      }}
                    >
                      <i className={isGeneratingRecap ? "fas fa-spinner fa-spin" : "fas fa-gift"}></i> 
                      {isGeneratingRecap ? 'Preparing...' : 'Show Wrapped Recap ✨'}
                    </button>
                  </div>
                </div>

                {/* Main Content Area */}
                {isGeneratingWeekly ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', border: '1px dashed var(--border-color)', borderRadius: '10px', backgroundColor: 'rgba(255,255,255,0.01)', gap: '16px' }}>
                    <i className="fas fa-brain fa-3x fa-pulse" style={{ color: '#a855f7' }}></i>
                    <div style={{ textAlign: 'center' }}>
                      <p style={{ color: 'var(--text-white)', fontSize: '14px', fontWeight: 'bold' }}>Running Weekly Log Aggregation & Synthesis</p>
                      <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '4px' }}>Please wait, this will take about 5-10 seconds...</p>
                    </div>
                  </div>
                ) : weeklyReport ? (
                  <div style={{ display: 'flex', gap: '20px', alignItems: 'stretch' }}>
                    {/* Left Pane: Stats Summary Card (40% width) */}
                    <div style={{ width: '40%', backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '18px', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }}>
                      <div>
                        <h3 style={{ color: 'var(--text-white)', fontSize: '14px', fontWeight: 'bold', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <i className="fas fa-chart-pie" style={{ color: 'var(--accent-color)' }}></i> Weekly Stats Summary
                        </h3>
                      </div>
                      
                      {weeklyStats && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                          {/* General Hour Stats */}
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            <div style={{ backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', padding: '10px', borderRadius: '6px', textAlign: 'center' }}>
                              <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 'bold', textTransform: 'uppercase' }}>Total Work</div>
                              <div style={{ fontSize: '20px', color: '#10b981', fontWeight: 'bold', marginTop: '4px' }}>{weeklyStats.totalWork.toFixed(1)}h</div>
                            </div>
                            <div style={{ backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', padding: '10px', borderRadius: '6px', textAlign: 'center' }}>
                              <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 'bold', textTransform: 'uppercase' }}>Avg Sleep</div>
                              <div style={{ fontSize: '20px', color: '#3b82f6', fontWeight: 'bold', marginTop: '4px' }}>{weeklyStats.avgSleep.toFixed(1)}h/d</div>
                            </div>
                          </div>

                          <div style={{ backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', padding: '10px 14px', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 'bold' }}><i className="fas fa-mug-hot" style={{ color: '#f59e0b', marginRight: '6px' }}></i> Total Distractions</span>
                            <span style={{ fontSize: '13px', color: '#f59e0b', fontWeight: 'bold' }}>{weeklyStats.totalDistractions.toFixed(1)}h</span>
                          </div>

                          {/* Habit Streak Compliance */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Habits Streak Summary</div>
                            {Object.entries(weeklyStats.habits).map(([key, h]) => (
                              <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                                  <span style={{ color: 'var(--text-main)' }}>{h.name}</span>
                                  <span style={{ color: 'var(--text-muted)', fontWeight: '500' }}>{h.completed}/{h.total} days ({h.percent}%)</span>
                                </div>
                                <div style={{ height: '4px', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                                  <div style={{ height: '100%', width: `${h.percent}%`, backgroundColor: h.percent === 100 ? '#10b981' : 'var(--accent-color)', borderRadius: '2px' }} />
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Focus Areas Keyword Stats */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid var(--border-color)', paddingTop: '14px' }}>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Focus Areas (references)</div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '11.5px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', backgroundColor: 'var(--bg-main)', borderRadius: '4px' }}>
                                <span style={{ color: 'var(--text-muted)' }}>Mathematics</span>
                                <span style={{ color: 'var(--text-white)', fontWeight: 'bold' }}>{weeklyStats.focusAreas.math}</span>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', backgroundColor: 'var(--bg-main)', borderRadius: '4px' }}>
                                <span style={{ color: 'var(--text-muted)' }}>Machine Learning</span>
                                <span style={{ color: 'var(--text-white)', fontWeight: 'bold' }}>{weeklyStats.focusAreas.ml}</span>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', backgroundColor: 'var(--bg-main)', borderRadius: '4px' }}>
                                <span style={{ color: 'var(--text-muted)' }}>Programming</span>
                                <span style={{ color: 'var(--text-white)', fontWeight: 'bold' }}>{weeklyStats.focusAreas.programming}</span>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', backgroundColor: 'var(--bg-main)', borderRadius: '4px' }}>
                                <span style={{ color: 'var(--text-muted)' }}>Writing/Planning</span>
                                <span style={{ color: 'var(--text-white)', fontWeight: 'bold' }}>{weeklyStats.focusAreas.writing}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right Pane: Markdown Report Editor (60% width) */}
                    <div style={{ width: '60%', backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '10px', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }}>
                      <div style={{ padding: '10px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.01)', gap: '10px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-white)' }}><i className="fas fa-edit" style={{ color: '#a855f7', marginRight: '6px' }}></i> Synthesis Report Editor</span>
                        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Save File:</span>
                          <input
                            type="text"
                            value={weeklySaveFileName}
                            onChange={(e) => setWeeklySaveFileName(e.target.value)}
                            style={{ backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)', borderRadius: '4px', color: 'var(--text-white)', fontSize: '11px', padding: '3px 6px', width: '180px', fontFamily: 'var(--font-mono)' }}
                          />
                          <button
                            onClick={saveWeeklyReport}
                            className="settings-btn"
                            style={{ padding: '4px 10px', fontSize: '11px', backgroundColor: '#10b981', color: '#ffffff' }}
                          >
                            <i className="fas fa-save"></i> Save Report
                          </button>
                        </div>
                      </div>

                      {/* Sub-tabs for Report Editor: Edit vs Preview */}
                      <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-tab-inactive)' }}>
                        <button 
                          onClick={() => setWeeklyViewMode('edit')}
                          style={{
                            flex: 1,
                            padding: '8px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            backgroundColor: weeklyViewMode === 'edit' ? 'var(--bg-main)' : 'transparent',
                            color: weeklyViewMode === 'edit' ? 'var(--text-white)' : 'var(--text-muted)',
                            border: 'none',
                            borderBottom: weeklyViewMode === 'edit' ? '2px solid var(--accent-color)' : 'none',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px'
                          }}
                        >
                          <i className="fas fa-pen"></i> Edit Markdown
                        </button>
                        <button 
                          onClick={() => setWeeklyViewMode('preview')}
                          style={{
                            flex: 1,
                            padding: '8px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            backgroundColor: weeklyViewMode === 'preview' ? 'var(--bg-main)' : 'transparent',
                            color: weeklyViewMode === 'preview' ? 'var(--text-white)' : 'var(--text-muted)',
                            border: 'none',
                            borderBottom: weeklyViewMode === 'preview' ? '2px solid var(--accent-color)' : 'none',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px'
                          }}
                        >
                          <i className="fas fa-eye"></i> Rendered Preview
                        </button>
                      </div>

                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
                        {weeklyViewMode === 'edit' ? (
                          <textarea
                            value={weeklyReport}
                            onChange={(e) => setWeeklyReport(e.target.value)}
                            style={{
                              width: '100%',
                              flex: 1,
                              minHeight: '380px',
                              padding: '16px',
                              backgroundColor: 'var(--bg-main)',
                              color: 'var(--text-main)',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '13px',
                              lineHeight: '1.6',
                              border: 'none',
                              resize: 'none',
                              outline: 'none'
                            }}
                          />
                        ) : (
                          <div 
                            style={{
                              padding: '16px 20px',
                              flex: 1,
                              overflowY: 'auto',
                              backgroundColor: 'var(--bg-main)',
                              color: 'var(--text-main)',
                              minHeight: '380px'
                            }}
                            dangerouslySetInnerHTML={{ __html: renderMarkdown(weeklyReport) }}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', border: '1px dashed var(--border-color)', borderRadius: '10px', color: 'var(--text-muted)' }}>
                    <i className="fas fa-magic fa-2x" style={{ marginBottom: '12px', color: '#a855f7' }}></i>
                    <p style={{ fontSize: '13px' }}>Select a week and click "Generate AI Synthesis" to aggregate your daily logs.</p>
                  </div>
                )}
              </div>
            )}

            {/* TAB: Obsidian-style Interactive Graph View */}
            {activeTab === 'graph-view' && (
              <div style={{ maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px', height: '100%' }}>
                <div>
                  <h2 style={{ color: 'var(--text-white)', fontSize: '22px', fontWeight: '600' }}>Obsidian-Style Interactive Graph</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>A force-directed network showing links between dates, completed habits, and focus areas</p>
                </div>
                
                <div style={{ display: 'flex', gap: '16px', fontSize: '11px', color: 'var(--text-muted)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '10px', height: '10px', backgroundColor: '#3b82f6', borderRadius: '50%' }}></span>Log Date</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '10px', height: '10px', backgroundColor: '#10b981', borderRadius: '50%' }}></span>Habit</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '10px', height: '10px', backgroundColor: '#a855f7', borderRadius: '50%' }}></span>Focus Area</span>
                </div>

                {graphNodes.length === 0 ? (
                  <div style={{ 
                    flex: 1, 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    border: '1px solid var(--border-color)', 
                    borderRadius: '12px', 
                    backgroundColor: 'var(--card-bg)', 
                    minHeight: '400px', 
                    color: 'var(--text-muted)' 
                  }}>
                    No daily logs available. Trim logs to see connections.
                  </div>
                ) : (
                  <div 
                    style={{ 
                      border: '1px solid var(--border-color)', 
                      borderRadius: '12px', 
                      backgroundColor: 'var(--bg-main)', 
                      position: 'relative', 
                      overflow: 'hidden',
                      height: '600px',
                      boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5)'
                    }}
                  >
                    <div style={{ position: 'absolute', top: '12px', right: '12px', display: 'flex', gap: '8px', zIndex: 10 }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', backgroundColor: 'var(--bg-sidebar)', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '4px 8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <i className="fas fa-search-plus"></i> Scroll to Zoom • Drag to Pan
                      </span>
                      <button 
                        onClick={() => { setGraphScale(1); setGraphPan({ x: 0, y: 0 }); }}
                        className="settings-btn"
                        style={{ padding: '4px 8px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}
                        title="Reset Graph Position & Zoom"
                      >
                        <i className="fas fa-sync-alt"></i> Reset View
                      </button>
                    </div>

                    <svg 
                      ref={svgRef}
                      viewBox="0 0 800 600" 
                      style={{ width: '100%', height: '100%', display: 'block', cursor: isPanning ? 'grabbing' : 'grab' }}
                      onWheel={handleSvgWheel}
                      onMouseDown={handleSvgMouseDown}
                      onMouseMove={handleSvgMouseMove}
                      onMouseUp={handleSvgMouseUp}
                      onMouseLeave={handleSvgMouseUp}
                    >
                      <g transform={`translate(${graphPan.x}, ${graphPan.y}) scale(${graphScale})`}>
                        {/* Render links */}
                        {graphLinks.map((link, idx) => {
                          const source = graphNodes.find(n => n.id === link.source);
                          const target = graphNodes.find(n => n.id === link.target);
                          if (!source || !target) return null;

                          const isHovered = hoveredGraphNode && (hoveredGraphNode.id === source.id || hoveredGraphNode.id === target.id);

                          return (
                            <line
                              key={`link-${idx}`}
                              x1={source.x}
                              y1={source.y}
                              x2={target.x}
                              y2={target.y}
                              stroke={isHovered ? 'var(--accent-color)' : 'var(--border-color)'}
                              strokeWidth={isHovered ? 2 : 1}
                              strokeOpacity={isHovered ? 1 : 0.4}
                              style={{ transition: 'stroke 0.15s, stroke-width 0.15s' }}
                            />
                          );
                        })}

                        {/* Render nodes */}
                        {graphNodes.map(node => {
                          const isHovered = hoveredGraphNode && hoveredGraphNode.id === node.id;
                          const isConnected = hoveredGraphNode && graphLinks.some(l => 
                            (l.source === node.id && l.target === hoveredGraphNode.id) ||
                            (l.target === node.id && l.source === hoveredGraphNode.id)
                          );
                          
                          let color = 'var(--accent-color)';
                          if (node.type === 'date') color = '#3b82f6';
                          else if (node.type === 'habit') color = '#10b981';
                          else if (node.type === 'focus') color = '#a855f7';

                          return (
                            <g 
                              key={node.id} 
                              transform={`translate(${node.x}, ${node.y})`}
                              style={{ cursor: 'pointer' }}
                              onMouseEnter={() => setHoveredGraphNode(node)}
                              onMouseLeave={() => setHoveredGraphNode(null)}
                              onMouseDown={(e) => {
                                e.stopPropagation(); // Prevent initiating background panning
                                setDraggedNodeId(node.id);
                              }}
                            >
                              <circle
                                r={isHovered ? 10 : 7}
                                fill={isHovered || isConnected ? color : 'var(--bg-sidebar)'}
                                stroke={color}
                                strokeWidth={2}
                                style={{ transition: 'r 0.15s, fill 0.15s' }}
                              />
                              <text
                                y={20}
                                textAnchor="middle"
                                fill={isHovered || isConnected ? 'var(--text-white)' : 'var(--text-muted)'}
                                fontSize="10"
                                fontWeight={(isHovered || isConnected) ? 'bold' : 'normal'}
                                style={{ 
                                  userSelect: 'none', 
                                  pointerEvents: 'none', 
                                  transition: 'fill 0.15s, font-weight 0.15s',
                                  backgroundColor: 'var(--bg-main)',
                                  padding: '2px'
                                }}
                              >
                                {node.label}
                              </text>
                            </g>
                          );
                        })}
                      </g>
                    </svg>

                    {/* Info panel on active hover */}
                    {hoveredGraphNode && (
                      <div style={{
                        position: 'absolute',
                        bottom: '16px',
                        left: '16px',
                        backgroundColor: 'var(--bg-sidebar)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '6px',
                        padding: '10px 14px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                        maxWidth: '300px',
                        fontSize: '12px',
                        color: 'var(--text-main)',
                        pointerEvents: 'none',
                        animation: 'fadeIn 0.15s ease-out'
                      }}>
                        <div style={{ fontWeight: 'bold', color: 'var(--text-white)', marginBottom: '4px', textTransform: 'capitalize' }}>
                          {hoveredGraphNode.type}: {hoveredGraphNode.id}
                        </div>
                        {(() => {
                          const connected = graphNodes.filter(n => 
                            graphLinks.some(l => 
                              (l.source === n.id && l.target === hoveredGraphNode.id) ||
                              (l.target === n.id && l.source === hoveredGraphNode.id)
                            )
                          );
                          return (
                            <div>
                              <div style={{ color: 'var(--text-muted)', marginBottom: '4px' }}>Connected items ({connected.length}):</div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                {connected.map(c => (
                                  <span key={c.id} style={{ 
                                    backgroundColor: 'var(--bg-main)', 
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '4px',
                                    padding: '2px 6px',
                                    fontSize: '10px',
                                    color: 'var(--text-white)'
                                  }}>
                                    {c.label}
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB: SQL Console */}
            {activeTab === 'sql-console' && (
              <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px', height: '100%' }}>
                <div>
                  <h2 style={{ color: 'var(--text-white)', fontSize: '20px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <i className="fas fa-database" style={{ color: '#3b82f6' }}></i> SQL Query Sandbox
                  </h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Practice your SQL skills and query the localization workspace database directly</p>
                </div>

                <div style={{ display: 'flex', gap: '20px', alignItems: 'stretch' }}>
                  {/* Left Column: Schema Reference & Templates (35%) */}
                  <div style={{ width: '35%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <h3 style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-white)', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <i className="fas fa-sitemap" style={{ color: 'var(--accent-color)' }}></i> Database Schema
                      </h3>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div>
                          <div style={{ fontWeight: 'bold', fontSize: '11px', color: 'var(--text-white)', fontFamily: 'var(--font-mono)' }}>started_items</div>
                          <div style={{ paddingLeft: '8px', borderLeft: '2px solid var(--border-color)', fontSize: '10.5px', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', marginTop: '4px', gap: '2px' }}>
                            <span>id <span style={{ opacity: 0.5 }}>INTEGER PRIMARY KEY</span></span>
                            <span>name <span style={{ opacity: 0.5 }}>TEXT UNIQUE</span></span>
                            <span>description <span style={{ opacity: 0.5 }}>TEXT</span></span>
                            <span>date_started <span style={{ opacity: 0.5 }}>TEXT</span></span>
                            <span>date_last_active <span style={{ opacity: 0.5 }}>TEXT</span></span>
                            <span>status <span style={{ opacity: 0.5 }}>TEXT (active/paused/completed)</span></span>
                          </div>
                        </div>

                        <div>
                          <div style={{ fontWeight: 'bold', fontSize: '11px', color: 'var(--text-white)', fontFamily: 'var(--font-mono)' }}>project_backlog</div>
                          <div style={{ paddingLeft: '8px', borderLeft: '2px solid var(--border-color)', fontSize: '10.5px', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', marginTop: '4px', gap: '2px' }}>
                            <span>id <span style={{ opacity: 0.5 }}>INTEGER PRIMARY KEY</span></span>
                            <span>name <span style={{ opacity: 0.5 }}>TEXT UNIQUE</span></span>
                            <span>description <span style={{ opacity: 0.5 }}>TEXT</span></span>
                            <span>date_added <span style={{ opacity: 0.5 }}>TEXT</span></span>
                            <span>notes <span style={{ opacity: 0.5 }}>TEXT</span></span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <h3 style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-white)', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px', margin: 0 }}>
                        Query Templates
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <button 
                          onClick={() => setSqlQuery('SELECT * FROM started_items ORDER BY date_last_active DESC;')}
                          className="settings-btn"
                          style={{ textAlign: 'left', fontSize: '10.5px', padding: '6px 8px', backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', width: '100%', fontFamily: 'var(--font-mono)' }}
                        >
                          View all started items
                        </button>
                        <button 
                          onClick={() => setSqlQuery("SELECT * FROM started_items WHERE status = 'active';")}
                          className="settings-btn"
                          style={{ textAlign: 'left', fontSize: '10.5px', padding: '6px 8px', backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', width: '100%', fontFamily: 'var(--font-mono)' }}
                        >
                          Show active projects
                        </button>
                        <button 
                          onClick={() => setSqlQuery('SELECT * FROM project_backlog;')}
                          className="settings-btn"
                          style={{ textAlign: 'left', fontSize: '10.5px', padding: '6px 8px', backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', width: '100%', fontFamily: 'var(--font-mono)' }}
                        >
                          View backlog project ideas
                        </button>
                        <button 
                          onClick={() => setSqlQuery("INSERT INTO started_items (name, description, date_started, date_last_active, status) VALUES ('my_new_app', 'Practicing SQL insertions', '2026-06-20', '2026-06-20', 'active');")}
                          className="settings-btn"
                          style={{ textAlign: 'left', fontSize: '10.5px', padding: '6px 8px', backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', width: '100%', fontFamily: 'var(--font-mono)' }}
                        >
                          Insert new started task
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: SQL Editor & Output (65%) */}
                  <div style={{ width: '65%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '10px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                      <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.01)' }}>
                        <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-white)', fontFamily: 'var(--font-mono)' }}>SQL Query Editor</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>History:</span>
                          <select
                            onChange={(e) => {
                              if (e.target.value) setSqlQuery(e.target.value);
                            }}
                            defaultValue=""
                            style={{ backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-white)', fontSize: '10.5px', padding: '3px 6px', borderRadius: '4px', outline: 'none', maxWidth: '160px' }}
                          >
                            <option value="" disabled>Recent Queries...</option>
                            {sqlHistory.map((q, idx) => (
                              <option key={idx} value={q}>{q.slice(0, 30)}{q.length > 30 ? '...' : ''}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div style={{ padding: '14px', position: 'relative' }}>
                        <textarea
                          value={sqlQuery}
                          onChange={(e) => setSqlQuery(e.target.value)}
                          placeholder="Write your SQL statements here..."
                          style={{
                            width: '100%',
                            height: '140px',
                            backgroundColor: 'var(--bg-input)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '6px',
                            color: '#6ee7b7', // nice terminal green text
                            padding: '12px',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '12.5px',
                            lineHeight: '1.5',
                            outline: 'none',
                            resize: 'vertical'
                          }}
                        />
                        
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
                          <button
                            onClick={() => executeSqlQuery()}
                            disabled={isSqlExecuting}
                            className="settings-btn"
                            style={{
                              backgroundColor: 'var(--accent-color)',
                              color: '#ffffff',
                              padding: '6px 18px',
                              fontSize: '12px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              cursor: isSqlExecuting ? 'not-allowed' : 'pointer'
                            }}
                          >
                            <i className={isSqlExecuting ? "fas fa-spinner fa-spin" : "fas fa-play"}></i>
                            {isSqlExecuting ? 'Executing...' : 'Run Query (F8)'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Results Output Block */}
                    <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '10px', display: 'flex', flexDirection: 'column', minHeight: '180px', overflow: 'hidden' }}>
                      <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--border-color)', fontSize: '11px', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Output console
                      </div>
                      
                      <div style={{ padding: '16px', flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
                        {sqlError && (
                          <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', color: '#fca5a5', padding: '12px', borderRadius: '6px', fontSize: '12px', fontFamily: 'var(--font-mono)', whiteSpace: 'pre-wrap' }}>
                            <span style={{ fontWeight: 'bold', display: 'block', marginBottom: '4px' }}><i className="fas fa-exclamation-triangle"></i> Database Error:</span>
                            {sqlError}
                          </div>
                        )}

                        {!sqlError && !sqlResult && (
                          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '12px', padding: '24px 0' }}>
                            <span>Write a query above and click Run to see the results.</span>
                          </div>
                        )}

                        {!sqlError && sqlResult && (
                          <div>
                            {sqlResult.type === 'run' ? (
                              <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.05)', border: '1px solid #10b981', color: '#a7f3d0', padding: '12px', borderRadius: '6px', fontSize: '12px', fontFamily: 'var(--font-mono)' }}>
                                <div style={{ fontWeight: 'bold' }}><i className="fas fa-check-circle"></i> Query Executed Successfully!</div>
                                <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                  <span>Rows affected (changes): {sqlResult.changes}</span>
                                  {sqlResult.lastID !== undefined && sqlResult.lastID !== 0 && (
                                    <span>Last Insert ID: {sqlResult.lastID}</span>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div>
                                {sqlResult.rows.length === 0 ? (
                                  <div style={{ color: 'var(--text-muted)', fontSize: '12px', fontStyle: 'italic' }}>
                                    Query completed, but returned 0 rows.
                                  </div>
                                ) : (
                                  <div style={{ overflowX: 'auto' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.5px', fontFamily: 'var(--font-mono)' }}>
                                      <thead>
                                        <tr style={{ borderBottom: '2px solid var(--border-color)', textAlign: 'left' }}>
                                          {Object.keys(sqlResult.rows[0]).map((col, idx) => (
                                            <th key={idx} style={{ padding: '6px 8px', color: 'var(--text-white)', fontWeight: 'bold' }}>{col}</th>
                                          ))}
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {sqlResult.rows.map((row, rowIdx) => (
                                          <tr key={rowIdx} style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: rowIdx % 2 === 1 ? 'rgba(255,255,255,0.01)' : 'transparent' }}>
                                            {Object.values(row).map((val, valIdx) => (
                                              <td key={valIdx} style={{ padding: '6px 8px', color: 'var(--text-main)', whiteSpace: 'nowrap' }}>
                                                {val === null ? <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>NULL</span> : String(val)}
                                              </td>
                                            ))}
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: Custom Single File Viewer/Editor */}
            {activeTab.includes(':') && (
              <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', height: '100%' }}>
                
                {/* File Header details */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                  <div>
                    <h3 style={{ color: 'var(--text-white)', margin: 0 }}>{viewedFileName}</h3>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Location: {viewedFileFolder === 'root' ? './' : settings[viewedFileFolder]}</span>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    {isEditingFile ? (
                      <>
                        <button onClick={saveEditedFile} style={{ backgroundColor: '#10b981', border: 'none', padding: '6px 12px', borderRadius: '4px', color: '#ffffff', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <i className="fas fa-save"></i> Save File
                        </button>
                        <button onClick={() => setIsEditingFile(false)} style={{ backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-color)', padding: '6px 12px', borderRadius: '4px', color: 'var(--text-white)', fontSize: '12px', cursor: 'pointer' }}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button onClick={() => setIsEditingFile(true)} style={{ backgroundColor: 'var(--accent-color)', border: 'none', padding: '6px 12px', borderRadius: '4px', color: '#ffffff', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <i className="fas fa-edit"></i> Edit text
                      </button>
                    )}
                  </div>
                </div>

                {/* Editor display */}
                <div style={{ flex: 1, overflowY: 'auto' }}>
                  {isEditingFile ? (
                    <textarea 
                      value={viewedFileContent}
                      onChange={(e) => setViewedFileContent(e.target.value)}
                      style={{
                        width: '100%',
                        height: '70vh',
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-white)',
                        padding: '16px',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontFamily: 'var(--font-mono)',
                        resize: 'none',
                        outline: 'none'
                      }}
                    />
                  ) : (
                    <pre style={{
                      backgroundColor: 'var(--card-bg)',
                      padding: '18px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '13px',
                      lineHeight: '1.6',
                      overflowX: 'auto',
                      whiteSpace: 'pre-wrap',
                      color: 'var(--text-main)'
                    }}>
                      {viewedFileContent}
                    </pre>
                  )}
                </div>

              </div>
            )}

          </div>

          {/* Bottom status bar */}
          <div className="status-bar">
            <div>
              <i className="fas fa-info-circle"></i> Weekly Review Helper - Ready
            </div>
            <div>
              Raw: {rawFiles.length} | Trimmed: {trimmedFiles.length} | Reflections: {reflectionFiles.length} | Todos: {todoFiles.length}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)' }}>
              settings.json: {settings.absolutePath || 'c:\\Users\\fbase\\All_Antigravity_projects\\Weekly_review_helper\\settings.json'}
            </div>
          </div>

        </div>

      </div>

      {renderExpandedWidgetModal()}

      {/* Lightbox zoomed popup (WhatsApp style log view modal with split reflection note) */}
      {lightboxLogIndex !== -1 && (() => {
        const activeLog = reportInsights[lightboxLogIndex];
        return (
          <div className="lightbox-overlay" onClick={() => setLightboxLogIndex(-1)}>
            
            {/* Left Nav Button */}
            <button className="lightbox-nav-btn lightbox-nav-prev" onClick={(e) => { e.stopPropagation(); navigateLightbox(-1); }}>
              <i className="fas fa-chevron-left fa-lg"></i>
            </button>

            <div className="lightbox-content" style={{ maxWidth: '1200px', width: '95%', height: '85vh' }} onClick={(e) => e.stopPropagation()}>
              <div className="lightbox-header">
                <div>
                  <h3 style={{ color: 'var(--text-white)', margin: 0, fontSize: '18px' }}>{activeLog.date}</h3>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Zoom preview & reflection notebook</span>
                </div>
                <button className="lightbox-close" onClick={() => setLightboxLogIndex(-1)}>
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'row', flex: 1, overflow: 'hidden' }}>
                {/* Left Column: Log content (60% width) */}
                <div style={{ width: '60%', borderRight: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                  {/* Log header controls: timeline/raw, font size +/- */}
                  <div style={{ padding: '10px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button 
                        onClick={() => setLightboxViewMode('timeline')}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          cursor: 'pointer',
                          backgroundColor: lightboxViewMode === 'timeline' ? 'var(--accent-color)' : 'var(--bg-sidebar)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-white)'
                        }}
                      >
                        Timeline
                      </button>
                      <button 
                        onClick={() => setLightboxViewMode('raw')}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          cursor: 'pointer',
                          backgroundColor: lightboxViewMode === 'raw' ? 'var(--accent-color)' : 'var(--bg-sidebar)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-white)'
                        }}
                      >
                        Raw Markdown
                      </button>
                      <button 
                        onClick={() => setLightboxViewMode('aiJson')}
                        style={{
                          padding: '4px 8px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          cursor: 'pointer',
                          backgroundColor: lightboxViewMode === 'aiJson' ? 'var(--accent-color)' : 'var(--bg-sidebar)',
                          border: '1px solid var(--border-color)',
                          color: lightboxViewMode === 'aiJson' ? '#ffffff' : 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '28px',
                          height: '24px'
                        }}
                        title="View AI JSON Data"
                      >
                        <i className="fas fa-code"></i>
                      </button>
                      <button 
                        onClick={() => runAIAnalysis(activeLog.fileName)}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          cursor: 'pointer',
                          backgroundColor: 'rgba(245, 158, 11, 0.2)',
                          border: '1px solid rgba(245, 158, 11, 0.4)',
                          color: '#f59e0b',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                        title="Re-run AI Analysis for this log only"
                      >
                        <i className="fas fa-magic"></i> AI Re-analyze Day
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Font Size:</span>
                      <button 
                        onClick={() => {
                          const newSize = Math.max(10, lightboxFontSize - 1);
                          setLightboxFontSize(newSize);
                          localStorage.setItem('helper_lightbox_font_size', newSize);
                        }}
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          cursor: 'pointer',
                          backgroundColor: 'var(--bg-sidebar)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-white)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                        title="Decrease font size"
                      >
                        -
                      </button>
                      <span style={{ fontSize: '12px', color: 'var(--text-white)', minWidth: '16px', textAlign: 'center' }}>{lightboxFontSize}px</span>
                      <button 
                        onClick={() => {
                          const newSize = Math.min(32, lightboxFontSize + 1);
                          setLightboxFontSize(newSize);
                          localStorage.setItem('helper_lightbox_font_size', newSize);
                        }}
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          cursor: 'pointer',
                          backgroundColor: 'var(--bg-sidebar)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-white)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                        title="Increase font size"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  
                  <div className="lightbox-body" style={{ fontSize: `${lightboxFontSize}px`, flex: 1, overflowY: 'auto', padding: '20px' }}>
                    {lightboxViewMode === 'timeline' ? (
                      activeLog.events.length > 0 ? (
                        activeLog.events.map((e, idx) => (
                          <div key={idx} style={{ marginBottom: '10px', display: 'flex', gap: '16px' }}>
                            <span style={{ color: 'var(--text-link)', fontWeight: 'bold', minWidth: '70px', fontSize: `${lightboxFontSize}px` }}>{e.time}</span>
                            <span style={{ color: 'var(--text-main)', fontSize: `${lightboxFontSize}px` }}>{e.text}</span>
                          </div>
                        ))
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>No timeline entries found in this log.</span>
                      )
                    ) : lightboxViewMode === 'aiJson' ? (
                      <div style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--font-mono)', fontSize: `${Math.max(11, lightboxFontSize - 2)}px`, color: '#f59e0b', backgroundColor: 'rgba(0,0,0,0.15)', padding: '12px', borderRadius: '6px', border: '1px solid var(--border-color)', lineHeight: '1.4' }}>
                        {JSON.stringify({
                          timeAllocation: activeLog.timeAllocation,
                          habits: activeLog.habits,
                          focusAreas: activeLog.focusAreas,
                          isFallback: activeLog.isFallback
                        }, null, 2)}
                      </div>
                    ) : (
                      <div style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--font-mono)', fontSize: `${lightboxFontSize}px` }}>
                        {rawLogTextContent || "No raw content loaded."}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Reflection Notebook (40% width) */}
                <div style={{ width: '40%', display: 'flex', flexDirection: 'column', overflow: 'hidden', backgroundColor: 'var(--bg-sidebar)' }}>
                  <div style={{ padding: '10px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <i className="fas fa-edit" style={{ color: '#a855f7', fontSize: '12px', flexShrink: 0 }}></i>
                    <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-white)', flexShrink: 0 }}>Reflection Notebook</span>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginLeft: 'auto', flexShrink: 0 }}>persistent scratchpad</span>
                  </div>

                  {/* Editable save-target filename */}
                  <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'rgba(168,85,247,0.06)' }}>
                    <i className="fas fa-file-alt" style={{ fontSize: '11px', color: '#a855f7', flexShrink: 0 }}></i>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)', flexShrink: 0 }}>Save as:</span>
                    <input
                      type="text"
                      value={lightboxNoteFileName}
                      onChange={(e) => setLightboxNoteFileName(e.target.value)}
                      placeholder="e.g. reflection_2026_06_11.md"
                      style={{
                        flex: 1,
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid #a855f7',
                        borderRadius: '3px',
                        color: 'var(--text-white)',
                        fontSize: '11px',
                        padding: '3px 7px',
                        outline: 'none',
                        fontFamily: 'var(--font-mono)'
                      }}
                    />
                  </div>
                  
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '16px', gap: '12px' }}>
                    <textarea 
                      value={lightboxNoteContent}
                      onChange={(e) => setLightboxNoteContent(e.target.value)}
                      placeholder="Write down your daily reflections, key highlights, or items to carry over..."
                      style={{
                        flex: 1,
                        backgroundColor: 'var(--bg-input)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-white)',
                        padding: '10px',
                        borderRadius: '4px',
                        fontSize: '12.5px',
                        fontFamily: 'var(--font-mono)',
                        resize: 'none',
                        outline: 'none',
                        lineHeight: '1.5'
                      }}
                    />
                    <button 
                      onClick={saveLightboxReflectionNote} 
                      style={{
                        backgroundColor: '#a855f7',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '4px',
                        padding: '8px 12px',
                        fontSize: '12px',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        transition: 'background-color 0.2s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#9333ea'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#a855f7'}
                    >
                      <i className="fas fa-save"></i> Save to reflections/
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Nav Button */}
            <button className="lightbox-nav-btn lightbox-nav-next" onClick={(e) => { e.stopPropagation(); navigateLightbox(1); }}>
              <i className="fas fa-chevron-right fa-lg"></i>
            </button>

          </div>
        );
      })()}

      {/* Spotify-Wrapped Style Review Recap Overlay */}
      {isRecapOpen && recapData && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(5, 5, 5, 0.98)', 
          backgroundImage: 'radial-gradient(circle at center, rgba(16, 185, 129, 0.15) 0%, rgba(5,5,5,1) 70%)', 
          color: '#ffffff',
          zIndex: 10000,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          fontFamily: "'Outfit', 'Inter', sans-serif"
        }}>
          <style>{`
            @keyframes playProgress {
              from { width: 0%; }
              to { width: 100%; }
            }
            @keyframes fadeIn {
              from { opacity: 0; transform: translateY(10px); }
              to { opacity: 1; transform: translateY(0); }
            }
          `}</style>

          {/* Header Progress Bars */}
          <div style={{ width: '100%', maxWidth: '600px', display: 'flex', gap: '6px', marginBottom: '30px' }}>
            {[0, 1, 2, 3, 4].map((slideIndex) => (
              <div 
                key={slideIndex} 
                style={{ 
                  flex: 1, 
                  height: '4px', 
                  backgroundColor: slideIndex < currentRecapSlide 
                    ? '#10b981' 
                    : slideIndex === currentRecapSlide 
                      ? 'rgba(16, 185, 129, 0.4)' 
                      : 'rgba(255,255,255,0.1)', 
                  borderRadius: '2px',
                  overflow: 'hidden'
                }}
              >
                {slideIndex === currentRecapSlide && (
                  <div style={{ 
                    height: '100%', 
                    width: '100%', 
                    backgroundColor: '#10b981',
                    animation: 'playProgress 8s linear forwards' 
                  }} />
                )}
              </div>
            ))}
          </div>

          {/* Close button */}
          <button 
            onClick={() => setIsRecapOpen(false)}
            style={{ position: 'absolute', top: '24px', right: '24px', background: 'none', border: 'none', color: 'rgba(255,255,255,0.6)', cursor: 'pointer', fontSize: '20px' }}
            onMouseEnter={(e) => e.currentTarget.style.color = '#ffffff'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.6)'}
          >
            <i className="fas fa-times"></i>
          </button>

          {/* Stories Slides Container */}
          <div style={{ 
            width: '100%', 
            maxWidth: '600px', 
            height: '70vh', 
            display: 'flex', 
            flexDirection: 'column', 
            justifyContent: 'center', 
            textAlign: 'center',
            position: 'relative'
          }}>
            {/* SLIDE 0: Welcome & Period Slogan Vibe */}
            {currentRecapSlide === 0 && (
              <div style={{ animation: 'fadeIn 0.6s ease-out' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '2px solid #10b981', marginBottom: '24px' }}>
                  <i className="fas fa-history fa-2x" style={{ color: '#10b981' }}></i>
                </div>
                <h1 style={{ fontSize: '32px', fontWeight: '800', lineHeight: '1.2', letterSpacing: '-0.02em', margin: '0 0 16px 0', color: '#ffffff' }}>
                  Your Review Recap is Ready!
                </h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '15px', maxWidth: '400px', margin: '0 auto 40px auto' }}>
                  A Spotify Wrapped style look back at your intentions, targets, and milestones.
                </p>
                <div style={{ 
                  backgroundColor: 'rgba(255,255,255,0.02)', 
                  border: '1px dashed rgba(16, 185, 129, 0.3)', 
                  borderRadius: '12px', 
                  padding: '24px 16px', 
                  fontSize: '18px', 
                  fontWeight: 'bold', 
                  fontStyle: 'italic',
                  color: '#6ee7b7', 
                  textShadow: '0 0 10px rgba(110, 231, 183, 0.2)' 
                }}>
                  "{recapData.recap.wrappedVibe || 'Finding your review vibe...'}"
                </div>
              </div>
            )}

            {/* SLIDE 1: Intention vs Reality */}
            {currentRecapSlide === 1 && (
              <div style={{ animation: 'fadeIn 0.6s ease-out', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <h2 style={{ fontSize: '13px', color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: '800' }}>
                  <i className="fas fa-bullseye"></i> Focus & Time Allocations
                </h2>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'left', backgroundColor: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '12px', padding: '20px' }}>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 'bold' }}>Planned Targets:</span>
                    <p style={{ color: 'var(--text-white)', fontSize: '14px', marginTop: '4px', lineHeight: '1.4' }}>{recapData.recap.focusComparison.planned}</p>
                  </div>
                  
                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '14px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 'bold' }}>Actual Actions:</span>
                    <p style={{ color: 'var(--text-white)', fontSize: '14px', marginTop: '4px', lineHeight: '1.4' }}>{recapData.recap.focusComparison.actual}</p>
                  </div>
                </div>

                <div style={{ 
                  backgroundColor: 'rgba(16, 185, 129, 0.05)', 
                  border: '1px solid rgba(16, 185, 129, 0.2)', 
                  borderRadius: '12px', 
                  padding: '16px', 
                  fontSize: '14px', 
                  lineHeight: '1.5',
                  color: '#6ee7b7' 
                }}>
                  {recapData.recap.focusComparison.evaluation}
                </div>
              </div>
            )}

            {/* SLIDE 2: Milestones Audit */}
            {currentRecapSlide === 2 && (
              <div style={{ animation: 'fadeIn 0.6s ease-out', display: 'flex', flexDirection: 'column', gap: '16px', height: '100%', justifyContent: 'center' }}>
                <h2 style={{ fontSize: '13px', color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: '800' }}>
                  <i className="fas fa-trophy"></i> Milestones Evaluation
                </h2>
                
                <div style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '10px', 
                  textAlign: 'left', 
                  maxHeight: '50vh', 
                  overflowY: 'auto', 
                  paddingRight: '6px'
                }}>
                  {recapData.recap.milestones.map((m, idx) => (
                    <div 
                      key={idx} 
                      style={{ 
                        backgroundColor: 'rgba(255,255,255,0.02)', 
                        border: `1px solid ${m.status === 'achieved' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.15)'}`, 
                        borderRadius: '10px', 
                        padding: '14px',
                        display: 'flex',
                        gap: '12px',
                        alignItems: 'flex-start'
                      }}
                    >
                      <span style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        width: '24px', 
                        height: '24px', 
                        borderRadius: '50%', 
                        backgroundColor: m.status === 'achieved' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', 
                        color: m.status === 'achieved' ? '#10b981' : '#ef4444',
                        flexShrink: 0
                      }}>
                        <i className={m.status === 'achieved' ? "fas fa-check" : "fas fa-times"} style={{ fontSize: '11px' }}></i>
                      </span>
                      <div>
                        <div style={{ fontWeight: 'bold', fontSize: '13px', color: 'var(--text-white)' }}>{m.milestone}</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px', lineHeight: '1.4' }}>{m.reason}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SLIDE 3: Reminders & Forgotten Initiatives */}
            {currentRecapSlide === 3 && (
              <div style={{ animation: 'fadeIn 0.6s ease-out', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <h2 style={{ fontSize: '13px', color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: '800' }}>
                  <i className="fas fa-bell"></i> Reminders (Things you started or noted)
                </h2>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', textAlign: 'left', maxHeight: '50vh', overflowY: 'auto' }}>
                  {recapData.recap.reminders.length === 0 ? (
                    <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontStyle: 'italic', padding: '40px 0' }}>
                      No forgotten items found this week. You stayed perfectly on track!
                    </div>
                  ) : (
                    recapData.recap.reminders.map((r, idx) => (
                      <div 
                        key={idx} 
                        style={{ 
                          backgroundColor: 'rgba(255,255,255,0.02)', 
                          borderLeft: `4px solid ${r.type === 'initiative' ? '#10b981' : '#f59e0b'}`,
                          borderRadius: '0 8px 8px 0', 
                          padding: '14px 18px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px'
                        }}
                      >
                        <span style={{ fontSize: '10px', color: r.type === 'initiative' ? '#6ee7b7' : '#fcd34d', fontWeight: 'bold', textTransform: 'uppercase' }}>
                          {r.type}
                        </span>
                        <p style={{ color: 'var(--text-white)', fontSize: '13.5px', margin: 0, lineHeight: '1.4' }}>{r.text}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* SLIDE 4: Started Initiatives DB (The SQLite View) */}
            {currentRecapSlide === 4 && (
              <div style={{ animation: 'fadeIn 0.6s ease-out', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <h2 style={{ fontSize: '13px', color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: '800' }}>
                  <i className="fas fa-database"></i> SQLite started_items Database
                </h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '11px', margin: 0 }}>These are the initiatives registered in your local database</p>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', textAlign: 'left', maxHeight: '45vh', overflowY: 'auto', paddingRight: '4px' }}>
                  {recapData.startedItems.length === 0 ? (
                    <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontStyle: 'italic', padding: '40px 0' }}>
                      No active items found in the started_items database. Query or insert new ones in the SQL Console!
                    </div>
                  ) : (
                    recapData.startedItems.map((item, idx) => (
                      <div 
                        key={idx} 
                        style={{ 
                          backgroundColor: 'rgba(255,255,255,0.02)', 
                          border: '1px solid rgba(255,255,255,0.05)',
                          borderRadius: '8px', 
                          padding: '12px 16px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '12px'
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 'bold', fontSize: '13px', color: 'var(--text-white)', fontFamily: 'var(--font-mono)' }}>{item.name}</div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>{item.description}</div>
                          <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.4)', marginTop: '4px' }}>Active since: {item.date_started}</div>
                        </div>
                        <span style={{ 
                          fontSize: '10px', 
                          fontWeight: 'bold', 
                          padding: '2px 8px', 
                          borderRadius: '20px', 
                          backgroundColor: item.status === 'active' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                          color: item.status === 'active' ? '#10b981' : 'var(--text-muted)',
                          border: `1px solid ${item.status === 'active' ? 'rgba(16,185,129,0.3)' : 'rgba(255,255,255,0.1)'}`
                        }}>
                          {item.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
                
                <div style={{ marginTop: '20px' }}>
                  <button 
                    onClick={() => {
                      setIsRecapOpen(false);
                      setActiveTab('sql-console');
                    }}
                    className="settings-btn"
                    style={{ fontSize: '11.5px', display: 'inline-flex', gap: '6px', alignItems: 'center', backgroundColor: '#3b82f6', color: '#ffffff', margin: '0 auto' }}
                  >
                    <i className="fas fa-code"></i> Open SQL query Console
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Navigation Controls */}
          <div style={{ display: 'flex', width: '100%', maxWidth: '600px', justifyContent: 'space-between', marginTop: '30px' }}>
            <button
              onClick={() => setCurrentRecapSlide(prev => Math.max(0, prev - 1))}
              disabled={currentRecapSlide === 0}
              className="settings-btn"
              style={{ padding: '8px 18px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: '1px solid rgba(255,255,255,0.1)', color: currentRecapSlide === 0 ? 'rgba(255,255,255,0.2)' : 'var(--text-white)', cursor: currentRecapSlide === 0 ? 'not-allowed' : 'pointer' }}
            >
              <i className="fas fa-chevron-left"></i> Back
            </button>

            {currentRecapSlide < 4 ? (
              <button
                onClick={() => setCurrentRecapSlide(prev => Math.min(4, prev + 1))}
                className="settings-btn"
                style={{ padding: '8px 20px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#10b981', color: '#ffffff' }}
              >
                Next <i className="fas fa-chevron-right"></i>
              </button>
            ) : (
              <button
                onClick={() => setIsRecapOpen(false)}
                className="settings-btn"
                style={{ padding: '8px 20px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#a855f7', color: '#ffffff' }}
              >
                Close Recap <i className="fas fa-check"></i>
              </button>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

// ─── Inline token renderer ───────────────────────────────────────────────────
function renderInlineTokens(text, keyPrefix) {
  if (!text) return null;
  // Bold-italic ***text***, bold **text**, italic *text* or _text_, inline-code, strikethrough, links
  const tokenRegex = /(\*\*\*.*?\*\*\*|\*\*.*?\*\*|_.*?_|\*.*?\*|`[^`]+`|~~.*?~~|\[([^\]]+)\]\(([^)]+)\))/g;
  const tokens = text.split(tokenRegex);
  return tokens.map((token, idx) => {
    const k = `${keyPrefix}-${idx}`;
    if (!token) return null;
    if (token.startsWith('***') && token.endsWith('***')) {
      return <strong key={k}><em>{token.slice(3, -3)}</em></strong>;
    }
    if (token.startsWith('**') && token.endsWith('**')) {
      return <strong key={k} style={{ color: 'var(--text-white)' }}>{token.slice(2, -2)}</strong>;
    }
    if ((token.startsWith('*') && token.endsWith('*') && token.length > 2) ||
        (token.startsWith('_') && token.endsWith('_') && token.length > 2)) {
      return <em key={k} style={{ color: '#93c5fd' }}>{token.slice(1, -1)}</em>;
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return <code key={k} style={{
        backgroundColor: 'rgba(255,255,255,0.1)',
        padding: '1px 5px',
        borderRadius: '3px',
        fontFamily: 'var(--font-mono)',
        fontSize: '11px',
        color: '#e2e8f0'
      }}>{token.slice(1, -1)}</code>;
    }
    if (token.startsWith('~~') && token.endsWith('~~')) {
      return <span key={k} style={{ textDecoration: 'line-through', opacity: 0.6 }}>{token.slice(2, -2)}</span>;
    }
    // markdown link [label](url)
    const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      return <a key={k} href={linkMatch[2]} target="_blank" rel="noreferrer" style={{ color: '#60b0ff', textDecoration: 'underline' }}>{linkMatch[1]}</a>;
    }
    return token;
  });
}

// ─── Table renderer ───────────────────────────────────────────────────────────
function renderTable(lines, key) {
  const rows = lines.map(l => l.split('|').slice(1, -1).map(c => c.trim()));
  if (rows.length < 2) return null;
  const headers = rows[0];
  // row[1] is the separator line (---), skip it
  const bodyRows = rows.slice(2);
  return (
    <div key={key} style={{ overflowX: 'auto', margin: '10px 0' }}>
      <table style={{
        borderCollapse: 'collapse',
        width: '100%',
        fontSize: '12.5px',
        color: 'var(--text-main)'
      }}>
        <thead>
          <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
            {headers.map((h, i) => (
              <th key={i} style={{
                padding: '6px 12px',
                textAlign: 'left',
                color: 'var(--text-white)',
                fontWeight: '600',
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderRight: '1px solid var(--border-color)'
              }}>{renderInlineTokens(h, `th-${key}-${i}`)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bodyRows.map((row, ri) => (
            <tr key={ri} style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: ri % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.03)' }}>
              {row.map((cell, ci) => (
                <td key={ci} style={{
                  padding: '5px 12px',
                  borderRight: '1px solid var(--border-color)'
                }}>{renderInlineTokens(cell, `td-${key}-${ri}-${ci}`)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Full markdown-to-React renderer ─────────────────────────────────────────
function parseMarkdownToReact(text) {
  if (!text) return null;

  // Split out fenced code blocks first
  const segments = text.split(/(```[\w]*\n[\s\S]*?```)/g);

  const elements = [];
  let globalKey = 0;

  for (const segment of segments) {
    globalKey++;
    // ── Fenced code block ──
    if (segment.startsWith('```')) {
      const match = segment.match(/```(\w*)\n([\s\S]*?)```/);
      const lang = match ? match[1] : '';
      const code = match ? match[2].trim() : segment.slice(3, -3).trim();
      elements.push(
        <div key={globalKey} style={{ position: 'relative', margin: '10px 0' }}>
          {lang && <span style={{
            position: 'absolute', top: '6px', right: '10px',
            fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)'
          }}>{lang}</span>}
          <pre style={{
            backgroundColor: '#0d1117',
            padding: '14px',
            borderRadius: '6px',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            overflowX: 'auto',
            border: '1px solid var(--border-color)',
            whiteSpace: 'pre',
            margin: 0
          }}>
            <code style={{ color: '#e2e8f0' }}>{code}</code>
          </pre>
        </div>
      );
      continue;
    }

    // ── Process non-code segment line by line ──
    const lines = segment.split('\n');
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      globalKey++;

      // Horizontal rule
      if (/^(---+|===+|___+)\s*$/.test(line.trim())) {
        elements.push(<hr key={globalKey} style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '10px 0' }} />);
        i++; continue;
      }

      // Heading H1–H6
      const headingMatch = line.match(/^(#{1,6})\s+(.+)/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const headingText = headingMatch[2];
        const sizes = { 1: '20px', 2: '17px', 3: '15px', 4: '14px', 5: '13px', 6: '12px' };
        const topMargins = { 1: '16px', 2: '14px', 3: '10px', 4: '8px', 5: '6px', 6: '4px' };
        elements.push(
          <div key={globalKey} style={{
            fontSize: sizes[level],
            fontWeight: '700',
            color: 'var(--text-white)',
            marginTop: topMargins[level],
            marginBottom: '4px',
            borderBottom: level <= 2 ? '1px solid var(--border-color)' : 'none',
            paddingBottom: level <= 2 ? '4px' : '0'
          }}>
            {renderInlineTokens(headingText, `h${level}-${globalKey}`)}
          </div>
        );
        i++; continue;
      }

      // Blockquote
      if (line.startsWith('> ')) {
        const quoteLines = [];
        while (i < lines.length && lines[i].startsWith('> ')) {
          quoteLines.push(lines[i].slice(2));
          i++;
          globalKey++;
        }
        elements.push(
          <div key={globalKey} style={{
            borderLeft: '3px solid #007acc',
            paddingLeft: '12px',
            margin: '8px 0',
            color: 'var(--text-muted)',
            fontStyle: 'italic'
          }}>
            {quoteLines.map((ql, qi) => <div key={qi}>{renderInlineTokens(ql, `bq-${globalKey}-${qi}`)}</div>)}
          </div>
        );
        continue;
      }

      // Table (line starts with |)
      if (line.startsWith('|')) {
        const tableLines = [];
        while (i < lines.length && lines[i].startsWith('|')) {
          tableLines.push(lines[i]);
          i++;
          globalKey++;
        }
        elements.push(renderTable(tableLines, globalKey));
        continue;
      }

      // Unordered list
      if (/^\s*[-*+]\s/.test(line)) {
        const listItems = [];
        while (i < lines.length && /^\s*[-*+]\s/.test(lines[i])) {
          const indent = lines[i].match(/^(\s*)/)[1].length;
          const content = lines[i].replace(/^\s*[-*+]\s/, '');
          listItems.push({ indent, content });
          i++;
          globalKey++;
        }
        elements.push(
          <ul key={globalKey} style={{ paddingLeft: '18px', margin: '4px 0' }}>
            {listItems.map((item, li) => (
              <li key={li} style={{ marginLeft: `${item.indent}px`, marginBottom: '2px', color: 'var(--text-main)' }}>
                {renderInlineTokens(item.content, `ul-${globalKey}-${li}`)}
              </li>
            ))}
          </ul>
        );
        continue;
      }

      // Ordered list
      if (/^\s*\d+\.\s/.test(line)) {
        const listItems = [];
        while (i < lines.length && /^\s*\d+\.\s/.test(lines[i])) {
          const content = lines[i].replace(/^\s*\d+\.\s/, '');
          listItems.push(content);
          i++;
          globalKey++;
        }
        elements.push(
          <ol key={globalKey} style={{ paddingLeft: '20px', margin: '4px 0' }}>
            {listItems.map((item, li) => (
              <li key={li} style={{ marginBottom: '2px', color: 'var(--text-main)' }}>
                {renderInlineTokens(item, `ol-${globalKey}-${li}`)}
              </li>
            ))}
          </ol>
        );
        continue;
      }

      // Blank line – spacer
      if (line.trim() === '') {
        elements.push(<div key={globalKey} style={{ height: '6px' }} />);
        i++; continue;
      }

      // Plain paragraph
      elements.push(
        <p key={globalKey} style={{ margin: '3px 0', lineHeight: '1.55', color: 'var(--text-main)' }}>
          {renderInlineTokens(line, `p-${globalKey}`)}
        </p>
      );
      i++;
    }
  }

  return elements;
}

