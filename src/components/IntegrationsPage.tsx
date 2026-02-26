import React from 'react';
import { X } from 'lucide-react';
import { SolidesConfig } from './SolidesConfig';
import { AuvoConfig } from './AuvoConfig';

interface IntegrationsPageProps {
  onClose: () => void;
  onSyncSolides: (token: string) => void;
  onSyncAuvo: (apiKey: string, apiToken: string) => void;
  isSyncing: boolean;
}

export const IntegrationsPage: React.FC<IntegrationsPageProps> = ({
  onClose,
  onSyncSolides,
  onSyncAuvo,
  isSyncing
}) => {
  const [activeTab, setActiveTab] = React.useState<'solides' | 'auvo'>('solides');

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
          <button
            className={`px-8 py-3 ${activeTab === 'solides' ? 'text-purple-500 border-b-2 border-purple-500' : 'text-gray-500'}`}
            onClick={() => setActiveTab('solides')}
          >
            Solides
          </button>
          <button
            className={`px-8 py-3 ${activeTab === 'auvo' ? 'text-purple-500 border-b-2 border-purple-500' : 'text-gray-500'}`}
            onClick={() => setActiveTab('auvo')}
          >
            AUVO
          </button>
        </div>

        <div className="p-6 flex-1 overflow-auto">
          {activeTab === 'solides' ? (
            <div className="max-w-md mx-auto">
              <SolidesConfig
                onClose={onClose}
                onSave={onSyncSolides}
                embedded
              />
            </div>
          ) : (
            <div className="max-w-md mx-auto">
              <AuvoConfig
                onClose={onClose}
                onSave={onSyncAuvo}
                embedded
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};