import React, { useState, useEffect, useRef } from 'react';
import { TeamData, TeamMember } from '../types';
import { MonochromeMemberBubble } from './MonochromeMemberBubble';
import { ZoomIn, ZoomOut, Maximize, RefreshCw, GitBranch, Circle, Play, Pause } from 'lucide-react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import Draggable from 'react-draggable';
import toast from 'react-hot-toast';

interface MonochromeBubbleViewProps {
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
  isLeader?: boolean;
}

export const MonochromeBubbleView: React.FC<MonochromeBubbleViewProps> = ({ 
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
  const [expandedDepartments, setExpandedDepartments] = useState<string[]>([]);
  const [isCtrlPressed, setIsCtrlPressed] = useState(false);
  const [colorfulDepartments, setColorfulDepartments] = useState<string[]>([]);
  const [colorfulTimers, setColorfulTimers] = useState<Record<string, number>>({});
  const [showConnections, setShowConnections] = useState(false);
  const [showHierarchicalCircles, setShowHierarchicalCircles] = useState(true);
  const [isOrbiting, setIsOrbiting] = useState(false);
  const orbitAnimationRef = useRef<number>();

  // Cores para os departamentos
  const departmentColors: Record<string, string> = {
    'Diretoria': '#FF7A00',
    'Comercial Rancho': '#FFB800',
    'Licitações / Jurídico': '#FF5733',
    'Operacional': '#33A8FF',
    'Financeiro': '#33FF57',
    'TI': '#8C33FF',
    'Recursos Humanos': '#FF33A8'
  };

  const isDepartmentColorful = (departmentName: string): boolean => {
    return colorfulDepartments.includes(departmentName);
  };

  // Function to calculate orbital position
  const calculateOrbitalPosition = (
    centerX: number,
    centerY: number,
    radius: number,
    angle: number
  ) => {
    return {
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius
    };
  };

  // Function to update orbital positions
  const updateOrbitalPositions = () => {
    if (!isOrbiting) return;

    setItems(prevItems => {
      return prevItems.map(item => {
        if (item.type === 'member' && item.departmentName) {
          const deptPos = departmentPositions[item.departmentName];
          if (!deptPos) return item;

          // Different orbital speeds and directions for different levels
          let speed = item.isLeader ? 0.001 : 0.002;
          let direction = item.isLeader ? 1 : -1;

          // Calculate current angle based on position
          const currentAngle = Math.atan2(
            item.position.y - deptPos.y,
            item.position.x - deptPos.x
          );

          // Calculate radius (distance from department center)
          const radius = Math.sqrt(
            Math.pow(item.position.x - deptPos.x, 2) +
            Math.pow(item.position.y - deptPos.y, 2)
          );

          // Calculate new position
          const newAngle = currentAngle + (speed * direction);
          const newPos = calculateOrbitalPosition(
            deptPos.x,
            deptPos.y,
            radius,
            newAngle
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
      orbitAnimationRef.current = requestAnimationFrame(updateOrbitalPositions);
    } else if (orbitAnimationRef.current) {
      cancelAnimationFrame(orbitAnimationRef.current);
    }

    return () => {
      if (orbitAnimationRef.current) {
        cancelAnimationFrame(orbitAnimationRef.current);
      }
    };
  }, [isOrbiting]);

  // Função para obter cor do departamento ou gerar uma cor aleatória
  const getDepartmentColor = (departmentName: string): string => {
    if (departmentColors[departmentName]) {
      return departmentColors[departmentName];
    }
    
    // Gerar uma cor aleatória para departamentos não mapeados
    const randomColor = `#${Math.floor(Math.random()*16777215).toString(16)}`;
    departmentColors[departmentName] = randomColor;
    return randomColor;
  };

  // Function to render hierarchical circles
  const renderHierarchicalCircles = () => {
    if (!showHierarchicalCircles) return null;

    return (
      <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 1 }}>
        {/* Strategic Level - Yellow Circle */}
        <div 
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-opacity duration-300"
          style={{ 
            width: '800px',
            height: '800px',
            borderColor: 'rgba(255, 215, 0, 0.2)'
          }}
        >
          <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 text-yellow-500 text-sm">
            Nível Estratégico
          </div>
        </div>

        {/* Tactical Level - Orange Circle */}
        <div 
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-opacity duration-300"
          style={{ 
            width: '500px',
            height: '500px',
            borderColor: 'rgba(255, 140, 0, 0.2)'
          }}
        >
          <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 text-orange-500 text-sm">
            Nível Tático
          </div>
        </div>

        {/* Customer Focus - Inner Circle */}
        <div 
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-opacity duration-300"
          style={{ 
            width: '250px',
            height: '250px',
            borderColor: 'rgba(255, 255, 255, 0.2)'
          }}
        >
          <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 text-white text-sm">
            Foco no Cliente
          </div>
        </div>
      </div>
    );
  };

  // Function to draw connection lines
  const renderConnections = () => {
    if (!showConnections) return null;

    const connections: JSX.Element[] = [];

    // Draw lines from directors to center
    items.filter(item => item.type === 'director').forEach(director => {
      connections.push(
        <line
          key={`director-${director.id}`}
          x1="50%"
          y1="50%"
          x2={director.position.x}
          y2={director.position.y}
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="1"
        />
      );
    });

    // Draw lines from departments to their members
    teamData.departments.forEach(dept => {
      const deptPos = departmentPositions[dept.name];
      if (!deptPos) return;

      // Find leader
      const leader = items.find(item => 
        item.type === 'member' && 
        item.departmentName === dept.name && 
        item.isLeader
      );

      if (leader) {
        // Line from department to leader
        connections.push(
          <line
            key={`dept-${dept.name}-leader`}
            x1={deptPos.x}
            y1={deptPos.y}
            x2={leader.position.x}
            y2={leader.position.y}
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="1"
          />
        );

        // If department is expanded, draw lines to other members
        if (expandedDepartments.includes(dept.name)) {
          const members = items.filter(item => 
            item.type === 'member' && 
            item.departmentName === dept.name && 
            !item.isLeader
          );

          members.forEach(member => {
            connections.push(
              <line
                key={`leader-${member.id}`}
                x1={leader.position.x}
                y1={leader.position.y}
                x2={member.position.x}
                y2={member.position.y}
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="1"
              />
            );
          });
        }
      }
    });

    return (
      <svg className="absolute inset-0 pointer-events-none" style={{ zIndex: 5 }}>
        {connections}
      </svg>
    );
  };

  // Initialize positions
  useEffect(() => {
    const savedPositions = localStorage.getItem('monochromeBubbleViewPositions');
    if (savedPositions) {
      try {
        const parsed = JSON.parse(savedPositions);
        setItems(parsed.items || []);
        setDepartmentPositions(parsed.departmentPositions || {});
        return;
      } catch (e) {
        console.error('Error loading saved positions:', e);
      }
    }

    initializeRandomPositions();
  }, [teamData]);

  // Save positions to localStorage
  useEffect(() => {
    if (items.length > 0) {
      localStorage.setItem('monochromeBubbleViewPositions', JSON.stringify({
        items,
        departmentPositions
      }));
    }
  }, [items, departmentPositions]);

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

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      Object.values(colorfulTimers).forEach(timerId => {
        window.clearTimeout(timerId);
      });
    };
  }, [colorfulTimers]);

  // Initialize random positions
  const initializeRandomPositions = () => {
    const newItems: DraggableItem[] = [];
    const newDepartmentPositions: Record<string, Position> = {};
    
    // Strategic positions (outer circle)
    const strategicRadius = 350;
    const strategicDepartments = ['Recursos Humanos', 'TI', 'Financeiro'];
    
    // Tactical positions (middle circle)
    const tacticalRadius = 200;
    const tacticalDepartments = ['Operacional', 'Licitações / Jurídico'];
    
    // Customer-facing positions (inner circle)
    const customerRadius = 100;
    const customerDepartments = ['Comercial Rancho', 'Diretoria'];

    // Position directors in the inner circle
    teamData.directors.forEach((director, index) => {
      const angle = (index * (360 / teamData.directors.length)) * (Math.PI / 180);
      const x = Math.cos(angle) * customerRadius;
      const y = Math.sin(angle) * customerRadius;
      
      newItems.push({
        id: director.id,
        type: 'director',
        position: { x, y }
      });
    });
    
    // Position departments and their members
    teamData.departments.forEach((department, deptIndex) => {
      let radius = strategicRadius;
      let angleOffset = deptIndex;
      
      if (customerDepartments.includes(department.name)) {
        radius = customerRadius;
      } else if (tacticalDepartments.includes(department.name)) {
        radius = tacticalRadius;
      }
      
      const deptAngle = (angleOffset * (360 / teamData.departments.length)) * (Math.PI / 180);
      const deptX = Math.cos(deptAngle) * radius;
      const deptY = Math.sin(deptAngle) * radius;
      
      newDepartmentPositions[department.name] = { x: deptX, y: deptY };
      
      // Position members around their department
      department.members.forEach((member, memberIndex) => {
        const isLeader = memberIndex === 0;
        const memberRadius = isLeader ? 40 : 60;
        const memberAngle = ((memberIndex * (360 / department.members.length)) + (Math.random() * 20 - 10)) * (Math.PI / 180);
        const memberX = deptX + Math.cos(memberAngle) * memberRadius;
        const memberY = deptY + Math.sin(memberAngle) * memberRadius;
        
        newItems.push({
          id: member.id,
          type: 'member',
          departmentName: department.name,
          position: { x: memberX, y: memberY },
          isLeader
        });
      });
    });
    
    setItems(newItems);
    setDepartmentPositions(newDepartmentPositions);
    setExpandedDepartments([]);
    setColorfulDepartments([]);
    
    Object.values(colorfulTimers).forEach(timerId => {
      window.clearTimeout(timerId);
    });
    setColorfulTimers({});
  };

  // Handle drag stop
  const handleDragStop = (id: string, type: 'director' | 'member', newPosition: Position) => {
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
          
          if (distance < 60) {
            const currentDept = items.find(item => item.id === id)?.departmentName;
            
            if (currentDept !== deptName) {
              const updatedItemsWithDept = updatedItems.map(item => {
                if (item.id === id) {
                  return { ...item, departmentName: deptName };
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

  // Toggle department expansion
  const toggleDepartment = (departmentName: string) => {
    if (expandedDepartments.includes(departmentName)) {
      setExpandedDepartments(expandedDepartments.filter(d => d !== departmentName));
      setColorfulDepartments(colorfulDepartments.filter(d => d !== departmentName));
      
      if (colorfulTimers[departmentName]) {
        window.clearTimeout(colorfulTimers[departmentName]);
        const newTimers = { ...colorfulTimers };
        delete newTimers[departmentName];
        setColorfulTimers(newTimers);
      }
    } else {
      setExpandedDepartments([...expandedDepartments, departmentName]);
      
      if (colorfulTimers[departmentName]) {
        window.clearTimeout(colorfulTimers[departmentName]);
      }
      
      const timerId = window.setTimeout(() => {
        setColorfulDepartments(prev => [...prev, departmentName]);
        
        setColorfulTimers(prev => {
          const newTimers = { ...prev };
          delete newTimers[departmentName];
          return newTimers;
        });
      }, 3000);
      
      setColorfulTimers(prev => ({
        ...prev,
        [departmentName]: timerId
      }));
    }
  };

  // Find member by ID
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
    <div className="w-full h-[calc(100vh-120px)] relative overflow-hidden" ref={containerRef}>
      <TransformWrapper
        initialScale={1}
        minScale={0.5}
        maxScale={2}
        centerOnInit={true}
        disabled={isAnimating || isCtrlPressed || isOrbiting}
      >
        {({ zoomIn, zoomOut, resetTransform }) => (
          <>
            <div className="fixed bottom-4 right-4 flex gap-2 z-50">
              <button
                onClick={() => setIsOrbiting(!isOrbiting)}
                className={`${
                  isOrbiting ? 'bg-white text-black' : 'bg-orange-500 text-white'
                } p-2 rounded-full hover:bg-orange-600 transition-colors`}
                title={isOrbiting ? 'Parar Animação' : 'Iniciar Animação'}
              >
                {isOrbiting ? <Pause size={24} /> : <Play size={24} />}
              </button>
              <button
                onClick={() => setShowHierarchicalCircles(!showHierarchicalCircles)}
                className={`${
                  showHierarchicalCircles ? 'bg-white text-black' : 'bg-orange-500 text-white'
                } p-2 rounded-full hover:bg-orange-600 transition-colors`}
                title={showHierarchicalCircles ? 'Ocultar Níveis' : 'Mostrar Níveis'}
              >
                <Circle size={24} />
              </button>
              <button
                onClick={() => setShowConnections(!showConnections)}
                className={`${
                  showConnections ? 'bg-white text-black' : 'bg-orange-500 text-white'
                } p-2 rounded-full hover:bg-orange-600 transition-colors`}
                title="Mostrar/Ocultar Conexões"
              >
                <GitBranch size={24} />
              </button>
              <button
                onClick={initializeRandomPositions}
                className="bg-orange-500 text-white p-2 rounded-full hover:bg-orange-600 transition-colors"
                title="Reorganizar bolhas"
              >
                <RefreshCw size={24} />
              </button>
              <button
                onClick={() => zoomIn()}
                className="bg-orange-500 text-white p-2 rounded-full hover:bg-orange-600 transition-colors"
                title="Aumentar Zoom"
              >
                <ZoomIn size={24} />
              </button>
              <button
                onClick={() => zoomOut()}
                className="bg-orange-500 text-white p-2 rounded-full hover:bg-orange-600 transition-colors"
                title="Diminuir Zoom"
              >
                <ZoomOut size={24} />
              </button>
              <button
                onClick={() => resetTransform()}
                className="bg-orange-500 text-white p-2 rounded-full hover:bg-orange-600 transition-colors"
                title="Resetar Zoom"
              >
                <Maximize size={24} />
              </button>
            </div>
            
            {showHelp && (
              <div className="fixed top-20 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-70 text-white p-4 rounded-lg z-50 max-w-md text-center">
                <p className="mb-2">Clique nos líderes de departamento para ver os membros da equipe!</p>
                <p className="mb-2">Segure a tecla <kbd className="px-2 py-1 bg-gray-700 rounded">Ctrl</kbd> para fixar a tela e mover as bolhas livremente.</p>
                <button 
                  onClick={() => setShowHelp(false)}
                  className="bg-orange-500 text-white px-4 py-1 rounded-md hover:bg-orange-600 transition-colors text-sm"
                >
                  Entendi
                </button>
              </div>
            )}
            
            <TransformComponent wrapperClass="!w-full !h-full" contentClass="!w-full !h-full">
              <div className="w-full h-full bg-[#1a1a1a] relative flex items-center justify-center">
                {/* Background grid */}
                <div 
                  className="absolute inset-0"
                  style={{
                    backgroundImage: 'radial-gradient(circle, rgba(255, 255, 255, 0.05) 1px, transparent 1px)',
                    backgroundSize: '50px 50px',
                    backgroundPosition: 'center',
                    animation: 'bubbleBackground 60s linear infinite'
                  }}
                />

                {/* Hierarchical circles */}
                {renderHierarchicalCircles()}

                {/* Connection lines */}
                {renderConnections()}

                {/* Title */}
                <h1 className="text-4xl font-bold text-white text-center absolute top-4 left-0 right-0">
                  NOSSA EQUIPE
                </h1>

                {/* Central circle for directors */}
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full bg-white bg-opacity-5 border border-white border-opacity-20 flex items-center justify-center">
                  <div className="text-white text-sm font-bold">Diretoria</div>
                </div>

                {/* Departments */}
                {Object.entries(departmentPositions).map(([deptName, position]) => {
                  const departmentColor = getDepartmentColor(deptName);
                  const isColorful = isDepartmentColorful(deptName);
                  const isColoring = expandedDepartments.includes(deptName) && 
                                   !colorfulDepartments.includes(deptName) &&
                                   !!colorfulTimers[deptName];
                  
                  return (
                    <Draggable
                      key={`dept-${deptName}`}
                      position={position}
                      onStop={(e, data) => {
                        const newPos = { x: data.x, y: data.y };
                        setDepartmentPositions(prev => ({
                          ...prev,
                          [deptName]: newPos
                        }));
                      }}
                      disabled={!canEdit || isAnimating || isOrbiting}
                    >
                      <div 
                        className="absolute cursor-move"
                        style={{ 
                          width: '100px', 
                          height: '100px',
                          transform: 'translate(-50%, -50%)',
                          zIndex: 10
                        }}
                      >
                        <div 
                          className="w-full h-full rounded-full flex items-center justify-center"
                          style={{ 
                            backgroundColor: isColorful ? `${departmentColor}20` : 'rgba(255, 255, 255, 0.05)',
                            border: isColorful ? `1px solid ${departmentColor}` : '1px solid rgba(255, 255, 255, 0.2)',
                            transition: 'all 0.5s ease',
                            animation: isAnimating ? 'floatBubble 5s ease-in-out infinite' : 'none'
                          }}
                        >
                          <div className="text-white text-sm font-medium text-center px-2">
                            {deptName}
                            
                            {teamData.departments.find(d => d.name === deptName)?.whatsappGroup && (
                              <a
                                href={teamData.departments.find(d => d.name === deptName)?.whatsappGroup}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block mt-1 text-green-400 hover:text-green-300"
                              >
                                Grupo
                              </a>
                            )}
                          </div>
                        </div>
                        
                        {isColoring && (
                          <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center pointer-events-none">
                            <div className="w-full h-full absolute bg-black bg-opacity-30 rounded-full animate-pulse"></div>
                            <div className="text-white text-xs">3s</div>
                          </div>
                        )}
                      </div>
                    </Draggable>
                  );
                })}
                
                {/* Members and directors */}
                {items.map(item => {
                  const member = findMemberById(item.id);
                  if (!member) return null;
                  
                  const isVisible = item.type === 'director' || 
                                   item.isLeader || 
                                   (item.departmentName && expandedDepartments.includes(item.departmentName));
                  
                  if (!isVisible) return null;
                  
                  const departmentColor = item.type === 'director' 
                    ? getDepartmentColor('Diretoria')
                    : getDepartmentColor(item.departmentName || member.department);
                  
                  const isColorful = item.departmentName && isDepartmentColorful(item.departmentName);
                  
                  return (
                    <Draggable
                      key={item.id}
                      position={item.position}
                      onStop={(e, data) => {
                        const newPos = { x: data.x, y: data.y };
                        handleDragStop(item.id, item.type, newPos);
                      }}
                      disabled={isAnimating || isOrbiting}
                    >
                      <div 
                        className="absolute cursor-move orbital-element"
                        style={{ 
                          transform: 'translate(-50%, -50%)',
                          zIndex: item.type === 'director' ? 30 : (item.isLeader ? 20 : 15),
                          animation: isAnimating ? `floatBubble ${2 + Math.random() * 3}s ease-in-out infinite` : 'none',
                          animationDelay: `${Math.random() * 2}s`,
                          transition: isOrbiting ? 'none' : 'transform 0.3s cubic-bezier(0.25, 0.1, 0.25, 1)'
                        }}
                      >
                        <MonochromeMemberBubble 
                          member={member} 
                          onUpdate={onUpdateMember}
                          canEdit={canEdit}
                          color={departmentColor}
                          isDirector={item.type === 'director'}
                          isLeader={!!item.isLeader}
                          departmentName={item.departmentName}
                          onToggleDepartment={toggleDepartment}
                          isExpanded={item.departmentName ? expandedDepartments.includes(item.departmentName) : false}
                          isColorful={isColorful}
                          size={item.type === 'director' ? 'medium' : (item.isLeader ? 'medium' : 'small')}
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
          50% { transform: translate(calc(-50% + ${Math.random() * 10 - 5}px), calc(-50% + ${Math.random() * 10 - 5}px)); }
          100% { transform: translate(-50%, -50%); }
        }
        
        @keyframes bubbleBackground {
          0% { background-position: 0 0; }
          100% { background-position: 100px 100px; }
        }
        
        .orbital-element {
          transition: transform 0.3s cubic-bezier(0.25, 0.1, 0.25, 1);
        }

        .orbital-animation {
          transition: all 0.5s ease;
        }
      `}</style>
    </div>
  );
};