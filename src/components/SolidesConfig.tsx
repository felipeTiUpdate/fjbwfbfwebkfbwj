import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import { X } from 'lucide-react';

interface SolidesConfigProps {
  onClose: () => void;
  onSave: (token: string) => void;
  embedded?: boolean;
}

export const SolidesConfig: React.FC<SolidesConfigProps> = ({ 
  onClose, 
  onSave,
  embedded = false
}) => {
  const [token, setToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchToken = async () => {
      const { data, error } = await supabase
        .from('solides_config')
        .select('token')
        .limit(1)
        .single();

      if (!error && data) {
        setToken(data.token);
      }
    };

    fetchToken();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await supabase
        .from('solides_config')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000');

      const { error } = await supabase
        .from('solides_config')
        .insert({ token })
        .select()
        .single();

      if (error) throw error;

      toast.success('Token da Solides salvo com sucesso');
      onSave(token);
      if (!embedded) onClose();
    } catch (error) {
      console.error('Erro ao salvar token:', error);
      toast.error('Erro ao salvar token da Solides');
    } finally {
      setIsLoading(false);
    }
  };

  const content = (
    <>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Token de Acesso
          </label>
          <input
            type="text"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500"
            placeholder="Digite o token da API Solides"
            required
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 mt-6">
        {!embedded && (
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
            disabled={isLoading}
          >
            Cancelar
          </button>
        )}
        <button
          type="submit"
          className="px-4 py-2 bg-purple-500 text-white rounded-md hover:bg-purple-600 disabled:opacity-50"
          disabled={isLoading}
        >
          {isLoading ? 'Salvando...' : 'Salvar'}
        </button>
      </div>
    </>
  );

  if (embedded) {
    return <form onSubmit={handleSave}>{content}</form>;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Configuração Solides</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSave}>
          {content}
        </form>
      </div>
    </div>
  );
};