import React, { useState, useEffect } from 'react';
import { TeamMember } from './types';
import { initialTeamData } from './data';
import { TeamMemberCard } from './components/TeamMemberCard';
import { AuthButton } from './components/AuthButton';
import { Users, ZoomIn, ZoomOut, Maximize, Edit2, Grid, Circle, FileText, CreditCard, Settings } from 'lucide-react';
import { supabase } from './lib/supabase';
import { Toaster } from 'react-hot-toast';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import toast from 'react-hot-toast';
import { fetchTeamData, initializeDatabase, updateTeamMember, updateDepartmentWhatsApp, updateDepartmentName } from './lib/api';
import { BubbleView } from './components/BubbleView';
import { MonochromeBubbleView } from './components/MonochromeBubbleView';
import { TeamManagement } from './components/TeamManagement';
import { BusinessCardView } from './components/BusinessCardView';
import { IntegrationsMenu } from './components/IntegrationsMenu';
import { DepartmentChart } from './components/DepartmentChart';
import { AnimatePresence, motion } from 'framer-motion';

function App() {
  const [teamData, setTeamData] = useState(initialTeamData);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'map' | 'bubble' | 'monochrome' | 'card'>('map');
  const [showManagement, setShowManagement] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null);

  useEffect(() => {
    const initApp = async () => {
      setIsLoading(true);
      setLoadingError(null);
      
      try {
        const { data: { session } } = await supabase.auth.getSession();
        setIsAuthenticated(!!session);
        
        const dbTeamData = await fetchTeamData();
        
        if (dbTeamData) {
          setTeamData(dbTeamData);
          setIsInitialized(true);
          console.log('Dados carregados do banco de dados');
        } else if (!!session) {
          console.log('Tentando inicializar banco de dados...');
          const initialized = await initializeDatabase(initialTeamData);
          if (initialized) {
            toast.success('Banco de dados inicializado com sucesso');
            setIsInitialized(true);
            
            const refreshedData = await fetchTeamData();
            if (refreshedData) {
              setTeamData(refreshedData);
              console.log('Dados atualizados após inicialização');
            }
          } else {
            toast.error('Falha ao inicializar banco de dados. Usando dados locais.');
            setTeamData(initialTeamData);
          }
        } else {
          console.log('Usando dados locais (não autenticado)');
          setTeamData(initialTeamData);
        }
      } catch (error) {
        console.error('Erro ao inicializar aplicativo:', error);
        setLoadingError('Erro ao carregar dados. Usando dados locais.');
        toast.error('Erro ao carregar dados. Usando dados locais.');
        setTeamData(initialTeamData);
      } finally {
        setIsLoading(false);
      }
    };
    
    initApp();
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const isAuth = !!session;
      setIsAuthenticated(isAuth);
      
      if (isAuth && !isInitialized) {
        setIsLoading(true);
        try {
          const dbTeamData = await fetchTeamData();
          
          if (dbTeamData) {
            setTeamData(dbTeamData);
            setIsInitialized(true);
          } else {
            const initialized = await initializeDatabase(initialTeamData);
            if (initialized) {
              toast.success('Banco de dados inicializado com sucesso');
              setIsInitialized(true);
              
              const refreshedData = await fetchTeamData();
              if (refreshedData) {
                setTeamData(refreshedData);
              }
            }
          }
        } catch (error) {
          console.error('Erro ao inicializar após login:', error);
          setTeamData(initialTeamData);
        } finally {
          setIsLoading(false);
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleUpdateMember = async (updatedMember: TeamMember) => {
    if (!isAuthenticated) return;
    
    const success = await updateTeamMember(updatedMember);
    
    if (!success) {
      toast.error(`Falha ao atualizar ${updatedMember.name} no banco de dados`);
      return;
    }
    
    const updatedDirectors = teamData.directors.map(director => 
      director.id === updatedMember.id ? updatedMember : director
    );
    
    const updatedDepartments = teamData.departments.map(dept => ({
      ...dept,
      members: dept.members.map(member => 
        member.id === updatedMember.id ? updatedMember : member
      )
    }));
    
    setTeamData({
      directors: updatedDirectors,
      departments: updatedDepartments
    });

    toast.success(`${updatedMember.name} atualizado com sucesso`);
  };

  const handleUpdateDepartmentWhatsApp = async (departmentName: string, whatsappLink: string) => {
    if (!isAuthenticated) return;

    const success = await updateDepartmentWhatsApp(departmentName, whatsappLink);
    
    if (!success) {
      toast.error(`Falha ao atualizar grupo WhatsApp de ${departmentName} no banco de dados`);
      return;
    }
    
    setTeamData(prevData => ({
      ...prevData,
      departments: prevData.departments.map(dept =>
        dept.name === departmentName
          ? { ...dept, whatsappGroup: whatsappLink }
          : dept
      )
    }));

    toast.success(`Grupo WhatsApp de ${departmentName} atualizado`);
  };

  const handleUpdateDepartmentName = async (oldName: string, newName: string) => {
    if (!isAuthenticated) return;
    
    const success = await updateDepartmentName(oldName, newName);
    
    if (!success) {
      toast.error(`Falha ao atualizar nome do departamento ${oldName} no banco de dados`);
      return;
    }
    
    setTeamData(prevData => ({
      ...prevData,
      departments: prevData.departments.map(dept =>
        dept.name === oldName
          ? { ...dept, name: newName }
          : dept
      )
    }));

    toast.success(`Nome do departamento atualizado de ${oldName} para ${newName}`);
  };

  const handleSyncSolides = async (token?: string) => {
    if (!isAuthenticated) {
      toast.error('Você precisa estar autenticado para sincronizar com a Solides');
      return;
    }

    setIsSyncing(true);
    const loadingToast = toast.loading('Sincronizando com a Solides...');

    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sync-solides`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token })
      });

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      toast.dismiss(loadingToast);
      toast.success(data.message || 'Sincronização concluída com sucesso');
    } catch (error) {
      console.error('Erro ao sincronizar com a Solides:', error);
      toast.dismiss(loadingToast);
      toast.error('Erro ao sincronizar com a Solides');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSyncAuvo = async (apiKey: string, apiToken: string) => {
    if (!isAuthenticated) {
      toast.error('Você precisa estar autenticado para sincronizar com o AUVO');
      return;
    }

    setIsSyncing(true);
    const loadingToast = toast.loading('Sincronizando com AUVO...');

    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sync-auvo`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ apiKey, apiToken })
      });

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      toast.dismiss(loadingToast);
      toast.success(data.message || 'Sincronização concluída com sucesso');
    } catch (error) {
      console.error('Erro ao sincronizar com AUVO:', error);
      toast.dismiss(loadingToast);
      toast.error('Erro ao sincronizar com AUVO');
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    let timeoutId: number;
    
    if (isLoading) {
      timeoutId = window.setTimeout(() => {
        setLoadingError('Carregamento está demorando muito. Deseja usar dados locais?');
      }, 10000);
    }
    
    return () => {
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [isLoading]);

  const useLocalData = () => {
    setTeamData(initialTeamData);
    setIsLoading(false);
    setLoadingError(null);
    toast.success('Usando dados locais');
  };

  const handleDepartmentClick = (departmentName: string) => {
    if (departmentName === 'Operacional') {
      setSelectedDepartment(departmentName);
    }
  };

  const renderMainChart = () => {
    const financeiroIndex = teamData.departments.findIndex(d => d.name === 'Financeiro');
    
    const sortedDepartments = [...teamData.departments].sort((a, b) => {
      if (a.name === 'Financeiro') return -1;
      if (b.name === 'Financeiro') return 1;

      const aIndex = teamData.departments.findIndex(d => d.name === a.name);
      const bIndex = teamData.departments.findIndex(d => d.name === b.name);
      
      const aDistanceFromFinanceiro = Math.abs(aIndex - financeiroIndex);
      const bDistanceFromFinanceiro = Math.abs(bIndex - financeiroIndex);
      
      if (aDistanceFromFinanceiro !== bDistanceFromFinanceiro) {
        return aDistanceFromFinanceiro - bDistanceFromFinanceiro;
      }
      
      return aIndex - bIndex;
    });

    return (
      <motion.div
        initial={{ scale: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        className="max-w-[1600px] mx-auto px-4"
      >
        <h1 className="text-4xl font-bold text-white text-center mb-12">NOSSA EQUIPE</h1>
        
        <div className="flex justify-center gap-8 mb-12 relative">
          <div className="absolute bottom-0 left-1/2 w-[2px] h-12 bg-orange-400 transform -translate-x-1/2"></div>
          
          {teamData.directors.map((director) => (
            <div key={director.id} className="relative">
              <TeamMemberCard
                member={director}
                onUpdate={handleUpdateMember}
                canEdit={isAuthenticated}
              />
            </div>
          ))}
        </div>

        <div className="flex justify-center items-start gap-16 relative min-w-max">
          <div className="absolute top-0 left-8 right-8 h-[2px] bg-orange-400"></div>
          
          {sortedDepartments.map((department) => (
            <div 
              key={department.name} 
              className={`flex flex-col items-center relative min-w-[200px] ${
                department.name === 'Operacional' ? 'cursor-pointer' : ''
              }`}
              onClick={() => handleDepartmentClick(department.name)}
            >
              <div className="w-[2px] h-4 bg-orange-400"></div>
              
              <div className="group relative">
                <h2 className={`text-white text-sm font-medium mb-4 text-center flex items-center justify-center whitespace-nowrap ${
                  department.name === 'Operacional' ? 'hover:text-orange-400' : ''
                }`}>
                  <span className="mr-1">{department.name}</span>
                  
                  {isAuthenticated && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const newName = prompt('Digite o novo nome do departamento:', department.name);
                        if (newName && newName !== department.name) {
                          handleUpdateDepartmentName(department.name, newName);
                        }
                      }}
                      className="inline-block ml-1 text-gray-500 hover:text-orange-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Editar nome do departamento"
                    >
                      <Edit2 size={14} />
                    </button>
                  )}
                  
                  {department.whatsappGroup ? (
                    <a
                      href={department.whatsappGroup}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block ml-2 text-green-500 hover:text-green-400"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Users size={16} />
                    </a>
                  ) : isAuthenticated && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const link = prompt('Digite o link do grupo WhatsApp:');
                        if (link) {
                          handleUpdateDepartmentWhatsApp(department.name, link);
                        }
                      }}
                      className="inline-block ml-2 text-gray-500 hover:text-green-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Users size={16} />
                    </button>
                  )}
                </h2>
              </div>
              
              <div className="flex flex-col gap-4">
                {department.members.map((member, index) => (
                  <div key={member.id} className="relative">
                    <TeamMemberCard
                      member={member}
                      onUpdate={handleUpdateMember}
                      canEdit={isAuthenticated}
                    />
                    {index < department.members.length - 1 && (
                      <div className="absolute bottom-[-16px] left-1/2 w-[2px] h-4 bg-orange-400 transform -translate-x-1/2"></div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#1a1a1a] flex items-center justify-center">
        <div className="text-white text-xl flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orange-500 mb-4"></div>
          <p>Carregando...</p>
          
          {loadingError && (
            <div className="mt-6 text-center">
              <p className="text-red-400 mb-2">{loadingError}</p>
              <button 
                onClick={useLocalData}
                className="bg-orange-500 text-white px-4 py-2 rounded-md hover:bg-orange-600 transition-colors"
              >
                Usar dados locais
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#1a1a1a] p-8">
      <Toaster position="top-right" />
      <AuthButton isAuthenticated={isAuthenticated} onAuthChange={setIsAuthenticated} />
      
      {isAuthenticated && (
        <button
          onClick={() => setShowManagement(true)}
          className="fixed top-4 left-1/2 transform -translate-x-1/2 bg-orange-500 text-white px-4 py-2 rounded-md hover:bg-orange-600 transition-colors flex items-center gap-2 z-50"
        >
          <Settings size={18} />
          Gerenciar Equipe
        </button>
      )}
      
      <div className="fixed top-4 left-4 z-50 flex flex-col gap-2">
        <button
          onClick={() => {
            setViewMode('map');
            setSelectedDepartment(null);
          }}
          className={`bg-${viewMode === 'map' ? 'white text-black' : 'black text-white'} p-2 rounded-full hover:bg-gray-300 transition-colors flex items-center gap-2 border border-gray-400`}
          title="Visualização em Mapa"
        >
          <Grid size={20} />
          <span className="hidden sm:inline">Mapa</span>
        </button>
        
        <button
          onClick={() => setViewMode('bubble')}
          className={`bg-${viewMode === 'bubble' ? 'white text-black' : 'black text-white'} p-2 rounded-full hover:bg-gray-300 transition-colors flex items-center gap-2 border border-gray-400`}
          title="Visualização em Orbita"
        >
          <Circle size={20} />
          <span className="hidden sm:inline">Orbita</span>
        </button>
        
        <button
          onClick={() => setViewMode('monochrome')}
          className={`bg-${viewMode === 'monochrome' ? 'white text-black' : 'black text-white'} p-2 rounded-full hover:bg-gray-300 transition-colors flex items-center gap-2 border border-gray-400`}
          title="Visualização em Bolhas Preto e Branco"
        >
          <FileText size={20} />
          <span className="hidden sm:inline">P&B</span>
        </button>

        <button
          onClick={() => setViewMode('card')}
          className={`bg-${viewMode === 'card' ? 'white text-black' : 'black text-white'} p-2 rounded-full hover:bg-gray-300 transition-colors flex items-center gap-2 border border-gray-400`}
          title="Cartões de Visita"
        >
          <CreditCard size={20} />
          <span className="hidden sm:inline">Cartão</span>
        </button>

        <IntegrationsMenu
          onSyncSolides={handleSyncSolides}
          onSyncAuvo={handleSyncAuvo}
          isSyncing={isSyncing}
        />
      </div>

      <AnimatePresence mode="wait">
        {selectedDepartment ? (
          <DepartmentChart
            key="department-chart"
            departmentName={selectedDepartment}
            members={teamData.departments.find(d => d.name === selectedDepartment)?.members || []}
            onUpdateMember={handleUpdateMember}
            onUpdateDepartmentWhatsApp={handleUpdateDepartmentWhatsApp}
            onBack={() => setSelectedDepartment(null)}
            canEdit={isAuthenticated}
          />
        ) : viewMode === 'map' ? (
          renderMainChart()
        ) : viewMode === 'bubble' ? (
          <BubbleView 
            teamData={teamData} 
            onUpdateMember={handleUpdateMember}
            onUpdateDepartmentWhatsApp={handleUpdateDepartmentWhatsApp}
            canEdit={isAuthenticated}
          />
        ) : viewMode === 'monochrome' ? (
          <MonochromeBubbleView
            teamData={teamData}
            onUpdateMember={handleUpdateMember}
            onUpdateDepartmentWhatsApp={handleUpdateDepartmentWhatsApp}
            canEdit={isAuthenticated}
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
        />
      )}
    </div>
  );
}

export default App;