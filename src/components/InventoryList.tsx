import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { TeamData } from '../types';
import { Search, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { AuvoConfig } from './AuvoConfig';

interface InventoryItem {
  id: string;
  auvo_id: string;
  name: string;
  identifier: string;
  assigned_to: string | null;
  last_sync: string;
}

interface InventoryListProps {
  teamData: TeamData;
  onUpdateTeamData: (newData: TeamData) => void;
}

export const InventoryList: React.FC<InventoryListProps> = ({
  teamData,
  onUpdateTeamData
}) => {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAuvoConfig, setShowAuvoConfig] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const { data, error } = await supabase
        .from('inventory_items')
        .select('*')
        .order('name');

      if (error) throw error;

      setItems(data || []);
    } catch (error) {
      console.error('Error fetching inventory items:', error);
      toast.error('Erro ao carregar itens do inventário');
    } finally {
      setLoading(false);
    }
  };

  const handleSyncAuvo = async (apiKey: string, apiToken: string) => {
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
      fetchItems();
    } catch (error) {
      console.error('Erro ao sincronizar com AUVO:', error);
      toast.dismiss(loadingToast);
      toast.error('Erro ao sincronizar com AUVO');
    } finally {
      setIsSyncing(false);
    }
  };

  const filteredItems = items.filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.identifier.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium">Inventário TI</h3>
          <button
            onClick={() => setShowAuvoConfig(true)}
            disabled={isSyncing}
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={20} className={isSyncing ? 'animate-spin' : ''} />
            {isSyncing ? 'Sincronizando...' : 'Sync AUVO'}
          </button>
        </div>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Buscar por nome ou identificador..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-md"
          />
        </div>
      </div>

      <div className="grid gap-4">
        {filteredItems.map(item => (
          <div
            key={item.id}
            className="bg-white p-4 rounded-lg shadow border border-gray-200"
          >
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-medium">{item.name}</h4>
                <div className="text-sm text-gray-500">
                  ID: {item.identifier}
                </div>
              </div>
              
              <select
                value={item.assigned_to || ''}
                onChange={async (e) => {
                  const memberId = e.target.value || null;
                  const { error } = await supabase
                    .from('inventory_items')
                    .update({ assigned_to: memberId })
                    .eq('id', item.id);
                  
                  if (error) {
                    toast.error('Erro ao atualizar atribuição');
                  } else {
                    toast.success('Atribuição atualizada com sucesso');
                    fetchItems();
                  }
                }}
                className="px-3 py-1 border border-gray-300 rounded-md"
              >
                <option value="">Não atribuído</option>
                {teamData.directors.map(director => (
                  <option key={director.id} value={director.id}>
                    {director.name}
                  </option>
                ))}
                {teamData.departments.flatMap(dept =>
                  dept.members.map(member => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>
        ))}
      </div>

      {showAuvoConfig && (
        <AuvoConfig
          onClose={() => setShowAuvoConfig(false)}
          onSave={handleSyncAuvo}
        />
      )}
    </div>
  );
};