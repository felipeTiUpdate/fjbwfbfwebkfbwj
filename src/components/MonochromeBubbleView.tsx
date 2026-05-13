import React, { useMemo, useState } from 'react';
import { TeamData, TeamMember } from '../types';
import { MonochromeMemberBubble } from './MonochromeMemberBubble';
import { ArrowLeft, Play, Pause, ZoomIn, ZoomOut, Maximize, Eye, EyeOff } from 'lucide-react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';

interface DepartmentCard {
  name: string;
  memberCount: number;
  whatsappGroup?: string;
}

interface MonochromeBubbleViewProps {
  teamData: TeamData;
  onUpdateMember: (member: TeamMember) => void;
  onUpdateDepartmentWhatsApp: (departmentName: string, whatsappLink: string) => void;
  canEdit: boolean;
}

const LEVEL_ORDER = ['Estratégico', 'Tático', 'Operacional'] as const;

const normalizeText = (value: string) =>
  value.normalize('NFD').replace(/[\u0000-\u001F\u007F]|[\u0300-\u036f]/g, '');

const normalizeLevel = (level?: string | null): TeamMember['level'] => {
  if (!level) return 'Operacional';
  const sanitized = normalizeText(level).toLowerCase();
  if (sanitized.startsWith('estrat')) return 'Estratégico';
  if (sanitized.startsWith('tat') || sanitized.startsWith('tát')) return 'Tático';
  return 'Operacional';
};

const RING_RADII: Record<string, number> = {
  Estratégico: 180,
  Tático: 280,
  Operacional: 380
};

// Orbit speed per level (seconds for a full rotation) — inner rings faster
const ORBIT_DURATION: Record<string, number> = {
  Estratégico: 30,
  Tático: 45,
  Operacional: 60
};

const DIRECTOR_ORBIT_DURATION = 20;

export const MonochromeBubbleView: React.FC<MonochromeBubbleViewProps> = ({
  teamData,
  onUpdateMember,
  onUpdateDepartmentWhatsApp,
  canEdit
}) => {
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null);
  const [showLevels, setShowLevels] = useState(true);
  const [isOrbiting, setIsOrbiting] = useState(false);

  const departmentCards: DepartmentCard[] = useMemo(
    () =>
      teamData.departments.map((department) => ({
        name: department.name,
        memberCount: department.members.length,
        whatsappGroup: department.whatsappGroup
      })),
    [teamData.departments]
  );

  const selectedDepartmentData = useMemo(() => {
    if (!selectedDepartment) return null;
    return teamData.departments.find(dept => dept.name === selectedDepartment) || null;
  }, [teamData.departments, selectedDepartment]);

  const membersByLevel = useMemo(() => {
    if (!selectedDepartmentData) return null;
    const result: Record<string, TeamMember[]> = {
      'Estratégico': [],
      'Tático': [],
      'Operacional': []
    };

    selectedDepartmentData.members.forEach(member => {
      const level = normalizeLevel(member.level);
      if (level) result[level].push(member);
    });

    return result;
  }, [selectedDepartmentData]);

  const renderOrbitRing = (level: string) => {
    if (!membersByLevel) return null;
    const members = membersByLevel[level];
    if (!members?.length) return null;

    const radius = RING_RADII[level];
    const duration = ORBIT_DURATION[level];

    return (
      <div
        key={level}
        className="absolute"
        style={{
          width: radius * 2,
          height: radius * 2,
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          animation: isOrbiting ? `orbitSpin ${duration}s linear infinite` : 'none',
        }}
      >
        {members.map((member: TeamMember, index: number) => {
          const angle = (index / members.length) * 360 - 90;
          const rad = (angle * Math.PI) / 180;
          const x = radius + Math.cos(rad) * radius;
          const y = radius + Math.sin(rad) * radius;

          return (
            <div
              key={member.id}
              className="absolute"
              style={{
                left: x,
                top: y,
                transform: 'translate(-50%, -50%)',
                animation: isOrbiting ? `orbitCounterSpin ${duration}s linear infinite` : 'none',
              }}
            >
              <MonochromeMemberBubble
                member={member}
                onUpdate={onUpdateMember}
                canEdit={canEdit}
                color="rgba(255,255,255,0.8)"
                isDirector={false}
                isLeader={false}
              />
            </div>
          );
        })}
      </div>
    );
  };

  const renderDirectors = () => {
    if (!teamData.directors.length) return null;
    const count = teamData.directors.length;
    const directorRadius = 70;

    return (
      <div
        className="absolute"
        style={{
          width: directorRadius * 2,
          height: directorRadius * 2,
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          animation: isOrbiting ? `orbitSpin ${DIRECTOR_ORBIT_DURATION}s linear infinite reverse` : 'none',
          zIndex: 11,
        }}
      >
        {teamData.directors.map((director: TeamMember, index: number) => {
          const angle = (index / count) * 360 - 90;
          const rad = (angle * Math.PI) / 180;
          const x = directorRadius + Math.cos(rad) * directorRadius;
          const y = directorRadius + Math.sin(rad) * directorRadius;

          return (
            <div
              key={director.id}
              className="absolute"
              style={{
                left: x,
                top: y,
                transform: 'translate(-50%, -50%)',
                animation: isOrbiting ? `orbitCounterSpin ${DIRECTOR_ORBIT_DURATION}s linear infinite reverse` : 'none',
              }}
            >
              <MonochromeMemberBubble
                member={director}
                onUpdate={onUpdateMember}
                canEdit={canEdit}
                color="#FF7A00"
                isDirector
                isLeader={false}
                showPhoto={true}
                size="large"
              />
            </div>
          );
        })}
      </div>
    );
  };

  const renderLevelOutlines = () => {
    if (!showLevels || !membersByLevel) return null;
    return (
      <div className="absolute inset-0 pointer-events-none">
        {LEVEL_ORDER.map(level => {
          const members = membersByLevel[level] || [];
          if (!members.length) return null;

          return (
            <div
              key={level}
              className="absolute rounded-full border border-white/10"
              style={{
                width: RING_RADII[level] * 2,
                height: RING_RADII[level] * 2,
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)'
              }}
            >
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[11px] tracking-[0.3em] text-white/50 uppercase whitespace-nowrap">
                {level} ({members.length})
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="relative min-h-screen monochrome-background text-white overflow-hidden">

      {!selectedDepartment && (
        <div className="relative z-10 max-w-6xl mx-auto px-6 pt-20 pb-16">
          <h1 className="text-center text-4xl font-bold tracking-[0.4em] mb-4">VISÃO P&B</h1>
          <p className="text-center text-gray-300 mb-12">Selecione um setor para abrir a órbita monocromática organizada por nível.</p>
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {departmentCards.map(department => (
              <button
                key={department.name}
                onClick={() => setSelectedDepartment(department.name)}
                className="group rounded-2xl border border-white/10 bg-white/5 p-6 text-left transition hover:border-white/35 hover:bg-white/10"
              >
                <div className="text-xs uppercase tracking-[0.3em] text-gray-400">Setor</div>
                <div className="text-2xl font-semibold mt-2">{department.name}</div>
                <div className="text-sm text-gray-400 mt-4">{department.memberCount} colaboradores</div>
                {department.whatsappGroup && (
                  <div className="text-xs text-green-400 mt-3">Grupo disponível</div>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedDepartment && selectedDepartmentData && membersByLevel && (
        <div className="relative z-10 w-full h-screen">
          {/* Back button - top left */}
          <button
            onClick={() => { setSelectedDepartment(null); setIsOrbiting(false); }}
            className="fixed top-4 left-4 z-[55] inline-flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-gray-300 hover:text-white bg-black/50 px-3 py-2 rounded-full"
          >
            <ArrowLeft size={16} /> Voltar aos setores
          </button>

          {/* Title - top center */}
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[55] text-center pointer-events-none">
            <div className="text-[10px] uppercase tracking-[0.3em] text-gray-400">Setor</div>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-[0.2em] drop-shadow-lg">{selectedDepartmentData.name}</h2>
          </div>

          <TransformWrapper
            initialScale={1}
            minScale={0.3}
            maxScale={3}
            centerOnInit={true}
            disabled={isOrbiting}
          >
            {({ zoomIn, zoomOut, resetTransform }) => (
              <>
                {/* Bottom-right toolbar - same style as Orbita */}
                <div className="fixed bottom-4 right-4 flex gap-2 z-50">
                  <button
                    onClick={() => setIsOrbiting(prev => !prev)}
                    className={`${
                      isOrbiting ? 'bg-white text-black' : 'bg-orange-500 text-white'
                    } p-2 rounded-full hover:bg-orange-600 transition-colors`}
                    title={isOrbiting ? 'Parar Animação' : 'Iniciar Animação'}
                  >
                    {isOrbiting ? <Pause size={24} /> : <Play size={24} />}
                  </button>
                  <button
                    onClick={() => setShowLevels(prev => !prev)}
                    className={`${
                      showLevels ? 'bg-white text-black' : 'bg-orange-500 text-white'
                    } p-2 rounded-full hover:bg-orange-600 transition-colors`}
                    title={showLevels ? 'Ocultar níveis' : 'Mostrar níveis'}
                  >
                    {showLevels ? <EyeOff size={24} /> : <Eye size={24} />}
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

                <TransformComponent wrapperClass="!w-full !h-full" contentClass="!w-full !h-full">
                  <div className="w-full h-full relative flex items-center justify-center">
                    {/* Central circle */}
                    <div
                      className="absolute rounded-full border border-white/20 bg-black/40 flex items-center justify-center z-10"
                      style={{
                        width: 160,
                        height: 160,
                        left: '50%',
                        top: '50%',
                        transform: 'translate(-50%, -50%)'
                      }}
                    >
                      <div className="text-center px-2">
                        <div className="text-[10px] uppercase tracking-[0.2em] text-gray-400">Diretoria</div>
                        <div className="text-lg font-semibold">{teamData.directors.length} líderes</div>
                      </div>
                    </div>

                    {renderDirectors()}
                    {renderLevelOutlines()}
                    {LEVEL_ORDER.map(level => (
                      <React.Fragment key={level}>
                        {renderOrbitRing(level)}
                      </React.Fragment>
                    ))}
                  </div>
                </TransformComponent>
              </>
            )}
          </TransformWrapper>
        </div>
      )}

      <style>{`
        @keyframes orbitSpin {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
        @keyframes orbitCounterSpin {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(-360deg); }
        }
      `}</style>
    </div>
  );
};
