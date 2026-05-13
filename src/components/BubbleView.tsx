import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';

import { TeamData, TeamMember } from '../types';

import { TeamMemberBubble } from './TeamMemberBubble';
import { RealisticPlanet } from './RealisticPlanet';
import { ZoomIn, ZoomOut, Maximize, RefreshCw, Play, Pause, Eye, EyeOff } from 'lucide-react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import Draggable from 'react-draggable';
import toast from 'react-hot-toast';

interface BubbleViewProps {
  teamData: TeamData;
  onUpdateMember: (member: TeamMember) => void;
  onUpdateDepartmentWhatsApp: (departmentName: string, whatsappLink: string) => void;
  canEdit: boolean;
}

interface Position {
  x: number;
  y: number;
}

interface DraggableItem {
  id: string;
  type: 'director' | 'department' | 'member';
  departmentName?: string;
  position: Position;
}

const LEVEL_ORDER: TeamMember['level'][] = ['Estratégico', 'Tático', 'Operacional'];

const normalizeText = (value: string) =>
  value.normalize('NFD').replace(/[\u0000-\u001F\u007F]|[\u0300-\u036f]/g, '');

const normalizeLevel = (level?: string | null): TeamMember['level'] => {
  if (!level) return 'Operacional';

  const sanitized = normalizeText(level).toLowerCase();

  if (sanitized.startsWith('estrat')) return 'Estratégico';
  if (sanitized.startsWith('tat')) return 'Tático';

  return 'Operacional';
};

const sortMembersByLevel = (members: TeamMember[]) => {
  const getPriority = (member: TeamMember) => LEVEL_ORDER.indexOf(normalizeLevel(member.level));
  return [...members].sort((a, b) => getPriority(a) - getPriority(b));
};

const getVisibleMembers = (departmentName: string, members: TeamMember[]) => {
  const filtered = departmentName === 'Operacional'
    ? members.filter(member => {
        const level = normalizeLevel(member.level);
        return level === 'Estratégico' || level === 'Tático';
      })
    : members;

  return sortMembersByLevel(filtered);
};

const computeTeamSignature = (data: TeamData) => {
  const directorIds = [...data.directors.map(d => d.id)].sort().join('|');
  const departmentNames = [...data.departments.map(dept => dept.name)].sort().join('|');
  const memberIds = data.departments
    .flatMap(dept => dept.members?.map(member => member.id) || [])
    .sort()
    .join('|');

  return `${directorIds}__${departmentNames}__${memberIds}`;
};

export const BubbleView: React.FC<BubbleViewProps> = ({ 
  teamData, 
  onUpdateMember, 
  onUpdateDepartmentWhatsApp,
  canEdit 
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<DraggableItem[]>([]);
  const [departmentPositions, setDepartmentPositions] = useState<Record<string, Position>>({});
  const [isAnimating, setIsAnimating] = useState(false);
  const [showHelp, setShowHelp] = useState(true);
  const [isCtrlPressed, setIsCtrlPressed] = useState(false);
  const [isOrbiting, setIsOrbiting] = useState(false);
  const [showTrails, setShowTrails] = useState(true);
  const [focusedDept, setFocusedDept] = useState<string | null>(null);
  const transformRef = useRef<any>(null);
  const orbitAnimationRef = useRef<number>();
  const lastTimeRef = useRef<number>(0);
  const teamSignature = useMemo(() => `${computeTeamSignature(teamData)}_v4`, [teamData]);

  // Auto-zoom to focused planet
  useEffect(() => {
    if (focusedDept && transformRef.current) {
      const pos = departmentPositions[focusedDept];
      if (pos) {
        const scale = 2;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        
        // The canvas is 3000x3000px, but its 0,0 is at the center of the viewport initially
        // because of the centerOnInit={true} and the flex centering.
        // Actually, setTransform works on the absolute offset of the content div.
        
        // Correct centering formula:
        // targetX = viewportWidth/2 - (canvasPointX * scale)
        // Since the 3000px div is centered, its local 0,0 (middle) is what we usually refer to.
        // But react-zoom-pan-pinch coordinates are from the top-left (0,0) of the 3000px div.
        
        // The positions in departmentPositions are relative to the center of the 3000px div.
        // So the absolute point in the 3000px div is:
        const absX = pos.x + 1500;
        const absY = pos.y + 1500;
        
        const targetX = (vw / 2) - (absX * scale);
        const targetY = (vh / 2 + 100) - (absY * scale); // Offset down by 100px to avoid top UI
        
        transformRef.current.setTransform(targetX, targetY, scale, 1000, "easeOutQuad");
      }
    } else if (!focusedDept && transformRef.current) {
      transformRef.current.resetTransform(1000, "easeOutQuad");
    }
  }, [focusedDept, departmentPositions]);

  const departmentColorMap = useRef<Record<string, string>>({
    'Diretoria': '#FF7A00',
    'Comercial Rancho': '#FFB800',
    'Licitações / Jurídico': '#FF5733',
    'Jurídico': '#FFD700', // Gold/Authoritative
    'Operacional': '#33A8FF',
    'Financeiro': '#33FF57',
    'TI': '#8C33FF',
    'Recursos Humanos': '#FF33A8'
  });

  const generateColorFromName = useCallback((departmentName: string) => {
    let hash = 0;
    for (let i = 0; i < departmentName.length; i++) {
      hash = departmentName.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue = Math.abs(hash) % 360;
    return `hsl(${hue}, 70%, 45%)`;
  }, []);

  // Helper functions to lighten/darken colors for 3D effect
  const lightenColor = (color: string, percent: number): string => {
    // Handle HSL colors
    if (color.startsWith('hsl')) {
      const match = color.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
      if (match) {
        const h = parseInt(match[1]);
        const s = parseInt(match[2]);
        const l = Math.min(100, parseInt(match[3]) + percent);
        return `hsl(${h}, ${s}%, ${l}%)`;
      }
    }
    return color;
  };

  const darkenColor = (color: string, percent: number): string => {
    // Handle HSL colors
    if (color.startsWith('hsl')) {
      const match = color.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
      if (match) {
        const h = parseInt(match[1]);
        const s = parseInt(match[2]);
        const l = Math.max(0, parseInt(match[3]) - percent);
        return `hsl(${h}, ${s}%, ${l}%)`;
      }
    }
    return color;
  };

  const getDepartmentColor = useCallback((departmentName: string): string => {
    if (!departmentColorMap.current[departmentName]) {
      departmentColorMap.current[departmentName] = generateColorFromName(departmentName);
    }
    return departmentColorMap.current[departmentName];
  }, [generateColorFromName]);

  // Function to calculate orbital position with elliptical orbit
  const calculateOrbitalPosition = (
    centerX: number,
    centerY: number,
    radiusX: number,
    radiusY: number,
    angle: number,
    tilt: number = 0
  ) => {
    // Apply tilt rotation to the angle for 3D effect
    const tiltedAngle = angle + tilt;
    return {
      x: centerX + Math.cos(tiltedAngle) * radiusX,
      y: centerY + Math.sin(tiltedAngle) * radiusY * 0.6 // Flatten for perspective
    };
  };

  // Get orbital speed based on member level
  // Returns radians per second — one full orbit = 2π ≈ 6.28 rad
  const getOrbitalSpeed = (member: TeamMember | undefined): number => {
    if (!member) return 0.003; // ~35 min per orbit
    const level = normalizeLevel(member.level);
    switch (level) {
      case 'Estratégico': return 0.002;   // ~52 min per orbit
      case 'Tático': return 0.0025;       // ~42 min per orbit
      case 'Operacional': return 0.003;   // ~35 min per orbit
      default: return 0.0025;
    }
  };

  // Function to update orbital positions with delta time
  const updateOrbitalPositions = (timestamp: number) => {
    if (!isOrbiting) return;

    // Calculate delta in seconds, cap at 0.1s to prevent jumps
    const rawDelta = lastTimeRef.current ? (timestamp - lastTimeRef.current) / 1000 : 0;
    const deltaSec = Math.min(rawDelta, 0.1);
    lastTimeRef.current = timestamp;

    // Skip first frame (delta = 0)
    if (deltaSec === 0) {
      orbitAnimationRef.current = requestAnimationFrame(updateOrbitalPositions);
      return;
    }

    setItems(prevItems => {
      return prevItems.map(item => {
        if (item.type === 'member' && item.departmentName) {
          const deptPos = departmentPositions[item.departmentName];
          if (!deptPos) return item;

          const member = findMemberById(item.id);

          // Calculate current angle based on position
          const currentAngle = Math.atan2(
            item.position.y - deptPos.y,
            (item.position.x - deptPos.x) / 0.6 // Adjust for perspective
          );

          // Calculate radius (distance from department center)
          const radiusX = Math.sqrt(
            Math.pow((item.position.x - deptPos.x) / 0.6, 2) +
            Math.pow(item.position.y - deptPos.y, 2)
          );

          // Get speed in radians/sec
          const baseSpeed = getOrbitalSpeed(member);
          // Add slight variation per member for natural feel
          const variation = (item.id.charCodeAt(0) % 10) * 0.001;
          const speed = (baseSpeed + variation) * deltaSec;

          // Tilt creates the elliptical effect (each dept has different tilt)
          const tilt = (item.departmentName.length % 6) * 0.3;

          // NEW: Dynamic radial attraction based on member count
          const memberCount = prevItems.filter(i => i.departmentName === item.departmentName && i.type === 'member').length;
          const minRadius = 240;
          const calculatedRadius = Math.max(minRadius, (memberCount * 90) / (2 * Math.PI));
          const idealRadius = calculatedRadius;
          const radiusStep = (idealRadius - radiusX) * 0.05; 
          const targetRadius = radiusX + radiusStep;

          // Calculate new position
          const newAngle = currentAngle + speed;
          const newPos = calculateOrbitalPosition(
            deptPos.x,
            deptPos.y,
            targetRadius,
            targetRadius,
            newAngle,
            tilt
          );

          return {
            ...item,
            position: newPos
          };
        }
        return item;
      });
    });

    orbitAnimationRef.current = requestAnimationFrame(updateOrbitalPositions);
  };

  // Start/stop orbital animation
  useEffect(() => {
    if (isOrbiting) {
      lastTimeRef.current = 0;
      orbitAnimationRef.current = requestAnimationFrame(updateOrbitalPositions);
    } else if (orbitAnimationRef.current) {
      cancelAnimationFrame(orbitAnimationRef.current);
      lastTimeRef.current = 0;
    }

    return () => {
      if (orbitAnimationRef.current) {
        cancelAnimationFrame(orbitAnimationRef.current);
      }
    };
  }, [isOrbiting, departmentPositions]); // Re-bind when positions change

  // Force centering on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      if (transformRef.current) {
        transformRef.current.centerView(0.6, 1000); // Increased from 0.4 for better visibility
      }
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  // Initialize positions
  useEffect(() => {
    const savedPositions = localStorage.getItem('bubbleViewPositions');
    if (savedPositions) {
      try {
        const parsed = JSON.parse(savedPositions);
        const savedItems: DraggableItem[] = Array.isArray(parsed.items) ? parsed.items : [];
        const savedDepartments: Record<string, Position> = parsed.departmentPositions || {};
        const savedSignature: string | null = typeof parsed.teamSignature === 'string' ? parsed.teamSignature : null;

        const departmentNames = new Set(teamData.departments.map(dept => dept.name));
        const filteredDepartments = Object.fromEntries(
          Object.entries(savedDepartments).filter(([name]) => departmentNames.has(name))
        );

        const validDirectorIds = new Set(teamData.directors.map(director => director.id));
        const validMemberIds = new Set(
          teamData.departments.flatMap(department =>
            getVisibleMembers(department.name, department.members).map(member => member.id)
          )
        );

        const sanitizedItems = savedItems.filter(item => {
          if (item.type === 'director') {
            return validDirectorIds.has(item.id);
          }
          if (item.type === 'member') {
            return validMemberIds.has(item.id);
          }
          return true;
        });

        const expectedItems = validDirectorIds.size + validMemberIds.size;
        const hasAllDepartmentPositions = departmentNames.size === Object.keys(filteredDepartments).length;
        const snapshotChanged =
          sanitizedItems.length !== savedItems.length ||
          Object.keys(filteredDepartments).length !== Object.keys(savedDepartments).length;
        const signatureMatches = !!savedSignature && savedSignature === teamSignature;
        const hasValidSnapshot =
          signatureMatches &&
          !snapshotChanged &&
          sanitizedItems.length === expectedItems &&
          expectedItems > 0;

        if (hasValidSnapshot && hasAllDepartmentPositions) {
          setItems(sanitizedItems);
          setDepartmentPositions(filteredDepartments);
          return;
        }
      } catch (e) {
        console.error('Error loading saved positions:', e);
      }
    }

    initializeRandomPositions();
  }, [teamData, teamSignature]);

  // Save positions to localStorage
  useEffect(() => {
    if (items.length > 0) {
      localStorage.setItem('bubbleViewPositions', JSON.stringify({
        items,
        departmentPositions,
        teamSignature
      }));
    }
  }, [items, departmentPositions, teamSignature]);

  // Detect Ctrl key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Control') {
        setIsCtrlPressed(true);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Control') {
        setIsCtrlPressed(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Initialize random positions
  const initializeRandomPositions = () => {
    const newItems: DraggableItem[] = [];
    const newDepartmentPositions: Record<string, Position> = {};
    
    // Position directors in a circle around the center - INCREASED spacing
    teamData.directors.forEach((director, index) => {
      const angle = (index * (360 / teamData.directors.length)) * (Math.PI / 180);
      const radius = 400; // Increased from 250
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      
      newItems.push({
        id: director.id,
        type: 'director',
        position: { x, y }
      });
    });
    
    // Find Financeiro department index
    const financeiroIndex = teamData.departments.findIndex(d => d.name === 'Financeiro');
    
    // Position departments in a circle, starting from Financeiro
    teamData.departments.forEach((department, index) => {
      let angle;
      
      if (department.name === 'Financeiro') {
        // Position Financeiro at 45 degrees
        angle = 45 * (Math.PI / 180);
      } else {
        // Calculate angle relative to Financeiro
        const totalDepts = teamData.departments.length;
        const angleStep = (360 / totalDepts);
        
        // Calculate relative position from Financeiro
        const relativeIndex = ((index - financeiroIndex) + totalDepts) % totalDepts;
        angle = (45 + relativeIndex * angleStep) * (Math.PI / 180);
      }
      
      const radius = 1100; // Slightly reduced from 1300 to bring them closer
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      
      newDepartmentPositions[department.name] = { x, y };
      
      // Position members around their department - INCREASED spacing
      const visibleMembers = getVisibleMembers(department.name, department.members);

      visibleMembers.forEach((member, memberIndex) => {
        const memberCount = visibleMembers.length || 1;
        const memberAngle = ((memberIndex * (360 / memberCount)) + (Math.random() * 20 - 10)) * (Math.PI / 180);
        const dynamicRadius = Math.max(240, (memberCount * 90) / (2 * Math.PI));
        const memberRadius = dynamicRadius;
        const memberX = x + Math.cos(memberAngle) * memberRadius;
        const memberY = y + Math.sin(memberAngle) * memberRadius;
        
        newItems.push({
          id: member.id,
          type: 'member',
          departmentName: department.name,
          position: { x: memberX, y: memberY }
        });
      });
    });
    
    setItems(newItems);
    setDepartmentPositions(newDepartmentPositions);
  };

  // Função para lidar com o fim do arrasto
  const handleDragStop = (id: string, type: 'director' | 'member' | 'department', newPosition: Position) => {
    const updatedItems = items.map(item => {
      if (item.id === id) {
        return { ...item, position: newPosition };
      }
      return item;
    });
    
    setItems(updatedItems);
    
    if (type === 'member') {
      const member = teamData.departments
        .flatMap(dept => dept.members)
        .find(m => m.id === id);
      
      if (member) {
        for (const [deptName, deptPos] of Object.entries(departmentPositions)) {
          const distance = Math.sqrt(
            Math.pow(newPosition.x - deptPos.x, 2) + 
            Math.pow(newPosition.y - deptPos.y, 2)
          );
          
          if (distance < 180) { // Increased from 60 for better "snapping" range
            const currentDept = items.find(item => item.id === id)?.departmentName;
            
            if (currentDept !== deptName) {
              const updatedItemsWithDept = updatedItems.map(item => {
                if (item.id === id) {
                  // Calculate snap position on the orbit radius
                  const angle = Math.atan2(newPosition.y - deptPos.y, (newPosition.x - deptPos.x) / 0.6);
                  const snappedPos = calculateOrbitalPosition(deptPos.x, deptPos.y, 170, 170, angle, (deptName.length % 6) * 0.3);
                  return { ...item, departmentName: deptName, position: snappedPos };
                }
                return item;
              });
              
              setItems(updatedItemsWithDept);
              
              toast.success(`${member.name} movido para ${deptName}`);
              
              const updatedMember: TeamMember = {
                ...member,
                department: deptName
              };
              
              onUpdateMember(updatedMember);
              break;
            }
          }
        }
      }
    }
  };

  // Função para encontrar um membro pelo ID
  const findMemberById = (id: string): TeamMember | undefined => {
    const director = teamData.directors.find(d => d.id === id);
    if (director) return director;
    
    for (const dept of teamData.departments) {
      const member = dept.members.find(m => m.id === id);
      if (member) return member;
    }
    
    return undefined;
  };

  return (
    <div className="w-full h-screen relative" ref={containerRef}>
      <div className="fixed top-8 left-0 right-0 z-40 pointer-events-none select-none flex justify-center cinematic-title">
        <div className="flex flex-col items-center gap-2">
          <h1 className="text-4xl sm:text-6xl font-black tracking-[0.5em] text-center uppercase" style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #ffe4b5 50%, #ffb347 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            filter: 'drop-shadow(0 0 30px rgba(255,180,80,0.6)) drop-shadow(0 0 60px rgba(255,140,40,0.4))',
          }}>ORB TREE</h1>
          <div className="h-[2px] w-64 bg-gradient-to-r from-transparent via-orange-400/80 to-transparent" />
          <p className="text-[12px] font-bold uppercase tracking-[0.8em] text-orange-200/60 text-center mt-2">Visualizador de Ecossistema Corporativo</p>
        </div>
      </div>
      
      <TransformWrapper
        ref={transformRef}
        initialScale={1}
        minScale={0.3}
        maxScale={4}
        centerOnInit={true}
        disabled={isCtrlPressed}
        wheel={{ step: 0.1, smoothStep: 0.01 }}
        pinch={{ step: 5 }}
        doubleClick={{ disabled: false, mode: 'reset' }}
        smooth={true}
      >
        {({ zoomIn, zoomOut, resetTransform }) => (
          <>
            <div className="fixed bottom-8 right-8 flex flex-col gap-3 z-50">
              <div className="flex gap-2 p-2 rounded-2xl bg-black/20 backdrop-blur-xl border border-white/10 shadow-2xl">
                <button
                  onClick={() => setIsOrbiting(!isOrbiting)}
                  className={`${
                    isOrbiting ? 'bg-white text-black' : 'bg-orange-500/80 text-white'
                  } p-3 rounded-xl hover:scale-110 transition-all duration-300 shadow-lg`}
                  title={isOrbiting ? 'Parar Órbita' : 'Iniciar Órbita'}
                >
                  {isOrbiting ? <Pause size={24} /> : <Play size={24} />}
                </button>
                <button
                  onClick={initializeRandomPositions}
                  className="bg-white/5 text-white p-3 rounded-xl hover:bg-white/10 hover:scale-110 transition-all duration-300 border border-white/10"
                  title="Reorganizar Sistema"
                >
                  <RefreshCw size={24} />
                </button>
              </div>

              <div className="flex gap-2 p-2 rounded-2xl bg-black/20 backdrop-blur-xl border border-white/10 shadow-2xl">
                <button
                  onClick={() => zoomIn()}
                  className="bg-white/5 text-white p-3 rounded-xl hover:bg-white/10 hover:scale-110 transition-all duration-300 border border-white/10"
                  title="Aproximar"
                >
                  <ZoomIn size={24} />
                </button>
                <button
                  onClick={() => zoomOut()}
                  className="bg-white/5 text-white p-3 rounded-xl hover:bg-white/10 hover:scale-110 transition-all duration-300 border border-white/10"
                  title="Afastar"
                >
                  <ZoomOut size={24} />
                </button>
                <button
                  onClick={() => resetTransform()}
                  className="bg-white/5 text-white p-3 rounded-xl hover:bg-white/10 hover:scale-110 transition-all duration-300 border border-white/10"
                  title="Resetar Visão"
                >
                  <Maximize size={24} />
                </button>
              </div>

              <div className="flex gap-2 p-2 rounded-2xl bg-black/20 backdrop-blur-xl border border-white/10 shadow-2xl">
                <button
                  onClick={() => setShowTrails(!showTrails)}
                  className={`${
                    showTrails ? 'bg-cyan-500/80 text-white' : 'bg-white/5 text-gray-400'
                  } p-3 rounded-xl hover:scale-110 transition-all duration-300 shadow-lg border border-white/5`}
                  title={showTrails ? 'Ocultar Órbitas' : 'Mostrar Órbitas'}
                >
                  {showTrails ? <Eye size={24} /> : <EyeOff size={24} />}
                </button>
              </div>
            </div>
            
              {focusedDept && (
                <div className="flex gap-2 p-2 rounded-2xl bg-orange-500/90 backdrop-blur-xl border border-white/20 shadow-2xl mt-3">
                  <button
                    onClick={() => setFocusedDept(null)}
                    className="flex items-center gap-2 px-4 py-2 text-white font-bold uppercase tracking-widest text-xs"
                  >
                    <RefreshCw size={16} className="animate-spin-slow" />
                    Sair do Foco
                  </button>
                </div>
              )}
            
            {showHelp && !focusedDept && (
              <div className="fixed top-28 left-1/2 transform -translate-x-1/2 bg-black/60 backdrop-blur-xl text-white p-6 rounded-2xl z-50 max-w-md text-center border border-white/10 shadow-2xl">
                <p className="mb-3 font-medium">Arraste as pessoas para movê-las entre departamentos!</p>
                <p className="mb-4 text-sm text-white/70">Clique em um planeta para mergulhar em sua órbita. Segure <kbd className="px-2 py-1 bg-white/10 rounded border border-white/20">Ctrl</kbd> para mover o sistema.</p>
                <button 
                  onClick={() => setShowHelp(false)}
                  className="bg-orange-500 text-white px-8 py-2 rounded-xl hover:bg-orange-600 transition-all font-bold uppercase tracking-widest text-xs"
                >
                  Decolar
                </button>
              </div>
            )}
            
            <TransformComponent wrapperClass="!w-full !h-full" contentClass="!w-[3000px] !h-[3000px]">
              <div 
                className="w-[3000px] h-[3000px] relative flex items-center justify-center"
                onClick={() => setFocusedDept(null)}
              >
                {/* Orbital Trails SVG */}
                {showTrails && (
                  <svg
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    style={{ zIndex: 1 }}
                  >
                    <defs>
                      {Object.entries(departmentPositions).map(([deptName, deptPos]) => {
                        const color = getDepartmentColor(deptName);
                        const isFocused = focusedDept === deptName;
                        const isOtherFocused = focusedDept !== null && !isFocused;
                        if (isOtherFocused) return null;

                        const members = items.filter(i => i.departmentName === deptName && i.type === 'member');
                        return members.map((member, idx) => {
                          const radius = Math.sqrt(
                            Math.pow((member.position.x - deptPos.x) / 0.6, 2) +
                            Math.pow(member.position.y - deptPos.y, 2)
                          );
                          const uniqueId = `trail-${deptName}-${member.id}`.replace(/[^a-zA-Z0-9]/g, '-');
                          return (
                            <linearGradient key={uniqueId} id={uniqueId} x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor={color} stopOpacity="0.05" />
                              <stop offset="50%" stopColor={color} stopOpacity="0.2" />
                              <stop offset="100%" stopColor={color} stopOpacity="0.05" />
                            </linearGradient>
                          );
                        });
                      })}
                    </defs>
                    {Object.entries(departmentPositions).map(([deptName, deptPos]) => {
                      const color = getDepartmentColor(deptName);
                      const isFocused = focusedDept === deptName;
                      const isOtherFocused = focusedDept !== null && !isFocused;
                      if (isOtherFocused) return null;

                      const members = items.filter(i => i.departmentName === deptName && i.type === 'member');
                      return members.map((member, idx) => {
                        const radiusX = Math.sqrt(
                          Math.pow((member.position.x - deptPos.x) / 0.6, 2) +
                          Math.pow(member.position.y - deptPos.y, 2)
                        );
                        const radiusY = radiusX * 0.6;
                        const tilt = (deptName.length % 6) * 0.3;
                        const cx = deptPos.x;
                        const cy = deptPos.y;
                        // Create elliptical path
                        const pathData = `M ${cx + radiusX * Math.cos(tilt)} ${cy + radiusY * Math.sin(tilt)}
                          A ${radiusX} ${radiusY} ${(tilt * 180 / Math.PI).toFixed(1)} 1 1 ${cx + radiusX * Math.cos(tilt + Math.PI)} ${cy + radiusY * Math.sin(tilt + Math.PI)}
                          A ${radiusX} ${radiusY} ${(tilt * 180 / Math.PI).toFixed(1)} 1 1 ${cx + radiusX * Math.cos(tilt)} ${cy + radiusY * Math.sin(tilt)}`;
                        const uniqueId = `trail-${deptName}-${member.id}`.replace(/[^a-zA-Z0-9]/g, '-');
                        return (
                          <g key={`trail-group-${member.id}`} className="transition-all duration-1000">
                            <path
                              d={pathData}
                              fill="none"
                              stroke={`url(#${uniqueId})`}
                              strokeWidth="1"
                              opacity={isOrbiting ? 0.6 : 0.3}
                              style={{
                                filter: isOrbiting ? `drop-shadow(0 0 3px ${color}66)` : 'none',
                                transition: 'opacity 1s ease'
                              }}
                            />
                            {/* Animated flow particles on trail when orbiting */}
                            {isOrbiting && (
                              <circle r="2" fill={color} opacity="0.8">
                                <animateMotion
                                  dur={`${20 + idx * 5}s`}
                                  repeatCount="indefinite"
                                  path={pathData}
                                />
                              </circle>
                            )}
                          </g>
                        );
                      });
                    })}
                  </svg>
                )}

                {/* Central node — REAL Sun texture with corona and flares */}
                <div 
                  className="relative transition-all duration-1000" 
                  style={{ 
                    zIndex: 5,
                    opacity: focusedDept ? 0.05 : 1,
                    filter: focusedDept ? 'blur(10px)' : 'none',
                    transform: focusedDept ? 'scale(0.5)' : 'scale(1)',
                    pointerEvents: focusedDept ? 'none' : 'auto'
                  }}
                >
                  {/* Deepest glow */}
                  <div className="absolute top-1/2 left-1/2 rounded-full pointer-events-none" style={{
                    width: '800px',
                    height: '800px',
                    transform: 'translate(-50%, -50%)',
                    background: 'radial-gradient(circle, rgba(255,100,0,0.1) 0%, transparent 70%)',
                    filter: 'blur(50px)',
                  }} />
                  {/* Outer corona - largest pulsing */}
                  <div className="absolute top-1/2 left-1/2 rounded-full pointer-events-none corona-outer" style={{
                    width: '600px',
                    height: '600px',
                    transform: 'translate(-50%, -50%)',
                    background: 'radial-gradient(circle, rgba(255,180,80,0.2) 0%, rgba(255,140,40,0.08) 40%, transparent 75%)',
                    filter: 'blur(30px)',
                  }} />
                  {/* Mid corona */}
                  <div className="absolute top-1/2 left-1/2 rounded-full pointer-events-none corona-mid" style={{
                    width: '400px',
                    height: '400px',
                    transform: 'translate(-50%, -50%)',
                    background: 'radial-gradient(circle, rgba(255,200,100,0.4) 0%, rgba(255,160,60,0.2) 50%, transparent 85%)',
                    filter: 'blur(20px)',
                  }} />
                  {/* Solar flares rotating */}
                  <div className="absolute top-1/2 left-1/2 rounded-full pointer-events-none solar-flares" style={{
                    width: '350px',
                    height: '350px',
                    transform: 'translate(-50%, -50%)',
                    background: 'conic-gradient(from 0deg, transparent 0deg, rgba(255,200,100,0.5) 20deg, transparent 40deg, transparent 100deg, rgba(255,180,80,0.4) 120deg, transparent 140deg, transparent 220deg, rgba(255,220,120,0.5) 240deg, transparent 260deg)',
                    filter: 'blur(32px)',
                  }} />

                  {/* Heat Haze Effect */}
                  <div className="absolute top-1/2 left-1/2 rounded-full pointer-events-none" style={{
                    width: '280px',
                    height: '280px',
                    transform: 'translate(-50%, -50%)',
                    background: 'radial-gradient(circle, transparent 50%, rgba(255,255,255,0.1) 100%)',
                    filter: 'blur(10px)',
                    animation: 'sunBreathe 3s ease-in-out infinite alternate',
                  }} />

                  {/* Sun body with real NASA texture */}
                  <div
                    className="w-56 h-56 rounded-full flex items-center justify-center relative overflow-hidden sun-body"
                    style={{
                      backgroundImage: 'url(/planets/sun.jpg)',
                      backgroundSize: '200% 100%',
                      backgroundRepeat: 'repeat-x',
                      backgroundPosition: '0% center',
                      boxShadow: `
                        0 0 100px 40px rgba(255, 179, 0, 0.6),
                        0 0 200px 80px rgba(255, 145, 0, 0.4),
                        0 0 300px 120px rgba(255, 80, 0, 0.2)
                      `,
                      animation: 'sunTexRotate 150s linear infinite',
                      filter: 'brightness(1.2) saturate(1.3) contrast(1.15)',
                    }}
                  >
                    {/* Inner glow tint - gives it warm sun feel */}
                    <div className="absolute inset-0 rounded-full pointer-events-none" style={{
                      background: 'radial-gradient(circle at 35% 30%, rgba(255,240,150,0.35) 0%, rgba(255,180,80,0.15) 40%, rgba(180,60,0,0.5) 100%)',
                      mixBlendMode: 'overlay',
                    }} />
                    {/* Edge darkening for sphere illusion */}
                    <div className="absolute inset-0 rounded-full pointer-events-none" style={{
                      boxShadow: 'inset 0 0 60px rgba(150,40,0,0.6), inset 0 0 120px rgba(100,20,0,0.4)',
                    }} />
                    <div className="relative z-10 text-[#fff] text-2xl font-black tracking-[0.2em] uppercase" style={{
                      textShadow: '0 0 15px rgba(0,0,0,1), 0 2px 8px rgba(80,20,0,1)',
                      filter: 'drop-shadow(0 0 10px rgba(255,255,255,0.3))',
                    }}>Diretoria</div>
                  </div>
                </div>
                
                {/* Departamentos */}
                {Object.entries(departmentPositions).map(([deptName, position]) => {
                  const departmentColor = getDepartmentColor(deptName);
                  const isFocused = focusedDept === deptName;
                  const isOtherFocused = focusedDept !== null && !isFocused;
                  
                  return (
                    <Draggable
                      key={`dept-${deptName}`}
                      position={position}
                      onStop={(e, data) => {
                        const newPos = { x: data.x, y: data.y };
                        const oldPos = departmentPositions[deptName];
                        const dx = newPos.x - oldPos.x;
                        const dy = newPos.y - oldPos.y;
                        setDepartmentPositions(prev => ({
                          ...prev,
                          [deptName]: newPos
                        }));
                        setItems(prev => prev.map(item =>
                          item.type === 'member' && item.departmentName === deptName
                            ? { ...item, position: { x: item.position.x + dx, y: item.position.y + dy } }
                            : item
                        ));
                      }}
                      disabled={!canEdit || isAnimating || isOrbiting || isOtherFocused}
                    >
                      <div
                        className="absolute cursor-pointer transition-all duration-1000 ease-in-out"
                        style={{
                          transform: `translate(-50%, -50%) ${isOtherFocused ? 'scale(0.2)' : 'scale(1)'}`,
                          zIndex: isFocused ? 100 : 10,
                          opacity: isOtherFocused ? 0 : 1,
                          filter: isOtherFocused ? 'blur(20px)' : 'none',
                          pointerEvents: isOtherFocused ? 'none' : 'auto',
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setFocusedDept(isFocused ? null : deptName);
                        }}
                      >
                        <RealisticPlanet
                          name={deptName}
                          color={departmentColor}
                          size={180}
                          positionX={position.x}
                          positionY={position.y}
                        >
                          <div className="text-white text-base font-bold text-center px-2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]" style={{
                            textShadow: '0 0 12px rgba(0,0,0,1), 0 2px 4px rgba(0,0,0,1)',
                            letterSpacing: '0.05em'
                          }}>
                            {deptName}
                            {teamData.departments.find(d => d.name === deptName)?.whatsappGroup && (
                              <a
                                href={teamData.departments.find(d => d.name === deptName)?.whatsappGroup}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block mt-1 text-green-400 hover:text-green-300 pointer-events-auto"
                              >
                                Grupo
                              </a>
                            )}
                          </div>
                        </RealisticPlanet>
                      </div>
                    </Draggable>
                  );
                })}
                
                {/* Membros e diretores */}
                {items.map(item => {
                  const member = findMemberById(item.id);
                  if (!member) return null;
                  
                  const isFocused = item.departmentName === focusedDept || (item.type === 'director' && focusedDept === null);
                  const isOtherFocused = focusedDept !== null && item.departmentName !== focusedDept;

                  const departmentColor = item.type === 'director' 
                    ? getDepartmentColor('Diretoria')
                    : getDepartmentColor(item.departmentName || member.department);
                  
                  return (
                    <Draggable
                      key={item.id}
                      position={item.position}
                      onStop={(e, data) => {
                        const newPos = { x: data.x, y: data.y };
                        handleDragStop(item.id, item.type, newPos);
                      }}
                      disabled={isAnimating || isOrbiting || isOtherFocused}
                    >
                      <div 
                        className="absolute cursor-move orbital-element transition-all duration-1000 ease-in-out"
                        style={{ 
                          transform: `translate(-50%, -50%) ${isOtherFocused ? 'scale(0)' : 'scale(1)'}`,
                          zIndex: isFocused ? 110 : 20,
                          opacity: isOtherFocused ? 0 : 1,
                          filter: isOtherFocused ? 'blur(10px)' : 'none',
                          animation: isAnimating ? `floatBubble ${2 + Math.random() * 3}s ease-in-out infinite` : 'none',
                          animationDelay: `${Math.random() * 2}s`,
                          pointerEvents: isOtherFocused ? 'none' : 'auto'
                        }}
                      >
                        <TeamMemberBubble 
                          member={member} 
                          onUpdate={onUpdateMember}
                          canEdit={canEdit}
                          color={departmentColor}
                          size={item.type === 'director' ? 'large' : 'medium'}
                        />
                      </div>
                    </Draggable>
                  );
                })}
              </div>
            </TransformComponent>
          </>
        )}
      </TransformWrapper>
      
      {isCtrlPressed && (
        <div className="fixed top-20 right-4 bg-black bg-opacity-70 text-white p-2 rounded-lg z-50">
          <p className="text-sm">Tela fixa (Ctrl pressionado)</p>
        </div>
      )}
      
      <style>{`
        @keyframes floatBubble {
          0% { transform: translate(-50%, -50%); }
          50% { transform: translate(calc(-50% + 5px), calc(-50% - 5px)); }
          100% { transform: translate(-50%, -50%); }
        }

        /* ============ SUN ANIMATIONS ============ */
        @keyframes coronaPulseOuter {
          0%, 100% { 
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.6;
          }
          50% { 
            transform: translate(-50%, -50%) scale(1.15);
            opacity: 0.9;
          }
        }

        @keyframes coronaPulseMid {
          0%, 100% { 
            transform: translate(-50%, -50%) scale(1) rotate(0deg);
            opacity: 0.7;
          }
          50% { 
            transform: translate(-50%, -50%) scale(1.08) rotate(180deg);
            opacity: 1;
          }
        }

        @keyframes solarFlaresRotate {
          0% { transform: translate(-50%, -50%) rotate(0deg); }
          100% { transform: translate(-50%, -50%) rotate(360deg); }
        }

        @keyframes sunBreathe {
          0%, 100% { 
            transform: scale(1);
            filter: brightness(1);
          }
          50% { 
            transform: scale(1.03);
            filter: brightness(1.1);
          }
        }

        @keyframes sunSurfaceShift {
          0% { transform: rotate(0deg) scale(1); }
          50% { transform: rotate(180deg) scale(1.05); }
          100% { transform: rotate(360deg) scale(1); }
        }

        .corona-outer { animation: coronaPulseOuter 6s ease-in-out infinite; }
        .corona-mid { animation: coronaPulseMid 8s ease-in-out infinite; }
        .solar-flares { animation: solarFlaresRotate 40s linear infinite; }
        .sun-body { animation: sunBreathe 4s ease-in-out infinite; }
        .sun-surface { animation: sunSurfaceShift 60s linear infinite; }

        /* ============ PLANET ANIMATIONS ============ */
        @keyframes planetRotate {
          0% { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }

        @keyframes planetSurfaceRotate {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        @keyframes atmospherePulse {
          0%, 100% { 
            opacity: 0.5;
            transform: scale(1);
          }
          50% { 
            opacity: 0.8;
            transform: scale(1.08);
          }
        }

        @keyframes ringTilt {
          0%, 100% { transform: translate(-50%, -50%) rotateX(75deg) rotateZ(0deg); }
          50% { transform: translate(-50%, -50%) rotateX(72deg) rotateZ(2deg); }
        }

        .planet-3d {
          transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .planet-3d:hover {
          transform: scale(1.08);
        }
        .planet-surface {
          animation: planetSurfaceRotate 80s linear infinite;
        }
        .planet-atmosphere {
          animation: atmospherePulse 4s ease-in-out infinite;
        }
        .planet-rings {
          animation: ringTilt 10s ease-in-out infinite;
        }

        /* ============ REALISTIC PLANET (texture maps) ============ */
        @keyframes planetTexRotate {
          0% { background-position: 0% center; }
          100% { background-position: 210% center; }
        }
        @keyframes sunTexRotate {
          0% { background-position: 0% center; }
          100% { background-position: 200% center; }
        }
        .planet-sphere-tex {
          animation: planetTexRotate 90s linear infinite;
          transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
        }

        @keyframes atmImgGlow {
          0%, 100% { opacity: 0.6; transform: scale(1); filter: blur(14px); }
          50% { opacity: 0.9; transform: scale(1.08); filter: blur(18px); }
        }
        .planet-atm-glow {
          animation: atmImgGlow 6s ease-in-out infinite;
        }

        @keyframes ringsImgFloat {
          0%, 100% { transform: translate(-50%, -50%) rotateX(72deg) rotateZ(-18deg); }
          50% { transform: translate(-50%, -50%) rotateX(70deg) rotateZ(-16deg); }
        }
        .planet-rings-img {
          animation: ringsImgFloat 14s ease-in-out infinite;
        }

        .planet-hover-container {
          transition: transform 0.3s ease;
        }
        .planet-hover-container:hover {
          transform: scale(1.06);
        }
        .planet-hover-container:hover .planet-atm-glow {
          opacity: 1;
        }

        /* ============ CINEMATIC ENTRANCE ============ */
        @keyframes cinematicFadeIn {
          0% {
            opacity: 0;
            transform: translateY(-30px);
            filter: blur(10px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
            filter: blur(0);
          }
        }

        @keyframes titleGlow {
          0%, 100% { 
            text-shadow: 0 0 20px rgba(255,180,80,0.5), 0 0 40px rgba(255,140,40,0.3), 0 2px 4px rgba(0,0,0,0.8);
          }
          50% { 
            text-shadow: 0 0 30px rgba(255,200,100,0.7), 0 0 60px rgba(255,160,60,0.5), 0 2px 4px rgba(0,0,0,0.8);
          }
        }

        .cinematic-title {
          animation: cinematicFadeIn 1.5s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
        }
        .cinematic-title h1 {
          animation: titleGlow 4s ease-in-out infinite;
        }

        @keyframes planetEnter {
          0% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(0);
            filter: blur(20px);
          }
          100% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1);
            filter: blur(0);
          }
        }

        @keyframes planetGlow {
          0%, 100% { filter: brightness(1) drop-shadow(0 0 10px currentColor); }
          50% { filter: brightness(1.15) drop-shadow(0 0 20px currentColor); }
        }

        @keyframes planetPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.03); }
        }

        @keyframes orbitTrail {
          0% { stroke-dashoffset: 1000; }
          100% { stroke-dashoffset: 0; }
        }

        .solar-node {
          animation: solarPulse 4s ease-in-out infinite;
          transition: all 0.3s ease;
        }

        .solar-node:hover {
          transform: scale(1.05);
          box-shadow: 0 12px 48px rgba(245,166,35,0.6), 0 0 100px rgba(245,166,35,0.5), inset 0 -8px 24px rgba(120,60,0,0.4);
        }

        .orbital-element {
          transition: transform 0.3s cubic-bezier(0.25, 0.1, 0.25, 1);
        }

        .orbital-element:hover {
          z-index: 100;
          transform: translate(-50%, -50%) scale(1.1);
        }
      `}</style>
    </div>
  );
};