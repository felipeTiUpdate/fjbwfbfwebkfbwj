import React, { useState } from 'react';
import { TeamMember, TeamData } from '../types';
import { Plus, Trash2, Edit2, X, UserPlus, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';
import { ImageUpload } from './ImageUpload';
import { SolidesEmployeesList } from './SolidesEmployeesList';

interface SubDepartment {
  id: string;
  name: string;
  members: TeamMember[];
}

interface SubDepartmentManagementProps {
  departmentName: string;
  onClose: () => void;
  onUpdateTeamData: (newData: TeamData) => void;
  members: TeamMember[];
  teamData: TeamData;
}

export const SubDepartmentManagement: React.FC<SubDepartmentManagementProps> = ({
  departmentName,
  onClose,
  onUpdateTeamData,
  members,
  teamData
}) => {
  const [subDepartments, setSubDepartments] = useState<SubDepartment[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAddMemberForm, setShowAddMemberForm] = useState<string | null>(null);
  const [showImportMembers, setShowImportMembers] = useState(false);
  const [newSubDepartment, setNewSubDepartment] = useState({
    name: '',
    members: []
  });
  const [newMember, setNewMember] = useState<Partial<TeamMember>>({
    name: '',
    role: '',
    imageUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
    department: departmentName,
    contacts: {
      email: '',
      whatsapp: '',
      teams: '',
      phone: '',
      whatsappGroup: ''
    }
  });
  const [availableMembers, setAvailableMembers] = useState(members);

  const handleAddSubDepartment = () => {
    if (!newSubDepartment.name) {
      toast.error('Nome do setor é obrigatório');
      return;
    }

    const newDept: SubDepartment = {
      id: uuidv4(),
      name: newSubDepartment.name,
      members: []
    };

    setSubDepartments([...subDepartments, newDept]);
    setNewSubDepartment({ name: '', members: [] });
    setShowAddForm(false);
    toast.success('Setor adicionado com sucesso');
  };

  const handleAddMember = (subDepartmentId: string) => {
    if (!newMember.name) {
      toast.error('Nome do membro é obrigatório');
      return;
    }

    const member: TeamMember = {
      id: uuidv4(),
      name: newMember.name,
      role: newMember.role || '',
      imageUrl: newMember.imageUrl || '',
      department: departmentName,
      contacts: newMember.contacts
    };

    setSubDepartments(subDepartments.map(dept => {
      if (dept.id === subDepartmentId) {
        return {
          ...dept,
          members: [...dept.members, member]
        };
      }
      return dept;
    }));

    setNewMember({
      name: '',
      role: '',
      imageUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
      department: departmentName,
      contacts: {
        email: '',
        whatsapp: '',
        teams: '',
        phone: '',
        whatsappGroup: ''
      }
    });
    setShowAddMemberForm(null);
    toast.success('Membro adicionado com sucesso');
  };

  const handleRemoveSubDepartment = (id: string) => {
    if (!window.confirm('Tem certeza que deseja remover este setor?')) return;

    const dept = subDepartments.find(d => d.id === id);
    if (dept) {
      setAvailableMembers([...availableMembers, ...dept.members]);
    }

    setSubDepartments(subDepartments.filter(d => d.id !== id));
    toast.success('Setor removido com sucesso');
  };

  const handleMemberAssignment = (memberId: string, subDepartmentId: string) => {
    const member = availableMembers.find(m => m.id === memberId);
    if (!member) return;

    setSubDepartments(subDepartments.map(dept => {
      if (dept.id === subDepartmentId) {
        return {
          ...dept,
          members: [...dept.members, member]
        };
      }
      return dept;
    }));

    setAvailableMembers(availableMembers.filter(m => m.id !== memberId));
  };

  const handleRemoveMember = (memberId: string, subDepartmentId: string) => {
    const dept = subDepartments.find(d => d.id === subDepartmentId);
    if (!dept) return;

    const member = dept.members.find(m => m.id === memberId);
    if (!member) return;

    setSubDepartments(subDepartments.map(dept => {
      if (dept.id === subDepartmentId) {
        return {
          ...dept,
          members: dept.members.filter(m => m.id !== memberId)
        };
      }
      return dept;
    }));

    setAvailableMembers([...availableMembers, member]);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-xl font-bold">Gerenciar Setores - {departmentName}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 flex-1 overflow-auto">
          <div className="mb-6">
            <button
              onClick={() => setShowAddForm(true)}
              className="bg-orange-500 text-white px-4 py-2 rounded-md hover:bg-orange-600 flex items-center gap-2"
            >
              <Plus size={20} />
              Adicionar Setor
            </button>
          </div>

          {/* Lista de setores */}
          <div className="grid gap-6">
            {subDepartments.map(dept => (
              <div key={dept.id} className="border rounded-lg p-4">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium">{dept.name}</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowImportMembers(true)}
                      className="text-blue-500 hover:text-blue-700"
                      title="Importar da Solides"
                    >
                      <Download size={20} />
                    </button>
                    <button
                      onClick={() => setShowAddMemberForm(dept.id)}
                      className="text-green-500 hover:text-green-700"
                      title="Adicionar Novo Membro"
                    >
                      <UserPlus size={20} />
                    </button>
                    <button
                      onClick={() => handleRemoveSubDepartment(dept.id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>

                {/* Membros do setor */}
                <div className="space-y-2">
                  <h4 className="font-medium text-gray-700">Membros:</h4>
                  {dept.members.map(member => (
                    <div key={member.id} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                      <div className="flex items-center gap-3">
                        <img
                          src={member.imageUrl}
                          alt={member.name}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                        <div>
                          <div className="font-medium">{member.name}</div>
                          {member.role && (
                            <div className="text-sm text-gray-500">{member.role}</div>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveMember(member.id, dept.id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}

                  {/* Adicionar membro existente */}
                  {availableMembers.length > 0 && (
                    <div className="mt-2">
                      <select
                        onChange={(e) => handleMemberAssignment(e.target.value, dept.id)}
                        className="w-full p-2 border rounded"
                        value=""
                      >
                        <option value="">Adicionar membro existente...</option>
                        {availableMembers.map(member => (
                          <option key={member.id} value={member.id}>
                            {member.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Modal para adicionar novo membro */}
                {showAddMemberForm === dept.id && (
                  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[70]">
                    <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full">
                      <h3 className="text-lg font-bold mb-4">Adicionar Novo Membro</h3>
                      <form onSubmit={(e) => { e.preventDefault(); handleAddMember(dept.id); }}>
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Nome</label>
                            <input
                              type="text"
                              value={newMember.name}
                              onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                              required
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700">Cargo</label>
                            <input
                              type="text"
                              value={newMember.role}
                              onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}
                              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700">Foto</label>
                            <ImageUpload
                              onUploadComplete={(url) => setNewMember({ ...newMember, imageUrl: url })}
                            />
                          </div>

                          <div className="space-y-3">
                            <h4 className="font-medium text-gray-700">Informações de Contato</h4>
                            <div>
                              <label className="block text-sm font-medium text-gray-700">Email</label>
                              <input
                                type="email"
                                value={newMember.contacts?.email}
                                onChange={(e) => setNewMember({
                                  ...newMember,
                                  contacts: { ...newMember.contacts, email: e.target.value }
                                })}
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700">WhatsApp</label>
                              <input
                                type="text"
                                value={newMember.contacts?.whatsapp}
                                onChange={(e) => setNewMember({
                                  ...newMember,
                                  contacts: { ...newMember.contacts, whatsapp: e.target.value }
                                })}
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700">Teams</label>
                              <input
                                type="text"
                                value={newMember.contacts?.teams}
                                onChange={(e) => setNewMember({
                                  ...newMember,
                                  contacts: { ...newMember.contacts, teams: e.target.value }
                                })}
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700">Telefone</label>
                              <input
                                type="tel"
                                value={newMember.contacts?.phone}
                                onChange={(e) => setNewMember({
                                  ...newMember,
                                  contacts: { ...newMember.contacts, phone: e.target.value }
                                })}
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="mt-6 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowAddMemberForm(null)}
                            className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600"
                          >
                            Adicionar
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal para adicionar setor */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full">
            <h3 className="text-lg font-bold mb-4">Adicionar Novo Setor</h3>
            <form onSubmit={(e) => { e.preventDefault(); handleAddSubDepartment(); }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Nome do Setor</label>
                  <input
                    type="text"
                    value={newSubDepartment.name}
                    onChange={(e) => setNewSubDepartment({ ...newSubDepartment, name: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                    required
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600"
                >
                  Adicionar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal para importar membros da Solides */}
      {showImportMembers && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-4xl w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Importar Membros da Solides</h3>
              <button
                onClick={() => setShowImportMembers(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={24} />
              </button>
            </div>
            <SolidesEmployeesList
              teamData={teamData}
              onUpdateTeamData={onUpdateTeamData}
            />
          </div>
        </div>
      )}
    </div>
  );
};