import React, { useState } from 'react';
import { TeamData, TeamMember, Department } from '../types';
import { Plus, Trash2, Edit, X, MoveUp, MoveDown, GripVertical, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';
import { ImageUpload } from './ImageUpload';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import { addDepartment, addTeamMember, updateDepartmentName, updateMembersOrder, updateDepartmentsOrder, updateDepartmentWhatsApp, deleteTeamMember, deleteDepartment } from '../lib/api';

import { InventoryList } from './InventoryList';
import { SubDepartmentManagement } from './SubDepartmentManagement';

interface TeamManagementProps {
  teamData: TeamData;
  onUpdateTeamData: (newData: TeamData) => void;
  onClose: () => void;
  userId?: string;
}

export const TeamManagement: React.FC<TeamManagementProps> = ({ 
  teamData, 
  onUpdateTeamData,
  onClose,
  userId
}) => {
  const [activeTab, setActiveTab] = useState<'members' | 'departments' | 'inventory'>('members');
  const [showAddMemberForm, setShowAddMemberForm] = useState(false);
  const [showAddDepartmentForm, setShowAddDepartmentForm] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [editingDepartmentOriginalName, setEditingDepartmentOriginalName] = useState<string | null>(null);
  const [editingWhatsAppGroup, setEditingWhatsAppGroup] = useState<{name: string, link: string} | null>(null);

  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null);
  const [showSubDepartments, setShowSubDepartments] = useState(false);
  const [newMember, setNewMember] = useState<Partial<TeamMember>>({
    name: '',
    role: '',
    imageUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
    department: '',
    contacts: {
      email: '',
      whatsapp: '',
      teams: '',
      phone: '',
      whatsappGroup: ''
    }
  });
  const [newDepartment, setNewDepartment] = useState<Partial<Department>>({
    name: '',
    whatsappGroup: '',
    members: []
  });

  const handleDragEnd = async (result: any) => {
    if (!result.destination) return;

    const { source, destination, type } = result;

    if (type === 'department') {
      const updatedDepartments = Array.from(teamData.departments);
      const [removed] = updatedDepartments.splice(source.index, 1);
      updatedDepartments.splice(destination.index, 0, removed);

      const loadingToast = toast.loading('Salvando nova ordem dos departamentos...');

      try {
        const success = await updateDepartmentsOrder(updatedDepartments);
        
        if (success) {
          toast.dismiss(loadingToast);
          toast.success('Ordem dos departamentos atualizada com sucesso');
          onUpdateTeamData({
            ...teamData,
            departments: updatedDepartments
          });
        } else {
          toast.dismiss(loadingToast);
          toast.error('Erro ao salvar a nova ordem dos departamentos');
          
          const [revert] = updatedDepartments.splice(destination.index, 1);
          updatedDepartments.splice(source.index, 0, revert);
          onUpdateTeamData({
            ...teamData,
            departments: updatedDepartments
          });
        }
      } catch (error) {
        toast.dismiss(loadingToast);
        toast.error('Erro ao atualizar ordem dos departamentos');
      }
    } else {
      const departmentId = source.droppableId;
      const updatedTeamData = { ...teamData };
      const department = updatedTeamData.departments.find(d => d.name === departmentId);

      if (department) {
        const loadingToast = toast.loading('Salvando nova ordem...');

        const [removed] = department.members.splice(source.index, 1);
        department.members.splice(destination.index, 0, removed);
        
        try {
          const success = await updateMembersOrder(departmentId, department.members);
          
          if (success) {
            toast.dismiss(loadingToast);
            toast.success('Ordem dos membros atualizada com sucesso');
            onUpdateTeamData(updatedTeamData);
          } else {
            toast.dismiss(loadingToast);
            toast.error('Erro ao salvar a nova ordem dos membros');
            
            const [revert] = department.members.splice(destination.index, 1);
            department.members.splice(source.index, 0, revert);
            onUpdateTeamData({ ...updatedTeamData });
          }
        } catch (error) {
          toast.dismiss(loadingToast);
          toast.error('Erro ao atualizar ordem dos membros');
          
          const [revert] = department.members.splice(destination.index, 1);
          department.members.splice(source.index, 0, revert);
          onUpdateTeamData({ ...updatedTeamData });
        }
      }
    }
  };

  const handleMoveMember = async (departmentName: string, index: number, direction: 'up' | 'down') => {
    const updatedTeamData = { ...teamData };
    const department = updatedTeamData.departments.find(d => d.name === departmentName);

    if (department) {
      const newIndex = direction === 'up' ? index - 1 : index + 1;
      if (newIndex >= 0 && newIndex < department.members.length) {
        const loadingToast = toast.loading('Salvando nova ordem...');

        const members = [...department.members];
        [members[index], members[newIndex]] = [members[newIndex], members[index]];
        department.members = members;

        try {
          const success = await updateMembersOrder(departmentName, department.members);
          
          if (success) {
            toast.dismiss(loadingToast);
            toast.success('Ordem atualizada com sucesso');
            onUpdateTeamData(updatedTeamData);
          } else {
            toast.dismiss(loadingToast);
            toast.error('Erro ao salvar a nova ordem');
            
            [department.members[index], department.members[newIndex]] = 
              [department.members[newIndex], department.members[index]];
            onUpdateTeamData({ ...updatedTeamData });
          }
        } catch (error) {
          toast.dismiss(loadingToast);
          toast.error('Erro ao atualizar ordem');
          
          [department.members[index], department.members[newIndex]] = 
            [department.members[newIndex], department.members[index]];
          onUpdateTeamData({ ...updatedTeamData });
        }
      }
    }
  };

  const handleAddMember = async () => {
    if (!newMember.name || !newMember.department) {
      toast.error('Nome e departamento são obrigatórios');
      return;
    }

    const loadingToast = toast.loading('Adicionando membro...');

    try {
      const member: TeamMember = {
        id: uuidv4(),
        name: newMember.name || '',
        role: newMember.role || '',
        imageUrl: newMember.imageUrl || '',
        department: newMember.department || '',
        contacts: newMember.contacts
      };

      const success = await addTeamMember(member, userId);
      
      if (!success) {
        toast.dismiss(loadingToast);
        toast.error('Erro ao salvar membro no banco de dados');
        return;
      }

      const updatedTeamData = { ...teamData };

      if (member.department === 'Diretoria') {
        updatedTeamData.directors.push(member);
      } else {
        const department = updatedTeamData.departments.find(d => d.name === member.department);
        if (department) {
          department.members.push(member);
        }
      }

      onUpdateTeamData(updatedTeamData);
      setShowAddMemberForm(false);
      
      toast.dismiss(loadingToast);
      toast.success('Membro adicionado com sucesso');
      
      setNewMember({
        name: '',
        role: '',
        imageUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
        department: '',
        contacts: {
          email: '',
          whatsapp: '',
          teams: '',
          phone: '',
          whatsappGroup: ''
        }
      });
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error('Erro ao adicionar membro');
      console.error('Error adding member:', error);
    }
  };

  const handleAddDepartment = async () => {
    if (!newDepartment.name) {
      toast.error('Nome do departamento é obrigatório');
      return;
    }

    if (teamData.departments.some(d => d.name === newDepartment.name)) {
      toast.error('Já existe um departamento com este nome');
      return;
    }

    const loadingToast = toast.loading('Adicionando departamento...');

    try {
      const department: Department = {
        name: newDepartment.name,
        whatsappGroup: newDepartment.whatsappGroup || '',
        members: []
      };

      const insertedDepartmentId = await addDepartment(department, userId);

      if (!insertedDepartmentId) {
        toast.dismiss(loadingToast);
        toast.error('Erro ao salvar departamento no banco de dados');
        return;
      }

      const updatedTeamData = {
        ...teamData,
        departments: [...teamData.departments, department]
      };

      onUpdateTeamData(updatedTeamData);
      setShowAddDepartmentForm(false);
      
      toast.dismiss(loadingToast);
      toast.success('Departamento adicionado com sucesso');

      setNewDepartment({
        name: '',
        whatsappGroup: '',
        members: []
      });
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error('Erro ao adicionar departamento');
      console.error('Error adding department:', error);
    }
  };

  const handleRemoveMember = async (member: TeamMember) => {
    if (!window.confirm(`Tem certeza que deseja remover ${member.name}?`)) return;

    const loadingToast = toast.loading('Removendo membro...');

    try {
      const result = await deleteTeamMember(member.id, member.department === 'Diretoria', userId);

      if (result.success) {
        const updatedTeamData = { ...teamData };

        if (member.department === 'Diretoria') {
          updatedTeamData.directors = updatedTeamData.directors.filter(d => d.id !== member.id);
        } else {
          updatedTeamData.departments = updatedTeamData.departments.map(dept => ({
            ...dept,
            members: dept.members.filter(m => m.id !== member.id)
          }));
        }

        onUpdateTeamData(updatedTeamData);
        toast.dismiss(loadingToast);
        toast.success(`${member.name} removido com sucesso`);
      } else {
        toast.dismiss(loadingToast);
        toast.error(result.error || `Erro ao remover ${member.name}`);
      }
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error('Erro ao remover membro');
      console.error('Error removing member:', error);
    }
  };

  const handleRemoveDepartment = async (departmentName: string) => {
    const department = teamData.departments.find(d => d.name === departmentName);
    if (!department) return;

    if (department.members.length > 0) {
      toast.error('Remova todos os membros antes de excluir o departamento');
      return;
    }

    if (!window.confirm(`Tem certeza que deseja remover o departamento ${departmentName}?`)) return;
    const loadingToast = toast.loading('Removendo departamento...');

    try {
      const success = await deleteDepartment(departmentName, userId);

      if (!success) {
        toast.dismiss(loadingToast);
        toast.error('Erro ao remover departamento do banco de dados');
        return;
      }

      const updatedTeamData = {
        ...teamData,
        departments: teamData.departments.filter(d => d.name !== departmentName)
      };

      onUpdateTeamData(updatedTeamData);
      toast.dismiss(loadingToast);
      toast.success(`Departamento ${departmentName} removido com sucesso`);
    } catch (error) {
      console.error('Erro ao remover departamento:', error);
      toast.dismiss(loadingToast);
      toast.error('Erro inesperado ao remover departamento');
    }
  };

  const handleEditMember = () => {
    if (!editingMember) return;

    const updatedTeamData = { ...teamData };

    if (editingMember.department === 'Diretoria') {
      updatedTeamData.directors = updatedTeamData.directors.map(d =>
        d.id === editingMember.id ? editingMember : d
      );
    } else {
      updatedTeamData.departments = updatedTeamData.departments.map(dept => ({
        ...dept,
        members: dept.members.map(m => m.id === editingMember.id ? editingMember : m)
      }));
    }

    onUpdateTeamData(updatedTeamData);
    setEditingMember(null);
    toast.success('Membro atualizado com sucesso');
  };

  const handleEditDepartment = async () => {
    if (!editingDepartment || !editingDepartmentOriginalName) return;

    const loadingToast = toast.loading('Salvando departamento...');

    try {
      if (editingDepartment.name !== editingDepartmentOriginalName) {
        const renamed = await updateDepartmentName(editingDepartmentOriginalName, editingDepartment.name, userId);
        if (!renamed) {
          toast.dismiss(loadingToast);
          toast.error('Erro ao atualizar nome do departamento');
          return;
        }
      }

      const originalDepartment = teamData.departments.find(d => d.name === editingDepartmentOriginalName);
      const whatsappChanged = editingDepartment.whatsappGroup !== (originalDepartment?.whatsappGroup || '');

      if (whatsappChanged) {
        const whatsappUpdated = await updateDepartmentWhatsApp(
          editingDepartment.name,
          editingDepartment.whatsappGroup || '',
          userId
        );

        if (!whatsappUpdated) {
          toast.dismiss(loadingToast);
          toast.error('Erro ao atualizar link do grupo WhatsApp');
          return;
        }
      }

      const updatedTeamData = {
        ...teamData,
        departments: teamData.departments.map(d =>
          d.name === editingDepartmentOriginalName ? editingDepartment : d
        )
      };

      onUpdateTeamData(updatedTeamData);
      toast.dismiss(loadingToast);
      toast.success('Departamento atualizado com sucesso');
      setEditingDepartment(null);
      setEditingDepartmentOriginalName(null);
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error('Erro ao atualizar departamento');
      console.error('Erro ao atualizar departamento:', error);
    }
  };

  const handleCancelEditDepartment = () => {
    setEditingDepartment(null);
    setEditingDepartmentOriginalName(null);
  };

  const handleUpdateWhatsAppGroup = async () => {
    if (!editingWhatsAppGroup) return;

    const success = await updateDepartmentWhatsApp(
      editingWhatsAppGroup.name,
      editingWhatsAppGroup.link,
      userId
    );

    if (success) {
      const updatedDepartments = teamData.departments.map(dept => 
        dept.name === editingWhatsAppGroup.name
          ? { ...dept, whatsappGroup: editingWhatsAppGroup.link }
          : dept
      );

      onUpdateTeamData({
        ...teamData,
        departments: updatedDepartments
      });

      toast.success('Link do grupo WhatsApp atualizado com sucesso');
      setEditingWhatsAppGroup(null);
    } else {
      toast.error('Erro ao atualizar link do grupo WhatsApp');
    }
  };

  const handleManageSubDepartments = (departmentName: string) => {
    setSelectedDepartment(departmentName);
    setShowSubDepartments(true);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-xl font-bold">Gerenciar Equipe</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={24} />
          </button>
        </div>

        <div className="flex border-b">
          <button
            className={`px-4 py-2 ${activeTab === 'members' ? 'text-orange-500 border-b-2 border-orange-500' : 'text-gray-500'}`}
            onClick={() => setActiveTab('members')}
          >
            Membros
          </button>
          <button
            className={`px-4 py-2 ${activeTab === 'departments' ? 'text-orange-500 border-b-2 border-orange-500' : 'text-gray-500'}`}
            onClick={() => setActiveTab('departments')}
          >
            Departamentos
          </button>
          <button
            className={`px-4 py-2 ${activeTab === 'inventory' ? 'text-orange-500 border-b-2 border-orange-500' : 'text-gray-500'}`}
            onClick={() => setActiveTab('inventory')}
          >
            Inventário
          </button>
        </div>

        <div className="overflow-auto flex-1 p-4">
          {activeTab === 'inventory' ? (
            <InventoryList 
              teamData={teamData}
              onUpdateTeamData={onUpdateTeamData}
            />
          ) : activeTab === 'departments' ? (
            <DragDropContext onDragEnd={handleDragEnd}>
              <div>
                <div className="flex justify-between mb-4">
                  <h3 className="text-lg font-medium">Lista de Departamentos</h3>
                  <button
                    onClick={() => setShowAddDepartmentForm(true)}
                    className="bg-orange-500 text-white px-3 py-1 rounded-md hover:bg-orange-600 flex items-center gap-1"
                  >
                    <Plus size={16} />
                    Adicionar Departamento
                  </button>
                </div>

                <Droppable droppableId="departments" type="department">
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className="space-y-2"
                    >
                      {teamData.departments.map((department, index) => (
                        <Draggable
                          key={department.name}
                          draggableId={department.name}
                          index={index}
                        >
                          {(provided) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              className="flex items-center justify-between bg-white p-3 rounded-lg shadow"
                            >
                              <div className="flex items-center gap-3">
                                <div
                                  {...provided.dragHandleProps}
                                  className="cursor-move text-gray-400 hover:text-gray-600"
                                >
                                  <GripVertical size={20} />
                                </div>
                                <div>
                                  <div className="font-medium">{department.name}</div>
                                  <div className="text-sm text-gray-500">
                                    {department.members.length} membros
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {department.name === 'Operacional' && (
                                  <button
                                    onClick={() => handleManageSubDepartments(department.name)}
                                    className="text-orange-500 hover:text-orange-700"
                                    title="Gerenciar Setores"
                                  >
                                    <Users size={16} />
                                  </button>
                                )}
                                <button
                                  onClick={() => setEditingWhatsAppGroup({
                                    name: department.name,
                                    link: department.whatsappGroup || ''
                                  })}
                                  className="text-green-500 hover:text-green-700"
                                  title="Editar Grupo WhatsApp"
                                >
                                  <Users size={16} />
                                </button>
                                <button
                                  onClick={() => {
                                    setEditingDepartment({ ...department });
                                    setEditingDepartmentOriginalName(department.name);
                                  }}
                                  className="text-blue-500 hover:text-blue-700"
                                >
                                  <Edit size={16} />
                                </button>
                                <button
                                  onClick={() => handleRemoveDepartment(department.name)}
                                  className="text-red-500 hover:text-red-700"
                                  disabled={department.members.length > 0}
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            </DragDropContext>
          ) : (
            <DragDropContext onDragEnd={handleDragEnd}>
              <div>
                <div className="flex justify-between mb-4">
                  <h3 className="text-lg font-medium">Lista de Membros</h3>
                  <button
                    onClick={() => setShowAddMemberForm(true)}
                    className="bg-orange-500 text-white px-3 py-1 rounded-md hover:bg-orange-600 flex items-center gap-1"
                  >
                    <Plus size={16} />
                    Adicionar Membro
                  </button>
                </div>

                {teamData.departments.map(department => (
                  <Droppable key={department.name} droppableId={department.name}>
                    {(provided) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className="mb-6"
                      >
                        <h4 className="font-medium mb-2">{department.name}</h4>
                        {department.members.map((member, index) => (
                          <Draggable
                            key={member.id}
                            draggableId={member.id}
                            index={index}
                          >
                            {(provided) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                className="flex items-center justify-between bg-white p-3 rounded-lg shadow mb-2"
                              >
                                <div className="flex items-center gap-3">
                                  <div
                                    {...provided.dragHandleProps}
                                    className="cursor-move text-gray-400 hover:text-gray-600"
                                  >
                                    <GripVertical size={20} />
                                  </div>
                                  <img
                                    src={member.imageUrl}
                                    alt={member.name}
                                    className="w-10 h-10 rounded-full object-cover"
                                  />
                                  <div>
                                    <div className="font-medium">{member.name}</div>
                                    <div className="text-sm text-gray-500">{member.role}</div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => handleMoveMember(department.name, index, 'up')}
                                    disabled={index === 0}
                                    className="text-gray-500 hover:text-gray-700 disabled:opacity-30"
                                  >
                                    <MoveUp size={16} />
                                  </button>
                                  <button
                                    onClick={() => handleMoveMember(department.name, index, 'down')}
                                    disabled={index === department.members.length - 1}
                                    className="text-gray-500 hover:text-gray-700 disabled:opacity-30"
                                  >
                                    <MoveDown size={16} />
                                  </button>
                                  <button
                                    onClick={() => setEditingMember(member)}
                                    className="text-blue-500 hover:text-blue-700"
                                  >
                                    <Edit size={16} />
                                  </button>
                                  <button
                                    onClick={() => handleRemoveMember(member)}
                                    className="text-red-500 hover:text-red-700"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                ))}
              </div>
            </DragDropContext>
          )}
        </div>
      </div>

      {showSubDepartments && selectedDepartment && (
        <SubDepartmentManagement
          departmentName={selectedDepartment}
          onClose={() => setShowSubDepartments(false)}
          onUpdateTeamData={onUpdateTeamData}
          members={teamData.departments.find(d => d.name === selectedDepartment)?.members || []}
          teamData={teamData}
        />
      )}

      {editingMember && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full">
            <h3 className="text-lg font-bold mb-4">Editar Membro</h3>
            <form onSubmit={(e) => { e.preventDefault(); handleEditMember(); }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Nome</label>
                  <input
                    type="text"
                    value={editingMember.name}
                    onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Cargo</label>
                  <input
                    type="text"
                    value={editingMember.role}
                    onChange={(e) => setEditingMember({ ...editingMember, role: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Departamento</label>
                  <select
                    value={editingMember.department}
                    onChange={(e) => setEditingMember({ ...editingMember, department: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                    required
                  >
                    <option value="Diretoria">Diretoria</option>
                    {teamData.departments.map(dept => (
                      <option key={dept.name} value={dept.name}>{dept.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Foto</label>
                  <div className="flex items-center gap-4">
                    <img
                      src={editingMember.imageUrl}
                      alt={editingMember.name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                    <ImageUpload
                      onUploadComplete={(url) => setEditingMember({ ...editingMember, imageUrl: url })}
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-medium text-gray-700">Informações de Contato</h4>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Email</label>
                    <input
                      type="email"
                      value={editingMember.contacts?.email || ''}
                      onChange={(e) => setEditingMember({
                        ...editingMember,
                        contacts: { ...editingMember.contacts, email: e.target.value }
                      })}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">WhatsApp</label>
                    <input
                      type="text"
                      value={editingMember.contacts?.whatsapp || ''}
                      onChange={(e) => setEditingMember({
                        ...editingMember,
                        contacts: { ...editingMember.contacts, whatsapp: e.target.value }
                      })}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Teams</label>
                    <input
                      type="text"
                      value={editingMember.contacts?.teams || ''}
                      onChange={(e) => setEditingMember({
                        ...editingMember,
                        contacts: { ...editingMember.contacts, teams: e.target.value }
                      })}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Telefone</label>
                    <input
                      type="tel"
                      value={editingMember.contacts?.phone || ''}
                      onChange={(e) => setEditingMember({
                        ...editingMember,
                        contacts: { ...editingMember.contacts, phone: e.target.value }
                      })}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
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

      {showAddMemberForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full">
            <h3 className="text-lg font-bold mb-4">Adicionar Novo Membro</h3>
            <form onSubmit={(e) => { e.preventDefault(); handleAddMember(); }}>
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
                  <label className="block text-sm font-medium text-gray-700">Departamento</label>
                  <select
                    value={newMember.department}
                    onChange={(e) => setNewMember({ ...newMember, department: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                    required
                  >
                    <option value="">Selecione um departamento</option>
                    <option value="Diretoria">Diretoria</option>
                    {teamData.departments.map(dept => (
                      <option key={dept.name} value={dept.name}>{dept.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Foto</label>
                  <ImageUpload
                    onUploadComplete={(url) => setNewMember({ ...newMember, imageUrl: url })}
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddMemberForm(false)}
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

      {showAddDepartmentForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full">
            <h3 className="text-lg font-bold mb-4">Adicionar Novo Departamento</h3>
            <form onSubmit={(e) => { e.preventDefault(); handleAddDepartment(); }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Nome do Departamento</label>
                  <input
                    type="text"
                    value={newDepartment.name}
                    onChange={(e) => setNewDepartment({ ...newDepartment, name: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Link do Grupo WhatsApp</label>
                  <input
                    type="text"
                    value={newDepartment.whatsappGroup}
                    onChange={(e) => setNewDepartment({ ...newDepartment, whatsappGroup: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddDepartmentForm(false)}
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

      {editingWhatsAppGroup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full">
            <h3 className="text-lg font-bold mb-4">Editar Grupo WhatsApp</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Departamento</label>
                <div className="mt-1 text-gray-900">{editingWhatsAppGroup.name}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Link do Grupo</label>
                <input
                  type="text"
                  value={editingWhatsAppGroup.link}
                  onChange={(e) => setEditingWhatsAppGroup({
                    ...editingWhatsAppGroup,
                    link: e.target.value
                  })}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                  placeholder="https://chat.whatsapp.com/..."
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setEditingWhatsAppGroup(null)}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleUpdateWhatsAppGroup}
                className="px-4 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600"
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};