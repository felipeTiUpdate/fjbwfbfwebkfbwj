import React from 'react';
import { CheckCircle } from 'lucide-react';

interface AuthButtonProps {
  isAuthenticated: boolean;
  onAuthChange: (status: boolean) => void;
}

export const AuthButton: React.FC<AuthButtonProps> = ({ isAuthenticated }) => {
  // Firebase doesn't require auth for this app - always show connected status
  if (!isAuthenticated) return null;
  
  return (
    <div className="flex items-center gap-2 text-green-600 px-4 py-2">
      <CheckCircle size={18} />
      <span className="text-sm">Conectado</span>
    </div>
  );
};
