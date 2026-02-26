import React, { useRef, useState, useEffect } from 'react';
import { TeamData, TeamMember } from '../types';
import { TeamMemberBubble } from './TeamMemberBubble';
import { ZoomIn, ZoomOut, Maximize, RefreshCw, Play, Pause } from 'lucide-react';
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

          // Different orbital speeds for variety
          const speed = 0.002;

          // Calculate new position
          const newAngle = currentAngle + speed;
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

  // Initialize positions
  useEffect(() => {
    const savedPositions = localStorage.getItem('bubbleViewPositions');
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
      localStorage.setItem('bubbleViewPositions', JSON.stringify({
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

  // Initialize random positions
  const initializeRandomPositions = () => {
    const newItems: DraggableItem[] = [];
    const newDepartmentPositions: Record<string, Position> = {};
    
    // Position directors in a circle around the center
    teamData.directors.forEach((director, index) => {
      const angle = (index * (360 / teamData.directors.length)) * (Math.PI / 180);
      const radius = 150;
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
      
      const radius = 300;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      
      newDepartmentPositions[department.name] = { x, y };
      
      // Position members around their department
      department.members.forEach((member, memberIndex) => {
        const memberCount = department.members.length;
        const memberAngle = ((memberIndex * (360 / memberCount)) + (Math.random() * 20 - 10)) * (Math.PI / 180);
        const memberRadius = 100;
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
                onClick={initializeRandomPositions}
                className="bg-orange-500 text-white p-2 rounded-full hover:bg-orange-600 transition-colors"
                title="Reorganizar"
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
                <p className="mb-2">Arraste as pessoas para movê-las entre departamentos!</p>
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
                <div 
                  className="absolute inset-0"
                  style={{
                    backgroundImage: 'radial-gradient(circle, rgba(128, 0, 128, 0.1) 1px, transparent 1px)',
                    backgroundSize: '50px 50px',
                    backgroundPosition: 'center',
                    animation: 'bubbleBackground 60s linear infinite'
                  }}
                />
                
                <h1 className="text-4xl font-bold text-white text-center absolute top-4 left-0 right-0">NOSSA EQUIPE</h1>
                
                {/* Círculo central para a diretoria */}
                <div className="relative w-48 h-48 rounded-full bg-orange-500 bg-opacity-20 border-2 border-orange-500 flex items-center justify-center">
                  <div className="text-white text-xl font-bold">Diretoria</div>
                </div>
                
                {/* Departamentos */}
                {Object.entries(departmentPositions).map(([deptName, position]) => {
                  const departmentColor = getDepartmentColor(deptName);
                  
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
                          width: '120px', 
                          height: '120px',
                          transform: 'translate(-50%, -50%)',
                          zIndex: 10
                        }}
                      >
                        <div 
                          className="w-full h-full rounded-full flex items-center justify-center"
                          style={{ 
                            backgroundColor: `${departmentColor}20`,
                            border: `2px solid ${departmentColor}`,
                            boxShadow: `0 0 20px ${departmentColor}40`,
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
                      </div>
                    </Draggable>
                  );
                })}
                
                {/* Membros e diretores */}
                {items.map(item => {
                  const member = findMemberById(item.id);
                  if (!member) return null;
                  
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
                      disabled={isAnimating || isOrbiting}
                    >
                      <div 
                        className="absolute cursor-move orbital-element"
                        style={{ 
                          transform: 'translate(-50%, -50%)',
                          zIndex: 20,
                          animation: isAnimating ? `floatBubble ${2 + Math.random() * 3}s ease-in-out infinite` : 'none',
                          animationDelay: `${Math.random() * 2}s`,
                          transition: isOrbiting ? 'none' : 'transform 0.3s cubic-bezier(0.25, 0.1, 0.25, 1)'
                        }}
                      >
                        <TeamMemberBubble 
                          member={member} 
                          onUpdate={onUpdateMember}
                          canEdit={canEdit}
                          color={departmentColor}
                          size={item.type === 'director' ? 'medium' : 'small'}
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
        
        @keyframes bubbleBackground {
          0% { background-position: 0 0; }
          100% { background-position: 100px 100px; }
        }
        
        .orbital-element {
          transition: transform 0.3s cubic-bezier(0.25, 0.1, 0.25, 1);
        }
      `}</style>
    </div>
  );
};