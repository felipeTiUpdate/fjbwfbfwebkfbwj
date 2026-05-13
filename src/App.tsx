import React, { useState, useEffect, useRef } from 'react';
import { TeamMember, TeamData } from './types';
import { TeamMemberCard } from './components/TeamMemberCard';
import { AuthButton } from './components/AuthButton';
import { LoginModal } from './components/LoginModal';
import { useAuth, AuthProvider } from './contexts/AuthContext';
import { Users, Edit2, Grid, Circle, FileText, CreditCard, Settings, LogOut } from 'lucide-react';
import { Toaster } from 'react-hot-toast';
import toast from 'react-hot-toast';
import { fetchTeamData, updateTeamMember, updateDepartmentWhatsApp, updateDepartmentName } from './lib/api';
import { syncConvenia } from './lib/sync-services';
import { BubbleView } from './components/BubbleView';
import { MonochromeBubbleView } from './components/MonochromeBubbleView';
import { TeamManagement } from './components/TeamManagement';
import { BusinessCardView } from './components/BusinessCardView';
import { IntegrationsMenu } from './components/IntegrationsMenu';
import { DepartmentChart } from './components/DepartmentChart';
import { SpaceBackground } from './components/SpaceBackground';
import { HexagonBackground } from './components/HexagonBackground';
import { AnimatePresence, motion } from 'framer-motion';

const CACHE_KEY = 'orb-tree-team-data-v2';

const LEVEL_PRIORITY: Record<string, number> = { 'Estratégico': 0, 'Tático': 1, 'Operacional': 2 };

const normalizeLevel = (level?: string | null): string => {
  if (!level) return 'Operacional';
  const s = level.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (s.startsWith('estrat')) return 'Estratégico';
  if (s.startsWith('tat')) return 'Tático';
  return 'Operacional';
};

const sortByLevel = (members: TeamMember[]) =>
  [...members].sort((a, b) => (LEVEL_PRIORITY[normalizeLevel(a.level)] ?? 2) - (LEVEL_PRIORITY[normalizeLevel(b.level)] ?? 2));

// Known placeholder IDs from old initialTeamData — filter these out of cache
const PLACEHOLDER_IDS = new Set([
  '018e6cc0-4f42-7777-8888-d50d9f48c3e1',
  '018e6cc0-4f42-7777-8888-d50d9f48c3e2',
  '018e6cc0-4f42-7777-8888-d50d9f48c3e3',
  '018e6cc0-4f42-7777-8888-d50d9f48c3e4',
  '018e6cc0-4f42-7777-8888-d50d9f48c3e5',
  '018e6cc0-4f42-7777-8888-d50d9f48c3e6',
  '018e6cc0-4f42-7777-8888-d50d9f48c3e8',
  '018e6cc0-4f42-7777-8888-d50d9f48c3e9',
  '018e6cc0-4f42-7777-8888-d50d9f48c3f0',
  '018e6cc0-4f42-7777-8888-d50d9f48c3f1',
  '018e6cc0-4f42-7777-8888-d50d9f48c3f2',
  '018e6cc0-4f42-7777-8888-d50d9f48c3f3',
  '018e6cc0-4f42-7777-8888-d50d9f48c3f4',
  '018e6cc0-4f42-7777-8888-d50d9f48c3f5',
  '018e6cc0-4f42-7777-8888-d50d9f48c3f6',
  '018e6cc0-4f42-7777-8888-d50d9f48c3f7',
]);

const getCachedData = (): TeamData | null => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as TeamData;
    // Strip out old placeholder entries from cached data
    data.directors = data.directors.filter(d => !PLACEHOLDER_IDS.has(d.id));
    data.departments = data.departments.map(dept => ({
      ...dept,
      members: dept.members.filter(m => !PLACEHOLDER_IDS.has(m.id))
    }));
    return data;
  } catch { /* ignore */ }
  return null;
};

const stripPlaceholders = (data: TeamData): TeamData => ({
  directors: data.directors.filter(d => !PLACEHOLDER_IDS.has(d.id)),
  departments: data.departments.map(dept => ({
    ...dept,
    members: dept.members.filter(m => !PLACEHOLDER_IDS.has(m.id))
  }))
});

const setCachedData = (data: TeamData) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch { /* ignore */ }
};

function AppContent() {
  const { user, logout, isLoading: authLoading } = useAuth();
  const [showLoginModal, setShowLoginModal] = useState(false);
  
  // Load from cache instantly — no loading screen on revisit
  const cached = getCachedData();
  const emptyData: TeamData = { directors: [], departments: [] };
  const [teamData, setTeamData] = useState<TeamData>(cached || emptyData);
  const [isLoading, setIsLoading] = useState(!cached && !!user); // only show loading if no cache and user logged in
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'map' | 'bubble' | 'monochrome' | 'card'>('map');
  const [showManagement, setShowManagement] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null);
  const didInit = useRef(false);

  // Persist teamData to cache whenever it changes (only if user is logged in)
  useEffect(() => {
    if (user && teamData && (teamData.directors.length > 0 || teamData.departments.length > 0)) {
      setCachedData(teamData);
    }
  }, [teamData, user]);

  // Carregar dados quando o usuário mudar
  useEffect(() => {
    if (!user) {
      setTeamData(emptyData);
      setIsLoading(false);
      return;
    }

    const loadUserData = async () => {
      setIsLoading(true);
      try {
        const dbTeamData = await fetchTeamData(user.uid);

        if (dbTeamData) {
          console.log(`[App] Dados carregados: ${dbTeamData.directors.length} diretores, ${dbTeamData.departments.length} departamentos`);
          setTeamData(stripPlaceholders(dbTeamData));
          console.log('[App] Dados aplicados ao estado');
        } else {
          console.log('[App] Nenhum dado retornado do Firestore');
          // Novo usuário - começar com dados vazios
          setTeamData(emptyData);
        }
      } catch (error) {
        console.warn('Falha ao carregar dados:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadUserData();
  }, [user]);

  // Loading timeout
  useEffect(() => {
    if (!isLoading) return;
    const timeoutId = window.setTimeout(() => {
      setLoadingError('Carregamento está demorando. Deseja usar dados em cache?');
    }, 8000);
    return () => window.clearTimeout(timeoutId);
  }, [isLoading]);

  const useCachedData = () => {
    const c = getCachedData();
    if (c) setTeamData(c);
    setIsLoading(false);
    setLoadingError(null);
  };

  const handleUpdateMember = async (updatedMember: TeamMember) => {
    if (!user) return;

    const success = await updateTeamMember(updatedMember, user.uid);
    if (!success) {
      toast.error(`Falha ao atualizar ${updatedMember.name}`);
      return;
    }

    setTeamData(prev => ({
      directors: prev.directors.map(d => d.id === updatedMember.id ? updatedMember : d),
      departments: prev.departments.map(dept => ({
        ...dept,
        members: dept.members.map(m => m.id === updatedMember.id ? updatedMember : m)
      }))
    }));
    toast.success(`${updatedMember.name} atualizado`);
  };

  const handleUpdateDepartmentWhatsApp = async (departmentName: string, whatsappLink: string) => {
    if (!user) return;
    const success = await updateDepartmentWhatsApp(departmentName, whatsappLink, user.uid);
    if (!success) {
      toast.error(`Falha ao atualizar WhatsApp de ${departmentName}`);
      return;
    }
    setTeamData(prev => ({
      ...prev,
      departments: prev.departments.map(dept =>
        dept.name === departmentName ? { ...dept, whatsappGroup: whatsappLink } : dept
      )
    }));
    toast.success(`WhatsApp de ${departmentName} atualizado`);
  };

  const handleUpdateDepartmentName = async (oldName: string, newName: string) => {
    if (!user) return;
    const success = await updateDepartmentName(oldName, newName, user.uid);
    if (!success) {
      toast.error(`Falha ao renomear ${oldName}`);
      return;
    }
    setTeamData(prev => ({
      ...prev,
      departments: prev.departments.map(dept =>
        dept.name === oldName ? { ...dept, name: newName } : dept
      )
    }));
    toast.success(`Departamento renomeado para ${newName}`);
  };

  const handleSyncConvenia = async () => {
    setIsSyncing(true);
    const t = toast.loading('Sincronizando Convenia...');
    try {
      if (!user) throw new Error('Usuário não autenticado');
      const result = await syncConvenia(user.uid);
      toast.dismiss(t);
      toast.success(result.message);
      console.log('[App] Sincronização concluída, buscando dados atualizados...');
      const fresh = await fetchTeamData(user.uid);
      if (fresh) {
        console.log(`[App] Dados atualizados após sync: ${fresh.directors.length} diretores, ${fresh.departments.length} departamentos`);
        setTeamData(stripPlaceholders(fresh));
        console.log('[App] Dados atualizados aplicados');
      } else {
        console.log('[App] fetchTeamData retornou null após sync');
      }
    } catch (err: any) {
      toast.dismiss(t);
      toast.error(err.message || 'Erro ao sincronizar Convenia');
      console.error('[App] Erro na sincronização:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDepartmentClick = (departmentName: string) => {
    setSelectedDepartment(departmentName);
  };

  const renderMainChart = () => {
    const sortedDepartments = [...teamData.departments];

    return (
      <motion.div
        key="main-chart"
        initial={{ opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="pt-20 pb-12 px-4 relative"
      >
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="relative flex flex-col items-center mb-14"
        >
          <h1 className="text-4xl md:text-5xl font-bold text-white text-center tracking-[0.2em]">NOSSA EQUIPE</h1>
          <div className="mt-4 h-[2px] w-40 bg-gradient-to-r from-transparent via-orange-400 to-transparent" />
        </motion.div>

        <motion.div
          className="flex justify-center gap-8 mb-12 relative items-center"
          initial="hidden"
          animate="visible"
          variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.12, delayChildren: 0.2 } } }}
        >
          {teamData.directors
            .filter(director => director.id)
            .map((director, index, array) => (
              <motion.div
                key={director.id}
                className="relative flex items-center"
                variants={{ hidden: { opacity: 0, scale: 0.85, y: 12 }, visible: { opacity: 1, scale: 1, y: 0 } }}
                transition={{ type: 'spring', stiffness: 200, damping: 18 }}
              >
                <TeamMemberCard member={director} onUpdate={handleUpdateMember} canEdit={!!user} />
                {/* Connector entre diretores */}
                {index < array.length - 1 && (
                  <div className="connector-h absolute right-[-32px] top-1/2 -translate-y-1/2" style={{ width: 32 }} />
                )}
              </motion.div>
            ))}
        </motion.div>

        <div className="overflow-x-auto">
          <motion.div
            className="flex justify-center items-start gap-16 relative min-w-max px-8"
            initial="hidden"
            animate="visible"
            variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08, delayChildren: 0.5 } } }}
          >
            <div className="connector-h absolute top-0 left-8 right-8" />

            {sortedDepartments.map((department) => (
              <motion.div
                key={department.name}
                className="flex flex-col items-center relative min-w-[200px] cursor-pointer"
                onClick={() => handleDepartmentClick(department.name)}
                variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
                whileHover={{ y: -3 }}
              >
                <div className="connector-v h-4" />

                <div className="group relative flex flex-col items-center">
                  <h2 className="text-white text-sm font-medium text-center hover:text-orange-400 whitespace-nowrap">
                    {department.name}
                  </h2>

                  <div className="flex items-center gap-1 mt-1 mb-3 h-4">
                    {!!user && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const newName = prompt('Novo nome:', department.name);
                          if (newName && newName !== department.name) handleUpdateDepartmentName(department.name, newName);
                        }}
                        className="text-gray-500 hover:text-orange-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Edit2 size={14} />
                      </button>
                    )}

                    {department.whatsappGroup ? (
                      <a
                        href={department.whatsappGroup}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-green-500 hover:text-green-400"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Users size={16} />
                      </a>
                    ) : !!user ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const link = prompt('Link do grupo WhatsApp:');
                          if (link) handleUpdateDepartmentWhatsApp(department.name, link);
                        }}
                        className="text-gray-500 hover:text-green-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Users size={16} />
                      </button>
                    ) : null}
                  </div>
                </div>

                        <div className="flex flex-col gap-4">
                  {sortByLevel(department.members)
                    .filter(member => member.id)
                    .map((member, index) => (
                      <motion.div
                        key={member.id || `member-${index}`}
                        className="relative"
                        variants={{ hidden: { opacity: 0, scale: 0.9 }, visible: { opacity: 1, scale: 1 } }}
                        transition={{ duration: 0.35, delay: index * 0.04 }}
                      >
                        <TeamMemberCard member={member} onUpdate={handleUpdateMember} canEdit={!!user} />
                        {index < department.members.length - 1 && (
                          <div className="connector-v absolute bottom-[-16px] left-1/2 h-4 -translate-x-1/2" />
                        )}
                      </motion.div>
                    ))}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </motion.div>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <SpaceBackground />
        <HexagonBackground />
        <div className="text-white text-xl flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orange-500 mb-4"></div>
          <p>Carregando...</p>
          {loadingError && (
            <div className="mt-6 text-center">
              <p className="text-red-400 mb-2">{loadingError}</p>
              <button
                onClick={useCachedData}
                className="bg-orange-500 text-white px-4 py-2 rounded-md hover:bg-orange-600 transition-colors"
              >
                Usar dados em cache
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <SpaceBackground />
      <HexagonBackground />
      <Toaster
        position="top-center"
        containerStyle={{ top: 80 }}
      />

      {/* Auth button + Manage team - fixed top right */}
      <div className="fixed top-4 right-4 z-[60] flex flex-col items-end gap-2">
        {user ? (
          <div className="flex items-center gap-2">
            <span className="text-white text-sm hidden sm:inline">{user.email}</span>
            <button
              onClick={() => logout()}
              className="bg-gray-700 text-white px-3 py-2 rounded-md hover:bg-gray-600 transition-colors flex items-center gap-2"
            >
              <LogOut size={18} />
              Sair
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowLoginModal(true)}
            className="bg-orange-500 text-white px-4 py-2 rounded-md hover:bg-orange-600 transition-colors"
          >
            Login
          </button>
        )}
        {!!user && (
          <button
            onClick={() => setShowManagement(true)}
            className="bg-orange-500 text-white px-4 py-2 rounded-md hover:bg-orange-600 transition-colors flex items-center gap-2"
          >
            <Settings size={18} />
            Gerenciar Equipe
          </button>
        )}
      </div>

      {/* Navigation buttons - fixed bottom left */}
      <div className="fixed bottom-4 left-4 z-[55] flex flex-col gap-2">
        {[
          { mode: 'map' as const, icon: <Grid size={20} />, label: 'Mapa' },
          { mode: 'bubble' as const, icon: <Circle size={20} />, label: 'Orbita' },
          { mode: 'monochrome' as const, icon: <FileText size={20} />, label: 'P&B' },
          { mode: 'card' as const, icon: <CreditCard size={20} />, label: 'Cartão' },
        ].map(({ mode, icon, label }) => (
          <button
            key={mode}
            onClick={() => { setViewMode(mode); setSelectedDepartment(null); }}
            className={`p-2 rounded-full transition-colors flex items-center gap-2 border border-gray-400 ${
              viewMode === mode ? 'bg-white text-black' : 'bg-black text-white hover:bg-gray-800'
            }`}
          >
            {icon}
            <span className="hidden sm:inline text-sm">{label}</span>
          </button>
        ))}

        <IntegrationsMenu
          onSyncConvenia={handleSyncConvenia}
          isSyncing={isSyncing}
          userId={user?.uid}
        />
      </div>

      {/* Main content */}
      <AnimatePresence mode="wait">
        {selectedDepartment ? (
          <DepartmentChart
            key="department-chart"
            departmentName={selectedDepartment}
            members={teamData.departments.find(d => d.name === selectedDepartment)?.members || []}
            onUpdateMember={handleUpdateMember}
            onUpdateDepartmentWhatsApp={handleUpdateDepartmentWhatsApp}
            onBack={() => setSelectedDepartment(null)}
            canEdit={!!user}
          />
        ) : viewMode === 'map' ? (
          renderMainChart()
        ) : viewMode === 'bubble' ? (
          <BubbleView
            teamData={teamData}
            onUpdateMember={handleUpdateMember}
            onUpdateDepartmentWhatsApp={handleUpdateDepartmentWhatsApp}
            canEdit={!!user}
          />
        ) : viewMode === 'monochrome' ? (
          <MonochromeBubbleView
            teamData={teamData}
            onUpdateMember={handleUpdateMember}
            onUpdateDepartmentWhatsApp={handleUpdateDepartmentWhatsApp}
            canEdit={!!user}
          />
        ) : (
          <BusinessCardView teamData={teamData} />
        )}
      </AnimatePresence>

      {showManagement && (
        <TeamManagement
          teamData={teamData}
          onUpdateTeamData={setTeamData}
          onClose={() => setShowManagement(false)}
          userId={user?.uid}
        />
      )}

      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
      />
    </div>
  );
}

// Wrapper component with AuthProvider
function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
