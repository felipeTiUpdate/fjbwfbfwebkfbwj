import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { TeamData, TeamMember } from '../types';
import { Plus, Search, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';
import { addTeamMember } from '../lib/api';

interface SolidesEmployee {
  id: string;
  solides_id: string;
  name: string;
  email: string;
  department_name: string;
  position_name: string;
  active: boolean;
}

interface SolidesEmployeesListProps {
  teamData: TeamData;
  onUpdateTeamData: (newData: TeamData) => void;
}

export const SolidesEmployeesList: React.FC<SolidesEmployeesListProps> = ({
  teamData,
  onUpdateTeamData
}) => {
  const [employees, setEmployees] = useState<SolidesEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<SolidesEmployee | null>(null);

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('solides_employees')
        .select('*')
        .order('name');

      if (error) throw error;

      setEmployees(data || []);
    } catch (error) {
      console.error('Error fetching Solides employees:', error);
      toast.error('Erro ao carregar funcionários da Solides');
    } finally {
      setLoading(false);
    }
  };

  const filteredEmployees = employees.filter(employee => {
    const matchesSearch = employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         employee.department_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         employee.position_name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesDepartment = !selectedDepartment || employee.department_name === selectedDepartment;
    
    return matchesSearch && matchesDepartment;
  });

  const uniqueDepartments = Array.from(new Set(employees.map(e => e.department_name))).filter(Boolean);

  const handleAddToTeam = async (employee: SolidesEmployee) => {
    setSelectedEmployee(employee);
    setShowAddForm(true);
  };

  const handleConfirmAdd = async (departmentName: string, role: string) => {
    if (!selectedEmployee) return;

    const newMember: TeamMember = {
      id: uuidv4(),
      name: selectedEmployee.name,
      role: role,
      imageUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
      department: departmentName,
      contacts: {
        email: selectedEmployee.email || '',
        whatsapp: '',
        teams: '',
        phone: '',
        whatsappGroup: ''
      }
    };

    const success = await addTeamMember(newMember);

    if (success) {
      const updatedTeamData = { ...teamData };
      
      if (departmentName === 'Diretoria') {
        updatedTeamData.directors.push(newMember);
      } else {
        const department = updatedTeamData.departments.find(d => d.name === departmentName);
        if (department) {
          department.members.push(newMember);
        }
      }

      onUpdateTeamData(updatedTeamData);
      toast.success(`${selectedEmployee.name} adicionado à equipe com sucesso`);
    } else {
      toast.error(`Erro ao adicionar ${selectedEmployee.name} à equipe`);
    }

    setShowAddForm(false);
    setSelectedEmployee(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full max-h-[calc(100vh-200px)]">
      <div className="flex flex-col sm:flex-row gap-4 mb-4 sticky top-0 bg-white z-10 p-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Buscar por nome, departamento ou cargo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-md"
            />
          </div>
        </div>
        
        <select
          value={selectedDepartment}
          onChange={(e) => setSelectedDepartment(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-md min-w-[200px]"
        >
          <option value="">Todos os departamentos</option>
          {uniqueDepartments.map(dept => (
            <option key={dept} value={dept}>{dept}</option>
          ))}
        </select>
      </div>

      <div className="overflow-y-auto flex-1 px-4">
        <div className="grid gap-4">
          {filteredEmployees.map(employee => (
            <div
              key={employee.solides_id}
              className="bg-white p-4 rounded-lg shadow border border-gray-200 flex items-center justify-between"
            >
              <div>
                <h4 className="font-medium">{employee.name}</h4>
                <div className="text-sm text-gray-500">
                  {employee.department_name && (
                    <span className="mr-2">{employee.department_name}</span>
                  )}
                  {employee.position_name && (
                    <span>• {employee.position_name}</span>
                  )}
                </div>
              </div>
              
              <button
                onClick={() => handleAddToTeam(employee)}
                className="flex items-center gap-2 px-3 py-1 bg-orange-500 text-white rounded-md hover:bg-orange-600 transition-colors"
              >
                <UserPlus size={16} />
                <span>Adicionar à Equipe</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {showAddForm && selectedEmployee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[70]">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full m-4">
            <h3 className="text-lg font-bold mb-4">Adicionar à Equipe</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const form = e.target as HTMLFormElement;
              const department = (form.elements.namedItem('department') as HTMLSelectElement).value;
              const role = (form.elements.namedItem('role') as HTMLInputElement).value;
              handleConfirmAdd(department, role);
            }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Nome</label>
                  <div className="mt-1 text-gray-900">{selectedEmployee.name}</div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Departamento</label>
                  <select
                    name="department"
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
                  <label className="block text-sm font-medium text-gray-700">Cargo</label>
                  <input
                    type="text"
                    name="role"
                    defaultValue={selectedEmployee.position_name || ''}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-orange-500 focus:ring-orange-500"
                    required
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setSelectedEmployee(null);
                  }}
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
  );
};