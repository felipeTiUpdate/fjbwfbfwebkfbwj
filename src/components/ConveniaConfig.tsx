import React, { useEffect, useState } from 'react';
import { db, collection, getDocs, doc, setDoc, updateDoc, deleteDoc, query, orderBy } from '../lib/firebase';
import toast from 'react-hot-toast';

interface ConveniaToken {
  id: string;
  name: string;
  token: string;
  active: boolean;
}

interface ConveniaConfigProps {
  onSync?: () => void;
  userId?: string;
}

export const ConveniaConfig: React.FC<ConveniaConfigProps> = ({ onSync, userId }) => {
  const [tokens, setTokens] = useState<ConveniaToken[]>([]);
  const [name, setName] = useState('');
  const [token, setToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const fetchTokens = async () => {
    try {
      const tokensRef = collection(db, 'convenia_config');
      const q = query(tokensRef, orderBy('created_at'));
      const snapshot = await getDocs(q);
      
      const tokensList: ConveniaToken[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        // Mostrar tokens deste usuário ou sem user_id (compatibilidade)
        if (!userId || !data.user_id || data.user_id === userId) {
          tokensList.push({ 
            id: doc.id, 
            name: data.name, 
            token: data.token, 
            active: data.active 
          });
        }
      });
      
      setTokens(tokensList);
    } catch (error) {
      toast.error('Erro ao carregar tokens do Convenia');
      console.error(error);
    }
  };

  useEffect(() => {
    fetchTokens();
  }, []);

  const handleAddToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const newId = crypto.randomUUID();
      const tokenRef = doc(db, 'convenia_config', newId);
      await setDoc(tokenRef, { 
        name, 
        token, 
        active: true,
        user_id: userId || 'anonymous',
        created_at: new Date().toISOString()
      });

      toast.success('Token Convenia adicionado');
      setName('');
      setToken('');
      fetchTokens();
    } catch (err) {
      console.error('Erro ao adicionar token Convenia:', err);
      toast.error('Falha ao adicionar token');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleActive = async (id: string, active: boolean) => {
    try {
      const tokenRef = doc(db, 'convenia_config', id);
      await updateDoc(tokenRef, { active });
      fetchTokens();
    } catch (error) {
      toast.error('Não foi possível atualizar o token');
      console.error(error);
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm('Remover este token do Convenia?');
    if (!confirmed) return;

    try {
      const tokenRef = doc(db, 'convenia_config', id);
      await deleteDoc(tokenRef);
      toast.success('Token removido');
      fetchTokens();
    } catch (error) {
      toast.error('Falha ao remover token');
      console.error(error);
    }
  };

  const obfuscateToken = (value: string) => {
    if (value.length <= 8) return value;
    return `${value.slice(0, 4)}...${value.slice(-4)}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold">Tokens cadastrados</h3>
          <p className="text-sm text-gray-500">Cadastre as duas contas (CLT e PJ) para sincronizar todos colaboradores.</p>
        </div>
        {onSync && (
          <button
            onClick={onSync}
            className="px-4 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600"
          >
            Sincronizar Convenia
          </button>
        )}
      </div>

      <div className="space-y-3">
        {tokens.length === 0 && (
          <div className="text-sm text-gray-500">Nenhum token configurado ainda.</div>
        )}

        {tokens.map((item) => (
          <div
            key={item.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between border rounded-md p-3 gap-3"
          >
            <div>
              <p className="font-medium">{item.name}</p>
              <p className="text-sm text-gray-500">{obfuscateToken(item.token)}</p>
            </div>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 text-sm">
                <input
                  type="checkbox"
                  checked={item.active}
                  onChange={(e) => handleToggleActive(item.id, e.target.checked)}
                />
                Ativo
              </label>
              <button
                onClick={() => handleDelete(item.id)}
                className="text-sm text-red-500 hover:text-red-600"
              >
                Remover
              </button>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleAddToken} className="space-y-4 border rounded-md p-4">
        <h4 className="text-base font-semibold">Adicionar novo token</h4>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Identificação</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-purple-500 focus:border-purple-500"
            placeholder="Ex.: CLT, PJ"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Token</label>
          <input
            type="text"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-purple-500 focus:border-purple-500"
            placeholder="Cole o token do Convenia"
            required
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 bg-purple-500 text-white rounded-md hover:bg-purple-600 disabled:opacity-50"
            disabled={isLoading}
          >
            {isLoading ? 'Salvando...' : 'Adicionar token'}
          </button>
        </div>
      </form>
    </div>
  );
};
