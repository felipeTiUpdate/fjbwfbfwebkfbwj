import React, { useState } from 'react';
import { Settings } from 'lucide-react';
import { IntegrationsPage } from './IntegrationsPage';

interface IntegrationsMenuProps {
  onSyncSolides: (token: string) => void;
  onSyncAuvo: (apiKey: string, apiToken: string) => void;
  isSyncing: boolean;
}

export const IntegrationsMenu: React.FC<IntegrationsMenuProps> = ({
  onSyncSolides,
  onSyncAuvo,
  isSyncing
}) => {
  const [showIntegrations, setShowIntegrations] = useState(false);

  return (
    <>
      <button
        onClick={() => setShowIntegrations(true)}
        className="bg-black text-white p-2 rounded-full hover:bg-gray-300 hover:text-black transition-colors flex items-center gap-2 border border-gray-400"
        title="Integrações"
      >
        <Settings size={20} className={isSyncing ? 'animate-spin' : ''} />
        <span className="hidden sm:inline">
          {isSyncing ? 'Sincronizando...' : 'Integrações'}
        </span>
      </button>

      {showIntegrations && (
        <IntegrationsPage
          onClose={() => setShowIntegrations(false)}
          onSyncSolides={onSyncSolides}
          onSyncAuvo={onSyncAuvo}
          isSyncing={isSyncing}
        />
      )}
    </>
  );
};