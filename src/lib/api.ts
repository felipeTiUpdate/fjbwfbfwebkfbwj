import { supabase, retryOperation } from './supabase';
import { TeamMember, Department, TeamData } from '../types';

// Types for database records
interface DirectorRecord {
  id: string;
  name: string;
  role: string | null;
  image_url: string | null;
  email: string | null;
  whatsapp: string | null;
  teams: string | null;
  phone: string | null;
  whatsapp_group: string | null;
  display_order: number | null;
}

interface DepartmentRecord {
  id: string;
  name: string;
  whatsapp_group: string | null;
  display_order: number | null;
}

interface TeamMemberRecord {
  id: string;
  name: string;
  role: string | null;
  image_url: string | null;
  department_id: string;
  email: string | null;
  whatsapp: string | null;
  teams: string | null;
  phone: string | null;
  whatsapp_group: string | null;
  display_order: number | null;
}

// Convert database record to app model
const convertDirectorToTeamMember = (director: DirectorRecord): TeamMember => ({
  id: director.id,
  name: director.name,
  role: director.role || '',
  imageUrl: director.image_url || '',
  department: 'Diretoria',
  contacts: {
    email: director.email || '',
    whatsapp: director.whatsapp || '',
    teams: director.teams || '',
    phone: director.phone || '',
    whatsappGroup: director.whatsapp_group || ''
  },
  displayOrder: director.display_order || 0
});

const convertTeamMemberRecord = (member: TeamMemberRecord): TeamMember => ({
  id: member.id,
  name: member.name,
  role: member.role || '',
  imageUrl: member.image_url || '',
  department: '', // Will be filled in later
  contacts: {
    email: member.email || '',
    whatsapp: member.whatsapp || '',
    teams: member.teams || '',
    phone: member.phone || '',
    whatsappGroup: member.whatsapp_group || ''
  },
  displayOrder: member.display_order || 0
});

// Add new department
export const addDepartment = async (department: Department): Promise<string | null> => {
  try {
    // Get current max display_order
    const { data: maxOrderData, error: maxOrderError } = await supabase
      .from('departments')
      .select('display_order')
      .order('display_order', { ascending: false })
      .limit(1)
      .single();

    if (maxOrderError && maxOrderError.code !== 'PGRST116') {
      console.error('Error getting max order:', maxOrderError);
      return null;
    }

    // Get Financeiro department's display_order
    const { data: financeiroData, error: financeiroError } = await supabase
      .from('departments')
      .select('display_order')
      .eq('name', 'Financeiro')
      .single();

    if (financeiroError && financeiroError.code !== 'PGRST116') {
      console.error('Error getting Financeiro department:', financeiroError);
      return null;
    }

    let newDisplayOrder: number;

    if (financeiroData) {
      // If Financeiro exists, place new department right after it
      newDisplayOrder = financeiroData.display_order + 1;

      // Shift all departments after Financeiro
      const { error: updateError } = await supabase
        .from('departments')
        .update({ display_order: supabase.raw('display_order + 1') })
        .gt('display_order', financeiroData.display_order);

      if (updateError) {
        console.error('Error shifting departments:', updateError);
        return null;
      }
    } else {
      // If Financeiro doesn't exist, add to the end
      newDisplayOrder = maxOrderData ? (maxOrderData.display_order || 0) + 1 : 0;
    }

    // Insert the department with the calculated display_order
    const { data, error } = await supabase
      .from('departments')
      .insert({
        name: department.name,
        whatsapp_group: department.whatsappGroup || null,
        display_order: newDisplayOrder
      })
      .select()
      .single();

    if (error) {
      console.error('Error adding department:', error);
      return null;
    }

    return data.id;
  } catch (error) {
    console.error('Error in addDepartment:', error);
    return null;
  }
};

// Add new team member
export const addTeamMember = async (member: TeamMember): Promise<boolean> => {
  try {
    // If it's a director
    if (member.department === 'Diretoria') {
      const { error } = await supabase
        .from('directors')
        .insert({
          id: member.id,
          name: member.name,
          role: member.role || null,
          image_url: member.imageUrl || null,
          email: member.contacts?.email || null,
          whatsapp: member.contacts?.whatsapp || null,
          teams: member.contacts?.teams || null,
          phone: member.contacts?.phone || null,
          whatsapp_group: member.contacts?.whatsappGroup || null
        });

      if (error) {
        console.error('Error adding director:', error);
        return false;
      }
    } else {
      // Get department ID first
      const { data: departmentData, error: deptError } = await supabase
        .from('departments')
        .select('id')
        .eq('name', member.department)
        .single();

      if (deptError || !departmentData) {
        console.error('Error getting department:', deptError);
        return false;
      }

      // Add the member
      const { error } = await supabase
        .from('team_members')
        .insert({
          id: member.id,
          name: member.name,
          role: member.role || null,
          image_url: member.imageUrl || null,
          department_id: departmentData.id,
          email: member.contacts?.email || null,
          whatsapp: member.contacts?.whatsapp || null,
          teams: member.contacts?.teams || null,
          phone: member.contacts?.phone || null,
          whatsapp_group: member.contacts?.whatsappGroup || null
        });

      if (error) {
        console.error('Error adding team member:', error);
        return false;
      }
    }

    return true;
  } catch (error) {
    console.error('Error in addTeamMember:', error);
    return false;
  }
};

// Fetch all team data with retry mechanism
export const fetchTeamData = async (): Promise<TeamData | null> => {
  return retryOperation(async () => {
    try {
      const timeoutPromise = new Promise<null>((resolve) => {
        setTimeout(() => resolve(null), 8000);
      });

      const fetchPromise = (async () => {
        // Fetch directors
        const { data: directorsData, error: directorsError } = await supabase
          .from('directors')
          .select('*')
          .order('display_order', { ascending: true });
        
        if (directorsError) throw directorsError;
        
        if (!directorsData || directorsData.length === 0) {
          console.log('No directors found in database');
          return null;
        }
        
        // Fetch departments with order
        const { data: departmentsData, error: departmentsError } = await supabase
          .from('departments')
          .select('*')
          .order('display_order', { ascending: true });
        
        if (departmentsError) throw departmentsError;
        
        // Fetch team members
        const { data: teamMembersData, error: teamMembersError } = await supabase
          .from('team_members')
          .select('*')
          .order('display_order', { ascending: true });
        
        if (teamMembersError) throw teamMembersError;
        
        // Convert directors
        const directors = directorsData.map(convertDirectorToTeamMember);
        
        // Group team members by department
        const departments: Department[] = departmentsData.map((dept: DepartmentRecord) => {
          const deptMembers = teamMembersData
            .filter((member: TeamMemberRecord) => member.department_id === dept.id)
            .map((member: TeamMemberRecord) => {
              const convertedMember = convertTeamMemberRecord(member);
              convertedMember.department = dept.name;
              return convertedMember;
            });
          
          return {
            name: dept.name,
            whatsappGroup: dept.whatsapp_group || '',
            members: deptMembers,
            displayOrder: dept.display_order || 0
          };
        });
        
        return { directors, departments };
      })();

      return Promise.race([fetchPromise, timeoutPromise]);
    } catch (error) {
      console.error('Error fetching team data:', error);
      throw error;
    }
  });
};

// Initialize database with initial data
export const initializeDatabase = async (initialData: TeamData): Promise<boolean> => {
  try {
    console.log('Iniciando inicialização do banco de dados...');
    
    // Adicionar um timeout para evitar que a operação fique presa
    const timeoutPromise = new Promise<boolean>((resolve) => {
      setTimeout(() => {
        console.warn('Timeout ao inicializar banco de dados');
        resolve(false);
      }, 10000); // 10 segundos de timeout
    });

    // Criar uma promise para a operação de inicialização
    const initPromise = (async () => {
      try {
        // Check if data already exists
        const { count: directorCount, error: countError } = await supabase
          .from('directors')
          .select('*', { count: 'exact', head: true });
        
        if (countError) {
          console.error('Erro ao verificar se os dados existem:', countError);
          return false;
        }
        
        // If data already exists, don't initialize
        if (directorCount && directorCount > 0) {
          console.log('Banco de dados já inicializado');
          return true;
        }
        
        console.log('Inserindo departamentos...');
        
        // Find Financeiro index for ordering
        const financeiroIndex = initialData.departments.findIndex(d => d.name === 'Financeiro');
        
        // Insert departments with correct order
        const departmentInserts = initialData.departments.map(async (dept, index) => {
          // Calculate display_order to ensure Financeiro and subsequent departments are ordered correctly
          let displayOrder = index;
          if (dept.name === 'Financeiro') {
            displayOrder = financeiroIndex;
          } else if (index > financeiroIndex) {
            displayOrder = index + 1;
          }

          const { data, error } = await supabase
            .from('departments')
            .insert({
              name: dept.name,
              whatsapp_group: dept.whatsappGroup || null,
              display_order: displayOrder
            })
            .select();
          
          if (error) {
            console.error(`Erro ao inserir departamento ${dept.name}:`, error);
            return null;
          }
          
          return { dept, dbRecord: data[0] };
        });
        
        const departmentResults = await Promise.all(departmentInserts);
        const departmentMap = new Map();
        
        departmentResults.forEach(result => {
          if (result) {
            departmentMap.set(result.dept.name, result.dbRecord.id);
          }
        });
        
        console.log('Inserindo diretores...');
        
        // Insert directors
        const directorInserts = initialData.directors.map(async (director, index) => {
          const { error } = await supabase
            .from('directors')
            .insert({
              id: director.id,
              name: director.name,
              role: director.role || null,
              image_url: director.imageUrl || null,
              email: director.contacts?.email || null,
              whatsapp: director.contacts?.whatsapp || null,
              teams: director.contacts?.teams || null,
              phone: director.contacts?.phone || null,
              whatsapp_group: director.contacts?.whatsappGroup || null,
              display_order: index
            });
          
          if (error) {
            console.error(`Erro ao inserir diretor ${director.name}:`, error);
            return false;
          }
          
          return true;
        });
        
        console.log('Inserindo membros da equipe...');
        
        // Insert team members
        const memberInserts = initialData.departments.flatMap((dept, deptIndex) => 
          dept.members.map(async (member, memberIndex) => {
            const departmentId = departmentMap.get(dept.name);
            
            if (!departmentId) {
              console.error(`ID do departamento não encontrado para ${dept.name}`);
              return false;
            }
            
            const { error } = await supabase
              .from('team_members')
              .insert({
                id: member.id,
                name: member.name,
                role: member.role || null,
                image_url: member.imageUrl || null,
                department_id: departmentId,
                email: member.contacts?.email || null,
                whatsapp: member.contacts?.whatsapp || null,
                teams: member.contacts?.teams || null,
                phone: member.contacts?.phone || null,
                whatsapp_group: member.contacts?.whatsappGroup || null,
                display_order: memberIndex
              });
            
            if (error) {
              console.error(`Erro ao inserir membro da equipe ${member.name}:`, error);
              return false;
            }
            
            return true;
          })
        );
        
        // Wait for all inserts to complete
        const results = await Promise.all([...directorInserts, ...memberInserts]);
        
        // Check if any insert failed
        const allSuccessful = results.every(result => result !== false);
        
        console.log('Inicialização do banco de dados concluída:', allSuccessful ? 'sucesso' : 'com erros');
        
        return allSuccessful;
      } catch (error) {
        console.error('Erro ao inicializar banco de dados:', error);
        return false;
      }
    })();

    // Usar Promise.race para implementar o timeout
    return await Promise.race([initPromise, timeoutPromise]);
  } catch (error) {
    console.error('Erro ao inicializar banco de dados:', error);
    return false;
  }
};

// Update a team member
export const updateTeamMember = async (member: TeamMember): Promise<boolean> => {
  try {
    // Check if it's a director
    if (member.department === 'Diretoria') {
      const { error } = await supabase
        .from('directors')
        .update({
          name: member.name,
          role: member.role || null,
          image_url: member.imageUrl || null,
          email: member.contacts?.email || null,
          whatsapp: member.contacts?.whatsapp || null,
          teams: member.contacts?.teams || null,
          phone: member.contacts?.phone || null,
          whatsapp_group: member.contacts?.whatsappGroup || null,
          display_order: member.displayOrder || 0
        })
        .eq('id', member.id);
      
      if (error) {
        console.error(`Erro ao atualizar diretor ${member.name}:`, error);
        return false;
      }
    } else {
      // It's a regular team member
      // First, get the department ID
      const { data: departmentData, error: deptError } = await supabase
        .from('departments')
        .select('id')
        .eq('name', member.department)
        .single();
      
      if (deptError || !departmentData) {
        console.error(`Erro ao buscar departamento ${member.department}:`, deptError);
        return false;
      }
      
      // Then update the team member
      const { error } = await supabase
        .from('team_members')
        .update({
          name: member.name,
          role: member.role || null,
          image_url: member.imageUrl || null,
          department_id: departmentData.id,
          email: member.contacts?.email || null,
          whatsapp: member.contacts?.whatsapp || null,
          teams: member.contacts?.teams || null,
          phone: member.contacts?.phone || null,
          whatsapp_group: member.contacts?.whatsappGroup || null,
          display_order: member.displayOrder || 0
        })
        .eq('id', member.id);
      
      if (error) {
        console.error(`Erro ao atualizar membro da equipe ${member.name}:`, error);
        return false;
      }
    }
    
    return true;
  } catch (error) {
    console.error('Erro ao atualizar membro da equipe:', error);
    return false;
  }
};

// Update department name
export const updateDepartmentName = async (oldName: string, newName: string): Promise<boolean> => {
  try {
    // First get the department ID and display_order
    const { data: departmentData, error: fetchError } = await supabase
      .from('departments')
      .select('id, display_order')
      .eq('name', oldName)
      .single();
    
    if (fetchError || !departmentData) {
      console.error(`Erro ao buscar departamento ${oldName}:`, fetchError);
      return false;
    }
    
    // Update the department name while maintaining its display_order
    const { error: updateError } = await supabase
      .from('departments')
      .update({ name: newName })
      .eq('id', departmentData.id);
    
    if (updateError) {
      console.error(`Erro ao atualizar nome do departamento ${oldName}:`, updateError);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Erro ao atualizar nome do departamento:', error);
    return false;
  }
};

// Update department WhatsApp group
export const updateDepartmentWhatsApp = async (departmentName: string, whatsappLink: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('departments')
      .update({ whatsapp_group: whatsappLink })
      .eq('name', departmentName);
    
    if (error) {
      console.error(`Erro ao atualizar departamento ${departmentName}:`, error);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Erro ao atualizar departamento:', error);
    return false;
  }
};

// Save image to localStorage
export const saveImageToLocalStorage = (id: string, imageUrl: string): void => {
  try {
    localStorage.setItem(`member_image_${id}`, imageUrl);
  } catch (error) {
    console.error('Erro ao salvar imagem no localStorage:', error);
  }
};

// Get image from localStorage
export const getImageFromLocalStorage = (id: string): string | null => {
  try {
    return localStorage.getItem(`member_image_${id}`);
  } catch (error) {
    console.error('Erro ao recuperar imagem do localStorage:', error);
    return null;
  }
};

// Update members order
export const updateMembersOrder = async (departmentName: string, members: TeamMember[]): Promise<boolean> => {
  try {
    // Get department ID
    const { data: departmentData, error: deptError } = await supabase
      .from('departments')
      .select('id')
      .eq('name', departmentName)
      .single();
    
    if (deptError || !departmentData) {
      console.error(`Erro ao buscar departamento ${departmentName}:`, deptError);
      return false;
    }
    
    // Update order for each member
    const updates = members.map((member, index) => 
      supabase
        .from('team_members')
        .update({ 
          display_order: index,
          department_id: departmentData.id
        })
        .eq('id', member.id)
    );
    
    // Execute all updates
    const results = await Promise.all(updates);
    
    // Check for errors
    const hasErrors = results.some(result => result.error);
    if (hasErrors) {
      console.error('Erro ao atualizar ordem dos membros');
      return false;
    }
    
    // Verify if order was saved correctly
    const { data: verifyData, error: verifyError } = await supabase
      .from('team_members')
      .select('id, display_order')
      .eq('department_id', departmentData.id)
      .order('display_order', { ascending: true });
    
    if (verifyError || !verifyData) {
      console.error('Erro ao verificar ordem dos membros:', verifyError);
      return false;
    }
    
    // Compare saved order with desired order
    const ordersMatch = verifyData.every((item, index) => 
      item.id === members[index].id && item.display_order === index
    );
    
    if (!ordersMatch) {
      console.error('Ordem dos membros não foi salva corretamente');
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Erro ao atualizar ordem dos membros:', error);
    return false;
  }
};

// Add new function to update departments order
export const updateDepartmentsOrder = async (departments: Department[]): Promise<boolean> => {
  try {
    // Update order for each department
    const updates = departments.map((dept, index) => 
      supabase
        .from('departments')
        .update({ display_order: index })
        .eq('name', dept.name)
    );
    
    // Execute all updates
    const results = await Promise.all(updates);
    
    // Check for errors
    const hasErrors = results.some(result => result.error);
    if (hasErrors) {
      console.error('Erro ao atualizar ordem dos departamentos');
      return false;
    }
    
    // Verify if order was saved correctly
    const { data: verifyData, error: verifyError } = await supabase
      .from('departments')
      .select('name, display_order')
      .order('display_order', { ascending: true });
    
    if (verifyError || !verifyData) {
      console.error('Erro ao verificar ordem dos departamentos:', verifyError);
      return false;
    }
    
    // Compare saved order with desired order
    const ordersMatch = verifyData.every((item, index) => 
      item.name === departments[index].name && item.display_order === index
    );
    
    if (!ordersMatch) {
      console.error('Ordem dos departamentos não foi salva corretamente');
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Erro ao atualizar ordem dos departamentos:', error);
    return false;
  }
};

// Delete team member with inventory check
export const deleteTeamMember = async (memberId: string, isDirector: boolean): Promise<{ success: boolean; error?: string }> => {
  try {
    // For regular team members (not directors), check if they have assigned inventory items
    if (!isDirector) {
      const { data: inventoryItems, error: inventoryError } = await supabase
        .from('inventory_items')
        .select('id, name')
        .eq('assigned_to', memberId);

      if (inventoryError) {
        console.error('Error checking inventory items:', inventoryError);
        return { success: false, error: 'Erro ao verificar itens do inventário' };
      }

      // If the member has assigned inventory items, prevent deletion
      if (inventoryItems && inventoryItems.length > 0) {
        const itemNames = inventoryItems.map(item => item.name).join(', ');
        return { 
          success: false, 
          error: `Não é possível remover este membro pois ele possui itens do inventário atribuídos: ${itemNames}. Primeiro desatribua os itens do inventário.` 
        };
      }
    }

    // Proceed with deletion if no inventory items are assigned
    const { error } = await supabase
      .from(isDirector ? 'directors' : 'team_members')
      .delete()
      .eq('id', memberId);

    if (error) {
      console.error('Error deleting team member:', error);
      return { success: false, error: 'Erro ao remover membro da equipe' };
    }

    return { success: true };
  } catch (error) {
    console.error('Error in deleteTeamMember:', error);
    return { success: false, error: 'Erro inesperado ao remover membro' };
  }
};