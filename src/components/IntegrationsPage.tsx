import React from 'react';
import { X } from 'lucide-react';
import { ConveniaConfig } from './ConveniaConfig';

interface IntegrationsPageProps {
  onClose: () => void;
  onSyncConvenia: () => void;
  isSyncing: boolean;
  userId?: string;
}

export const IntegrationsPage: React.FC<IntegrationsPageProps> = ({
  onClose,
  onSyncConvenia,
  isSyncing,
  userId
}) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-xl font-bold">Integrações</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={24} />
          </button>
        </div>

        <div className="flex border-b">
          <button className="px-8 py-3 text-purple-500 border-b-2 border-purple-500">
            Convenia
          </button>
        </div>

        <div className="p-6 flex-1 overflow-auto">
          <div className="max-w-2xl mx-auto">
            <ConveniaConfig onSync={onSyncConvenia} userId={userId} />
          </div>
        </div>
      </div>
    </div>
  );
};