import React, { useState, useEffect } from 'react';
import { db, collection, getDocs, doc, updateDoc, query, orderBy } from '../lib/firebase';
import { TeamData } from '../types';
import { Search } from 'lucide-react';
import toast from 'react-hot-toast';

interface InventoryItem {
  id: string;
  name: string;
  identifier: string;
  assigned_to: string | null;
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

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const itemsRef = collection(db, 'inventory_items');
      const q = query(itemsRef, orderBy('name'));
      const snapshot = await getDocs(q);
      
      const itemsList: InventoryItem[] = [];
      snapshot.forEach((doc) => {
        itemsList.push({ id: doc.id, ...doc.data() } as InventoryItem);
      });

      setItems(itemsList);
    } catch (error) {
      console.error('Error fetching inventory items:', error);
      toast.error('Erro ao carregar itens do inventário');
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = items.filter(item =>
    item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.identifier?.toLowerCase().includes(searchTerm.toLowerCase())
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
          <h3 className="text-lg font-medium">Inventário</h3>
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
        {filteredItems.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            Nenhum item no inventário
          </div>
        ) : (
          filteredItems.map(item => (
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
                    try {
                      const itemRef = doc(db, 'inventory_items', item.id);
                      await updateDoc(itemRef, { assigned_to: memberId });
                      toast.success('Atribuição atualizada com sucesso');
                      fetchItems();
                    } catch (error) {
                      console.error('Error updating assignment:', error);
                      toast.error('Erro ao atualizar atribuição');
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
          ))
        )}
      </div>
    </div>
  );
};