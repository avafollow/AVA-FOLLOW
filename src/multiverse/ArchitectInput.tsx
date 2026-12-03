

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Sparkles, ArrowRight, Command, Grid, Zap, PenTool, Image as ImageIcon, Terminal, Cpu, LayoutGrid, Layers, Copy, Check, Briefcase, Home, TrendingUp, Megaphone, Heart, Share2, BookOpen, Sun, Cpu as TechIcon, ShoppingCart, Coffee, Palette, Scale, Users, Rocket, Mic2, Sprout, Shirt, Smile, Dog, Car, Newspaper, ScrollText, FlaskConical, Quote, Code2, Gamepad2, Music, Clapperboard, Camera, Box, Landmark, Palette as ArtIcon, Film, Gamepad, Trees, Feather, Gem, Ghost, Eye, Droplets, Plane, PenTool as DrawIcon, Activity, Key, CheckSquare, Square, Trash2, ChevronDown, ChevronUp, UserRound, ShoppingBag, Wand2, Armchair, MapPin, Trophy, Waves, Brush, Pencil, CarFront, Diamond, Utensils, Baby, HeartHandshake, Stamp, Shapes, Leaf, Package, ScanFace, Type, Lightbulb, Star, Play, Infinity, Maximize, Minimize, Ratio, XCircle, ArrowUp, Hammer, ExternalLink, MessageSquare, BrainCircuit, Lock, Crown, ShieldAlert } from 'lucide-react';
import { 
  CONTENT_SUGGESTIONS, 
  IMAGE_SUGGESTIONS, 
  WEBSITE_SUGGESTIONS,
  CONTENT_CATEGORIES, 
  IMAGE_CATEGORIES,
  WEBSITE_CATEGORIES,
  WEBSITE_FEATURE_CATEGORIES,
  generateCombinedPrompt,
  PRODUCT_CATEGORY_IDS
} from './constants';
import { UserTier } from './UpgradeModal';

interface Props {
  onGenerate: (idea: string) => void;
  onPasteBlueprint?: (blueprint: any) => void;
  isLoading: boolean;
  themeMode?: 'cyan' | 'amber' | 'prism';
  userTier?: UserTier;
  tabUsage?: { content: number; image: number; website: number };
  onOpenUpgradeModal?: (tab?: 'content' | 'image' | 'website') => void;
  onIncrementUsage?: (tab: 'content' | 'image' | 'website') => void;
  defaultTab?: 'content' | 'image' | 'website';
  onTabChange?: (tab: 'content' | 'image' | 'website') => void;
  deviceAllowed?: boolean;
}

// --- VIP RUNNING BORDER COMPONENT (NEW) ---
const VipNeonContainer: React.FC<{ children: React.ReactNode; isActive?: boolean; colorMode: 'cyan' | 'amber' | 'prism'; onClick?: () => void; className?: string }> = ({ children, isActive, colorMode, onClick, className = "" }) => {
    // Define gradient colors based on mode
    let gradient = "";
    let shadow = "";
    
    if (colorMode === 'cyan') {
        gradient = "from-cyan-500 via-blue-500 to-transparent";
        shadow = isActive ? "shadow-[0_0_30px_rgba(6,182,212,0.6)]" : "";
    } else if (colorMode === 'amber') {
        gradient = "from-amber-500 via-red-500 to-transparent";
        shadow = isActive ? "shadow-[0_0_30px_rgba(245,158,11,0.6)]" : "";
    } else {
        // Prism/Rainbow
        gradient = "from-red-500 via-green-500 via-blue-500 to-purple-500";
        shadow = isActive ? "shadow-[0_0_30px_rgba(168,85,247,0.6)]" : "";
    }

    return (
        <div onClick={onClick} className={`relative group cursor-pointer ${className} ${isActive ? 'scale-[1.02]' : 'opacity-80 hover:opacity-100 hover:scale-[1.01]'} transition-all duration-300 ease-spring`}>
            {/* The Running Border - Using Conic Gradient for "Flowing" effect */}
            {isActive && (
                <div className={`absolute inset-[-2px] rounded-[1.2rem] overflow-hidden`}>
                    <div className={`absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_0_340deg,white_360deg)] animate-spin-slow opacity-60`}></div>
                </div>
            )}
            
            {/* Static Glow underneath */}
            <div className={`absolute inset-0 bg-gradient-to-r ${gradient} blur-xl opacity-40 transition-opacity ${isActive ? 'opacity-60' : 'opacity-0 group-hover:opacity-40'}`}></div>

            {/* Inner Content Container */}
            <div className={`relative bg-black h-full rounded-[1.1rem] border border-white/10 overflow-hidden flex flex-col items-center justify-center p-1 z-10 ${shadow}`}>
                {/* Inner background noise */}
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 mix-blend-overlay"></div>
                {children}
            </div>
        </div>
    );
};

// --- 3D TILT LOGIC HELPER ---
interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

const TiltCard: React.FC<TiltCardProps> = ({ children, className, onClick }) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const [transform, setTransform] = useState('');

    const handleMouseMove = (e: React.MouseEvent) => {
        // Disable tilt on mobile for better scrolling performance and UX
        if (window.innerWidth < 768) return;

        if (!cardRef.current) return;
        const rect = cardRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        
        const rotateX = ((y - centerY) / 25).toFixed(2); 
        const rotateY = ((centerX - x) / 25).toFixed(2);
        
        setTransform(`perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`);
    };

    const handleMouseLeave = () => {
        setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
    };

    return (
        <div 
            ref={cardRef}
            className={className}
            onClick={onClick}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{ transform, transition: 'transform 0.2s ease-out' }}
        >
            {children}
        </div>
    );
};

// --- DYNAMIC NEON STYLES (INTENSIFIED VIP PRO) ---
const getNeonStyle = (mode: string, index?: number) => {
    // CYCLIC COLOR PALETTE: Purple -> Pink -> Red -> Yellow -> Blue -> Green
    const colors = [
        { // Purple
            border: 'border-purple-500',
            shadow: 'shadow-[0_0_30px_rgba(168,85,247,0.6),0_0_10px_rgba(168,85,247,0.4),inset_0_0_20px_rgba(168,85,247,0.2)]',
            text: 'text-purple-400',
            bg: 'bg-black',
            activeBg: 'bg-gradient-to-br from-purple-950 via-black to-black',
            gradient: 'from-purple-500/40 to-transparent',
            glowBg: 'bg-purple-600',
        },
        { // Pink
            border: 'border-pink-500',
            shadow: 'shadow-[0_0_30px_rgba(236,72,153,0.6),0_0_10px_rgba(236,72,153,0.4),inset_0_0_20px_rgba(236,72,153,0.2)]',
            text: 'text-pink-400',
            bg: 'bg-black',
            activeBg: 'bg-gradient-to-br from-pink-950 via-black to-black',
            gradient: 'from-pink-500/40 to-transparent',
            glowBg: 'bg-pink-600',
        },
        { // Red
            border: 'border-red-500',
            shadow: 'shadow-[0_0_30px_rgba(239,68,68,0.6),0_0_10px_rgba(239,68,68,0.4),inset_0_0_20px_rgba(239,68,68,0.2)]',
            text: 'text-red-400',
            bg: 'bg-black',
            activeBg: 'bg-gradient-to-br from-red-950 via-black to-black',
            gradient: 'from-red-500/40 to-transparent',
            glowBg: 'bg-red-600',
        },
        { // Yellow
            border: 'border-yellow-500',
            shadow: 'shadow-[0_0_30px_rgba(234,179,8,0.6),0_0_10px_rgba(234,179,8,0.4),inset_0_0_20px_rgba(234,179,8,0.2)]',
            text: 'text-yellow-400',
            bg: 'bg-black',
            activeBg: 'bg-gradient-to-br from-yellow-950 via-black to-black',
            gradient: 'from-yellow-500/40 to-transparent',
            glowBg: 'bg-yellow-600',
        },
        { // Blue
            border: 'border-blue-500',
            shadow: 'shadow-[0_0_30px_rgba(59,130,246,0.6),0_0_10px_rgba(59,130,246,0.4),inset_0_0_20px_rgba(59,130,246,0.2)]',
            text: 'text-blue-400',
            bg: 'bg-black',
            activeBg: 'bg-gradient-to-br from-blue-950 via-black to-black',
            gradient: 'from-blue-500/40 to-transparent',
            glowBg: 'bg-blue-600',
        },
        { // Green
            border: 'border-green-500',
            shadow: 'shadow-[0_0_30px_rgba(34,197,94,0.6),0_0_10px_rgba(34,197,94,0.4),inset_0_0_20px_rgba(34,197,94,0.2)]',
            text: 'text-green-400',
            bg: 'bg-black',
            activeBg: 'bg-gradient-to-br from-green-950 via-black to-black',
            gradient: 'from-green-500/40 to-transparent',
            glowBg: 'bg-green-600',
        }
    ];

    // IF INDEX IS PROVIDED, USE CYCLIC COLOR
    if (index !== undefined) {
        const color = colors[index % colors.length];
        return {
            ...color,
            btn: 'bg-gray-800 text-white', // Default btn style for grid items
            launchGradient: 'from-gray-800 to-black',
            glowColor: 'rgba(255,255,255,0.5)',
            iconBg: 'bg-white/10'
        };
    }

    switch (mode) {
        case 'amber': return {
            border: 'border-amber-500',
            // Intensified Shadows for High End look
            shadow: 'shadow-[0_0_30px_rgba(245,158,11,0.6),0_0_10px_rgba(245,158,11,0.4),inset_0_0_20px_rgba(245,158,11,0.2)]',
            text: 'text-amber-400',
            bg: 'bg-black',
            activeBg: 'bg-gradient-to-br from-amber-950 via-black to-black',
            btn: 'bg-amber-500 hover:bg-amber-400 text-black',
            gradient: 'from-amber-500/40 to-transparent',
            launchGradient: 'from-amber-600 via-yellow-500 to-orange-600',
            glowColor: 'rgba(245,158,11,1)',
            glowBg: 'bg-amber-600',
            iconBg: 'bg-amber-900/30'
        };
        case 'prism': return {
            // MULTIVERSE VIP STYLE: RED, GOLD, PURPLE, PINK, BLUE - MAX INTENSITY
            border: 'border-purple-500', 
            // INTENSIFIED RAINBOW SHADOW
            shadow: 'shadow-[0_0_20px_rgba(239,68,68,0.7),0_0_40px_rgba(168,85,247,0.5),0_0_60px_rgba(59,130,246,0.3)]', 
            text: 'text-purple-300',
            bg: 'bg-[#1a0b2e]', // Deep purple background for cards
            activeBg: 'bg-gradient-to-br from-[#4c1d95] via-[#2e1065] to-black', // Violet to Black
            btn: 'bg-gradient-to-r from-red-500 via-yellow-500 via-purple-500 to-pink-500 text-white', // Rainbow Button
            gradient: 'from-red-500 via-yellow-500 via-purple-500 to-blue-500', // Rainbow Gradient
            launchGradient: 'from-red-600 via-yellow-500 via-purple-600 via-pink-600 to-blue-600', // Super Launch
            glowColor: 'rgba(168,85,247,1)',
            glowBg: 'bg-purple-600',
            iconBg: 'bg-gradient-to-br from-purple-900 to-pink-900'
        };
        default: return { // Cyan
            border: 'border-cyan-500',
            // Intensified Shadows
            shadow: 'shadow-[0_0_30px_rgba(6,182,212,0.6),0_0_10px_rgba(6,182,212,0.4),inset_0_0_20px_rgba(6,182,212,0.2)]',
            text: 'text-cyan-400',
            bg: 'bg-black',
            activeBg: 'bg-gradient-to-br from-cyan-950 via-black to-black',
            btn: 'bg-cyan-500 hover:bg-cyan-400 text-black',
            gradient: 'from-cyan-500/40 to-transparent',
            launchGradient: 'from-cyan-600 via-blue-500 to-teal-600',
            glowColor: 'rgba(6,182,212,1)',
            glowBg: 'bg-cyan-600',
            iconBg: 'bg-cyan-900/30'
        };
    }
};

const getCategoryIcon = (catId: string, type: 'content' | 'image' | 'website', size: number = 28) => {
  let IconComponent = Layers;
  
  if (type === 'website') {
      switch (catId) {
          case 'landing': IconComponent = LayoutGrid; break;
          case 'ecom_web': IconComponent = ShoppingCart; break;
          case 'portfolio': IconComponent = UserRound; break;
          case 'corporate': IconComponent = Briefcase; break;
          case 'blog': IconComponent = Newspaper; break;
          case 'saas': IconComponent = Activity; break;
          case 'edu_web': IconComponent = BookOpen; break;
          case 'realestate_web': IconComponent = Home; break;
          case 'food_web': IconComponent = Utensils; break;
          case 'event_web': IconComponent = Mic2; break;
          case 'nft': IconComponent = Diamond; break;
          case 'game_web': IconComponent = Gamepad2; break;
          case 'fashion_web': IconComponent = Shirt; break;
          case 'travel_web': IconComponent = Plane; break;
          case 'health_web': IconComponent = Heart; break;
          case 'art_web': IconComponent = Palette; break;
          case 'music_web': IconComponent = Music; break;
          case 'charity': IconComponent = HeartHandshake; break;
          case 'personal': IconComponent = Star; break;
          case 'startup_web': IconComponent = Rocket; break;
          // --- NEW 12 NICHES ---
          case 'ai_tech': IconComponent = BrainCircuit; break;
          case 'social_media': IconComponent = Share2; break;
          case 'fintech': IconComponent = TrendingUp; break;
          case 'dropshipping': IconComponent = Package; break;
          case 'affiliate': IconComponent = Megaphone; break;
          case 'online_course': IconComponent = BookOpen; break;
          case 'booking': IconComponent = CheckSquare; break;
          case 'automotive': IconComponent = Car; break;
          case 'interior_design': IconComponent = Armchair; break;
          case 'agency': IconComponent = Briefcase; break;
          case 'pet_store': IconComponent = Dog; break;
          case 'logistics': IconComponent = Plane; break;
          default: IconComponent = LayoutGrid;
      }
  } else if (type === 'content') {
    switch (catId) {
      case 'biz': IconComponent = Briefcase; break;
      case 'realestate': IconComponent = Home; break;
      case 'invest': IconComponent = TrendingUp; break;
      case 'marketing': IconComponent = Megaphone; break;
      case 'health': IconComponent = Activity; break;
      case 'social': IconComponent = Share2; break;
      case 'edu': IconComponent = BookOpen; break;
      case 'spirit': IconComponent = Sun; break;
      case 'tech': IconComponent = TechIcon; break;
      case 'ecom': IconComponent = ShoppingCart; break;
      case 'travel': IconComponent = Plane; break;
      case 'creative': IconComponent = Palette; break;
      case 'law': IconComponent = Scale; break;
      case 'hr': IconComponent = Users; break;
      case 'startup': IconComponent = Rocket; break;
      case 'event': IconComponent = Mic2; break;
      case 'agri': IconComponent = Sprout; break;
      case 'fashion_txt': IconComponent = Shirt; break;
      case 'love': IconComponent = Heart; break;
      case 'parenting': IconComponent = Smile; break;
      case 'pets': IconComponent = Dog; break;
      case 'cars': IconComponent = Car; break;
      case 'news': IconComponent = Newspaper; break;
      case 'history': IconComponent = ScrollText; break;
      case 'science': IconComponent = FlaskConical; break;
      case 'philosophy': IconComponent = Quote; break;
      case 'code': IconComponent = Code2; break;
      case 'game_script': IconComponent = Gamepad2; break;
      case 'music': IconComponent = Music; break;
      case 'cinema': IconComponent = Clapperboard; break;
      default: IconComponent = Layers;
    }
  } else {
    switch (catId) {
      case 'portrait': IconComponent = UserRound; break;
      case 'fashion': IconComponent = Shirt; break;
      case 'product': IconComponent = ShoppingBag; break;
      case 'arch': IconComponent = Landmark; break;
      case 'art': IconComponent = Palette; break;
      case 'movie': IconComponent = Clapperboard; break;
      case 'game': IconComponent = Gamepad2; break;
      case 'anime': IconComponent = Sparkles; break;
      case 'nature': IconComponent = Leaf; break;
      case 'logo': IconComponent = Stamp; break;
      case 'wedding': IconComponent = HeartHandshake; break;
      case 'family': IconComponent = Users; break;
      case 'baby': IconComponent = Baby; break;
      case 'food': IconComponent = Utensils; break;
      case 'jewelry': IconComponent = Diamond; break;
      case 'cars_img': IconComponent = CarFront; break;
      case 'cyberpunk': IconComponent = Zap; break;
      case 'fantasy': IconComponent = Wand2; break;
      case 'horror': IconComponent = Ghost; break;
      case 'abstract': IconComponent = Shapes; break;
      case 'interior': IconComponent = Armchair; break;
      case 'macro': IconComponent = Eye; break;
      case 'street': IconComponent = MapPin; break;
      case 'sports': IconComponent = Trophy; break;
      case 'underwater': IconComponent = Waves; break;
      case 'drone': IconComponent = Plane; break;
      case '3d': IconComponent = Box; break;
      case 'oil': IconComponent = Brush; break;
      case 'sketch': IconComponent = Pencil; break;
      case 'tattoo': IconComponent = PenTool; break;
      default: IconComponent = ImageIcon;
    }
  }
  return <IconComponent size={size} strokeWidth={1.5} />;
};

export const ArchitectInput: React.FC<Props> = React.memo(({ 
  onGenerate, 
  onPasteBlueprint, 
  isLoading, 
  themeMode = 'cyan',
  userTier = 'free',
  tabUsage = { content: 0, image: 0, website: 0 },
  onOpenUpgradeModal,
  onIncrementUsage,
  defaultTab,
  onTabChange,
  deviceAllowed = true
}) => {
  const [activeTab, setActiveTab] = useState<'content' | 'image' | 'website'>(() => {
    return defaultTab || (localStorage.getItem('app_input_activeTab') as 'content' | 'image' | 'website') || 'website';
  });

  useEffect(() => {
    if (defaultTab) {
      setActiveTab(defaultTab);
      localStorage.setItem('app_input_activeTab', defaultTab);
    }
  }, [defaultTab]);

  const isTargetTabLocked = (tab: 'content' | 'image' | 'website'): boolean => {
    if (userTier === 'super_vip') return false;
    const usage = tabUsage?.[tab] || 0;
    if (userTier === 'pro') {
      if (tab === 'content' || tab === 'image') return false;
      return usage >= 1;
    }
    return usage >= 1;
  };

  const isPaidForCurrentTab = useMemo(() => {
    if (userTier === 'super_vip') return true;
    if (userTier === 'pro' && (activeTab === 'content' || activeTab === 'image')) return true;
    return false;
  }, [userTier, activeTab]);

  const handleTabSwitch = (tab: 'content' | 'image' | 'website') => {
    setActiveTab(tab);
    localStorage.setItem('app_input_activeTab', tab);
    if (onTabChange) {
      onTabChange(tab);
    }
    // Bản miễn phí: nếu chức năng này đã dùng hết 1 lượt -> bấm vào lần thứ 2 lập tức bật bảng tất cả các gói!
    if (isTargetTabLocked(tab) && onOpenUpgradeModal) {
      onOpenUpgradeModal(tab);
    }
  };

  // CHECK IF CURRENT TAB IS LOCKED FOR THE USER'S TIER
  const isTabLocked = useMemo(() => {
    return isTargetTabLocked(activeTab);
  }, [userTier, tabUsage, activeTab]);

  const [activeCategory, setActiveCategory] = useState<string | null>(() => {
    return localStorage.getItem('app_input_activeCategory') || null;
  });
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('app_input_selectedItemIds');
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState<boolean>(() => {
    const saved = localStorage.getItem('app_input_isSuggestionsOpen');
    return saved !== null ? saved === 'true' : true;
  });
  
  const [appName, setAppName] = useState<string>(() => {
    return localStorage.getItem('app_input_appName') || "";
  }); 
  const [userIdea, setUserIdea] = useState<string>(() => {
    return localStorage.getItem('app_input_userIdea') || "";
  });

  const handlePaste = (e: React.ClipboardEvent) => {
    if (isTabLocked) {
      e.preventDefault();
      if (onOpenUpgradeModal) onOpenUpgradeModal(activeTab);
      return;
    }
    const pastedText = e.clipboardData.getData('text');
    if (!pastedText) return;

    try {
      const maybeJson = pastedText.trim();
      if (maybeJson.startsWith('{') && maybeJson.endsWith('}')) {
        const parsed = JSON.parse(maybeJson);
        if (parsed && (parsed.app_name || parsed.index_html_code || parsed.blueprint_details)) {
          if (onPasteBlueprint) {
            onPasteBlueprint(parsed);
            return;
          }
        }
      }
    } catch (err) {
      // Not a JSON
    }
  };

  // PERSIST STATE
  useEffect(() => {
    localStorage.setItem('app_input_activeTab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (activeCategory) {
      localStorage.setItem('app_input_activeCategory', activeCategory);
    } else {
      localStorage.removeItem('app_input_activeCategory');
    }
  }, [activeCategory]);

  useEffect(() => {
    localStorage.setItem('app_input_selectedItemIds', JSON.stringify(Array.from(selectedItemIds)));
  }, [selectedItemIds]);

  useEffect(() => {
    localStorage.setItem('app_input_isSuggestionsOpen', String(isSuggestionsOpen));
  }, [isSuggestionsOpen]);

  useEffect(() => {
    localStorage.setItem('app_input_appName', appName);
  }, [appName]);

  useEffect(() => {
    localStorage.setItem('app_input_userIdea', userIdea);
  }, [userIdea]);

  const categories = activeTab === 'content' ? CONTENT_CATEGORIES : (activeTab === 'website' ? WEBSITE_CATEGORIES : IMAGE_CATEGORIES);
  const allSuggestions = activeTab === 'content' ? CONTENT_SUGGESTIONS : (activeTab === 'website' ? WEBSITE_SUGGESTIONS : IMAGE_SUGGESTIONS);
  const currentThemeMode = activeTab === 'website' ? 'prism' : (activeTab === 'image' ? 'amber' : 'cyan');
  const neon = getNeonStyle(currentThemeMode);

  const safeActiveCategory = useMemo(() => {
     if (!activeCategory) return categories[0]?.id;
     const exists = categories.some(c => c.id === activeCategory);
     return exists ? activeCategory : categories[0]?.id;
  }, [activeCategory, categories]);

  useEffect(() => {
    setIsSuggestionsOpen(true);
  }, [activeTab]);

  const handleCategorySwitch = (catId: string) => {
      setActiveCategory(catId);
      setSelectedItemIds(new Set());
      if (isTabLocked && onOpenUpgradeModal) {
        onOpenUpgradeModal(activeTab);
      }
  };

  const flattenedWebsiteFeatures = useMemo(() => {
    return WEBSITE_FEATURE_CATEGORIES.flatMap(cat => 
      cat.features.map((f: any) => ({
        id: f.id,
        categoryId: cat.id,
        title: f.name,
        topic_desc: `${cat.name}: ${f.name} - ${f.desc}`,
        prompt: "",
        image: "",
        niches: f.niches || ['universal']
      }))
    );
  }, []);

  const filteredSuggestions = useMemo(() => {
     if (activeTab === 'website') {
        const pool = flattenedWebsiteFeatures;
        return pool.filter(f => f.niches.includes('universal') || f.niches.includes(safeActiveCategory));
     }
     if (!safeActiveCategory) return [];
     return allSuggestions.filter(s => s.categoryId === safeActiveCategory);
  }, [allSuggestions, safeActiveCategory, activeTab, flattenedWebsiteFeatures]);

  const selectedItems = useMemo(() => {
    const pool = activeTab === 'website' ? flattenedWebsiteFeatures : allSuggestions;
    return pool.filter(item => selectedItemIds.has(item.id));
  }, [selectedItemIds, allSuggestions, activeTab, flattenedWebsiteFeatures]);

  const megaPrompt = useMemo(() => {
    if (isTabLocked) return null; // CRITICAL REQUIREMENT: Hide prompt when tab is locked on 2nd attempt!
    const defaultAppName = userTier !== 'free' ? "SIÊU APP 2026" : "THIỆN VUA APP";
    const finalAppName = appName.trim() || defaultAppName;
    const categoryName = categories.find(c => c.id === safeActiveCategory)?.name;
    return generateCombinedPrompt(selectedItems, activeTab, finalAppName, userIdea, categoryName, userTier);
  }, [selectedItems, activeTab, appName, userIdea, categories, safeActiveCategory, isTabLocked, userTier]);

  const toggleSelection = (id: string) => {
    if (isTabLocked) {
      if (onOpenUpgradeModal) onOpenUpgradeModal(activeTab);
      return;
    }
    const newSet = new Set(selectedItemIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedItemIds(newSet);
  };

  const clearSelection = () => setSelectedItemIds(new Set());

  const handleConnectAndBuild = () => {
    if (isTabLocked) {
      if (onOpenUpgradeModal) onOpenUpgradeModal(activeTab);
      return;
    }

    if (!megaPrompt) return;
    
    // Increment tab usage so next time is locked for free user
    if (onIncrementUsage) {
      onIncrementUsage(activeTab);
    }

    // 1. Copy to clipboard
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(megaPrompt).catch(() => {});
    }
    setCopiedPrompt(true);
    
    // 2. Show effect
    const btn = document.getElementById('launch-btn-inner');
    if (btn) {
        btn.classList.add('scale-95', 'opacity-50');
        setTimeout(() => btn.classList.remove('scale-95', 'opacity-50'), 200);
    }

    // 3. Luôn mở trong TAB MỚI, TUYỆT ĐỐI giữ nguyên trang web hiện tại (không bao giờ ghi đè window.location.href)
    const targetBuildUrl =
      activeTab === 'content' || activeTab === 'image'
        ? 'https://flow.google.com/project/fed90fb6-64bf-4601-9f5f-2b7379feed8d/create-tool'
        : 'https://aistudio.google.com/apps';

    const newTabLink = document.createElement('a');
    newTabLink.href = targetBuildUrl;
    newTabLink.target = '_blank';
    newTabLink.rel = 'noopener noreferrer';
    document.body.appendChild(newTabLink);
    newTabLink.click();
    document.body.removeChild(newTabLink);
    
    setTimeout(() => setCopiedPrompt(false), 8000);
  };

  // CHECK VALIDITY: App Name OR User Idea OR Selection is required
  const isReady = megaPrompt && (
    appName.trim().length > 0 || 
    selectedItems.length > 0 || 
    userIdea.trim().length > 0 || 
    (activeTab === 'website' && safeActiveCategory)
  );

  // --- HELPER FOR SPLIT RENDERING (PRODUCT VS GENERAL) ---
  const renderCategoryGrid = (cats: typeof categories, title: string, icon: React.ReactNode, borderColor: string) => (
      <div className="mb-8 last:mb-0">
          <div className="flex items-center gap-3 mb-4 pl-2 border-l-4 border-white/20">
              <div className="text-white/70">{icon}</div>
              <h4 className="text-sm md:text-lg font-black text-white/50 uppercase tracking-[0.2em]">{title}</h4>
          </div>
          {/* MAX 4 COLUMNS GRID ENFORCED - 2 on Mobile */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              {cats.map((cat, idx) => {
                  const isActive = safeActiveCategory === cat.id;
                  // GET DYNAMIC COLOR FOR EACH ITEM
                  const itemNeon = getNeonStyle('cyan', idx);
                  
                  return (
                      <TiltCard key={cat.id} onClick={() => handleCategorySwitch(cat.id)} className={`relative group/item h-24 md:h-32 rounded-xl transition-all duration-300 ease-spring flex flex-col items-center justify-center gap-1 md:gap-2 overflow-hidden cursor-pointer ${isActive ? `${itemNeon.bg} ${itemNeon.border} border-2 ${itemNeon.shadow}` : `bg-[#0a0a0a] border border-white/10 hover:bg-[#151515] hover:border-${borderColor} hover:shadow-[0_0_20px_rgba(255,255,255,0.15)]`}`}>
                          {/* 3D NEON GLOW BACKGROUND (MATCHING THEME COLOR - INTENSIFIED) */}
                          <div className={`absolute -inset-4 ${itemNeon.glowBg} blur-[50px] opacity-0 group-hover/item:opacity-80 transition-opacity duration-500 rounded-full`}></div>
                          
                          {/* ROTATING NEON BORDER EFFECT FOR ACTIVE ITEM */}
                          {isActive && (
                              <div className="absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_0_340deg,white_360deg)] animate-spin-slow opacity-30 pointer-events-none"></div>
                          )}
                          {isActive && <div className={`absolute inset-0 bg-gradient-to-b ${itemNeon.gradient} opacity-40`}></div>}
                          <div className={`relative z-10 transition-transform duration-500 ease-spring ${isActive ? `scale-110 ${itemNeon.text}` : 'text-gray-500 group-hover/item:text-white scale-100 opacity-80 group-hover/item:scale-110'}`}>
                              {getCategoryIcon(cat.id, activeTab, 24)}
                          </div>
                          {/* TEXT SIZE INCREASED & CONTRAST IMPROVED */}
                          <span className={`relative z-10 text-xs md:text-[18px] font-black uppercase tracking-wider text-center leading-tight transition-colors ${isActive ? 'text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]' : 'text-gray-600 group-hover/item:text-white group-hover/item:drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]'}`}>{cat.name}</span>
                      </TiltCard>
                  );
              })}
          </div>
      </div>
  );

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-8 md:space-y-12 animate-fadeIn px-2 md:px-6 pb-20 md:pb-32 relative">
      
      {/* 1. INFINITY DOCK SWITCHER - REDESIGNED: SPLIT & HIGH END - ENLARGED 25% */}
      <div className="flex justify-center mb-10 md:mb-20 relative z-30 reveal-on-scroll">
        <div className="flex items-center gap-4 md:gap-8 w-full max-w-[1000px]">
            
            {/* CONTENT MODULE (LEFT) */}
            <VipNeonContainer 
                isActive={activeTab === 'content'} 
                colorMode="cyan" 
                onClick={() => handleTabSwitch('content')}
                className="flex-1 h-24 md:h-32"
            >
                <div className="flex flex-col md:flex-row items-center gap-1 md:gap-6 px-1 md:px-8 w-full justify-center md:justify-start relative h-full pt-2 md:pt-0">
                    <div className={`p-2 md:p-4 rounded-full transition-all duration-500 ${activeTab === 'content' ? 'bg-cyan-500 text-black shadow-[0_0_20px_cyan]' : 'bg-gray-800/50 text-gray-500'}`}>
                        <PenTool className="w-5 h-5 md:w-6 md:h-6" strokeWidth={2.5} />
                    </div>
                    <div className="flex flex-col items-center md:items-start text-center md:text-left">
                        <span className={`text-[7px] md:text-[12px] font-bold tracking-[0.2em] uppercase ${activeTab === 'content' ? 'text-cyan-400' : 'text-gray-600'}`}>ĐỘNG CƠ V2026</span>
                        <span className={`text-[9px] md:text-2xl font-black tracking-tighter uppercase ${activeTab === 'content' ? 'text-white' : 'text-gray-500'}`}>CONTENT AI</span>
                    </div>
                </div>
            </VipNeonContainer>

            {/* IMAGE MODULE (CENTER) */}
            <VipNeonContainer 
                isActive={activeTab === 'image'} 
                colorMode="amber" 
                onClick={() => handleTabSwitch('image')}
                className="flex-1 h-24 md:h-32"
            >
                <div className="flex flex-col md:flex-row items-center gap-1 md:gap-6 px-1 md:px-8 w-full justify-center md:justify-start relative h-full pt-2 md:pt-0">
                    <div className={`p-2 md:p-4 rounded-full transition-all duration-500 ${activeTab === 'image' ? 'bg-amber-500 text-black shadow-[0_0_20px_orange]' : 'bg-gray-800/50 text-gray-500'}`}>
                        <ImageIcon className="w-5 h-5 md:w-6 md:h-6" strokeWidth={2.5} />
                    </div>
                    <div className="flex flex-col items-center md:items-start text-center md:text-left">
                        <span className={`text-[7px] md:text-[12px] font-bold tracking-[0.2em] uppercase ${activeTab === 'image' ? 'text-amber-400' : 'text-gray-600'}`}>ĐỘNG CƠ MAX</span>
                        <span className={`text-[9px] md:text-2xl font-black tracking-tighter uppercase ${activeTab === 'image' ? 'text-white' : 'text-gray-500'}`}>HÌNH ẢNH 8K</span>
                    </div>
                </div>
            </VipNeonContainer>

            {/* WEBSITE MODULE (RIGHT - NEW) */}
            <VipNeonContainer 
                isActive={activeTab === 'website'} 
                colorMode="prism" 
                onClick={() => handleTabSwitch('website')}
                className="flex-1 h-24 md:h-32"
            >
                <div className="flex flex-col md:flex-row items-center gap-1 md:gap-6 px-1 md:px-8 w-full justify-center md:justify-start h-full pt-2 md:pt-0">
                    <div className={`p-2 md:p-4 rounded-full transition-all duration-500 ${activeTab === 'website' ? 'bg-purple-500 text-white shadow-[0_0_20px_purple]' : 'bg-gray-800/50 text-gray-500'}`}>
                        <LayoutGrid className="w-5 h-5 md:w-6 md:h-6" strokeWidth={2.5} />
                    </div>
                    <div className="flex flex-col items-center md:items-start text-center md:text-left">
                        <span className={`text-[7px] md:text-[12px] font-bold tracking-[0.2em] uppercase ${activeTab === 'website' ? 'text-purple-400' : 'text-gray-600'}`}>VŨ TRỤ WEB</span>
                        <span className={`text-[9px] md:text-2xl font-black tracking-tighter uppercase ${activeTab === 'website' ? 'text-white' : 'text-gray-500'}`}>WEBSITE 3D</span>
                    </div>
                </div>
            </VipNeonContainer>

        </div>
      </div>

      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-6 md:gap-10">
        
        {/* LEFT COLUMN: CONTROL CENTER */}
        <div className="2xl:col-span-8 space-y-6 md:space-y-8 flex flex-col">
           
           {/* A. INPUTS ROW: APP NAME & USER IDEA (UPGRADED LAYOUT) */}
           <div className="flex flex-col gap-6 md:gap-8 reveal-on-scroll">
              {/* APP NAME INPUT */}
              <div className="relative group w-full">
                 <div className={`absolute inset-[-2px] rounded-[2rem] bg-gradient-to-r ${activeTab === 'content' ? 'from-cyan-600 via-blue-600 to-purple-600' : 'from-amber-600 via-orange-600 to-red-600'} opacity-60 blur-sm transition duration-500 group-hover:opacity-100 animate-gradient-xy`}></div>
                 <div className="relative h-full bg-black p-5 md:p-6 rounded-[2rem] border border-white/10 flex flex-col gap-3 overflow-hidden transition-colors shadow-2xl">
                    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform duration-700"><Type size={60} strokeWidth={0.5} /></div>
                    <div className="flex items-center gap-3 z-10">
                       <div className={`p-2 rounded-xl border border-white/10 ${activeTab === 'content' ? 'bg-cyan-950/30 text-cyan-400' : 'bg-amber-950/30 text-amber-400'}`}><Layers size={16} /></div>
                       <label className="text-[10px] md:text-[12px] font-black text-white uppercase tracking-[0.2em]">TÊN ỨNG DỤNG <span className="text-cyan-400/80 font-normal tracking-normal lowercase">(Chỉ làm tiêu đề/nhãn hiển thị)</span></label>
                    </div>
                    <input 
                        type="text" 
                        value={appName} 
                        onChange={(e) => {
                          if (isTabLocked && onOpenUpgradeModal) {
                            onOpenUpgradeModal(activeTab);
                            return;
                          }
                          setAppName(e.target.value);
                        }} 
                        onClick={() => {
                          if (isTabLocked && onOpenUpgradeModal) {
                            onOpenUpgradeModal(activeTab);
                          }
                        }}
                        readOnly={isTabLocked}
                        onPaste={handlePaste}
                        placeholder={isTabLocked ? "HẾT LƯỢT!" : "ĐẶT TÊN APP MỚI (TIÊU ĐỀ HIỂN THỊ)..."} 
                        className="w-full bg-transparent text-lg md:text-3xl font-black text-white placeholder-gray-800 outline-none border-none p-0 focus:ring-0 uppercase tracking-tight z-10 drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]" 
                    />
                 </div>
              </div>

              {/* USER IDEA INPUT - FULL WIDTH - SUPER VIP PRO NEON */}
              <div className="relative group w-full">
                 <div className={`absolute inset-[-3px] rounded-[2.5rem] bg-gradient-to-r ${activeTab === 'content' ? 'from-blue-600 via-indigo-600 to-cyan-600' : 'from-red-600 via-pink-600 to-amber-600'} opacity-80 blur-md transition duration-500 group-hover:opacity-100 animate-gradient-xy`}></div>
                 <div className="relative h-full bg-black p-6 md:p-10 rounded-[2.5rem] border border-white/20 flex flex-col gap-4 overflow-hidden transition-colors shadow-[0_0_50px_rgba(0,0,0,1)]">
                    <div className="absolute top-0 right-0 p-6 opacity-20"><BrainCircuit size={100} strokeWidth={0.5} className="animate-pulse" /></div>
                    <div className="flex items-center justify-between z-10">
                       <div className="flex items-center gap-4">
                          <div className={`p-3 rounded-2xl border border-white/20 ${activeTab === 'content' ? 'bg-cyan-950/40 text-cyan-400' : 'bg-amber-950/40 text-amber-400'} shadow-[0_0_15px_currentColor]`}>
                             <Wand2 size={24} className="animate-bounce" />
                          </div>
                          <div className="flex flex-col">
                             <label className="text-xs md:text-sm font-black text-white uppercase tracking-[0.3em]">Ý TƯỞNG CỦA BẠN</label>
                             <span className="text-[9px] text-yellow-400 font-bold uppercase tracking-widest animate-pulse">NHẬP Ý TƯỞNG TỶ ĐÔ - ƯU TIÊN SỐ 1</span>
                          </div>
                       </div>
                       {userIdea.trim().length > 0 && (
                          <div className="flex items-center gap-2">
                             <span className="text-[10px] text-green-400 font-black uppercase">ĐÃ SẴN SÀNG</span>
                             <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse shadow-[0_0_12px_lime]"></div>
                          </div>
                       )}
                    </div>
                    <textarea 
                        value={userIdea} 
                        onChange={(e) => {
                          if (isTabLocked && onOpenUpgradeModal) {
                            onOpenUpgradeModal(activeTab);
                            return;
                          }
                          setUserIdea(e.target.value);
                        }} 
                        onClick={() => {
                          if (isTabLocked && onOpenUpgradeModal) {
                            onOpenUpgradeModal(activeTab);
                          }
                        }}
                        readOnly={isTabLocked}
                        onPaste={handlePaste}
                        placeholder={isTabLocked ? "BẠN ĐÃ DÙNG HẾT LƯỢT. HÃY NÂNG CẤP ĐỂ TẠO TIẾP!" : "MÔ TẢ CHI TIẾT Ý TƯỞNG CỦA BẠN TẠI ĐÂY... HỆ THỐNG SẼ TỰ ĐỘNG BIẾN NÓ THÀNH SIÊU PHẨM"} 
                        className="w-full bg-transparent text-xl md:text-4xl font-black text-white placeholder-gray-800 outline-none border-none p-0 focus:ring-0 z-10 min-h-[85px] md:min-h-[110px] resize-none leading-tight drop-shadow-[0_0_10px_rgba(255,255,255,0.4)] custom-scrollbar" 
                    />
                 </div>
              </div>
           </div>

           {/* B. CATEGORY VAULT (SPLIT VIEW LOGIC) - WRAPPED IN VIP GLOW */}
          <div className="relative group/vault reveal-on-scroll">
            {/* OUTER GLOWING BORDER CONTAINER */}
            <div className={`absolute inset-[-2px] rounded-[2.5rem] bg-gradient-to-r ${neon.launchGradient} opacity-50 blur-sm`}></div>
            {/* ROTATING BORDER */}
            <div className={`absolute inset-[-2px] rounded-[2.5rem] overflow-hidden`}>
                 <div className="absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_0_340deg,#fff_360deg)] animate-spin-slow opacity-30"></div>
            </div>

            <div className="bg-[#050505] p-4 md:p-8 rounded-[2.4rem] border border-white/10 shadow-2xl relative overflow-hidden z-10">
                <div className="flex items-center justify-between mb-6 md:mb-8">
                   <div className="flex items-center gap-2 md:gap-3">
                      <div className="w-1.5 h-6 md:h-8 bg-gradient-to-b from-white to-gray-600 rounded-full"></div>
                      <h3 className="text-sm md:text-lg font-black text-white uppercase tracking-[0.2em] md:tracking-[0.3em] truncate">KHO DỮ LIỆU CHỦ ĐỀ</h3>
                   </div>
                   <div className="flex gap-2"><div className="w-2 h-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_10px_red]"></div><div className="w-2 h-2 rounded-full bg-yellow-500 shadow-[0_0_10px_yellow]"></div><div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_lime]"></div></div>
                </div>

                <div className="max-h-[400px] md:max-h-[500px] overflow-y-auto custom-scrollbar pr-1 md:pr-2 relative z-10">
                    {activeTab === 'image' ? (
                        <>
                            {/* SECTION 1: ART & CREATIVE - STRICT 4 COLS */}
                            {renderCategoryGrid(
                                categories.filter(c => !PRODUCT_CATEGORY_IDS.includes(c.id)),
                                "STUDIO NGHỆ THUẬT & SÁNG TẠO",
                                <Palette size={16} />,
                                "purple-500"
                            )}
                            {/* SECTION 2: PRODUCT & COMMERCIAL - STRICT 4 COLS */}
                            {renderCategoryGrid(
                                categories.filter(c => PRODUCT_CATEGORY_IDS.includes(c.id)),
                                "STUDIO SẢN PHẨM & THƯƠNG MẠI",
                                <ShoppingBag size={16} />,
                                "amber-500"
                            )}
                        </>
                    ) : activeTab === 'website' ? (
                        // WEBSITE APP (SINGLE GRID) - STRICT 4 COLS
                        renderCategoryGrid(
                            categories,
                            "KHO GIAO DIỆN WEB 3D ĐẲNG CẤP",
                            <LayoutGrid size={16} />,
                            "pink-500"
                        )
                    ) : (
                        renderCategoryGrid(
                            categories,
                            "KHO DỮ LIỆU NỘI DUNG",
                            <PenTool size={16} />,
                            "cyan-500"
                        )
                    )}
                </div>
            </div>
          </div>
          
          {/* D. QUANTUM MODULES - SELECTION AREA - WRAPPED IN VIP GLOW */}
          <div className="relative group/modules reveal-on-scroll">
             {/* OUTER GLOWING BORDER CONTAINER */}
             <div className="absolute inset-[-2px] bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-600 rounded-[2.5rem] opacity-50 blur-sm"></div>
             <div className={`absolute inset-[-2px] rounded-[2.5rem] overflow-hidden`}>
                 <div className="absolute inset-[-150%] bg-[conic-gradient(from_0deg,transparent_0_340deg,#fff_360deg)] animate-spin-slow opacity-30"></div>
             </div>

             <div className="bg-[#050505] p-4 md:p-8 rounded-[2.4rem] border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.8)] relative overflow-hidden flex-grow transition-all duration-500 z-10">
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-5 mix-blend-overlay pointer-events-none"></div>
                
                {/* HEADER BAR */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 md:mb-8 border-b border-white/5 pb-4 md:pb-6 relative z-10 gap-4 md:gap-0">
                  <div className="flex items-center gap-4 md:gap-6">
                    {safeActiveCategory && <div className={`px-4 py-2 rounded-xl bg-black border ${neon.border} flex items-center gap-2 md:gap-3 shadow-lg`}><div className={`w-1.5 h-1.5 md:w-2 md:h-2 rounded-full ${neon.btn} animate-pulse shadow-[0_0_10px_currentColor]`}></div><span className={`text-xs md:text-base font-black uppercase tracking-widest ${neon.text} truncate max-w-[120px] md:max-w-none`}>{categories.find(c => c.id === safeActiveCategory)?.name || "LOADING..."}</span></div>}
                    <div className="h-6 md:h-8 w-[1px] bg-white/10"></div>
                    <div><h3 className="text-xs md:text-base font-black text-white uppercase tracking-[0.2em] flex items-center gap-2">
                      {activeTab === 'website' ? 'CẤU HÌNH TÍNH NĂNG' : 'CHỌN GỢI Ý'} 
                      <span className="bg-white/10 text-white px-2 py-0.5 rounded text-[10px] animate-bounce">
                        {activeTab === 'website' ? '6 MODULE' : filteredSuggestions.length}
                      </span>
                    </h3></div>
                  </div>
                  <div className="flex gap-2 w-full md:w-auto">
                    <button onClick={() => setIsSuggestionsOpen(true)} className={`flex-1 md:flex-none px-3 py-2 rounded-lg border flex items-center justify-center gap-2 transition-all active:scale-90 ease-spring text-[9px] md:text-[10px] font-bold uppercase tracking-wider ${isSuggestionsOpen ? 'bg-white/10 text-white border-white/20' : 'bg-black/50 text-gray-500 border-white/10 hover:bg-white/10'}`}><Maximize size={12} /> MỞ</button>
                    <button onClick={() => setIsSuggestionsOpen(false)} className={`flex-1 md:flex-none px-3 py-2 rounded-lg border flex items-center justify-center gap-2 transition-all active:scale-90 ease-spring text-[9px] md:text-[10px] font-bold uppercase tracking-wider ${!isSuggestionsOpen ? 'bg-red-500/20 text-red-400 border-red-500/50' : 'bg-black/50 text-gray-500 border-white/10 hover:bg-white/10'}`}><Minimize size={12} /> THU</button>
                  </div>
                </div>

                {/* SUGGESTION GRID - NO ICON - CENTERED TEXT - VIP GLOW */}
                {isSuggestionsOpen && (
                  <div className="max-h-[400px] md:max-h-[600px] overflow-y-auto custom-scrollbar pr-1 md:pr-3 pb-8 relative z-10 animate-fadeIn">
                      {activeTab === 'website' ? (
                          <div className="space-y-8 md:space-y-12">
                              {WEBSITE_FEATURE_CATEGORIES.map((featureGroup, groupIdx) => {
                                  // Filter features in this group that match current niche or are universal
                                  const groupFeatures = featureGroup.features.filter((f: any) => 
                                      (f.niches || ['universal']).includes('universal') || 
                                      (f.niches || []).includes(safeActiveCategory)
                                  );

                                  if (groupFeatures.length === 0) return null;

                                  return (
                                      <div key={featureGroup.id} className="animate-fadeIn" style={{ animationDelay: `${groupIdx * 0.1}s` }}>
                                          <div className="flex items-center gap-3 mb-4 pl-3 border-l-4 border-purple-500/50">
                                              <h5 className="text-sm md:text-base font-black text-white/70 uppercase tracking-[0.2em]">{featureGroup.name}</h5>
                                              <div className={`flex-grow h-[1px] bg-gradient-to-r from-purple-500/30 to-transparent`}></div>
                                          </div>
                                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                                              {groupFeatures.map((feature, featureIdx) => {
                                                  const isSelected = selectedItemIds.has(feature.id);
                                                  return (
                                                      <TiltCard 
                                                        key={feature.id} 
                                                        onClick={() => toggleSelection(feature.id)} 
                                                        className={`
                                                            cursor-pointer group relative p-4 md:p-5 rounded-xl flex flex-col justify-between overflow-hidden transition-all duration-300 ease-spring min-h-[100px] md:min-h-[120px] 
                                                            ${isSelected 
                                                              ? `${neon.activeBg} border-2 ${neon.border} ${neon.shadow} transform scale-[1.02] z-30 ring-1 ring-white/50` 
                                                              : `bg-black border border-white/10 hover:border-purple-500/30 hover:bg-[#0a0a0a] hover:shadow-[0_0_25px_rgba(168,85,247,0.15)]`
                                                            }
                                                        `}
                                                      >
                                                        <div className={`absolute -inset-4 ${neon.glowBg} blur-[40px] opacity-0 group-hover:opacity-60 transition-opacity duration-500 rounded-full`}></div>
                                                        
                                                        {/* Checkbox Icon */}
                                                        <div className="absolute top-3 right-3 z-20">
                                                            <div className={`
                                                                w-4 h-4 md:w-5 md:h-5 rounded-md border flex items-center justify-center transition-all duration-300
                                                                ${isSelected 
                                                                    ? `bg-purple-500 border-purple-400 text-white shadow-[0_0_10px_rgba(168,85,247,0.5)]` 
                                                                    : 'border-white/10 bg-black/20 text-transparent group-hover:border-white/30'
                                                                }
                                                            `}>
                                                                {isSelected && <Check size={12} strokeWidth={4} />}
                                                            </div>
                                                        </div>

                                                        <div className="relative z-10 flex-grow flex flex-col">
                                                            <h6 className={`text-xs md:text-[16px] font-black leading-tight uppercase tracking-wide mb-1 transition-colors ${isSelected ? `text-white` : 'text-gray-400 group-hover:text-white'}`}>
                                                              {feature.name}
                                                            </h6>
                                                            <p className="text-[8px] md:text-[10px] font-mono text-gray-600 line-clamp-2 md:line-clamp-none group-hover:text-gray-400 transition-colors">
                                                                {feature.desc}
                                                            </p>
                                                        </div>

                                                        {/* Progress bar effect for selected */}
                                                        <div className={`absolute bottom-0 left-0 h-1 bg-gradient-to-r from-purple-600 to-blue-500 transition-all duration-500 ${isSelected ? 'w-full' : 'w-0'}`}></div>
                                                      </TiltCard>
                                                  );
                                              })}
                                          </div>
                                      </div>
                                  );
                              })}
                          </div>
                      ) : (
                          <div className={`grid grid-cols-2 md:grid-cols-4 ${activeTab === 'content' ? 'gap-2.5 md:gap-3.5' : 'gap-3 md:gap-5'}`}>
                              {filteredSuggestions.length > 0 ? (
                                  filteredSuggestions.slice(0, 24).map((item, idx) => {
                                    const isSelected = selectedItemIds.has(item.id);
                                    const isContentTab = activeTab === 'content';
                                    return (
                                      <TiltCard 
                                        key={item.id} 
                                        onClick={() => toggleSelection(item.id)} 
                                        className={`
                                            cursor-pointer group relative overflow-hidden transition-all duration-300 ease-out 
                                            ${isContentTab ? 'p-3 md:p-4.5 min-h-[96px] md:min-h-[112px] rounded-lg' : 'p-4 md:p-6 min-h-[120px] md:min-h-[140px] rounded-xl'}
                                            ${isSelected 
                                              ? `${neon.activeBg} border-2 ${neon.border} ${neon.shadow} transform scale-[1.02] z-30 ring-1 ring-white/50` 
                                              : `bg-[#0f1115] border border-white/10 hover:border-white/30 hover:bg-[#16181d] hover:shadow-[0_0_25px_rgba(255,255,255,0.1)]`
                                            }
                                        `}
                                      >
                                        <div className={`absolute -inset-4 ${neon.glowBg} blur-[50px] opacity-0 group-hover:opacity-80 transition-opacity duration-500 rounded-full`}></div>
                                        
                                        {isSelected && <div className={`absolute inset-0 bg-gradient-to-r ${neon.gradient} opacity-50 mix-blend-overlay z-1`}></div>}
                                        
                                        {/* 1. Top Row: Badge (Left) & Checkbox (Right) */}
                                        <div className="flex justify-between items-start w-full relative z-10">
                                            <span className={`${isContentTab ? 'text-[7px] md:text-[9px] px-1 py-0.5' : 'text-[8px] md:text-[10px] px-1.5 py-0.5'} font-mono text-gray-500 uppercase tracking-widest border border-gray-800 rounded bg-black/50 backdrop-blur-sm group-hover:border-white/30 transition-colors`}>1-CHẠM</span>
                                            
                                            <div className={`
                                                shrink-0 border flex items-center justify-center transition-all duration-300 rounded-full
                                                ${isContentTab ? 'w-4 h-4 md:w-5 md:h-5' : 'w-5 h-5 md:w-6 md:h-6'}
                                                ${isSelected 
                                                    ? `${neon.bg} ${neon.border} ${neon.text} shadow-[0_0_10px_${neon.glowColor}] scale-110` 
                                                    : 'border-white/10 bg-black/20 text-transparent group-hover:border-white/30'
                                                }
                                            `}>
                                                {isSelected ? <Check size={isContentTab ? 8 : 10} strokeWidth={4} /> : <div className="w-1 h-1 rounded-full bg-white/10 group-hover:bg-white/30"></div>}
                                            </div>
                                        </div>
                                        
                                        {/* 2. Center Content: Title (NO ICON, CENTERED) - TEXT SIZE REDUCED BY 20% FOR CONTENT TAB */}
                                        <div className="flex-grow flex items-center justify-center relative z-10 my-1 md:my-2">
                                          <h4 className={`text-center font-black leading-tight uppercase tracking-wider transition-colors line-clamp-3 ${isContentTab ? 'text-[10px] md:text-[16px]' : 'text-xs md:text-xl'} ${isSelected ? `text-white drop-shadow-[0_2px_15px_rgba(0,0,0,1)]` : 'text-gray-400 group-hover:text-white group-hover:drop-shadow-[0_2px_15px_rgba(0,0,0,1)]'}`}>
                                            {item.title}
                                          </h4>
                                        </div>
        
                                        {/* 3. Bottom Decor Line */}
                                        <div className={`w-full h-[2px] md:h-[3px] rounded-full transition-all duration-500 ${isSelected ? `bg-gradient-to-r ${neon.gradient}` : 'bg-white/5 group-hover:bg-white/10'}`}></div>
                                      </TiltCard>
                                    )
                                  })
                              ) : (
                                  <div className="col-span-2 md:col-span-4 flex items-center justify-center py-20 opacity-50">
                                      <div className="flex flex-col items-center gap-4">
                                          <div className="w-8 h-8 rounded-full border-2 border-t-transparent border-white animate-spin"></div>
                                          <span className="text-xs font-mono uppercase text-gray-500">ĐANG TẢI DỮ LIỆU...</span>
                                      </div>
                                  </div>
                              )}
                          </div>
                      )}
                  </div>
                )}
             </div>
          </div>

          {/* --- HYPER LAUNCHPAD --- */}
          <div className="space-y-4 reveal-on-scroll">
            <div className="relative group">
               <div className={`absolute -inset-1 bg-gradient-to-r ${neon.launchGradient} rounded-[2.5rem] blur-xl opacity-60 group-hover:opacity-100 transition duration-1000 animate-pulse`}></div>
               <button 
                  id="launch-btn-inner"
                  onClick={handleConnectAndBuild}
                  disabled={!isReady}
                  className={`relative w-full h-24 md:h-32 bg-black rounded-[2rem] md:rounded-[2.5rem] border-[3px] ${neon.border} flex items-center justify-between px-6 md:px-12 overflow-hidden group/btn hover:scale-[1.01] transition-transform duration-300 ease-spring disabled:grayscale disabled:opacity-50 shadow-[0_0_50px_${neon.glowColor}]`}
               >
                  {/* Dynamic Background */}
                  <div className={`absolute inset-0 bg-gradient-to-r ${neon.launchGradient} opacity-20 group-hover/btn:opacity-30 transition-opacity`}></div>
                  <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-30 mix-blend-overlay"></div>
                  
                  {/* Shine Effect */}
                  <div className="absolute top-0 -left-[100%] w-[50%] h-full bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-12 group-hover/btn:left-[100%] transition-all duration-700 ease-in-out"></div>

                  {/* Left: Info */}
                  <div className="relative z-10 flex flex-col items-start gap-1 md:gap-2">
                     <div className="flex items-center gap-2 md:gap-3">
                        <div className={`p-1.5 md:p-2 rounded-lg bg-white/10 border border-white/20 ${neon.text} shadow-[0_0_15px_${neon.glowColor}]`}>
                           {isTabLocked ? <Lock size={18} className="text-red-400 animate-pulse" /> : (copiedPrompt ? <Check size={18} className="animate-bounce" /> : <Hammer size={18} />)}
                        </div>
                        <span className="text-[10px] md:text-xs font-bold text-gray-300 uppercase tracking-[0.2em] md:tracking-[0.3em] drop-shadow-md">
                          {isTabLocked ? "HẾT LƯỢT MIỄN PHÍ" : "HỆ THỐNG KHỞI TẠO"}
                        </span>
                     </div>
                     <h2 className={`text-2xl md:text-5xl font-black italic tracking-tighter uppercase text-white drop-shadow-[0_0_30px_${neon.glowColor}]`}>
                        {isTabLocked ? "YÊU CẦU NÂNG CẤP GÓI" : (copiedPrompt ? "ĐÃ SAO CHÉP!" : (userIdea.trim().length > 0 ? "KÍCH HOẠT VŨ TRỤ" : "BUILD APP TỶ ĐÔ"))}
                     </h2>
                     <p className="text-[10px] md:text-xs font-mono text-gray-400 flex items-center gap-1 md:gap-2">
                        {isTabLocked 
                          ? <span className="text-red-400 font-bold">👉 BẤM ĐỂ MỞ KHÓA GÓI PRO / SIÊU VIP PRO</span> 
                          : (activeTab === 'content' || activeTab === 'image'
                              ? (copiedPrompt ? <span className="text-green-400 font-bold">👉 HÃY DÁN PROMPT VÀO GOOGLE FLOW</span> : "TỰ ĐỘNG COPY PROMPT & MỞ GOOGLE FLOW")
                              : (copiedPrompt ? <span className="text-green-400 font-bold">👉 HÃY PASTE VÀO GOOGLE AI STUDIO</span> : "TỰ ĐỘNG COPY PROMPT & MỞ AI STUDIO"))}
                     </p>
                  </div>

                  {/* Right: Action Icon */}
                  <div className={`relative z-10 w-16 h-16 md:w-24 md:h-24 rounded-full border-[3px] md:border-[4px] ${isTabLocked ? 'border-red-500/50' : neon.border} bg-black flex items-center justify-center shadow-[0_0_60px_${neon.glowColor}] group-hover/btn:scale-110 transition-transform duration-500`}>
                     <div className={`absolute inset-0 rounded-full bg-gradient-to-br ${neon.launchGradient} opacity-30 animate-spin-slow`}></div>
                     {isTabLocked ? (
                        <Lock size={28} className="text-red-400 animate-pulse" />
                     ) : copiedPrompt ? (
                        <ExternalLink size={28} className="text-white animate-pulse" />
                     ) : (
                        <Rocket size={28} className={`${neon.text} group-hover/btn:text-white transition-colors drop-shadow-[0_0_10px_currentColor]`} />
                     )}
                  </div>
               </button>
            </div>


          </div>

        </div>

        {/* RIGHT COLUMN: MEGA PROMPT TERMINAL - HIDDEN ON MOBILE UNTIL SCROLLED OR NEEDED */}
        <div className="2xl:col-span-4 flex flex-col h-full reveal-on-scroll">
           <div id="mega-prompt-container" className="static md:sticky md:top-8 bg-black/90 backdrop-blur-3xl rounded-[2rem] md:rounded-[2.5rem] border border-white/10 flex-grow flex flex-col shadow-[0_0_60px_rgba(0,0,0,0.8)] relative overflow-hidden group min-h-[400px] md:h-[85vh] transition-all duration-500 ease-spring hover:border-white/20">
              <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-0 bg-[length:100%_2px,3px_100%] pointer-events-none opacity-20"></div>
              <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${neon.gradient} shadow-[0_0_20px_currentColor] z-20`}></div>
              <div className="relative z-10 flex justify-between items-center p-4 md:p-8 border-b border-white/5 bg-[#050505]/50 backdrop-blur-md">
                 <div className="flex items-center gap-3 md:gap-4">
                   <div className={`w-8 h-8 md:w-10 md:h-10 rounded-xl flex items-center justify-center border border-white/10 ${neon.bg} ${neon.text} animate-pulse shadow-[0_0_10px_currentColor]`}><Terminal size={16} /></div>
                   <div><h3 className="text-xs md:text-sm font-black text-white tracking-[0.2em] uppercase">LÕI LƯỢNG TỬ</h3><div className="flex items-center gap-2 mt-1"><div className={`w-1.5 h-1.5 rounded-full ${isTabLocked ? 'bg-red-500 shadow-[0_0_5px_red]' : 'bg-green-500 shadow-[0_0_5px_lime]'} animate-pulse`}></div><p className={`text-[8px] md:text-[9px] font-mono ${isTabLocked ? 'text-red-400 font-bold' : 'text-green-500'}`}>{isTabLocked ? 'TAB BỊ KHÓA (ĐÃ DÙNG 1 LẦN MIỄN PHÍ)' : 'HỆ THỐNG SẴN SÀNG'}</p></div></div>
                 </div>
                  <div className="flex items-center gap-2">
                    {selectedItems.length > 0 && <button onClick={clearSelection} className="group flex items-center gap-2 px-3 py-1.5 rounded-lg border border-red-900/30 bg-red-950/10 text-red-500 hover:bg-red-500 hover:text-white transition-all active:scale-95 ease-spring"><Trash2 size={12} /> <span className="text-[8px] md:text-[9px] font-bold uppercase">XÓA</span></button>}
                  </div>
              </div>

              <div className="relative z-10 flex-grow bg-transparent p-0 overflow-hidden flex flex-col">
                 {isTabLocked ? (
                   <div className="h-full flex flex-col items-center justify-center p-6 text-center space-y-5 bg-gradient-to-b from-red-950/35 via-purple-950/30 to-black/60 border border-amber-500/35 rounded-2xl m-4 my-auto">
                     <div className="p-4 rounded-full bg-amber-500/15 border-2 border-amber-400/50 text-amber-300 shadow-[0_0_30px_rgba(245,158,11,0.35)]">
                       <Lock size={40} />
                     </div>
                     <div className="space-y-2.5 max-w-md">
                       <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10px] font-mono font-black uppercase">
                         ⚡ ĐÃ HOÀN THÀNH LƯỢT TRẢI NGHIỆM MIỄN PHÍ
                       </div>
                       <h4 className="text-base md:text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-cyan-300 uppercase tracking-wide">
                         BẠN ĐÃ THẤY SỨC MẠNH TẠO APP TRONG 30 GIÂY!
                       </h4>
                       <p className="text-xs md:text-[13px] text-slate-200 leading-relaxed">
                         Lượt trải nghiệm miễn phí cho động cơ này đã hết và toàn bộ câu lệnh đã được khóa bảo mật.
                         <strong className="text-amber-300"> Hãy nâng cấp lên Gói Pro hoặc Siêu VIP Pro ngay hôm nay</strong> để mở khóa <strong className="text-cyan-300">tạo KHÔNG GIỚI HẠN hàng nghìn Siêu App AI, Ảnh 8K &amp; Website 3D bán hàng</strong> — sở hữu trọn đời, kích hoạt tự động trong 3 giây qua SePay!
                       </p>
                     </div>
                     <button
                       onClick={() => onOpenUpgradeModal && onOpenUpgradeModal(activeTab)}
                       className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 via-orange-500 to-fuchsia-600 text-white font-black text-xs md:text-sm uppercase tracking-wider hover:scale-105 active:scale-95 transition-transform shadow-[0_0_25px_rgba(245,158,11,0.5)] cursor-pointer flex items-center gap-2"
                     >
                       <Crown size={16} />
                       <span>KÍCH HOẠT GÓI PRO / SIÊU VIP PRO NGAY</span>
                     </button>
                   </div>
                 ) : megaPrompt && (appName.trim().length > 0 || selectedItems.length > 0 || userIdea.trim().length > 0) ? (
                   isPaidForCurrentTab ? (
                     /* TÀI KHOẢN TRẢ PHÍ (PRO / SIÊU VIP PRO): HIỂN THỊ RÕ TOÀN BỘ CÂU LỆNH */
                     <div className="h-full overflow-y-auto custom-scrollbar p-4 md:p-6 space-y-4 font-mono text-xs md:text-sm leading-loose">
                        <div className="flex items-center justify-between text-emerald-400 text-[10px] uppercase tracking-widest border-b border-white/10 pb-2 mb-3">
                          <span>/// CÂU LỆNH ĐẦY ĐỦ ({megaPrompt.split('\n').length} DÒNG)</span>
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 font-black">👑 ĐÃ MỞ KHÓA VIP</span>
                        </div>
                        <div className={`${neon.text} drop-shadow-[0_0_2px_rgba(0,0,0,0.8)]`}>
                           {megaPrompt.split('\n').map((line, i) => (
                             <div key={i} className="flex gap-4"><span className="text-gray-600 select-none w-6 text-right shrink-0">{i+1}</span><span className="whitespace-pre-wrap">{line}</span></div>
                           ))}
                        </div>
                        <div className={`w-2 h-4 ${neon.btn} animate-pulse mt-2 pointer-events-none`}></div>
                     </div>
                   ) : (
                     /* TÀI KHOẢN MIỄN PHÍ (1 LƯỢT DUY NHẤT): KHÓA MỜ CHỐNG COPY/CHỤP MÀN HÌNH — BẮT BUỘC BẤM BUILD APP */
                     <div 
                       className="relative h-full overflow-hidden p-4 md:p-6 font-mono text-xs md:text-sm select-none"
                       style={{ WebkitUserSelect: 'none', WebkitTouchCallout: 'none', userSelect: 'none' }}
                       onContextMenu={(e) => e.preventDefault()}
                       onCopy={(e) => e.preventDefault()}
                       onCut={(e) => e.preventDefault()}
                       onDragStart={(e) => e.preventDefault()}
                     >
                        <div className="flex items-center justify-between text-emerald-400 text-[10px] uppercase tracking-widest border-b border-white/10 pb-2 mb-3 pointer-events-none">
                          <span>/// LÕI CÂU LỆNH ĐÃ BIÊN DỊCH ({megaPrompt.split('\n').length} DÒNG)</span>
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 font-black">🔒 KHÓA CHỐNG SAO CHÉP (BẢN FREE)</span>
                        </div>

                        <div className={`${neon.text} blur-[6px] opacity-35 pointer-events-none select-none overflow-hidden max-h-[320px]`}>
                           {megaPrompt.split('\n').slice(0, 22).map((line, i) => (
                             <div key={i} className="flex gap-3"><span className="text-gray-700 w-6 text-right shrink-0">{i+1}</span><span className="whitespace-pre-wrap">{line}</span></div>
                           ))}
                        </div>

                        <div className="absolute inset-0 top-12 flex flex-col items-center justify-center p-5 text-center bg-black/45 backdrop-blur-[2px]">
                          <div className="max-w-sm p-5 rounded-2xl bg-[#0b071c]/95 border border-cyan-400/40 shadow-[0_0_35px_rgba(6,182,212,0.25)] space-y-3">
                            <div className="w-11 h-11 rounded-full bg-cyan-500/15 border border-cyan-400/50 text-cyan-300 flex items-center justify-center mx-auto">
                              <Lock size={22} />
                            </div>
                            <h4 className="text-xs md:text-sm font-black text-white uppercase tracking-wider">
                              CÂU LỆNH ĐỘC QUYỀN ĐÃ ĐƯỢC KHÓA BẢO MẬT
                            </h4>
                            <p className="text-[11px] text-slate-300 leading-relaxed font-sans">
                              Tài khoản miễn phí chỉ được bấm <strong className="text-amber-300">BUILD APP TỶ ĐÔ</strong> duy nhất <strong>1 lần</strong> cho mỗi chức năng (nâng cấp VIP để xem rõ toàn bộ câu lệnh &amp; tạo không giới hạn).
                            </p>
                            <button
                              type="button"
                              onClick={handleConnectAndBuild}
                              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 via-purple-600 to-amber-500 text-white font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all cursor-pointer shadow-lg"
                            >
                              🚀 BUILD APP &amp; SAO CHÉP (1 LƯỢT MIỄN PHÍ)
                            </button>
                          </div>
                        </div>
                     </div>
                   )
                 ) : (
                   <div className="h-full flex flex-col items-center justify-center text-gray-800 space-y-6 md:space-y-8 opacity-50">
                      <div className="relative group/empty">
                         <div className="absolute inset-0 bg-white/5 blur-xl rounded-full animate-pulse group-hover/empty:scale-125 transition-transform"></div>
                         <LayoutGrid size={60} strokeWidth={0.5} className="group-hover/empty:rotate-90 transition-transform duration-700 ease-spring" />
                      </div>
                      <div className="text-center space-y-2"><p className="text-[10px] md:text-xs font-black tracking-[0.3em] text-gray-600">ĐANG CHỜ LỆNH NHẬP...</p><p className="text-[8px] md:text-[9px] font-mono text-gray-700">VUI LÒNG CẤU HÌNH MODULE ĐỂ KHỞI CHẠY</p></div>
                   </div>
                 )}
              </div>
              <div className="relative z-10 p-3 md:p-4 bg-[#050505]/50 border-t border-white/5">
                 <div className="flex justify-between text-[8px] font-mono text-gray-600 uppercase tracking-widest px-1"><span>KẾT NỐI BẢO MẬT</span><span>THIỆN MASTER AI © 2026</span></div>
              </div>
           </div>
        </div>
      </div>

    </div>
  );
});