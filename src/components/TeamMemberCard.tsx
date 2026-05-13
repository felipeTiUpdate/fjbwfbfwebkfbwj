import React, { useState, useEffect } from 'react';
import { TeamMember } from '../types';
import { Mail, Phone, MessageSquare, Users, Video, Package } from 'lucide-react';
import { ImageUpload } from './ImageUpload';
import { ProtectedImage } from './ProtectedImage';
import { saveImageToLocalStorage, getImageFromLocalStorage } from '../lib/api';
import { db, collection, query, where, getDocs } from '../lib/firebase';
import { InventoryModal } from './InventoryModal';

interface TeamMemberCardProps {
  member: TeamMember;
  onUpdate: (updatedMember: TeamMember) => void;
  canEdit: boolean;
}

export const TeamMemberCard: React.FC<TeamMemberCardProps> = ({ member, onUpdate, canEdit }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [hasInventoryItems, setHasInventoryItems] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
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

  useEffect(() => {
    const checkInventoryItems = async () => {
      if (!member.id) {
        console.warn('[TeamMemberCard] member.id is undefined, skipping inventory check');
        return;
      }
      try {
        const inventoryRef = collection(db, 'inventory_items');
        const q = query(inventoryRef, where('assigned_to', '==', member.id));
        const snapshot = await getDocs(q);
        setHasInventoryItems(!snapshot.empty);
      } catch (error) {
        console.error('Error checking inventory:', error);
        setHasInventoryItems(false);
      }
    };

    checkInventoryItems();
  }, [member.id]);

  useEffect(() => {
    const savedImage = getImageFromLocalStorage(member.id);
    if (savedImage) {
      setFormData(prev => ({
        ...prev,
        imageUrl: savedImage
      }));
      
      if (savedImage !== member.imageUrl) {
        onUpdate({
          ...member,
          imageUrl: savedImage
        });
      }
    }
  }, [member.id]);

  useEffect(() => {
    setFormData({
      name: member.name,
      role: member.role || '',
      imageUrl: member.imageUrl,
      email: member.contacts?.email || '',
      whatsapp: member.contacts?.whatsapp || '',
      teams: member.contacts?.teams || '',
      phone: member.contacts?.phone || '',
      whatsappGroup: member.contacts?.whatsappGroup || ''
    });
  }, [member]);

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
    
    saveImageToLocalStorage(member.id, formData.imageUrl);
    
    onUpdate(updatedMember);
    setIsEditing(false);
  };

  const handleImageUpload = (url: string) => {
    setFormData(prev => ({
      ...prev,
      imageUrl: url
    }));
    
    saveImageToLocalStorage(member.id, url);
  };

  const resetForm = () => {
    setFormData({
      name: member.name,
      role: member.role || '',
      imageUrl: member.imageUrl,
      email: member.contacts?.email || '',
      whatsapp: member.contacts?.whatsapp || '',
      teams: member.contacts?.teams || '',
      phone: member.contacts?.phone || '',
      whatsappGroup: member.contacts?.whatsappGroup || ''
    });
  };

  const displayImageUrl = getImageFromLocalStorage(member.id) || member.imageUrl;
  
  // Verificar se é uma foto da API Complementa (requer autenticação)
  const isComplementaPhoto = displayImageUrl?.includes('85.31.63.53:3001/api/external/photos');

  return (
    <div className="relative group">
      <div className="flex flex-col items-center">
        <div className="relative">
          <div className="w-16 h-16 avatar-ring">
            {isComplementaPhoto ? (
              <ProtectedImage
                src={displayImageUrl}
                alt={member.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={displayImageUrl || '/default-avatar.png'}
                alt={member.name}
                className="w-full h-full object-cover"
              />
            )}
          </div>
          {canEdit && (
            <button
              onClick={() => {
                resetForm();
                setIsEditing(true);
              }}
              className="absolute -top-2 -right-2 bg-orange-400 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              ✏️
            </button>
          )}
          {hasInventoryItems && (
            <button
              onClick={() => setShowInventory(true)}
              className="absolute -bottom-1 -right-1 bg-blue-500 text-white rounded-full p-1 hover:bg-blue-600 transition-colors"
              title="Ver itens de inventário"
            >
              <Package size={12} />
            </button>
          )}
        </div>
        <span className="text-sm mt-1 text-white">{member.name}</span>
        {member.role && <span className="text-xs text-gray-300">{member.role}</span>}
        
        <div className="flex gap-2 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
          {member.contacts?.whatsappGroup && (
            <a href={member.contacts.whatsappGroup} target="_blank" rel="noopener noreferrer" className="text-green-500 hover:text-green-400">
              <Users size={16} />
            </a>
          )}
          {member.contacts?.email && (
            <a href={`mailto:${member.contacts.email}`} className="text-blue-500 hover:text-blue-400">
              <Mail size={16} />
            </a>
          )}
          {member.contacts?.whatsapp && (
            <a href={`https://wa.me/${member.contacts.whatsapp}`} target="_blank" rel="noopener noreferrer" className="text-green-500 hover:text-green-400">
              <MessageSquare size={16} />
            </a>
          )}
          {member.contacts?.teams && (
            <a href={member.contacts.teams} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:text-blue-400">
              <Video size={16} />
            </a>
          )}
          {member.contacts?.phone && (
            <a href={`tel:${member.contacts.phone}`} className="text-gray-400 hover:text-gray-300">
              <Phone size={16} />
            </a>
          )}
        </div>
      </div>

      {isEditing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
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
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Imagem de Perfil</label>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full overflow-hidden border border-gray-200">
                    <img
                      src={formData.imageUrl}
                      alt={formData.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <ImageUpload onUploadComplete={handleImageUpload} />
                </div>
              </div>
              
              <div className="space-y-3">
                <h4 className="font-medium text-gray-700">Informações de Contato</h4>
                <div>
                  <label htmlFor="whatsappGroup" className="block text-sm font-medium text-gray-700">Link do Grupo WhatsApp</label>
                  <input
                    id="whatsappGroup"
                    type="text"
                    value={formData.whatsappGroup}
                    onChange={handleInputChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-orange-500 focus:border-orange-500"
                  />
                </div>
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
                  onClick={() => {
                    resetForm();
                    setIsEditing(false);
                  }}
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

      {showInventory && (
        <InventoryModal
          member={member}
          onClose={() => setShowInventory(false)}
        />
      )}
    </div>
  );
};