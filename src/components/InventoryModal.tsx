import React from 'react';
import { X } from 'lucide-react';
import { TeamMember } from '../types';
import { db, collection, query, where, getDocs } from '../lib/firebase';

interface InventoryItem {
  id: string;
  name: string;
  identifier: string;
}

interface InventoryModalProps {
  member: TeamMember;
  onClose: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({ member, onClose }) => {
  const [items, setItems] = React.useState<InventoryItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchItems = async () => {
      try {
        const itemsRef = collection(db, 'inventory_items');
        const q = query(itemsRef, where('assigned_to', '==', member.id));
        const snapshot = await getDocs(q);
        
        const itemsList: InventoryItem[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          itemsList.push({ 
            id: doc.id, 
            name: data.name, 
            identifier: data.identifier 
          });
        });
        
        setItems(itemsList);
      } catch (error) {
        console.error('Erro ao carregar itens:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchItems();
  }, [member.id]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Inventário de {member.name}</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X size={24} />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
          </div>
        ) : items.length === 0 ? (
          <p className="text-gray-500 text-center py-8">
            Nenhum item atribuído a este membro.
          </p>
        ) : (
          <div className="space-y-4">
            {items.map(item => (
              <div
                key={item.id}
                className="bg-gray-50 p-4 rounded-lg border border-gray-200"
              >
                <h3 className="font-medium">{item.name}</h3>
                <p className="text-sm text-gray-500">ID: {item.identifier}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};