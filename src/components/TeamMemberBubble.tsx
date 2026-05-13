import React, { useState } from 'react';
import { TeamMember } from '../types';
import { Mail, Phone, MessageSquare, Video, Edit } from 'lucide-react';
import { getImageFromLocalStorage } from '../lib/api';

interface TeamMemberBubbleProps {
  member: TeamMember;
  onUpdate: (updatedMember: TeamMember) => void;
  canEdit: boolean;
  color: string;
  size?: 'small' | 'medium' | 'large';
}

export const TeamMemberBubble: React.FC<TeamMemberBubbleProps> = ({ 
  member, 
  onUpdate, 
  canEdit, 
  color,
  size = 'medium' 
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: member.name,
    role: member.role || '',
    imageUrl: member.imageUrl,
    email: member.contacts?.email || '',
    whatsapp: member.contacts?.whatsapp || '',
    teams: member.contacts?.teams || '',
    phone: member.contacts?.phone || '',
    whatsappGroup: member.contacts?.whatsappGroup || ''
  });
  
  // Determinar tamanho do bubble com base no parâmetro size
  const getBubbleSize = () => {
    switch (size) {
      case 'small':
        return 'w-16 h-16';
      case 'large':
        return 'w-24 h-24';
      case 'medium':
      default:
        return 'w-20 h-20';
    }
  };
  
  // Determinar tamanho da fonte com base no parâmetro size
  const getFontSize = () => {
    switch (size) {
      case 'small':
        return 'text-[10px]';
      case 'large':
        return 'text-sm';
      case 'medium':
      default:
        return 'text-xs';
    }
  };
  
  // Obter a imagem do localStorage se disponível
  const displayImageUrl = getImageFromLocalStorage(member.id) || member.imageUrl;
  
  // Função para abrir o modal de edição
  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation(); // Impedir que o evento de clique se propague para o elemento pai (draggable)
    
    if (canEdit) {
      setIsEditing(true);
    }
  };
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [id]: value
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    
    const updatedMember: TeamMember = {
      ...member,
      name: formData.name,
      role: formData.role,
      imageUrl: formData.imageUrl,
      contacts: {
        email: formData.email,
        whatsapp: formData.whatsapp,
        teams: formData.teams,
        phone: formData.phone,
        whatsappGroup: formData.whatsappGroup
      }
    };
    
    onUpdate(updatedMember);
    setIsEditing(false);
  };
  
  return (
    <>
      <div 
        className={`relative ${getBubbleSize()} rounded-full overflow-hidden group transition-all duration-500 ease-out`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{ 
          boxShadow: `
            0 0 0 2px ${color}80, 
            0 0 15px ${color}40,
            0 8px 16px rgba(0,0,0,0.4)
          `,
          transform: isHovered ? 'scale(1.1) translateY(-5px)' : 'scale(1)',
          zIndex: isHovered ? 100 : 1,
        }}
      >
        {/* Imagem de fundo */}
        <div className="absolute inset-0 bg-gray-800">
          <img 
            src={displayImageUrl} 
            alt={member.name}
            className="w-full h-full object-cover"
          />
        </div>

        {/* 3D Glass Effect Overlays */}
        <div 
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            background: `linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 50%, rgba(0,0,0,0.4) 100%)`,
            boxShadow: 'inset 0 0 12px rgba(0,0,0,0.5), inset 0 0 4px rgba(255,255,255,0.2)',
          }}
        />

        {/* Specular Highlight */}
        <div 
          className="absolute top-[10%] left-[15%] w-[30%] h-[30%] rounded-full pointer-events-none"
          style={{
            background: 'radial-gradient(circle at center, rgba(255,255,255,0.4) 0%, transparent 70%)',
            filter: 'blur(1px)',
          }}
        />
        
        {/* Overlay com informações */}
        <div 
          className={`absolute inset-0 flex flex-col items-center justify-center p-1 transition-opacity duration-300 ${
            isHovered ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ backgroundColor: `${color}dd` }}
        >
          <div className={`font-medium text-white text-center ${getFontSize()} leading-tight`}>
            {member.name}
          </div>
          
          {member.role && (
            <div className={`text-white opacity-80 text-center ${
              size === 'small' ? 'text-[8px]' : 'text-[10px]'
            } mt-0.5 leading-tight`}>
              {member.role}
            </div>
          )}
          
          {/* Ícones de contato */}
          <div className="flex gap-1 mt-1">
            {member.contacts?.email && (
              <a 
                href={`mailto:${member.contacts.email}`} 
                className="text-white hover:text-blue-200"
                title={member.contacts.email}
                onClick={(e) => e.stopPropagation()}
              >
                <Mail size={size === 'small' ? 10 : 12} />
              </a>
            )}
            
            {member.contacts?.whatsapp && (
              <a 
                href={`https://wa.me/${member.contacts.whatsapp}`} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-white hover:text-green-200"
                title={member.contacts.whatsapp}
                onClick={(e) => e.stopPropagation()}
              >
                <MessageSquare size={size === 'small' ? 10 : 12} />
              </a>
            )}
            
            {member.contacts?.teams && (
              <a 
                href={member.contacts.teams} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-white hover:text-blue-200"
                title="Teams"
                onClick={(e) => e.stopPropagation()}
              >
                <Video size={size === 'small' ? 10 : 12} />
              </a>
            )}
            
            {member.contacts?.phone && (
              <a 
                href={`tel:${member.contacts.phone}`} 
                className="text-white hover:text-gray-200"
                title={member.contacts.phone}
                onClick={(e) => e.stopPropagation()}
              >
                <Phone size={size === 'small' ? 10 : 12} />
              </a>
            )}
          </div>
        </div>
        
        {/* Botão de edição */}
        {canEdit && (
          <button
            onClick={handleEdit}
            className="absolute top-0 right-0 bg-orange-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ 
              fontSize: size === 'small' ? '8px' : '10px',
              width: size === 'small' ? '14px' : '18px',
              height: size === 'small' ? '14px' : '18px'
            }}
          >
            <Edit size={size === 'small' ? 8 : 10} />
          </button>
        )}
      </div>
      
      {/* Modal de edição */}
      {isEditing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[1000]" onClick={(e) => e.stopPropagation()}>
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-4">Editar Membro</h3>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700">Nome</label>
                <input
                  id="name"
                  type="text"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500"
                />
              </div>
              <div>
                <label htmlFor="role" className="block text-sm font-medium text-gray-700">Cargo</label>
                <input
                  id="role"
                  type="text"
                  value={formData.role}
                  onChange={handleInputChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500"
                />
              </div>
              
              {/* Contact Information */}
              <div className="space-y-3">
                <h4 className="font-medium text-gray-700">Informações de Contato</h4>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email</label>
                  <input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500"
                  />
                </div>
                <div>
                  <label htmlFor="whatsapp" className="block text-sm font-medium text-gray-700">Número WhatsApp</label>
                  <input
                    id="whatsapp"
                    type="text"
                    value={formData.whatsapp}
                    onChange={handleInputChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500"
                  />
                </div>
                <div>
                  <label htmlFor="teams" className="block text-sm font-medium text-gray-700">Link do Teams</label>
                  <input
                    id="teams"
                    type="text"
                    value={formData.teams}
                    onChange={handleInputChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500"
                  />
                </div>
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700">Telefone</label>
                  <input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500"
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};