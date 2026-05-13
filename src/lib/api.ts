import { 
  db, 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  where,
  writeBatch,
  retryOperation 
} from './firebase';
import { TeamMember, Department, TeamData } from '../types';

// Types for database records
interface DirectorRecord {
  id: string;
  user_id: string;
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
  user_id: string;
  name: string;
  whatsapp_group: string | null;
  display_order: number | null;
}

interface TeamMemberRecord {
  id: string;
  user_id: string;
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
  level: string | null;
  employment_type: string | null;
  source: string | null;
  external_id: string | null;
}

// Convert database record to app model
const convertDirectorToTeamMember = (director: DirectorRecord): TeamMember => ({
  id: director.id,
  name: director.name,
  role: director.role || '',
  imageUrl: director.image_url || '',
  department: 'Diretoria',
  level: 'Estratégico',
  employmentType: 'CLT',
  source: 'manual',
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
  department: '',
  level: (member.level as 'Operacional' | 'Tático' | 'Estratégico') || undefined,
  employmentType: member.employment_type || undefined,
  source: member.source || undefined,
  contacts: {
    email: member.email || '',
    whatsapp: member.whatsapp || '',
    teams: member.teams || '',
    phone: member.phone || '',
    whatsappGroup: member.whatsapp_group || ''
  },
  displayOrder: member.display_order || 0,
  externalId: member.external_id || undefined
});

// Add new department
export const addDepartment = async (department: Department, userId?: string): Promise<string | null> => {
  try {
    // Get all departments to find max order
    const depsRef = collection(db, 'departments');
    const depsQuery = userId 
      ? query(depsRef, where('user_id', '==', userId), orderBy('display_order', 'desc'))
      : query(depsRef, orderBy('display_order', 'desc'));
    const depsSnapshot = await getDocs(depsQuery);
    
    let maxOrder = 0;
    let financeiroOrder = -1;
    
    depsSnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.display_order > maxOrder) maxOrder = data.display_order;
      if (data.name === 'Financeiro') financeiroOrder = data.display_order;
    });

    let newDisplayOrder: number;
    
    if (financeiroOrder >= 0) {
      newDisplayOrder = financeiroOrder + 1;
      
      // Shift departments after Financeiro
      const batch = writeBatch(db);
      depsSnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.display_order > financeiroOrder) {
          batch.update(docSnap.ref, { display_order: data.display_order + 1 });
        }
      });
      await batch.commit();
    } else {
      newDisplayOrder = maxOrder + 1;
    }

    // Generate new ID
    const newId = crypto.randomUUID();
    const newDeptRef = doc(db, 'departments', newId);
    
    await setDoc(newDeptRef, {
      id: newId,
      user_id: userId || 'anonymous',
      name: department.name,
      whatsapp_group: department.whatsappGroup || null,
      display_order: newDisplayOrder
    });

    return newId;
  } catch (error) {
    console.error('Error in addDepartment:', error);
    return null;
  }
};

// Add new team member
export const addTeamMember = async (member: TeamMember, userId?: string): Promise<boolean> => {
  try {
    if (member.department === 'Diretoria') {
      const directorRef = doc(db, 'directors', member.id);
      await setDoc(directorRef, {
        id: member.id,
        user_id: userId || 'anonymous',
        name: member.name,
        role: member.role || null,
        image_url: member.imageUrl || null,
        email: member.contacts?.email || null,
        whatsapp: member.contacts?.whatsapp || null,
        teams: member.contacts?.teams || null,
        phone: member.contacts?.phone || null,
        whatsapp_group: member.contacts?.whatsappGroup || null,
        display_order: member.displayOrder || 0
      });
    } else {
      // Find department ID by name (filtered by user_id if provided)
      const depsRef = collection(db, 'departments');
      const depsQuery = userId
        ? query(depsRef, where('name', '==', member.department), where('user_id', '==', userId))
        : query(depsRef, where('name', '==', member.department));
      const depsSnapshot = await getDocs(depsQuery);
      
      if (depsSnapshot.empty) {
        console.error('Department not found:', member.department);
        return false;
      }
      
      const departmentId = depsSnapshot.docs[0].id;
      
      const memberRef = doc(db, 'team_members', member.id);
      await setDoc(memberRef, {
        id: member.id,
        user_id: userId || 'anonymous',
        name: member.name,
        role: member.role || null,
        image_url: member.imageUrl || null,
        department_id: departmentId,
        email: member.contacts?.email || null,
        whatsapp: member.contacts?.whatsapp || null,
        teams: member.contacts?.teams || null,
        phone: member.contacts?.phone || null,
        whatsapp_group: member.contacts?.whatsappGroup || null,
        level: member.level || null,
        employment_type: member.employmentType || null,
        source: member.source || 'manual',
        external_id: member.externalId || null,
        display_order: member.displayOrder || 0
      });
    }
    return true;
  } catch (error) {
    console.error('Error in addTeamMember:', error);
    return false;
  }
};

// Fetch all team data for a specific user (includes data without user_id for backward compatibility)
export const fetchTeamData = async (userId: string): Promise<TeamData | null> => {
  return retryOperation(async () => {
    try {
      console.log(`[FetchTeamData] Buscando dados do Firestore para usuário ${userId} (incluindo dados antigos sem user_id)...`);
      
      // Fetch all directors (for backward compatibility: with user_id or without)
      const directorsRef = collection(db, 'directors');
      const directorsSnapshot = await getDocs(directorsRef);
      
      const directors: TeamMember[] = [];
      directorsSnapshot.forEach((doc) => {
        const data = doc.data() as DirectorRecord;
        // Incluir se pertence ao usuário ou se não tem user_id (dados antigos)
        if (!data.user_id || data.user_id === userId) {
          if (!data.id) data.id = doc.id;
          directors.push(convertDirectorToTeamMember(data));
        }
      });
      
      console.log(`[FetchTeamData] Diretores encontrados: ${directors.length} (de ${directorsSnapshot.size} total)`);
      
      // Fetch all departments (for backward compatibility)
      const depsRef = collection(db, 'departments');
      const depsSnapshot = await getDocs(depsRef);
      
      // Fetch all team members (for backward compatibility)
      const membersRef = collection(db, 'team_members');
      const membersSnapshot = await getDocs(membersRef);
      
      console.log(`[FetchTeamData] Departamentos: ${depsSnapshot.size}, Membros: ${membersSnapshot.size} (total no banco)`);
      
      // Create department map (filtered by user_id or without user_id for backward compatibility)
      const departmentMap = new Map<string, DepartmentRecord>();
      const deptIdList: string[] = [];
      depsSnapshot.forEach((doc) => {
        const data = doc.data() as DepartmentRecord;
        // Incluir se pertence ao usuário ou se não tem user_id (dados antigos)
        if (!data.user_id || data.user_id === userId) {
          departmentMap.set(doc.id, { ...data, id: doc.id });
          deptIdList.push(doc.id);
        }
      });
      console.log(`[FetchTeamData] IDs dos departamentos (filtrados): ${deptIdList.join(', ')}`);
      
      // Group members by department
      const departments: Department[] = [];
      let totalMembers = 0;
      
      // Mostrar alguns membros para debug
      let memberCount = 0;
      membersSnapshot.forEach((memberDoc) => {
        if (memberCount < 3) {
          const m = memberDoc.data() as TeamMemberRecord;
          console.log(`[FetchTeamData] Exemplo membro: ${m.name}, dept_id: ${m.department_id}, tipo: ${typeof m.department_id}`);
          memberCount++;
        }
      });
      
      departmentMap.forEach((dept, deptId) => {
        const isGeral = dept.name.toLowerCase() === 'geral';
        const deptMembers: TeamMember[] = [];
        
        membersSnapshot.forEach((memberDoc) => {
          const memberData = memberDoc.data() as TeamMemberRecord;
          // Incluir se pertence ao usuário ou se não tem user_id (dados antigos)
          if (memberData.user_id && memberData.user_id !== userId) {
            return; // Skip membros de outros usuários
          }
          // Incluir o ID do documento Firestore se não estiver nos dados
          if (!memberData.id) {
            memberData.id = memberDoc.id;
          }
          // Converter para string para garantir comparação correta
          const memberDeptId = String(memberData.department_id || '');
          const currentDeptId = String(deptId);
          
          if (memberDeptId === currentDeptId) {
            const convertedMember = convertTeamMemberRecord(memberData);
            convertedMember.department = dept.name;
            
            if (isGeral) {
              convertedMember.department = 'Diretoria';
              directors.push(convertedMember);
            } else {
              deptMembers.push(convertedMember);
            }
          }
        });
        
        totalMembers += deptMembers.length;
        
        if (!isGeral) {
          departments.push({
            name: dept.name,
            whatsappGroup: dept.whatsapp_group || '',
            members: deptMembers,
            displayOrder: dept.display_order || 0
          });
        }
      });
      
      // Log members that weren't assigned to any department
      let unassignedCount = 0;
      membersSnapshot.forEach((memberDoc) => {
        const memberData = memberDoc.data() as TeamMemberRecord;
        const memberDeptId = String(memberData.department_id || '');
        const hasDept = Array.from(departmentMap.keys()).some(deptId => String(deptId) === memberDeptId);
        if (!hasDept) {
          unassignedCount++;
          console.log(`[FetchTeamData] Membro sem departamento: ${memberData.name} (dept_id: ${memberData.department_id})`);
        }
      });
      
      console.log(`[FetchTeamData] Resumo: ${directors.length} diretores, ${departments.length} departamentos, ${totalMembers} membros atribuídos, ${unassignedCount} não atribuídos`);
      
      // Se não há dados, retornar null para usar dados iniciais
      if (directors.length === 0 && departments.length === 0) {
        console.log('[FetchTeamData] AVISO: Nenhum dado encontrado no Firestore');
        return null;
      }
      
      // Log departamentos e seus membros
      departments.forEach(dept => {
        console.log(`[FetchTeamData] Dept: "${dept.name}" - ${dept.members.length} membros`);
      });
      
      return { directors, departments };
    } catch (error) {
      console.error('[FetchTeamData] Error fetching team data:', error);
      throw error;
    }
  });
};

// Initialize database with initial data
export const initializeDatabase = async (initialData: TeamData): Promise<boolean> => {
  try {
    console.log('Iniciando inicialização do banco de dados...');
    
    // Check if data already exists
    const directorsRef = collection(db, 'directors');
    const directorsSnapshot = await getDocs(directorsRef);
    
    if (!directorsSnapshot.empty) {
      console.log('Banco de dados já inicializado');
      return true;
    }
    
    const batch = writeBatch(db);
    
    // Insert directors
    initialData.directors.forEach((director, index) => {
      const directorRef = doc(db, 'directors', director.id);
      batch.set(directorRef, {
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
    });
    
    // Insert departments and members
    const departmentIds = new Map<string, string>();
    
    initialData.departments.forEach((dept, index) => {
      const deptId = crypto.randomUUID();
      departmentIds.set(dept.name, deptId);
      
      const deptRef = doc(db, 'departments', deptId);
      batch.set(deptRef, {
        id: deptId,
        name: dept.name,
        whatsapp_group: dept.whatsappGroup || null,
        display_order: index
      });
      
      dept.members.forEach((member, memberIndex) => {
        const memberRef = doc(db, 'team_members', member.id);
        batch.set(memberRef, {
          id: member.id,
          name: member.name,
          role: member.role || null,
          image_url: member.imageUrl || null,
          department_id: deptId,
          email: member.contacts?.email || null,
          whatsapp: member.contacts?.whatsapp || null,
          teams: member.contacts?.teams || null,
          phone: member.contacts?.phone || null,
          whatsapp_group: member.contacts?.whatsappGroup || null,
          level: member.level || null,
          employment_type: member.employmentType || null,
          source: member.source || 'manual',
          external_id: member.externalId || null,
          display_order: memberIndex
        });
      });
    });
    
    await batch.commit();
    console.log('Inicialização do banco de dados concluída com sucesso');
    return true;
  } catch (error) {
    console.error('Erro ao inicializar banco de dados:', error);
    return false;
  }
};

// Update a team member
export const updateTeamMember = async (member: TeamMember, userId: string): Promise<boolean> => {
  try {
    if (member.department === 'Diretoria') {
      // Verify the director belongs to this user
      const directorRef = doc(db, 'directors', member.id);
      const directorSnap = await getDoc(directorRef);
      if (!directorSnap.exists() || directorSnap.data().user_id !== userId) {
        console.error('Director not found or not owned by user');
        return false;
      }
      await updateDoc(directorRef, {
        name: member.name,
        role: member.role || null,
        image_url: member.imageUrl || null,
        email: member.contacts?.email || null,
        whatsapp: member.contacts?.whatsapp || null,
        teams: member.contacts?.teams || null,
        phone: member.contacts?.phone || null,
        whatsapp_group: member.contacts?.whatsappGroup || null,
        display_order: member.displayOrder || 0
      });
    } else {
      // Find department ID (filtered by user_id)
      const depsRef = collection(db, 'departments');
      const depsSnapshot = await getDocs(query(depsRef, 
        where('name', '==', member.department),
        where('user_id', '==', userId)
      ));
      
      if (depsSnapshot.empty) {
        console.error('Department not found:', member.department);
        return false;
      }
      
      const departmentId = depsSnapshot.docs[0].id;
      
      const memberRef = doc(db, 'team_members', member.id);
      await updateDoc(memberRef, {
        name: member.name,
        role: member.role || null,
        image_url: member.imageUrl || null,
        department_id: departmentId,
        email: member.contacts?.email || null,
        whatsapp: member.contacts?.whatsapp || null,
        teams: member.contacts?.teams || null,
        phone: member.contacts?.phone || null,
        whatsapp_group: member.contacts?.whatsappGroup || null,
        level: member.level || null,
        employment_type: member.employmentType || null,
        source: member.source || 'manual',
        external_id: member.externalId || null,
        display_order: member.displayOrder || 0
      });
    }
    return true;
  } catch (error) {
    console.error('Erro ao atualizar membro da equipe:', error);
    return false;
  }
};

// Update department name
export const updateDepartmentName = async (oldName: string, newName: string, userId?: string): Promise<boolean> => {
  try {
    const depsRef = collection(db, 'departments');
    const depsQuery = userId
      ? query(depsRef, where('name', '==', oldName), where('user_id', '==', userId))
      : query(depsRef, where('name', '==', oldName));
    const depsSnapshot = await getDocs(depsQuery);
    
    if (depsSnapshot.empty) {
      console.error('Department not found:', oldName);
      return false;
    }
    
    const deptDoc = depsSnapshot.docs[0];
    await updateDoc(deptDoc.ref, { name: newName });
    
    return true;
  } catch (error) {
    console.error('Erro ao atualizar nome do departamento:', error);
    return false;
  }
};

// Update department WhatsApp group
export const updateDepartmentWhatsApp = async (departmentName: string, whatsappLink: string, userId?: string): Promise<boolean> => {
  try {
    const depsRef = collection(db, 'departments');
    const depsQuery = userId
      ? query(depsRef, where('name', '==', departmentName), where('user_id', '==', userId))
      : query(depsRef, where('name', '==', departmentName));
    const depsSnapshot = await getDocs(depsQuery);
    
    if (depsSnapshot.empty) {
      console.error('Department not found:', departmentName);
      return false;
    }
    
    const deptDoc = depsSnapshot.docs[0];
    await updateDoc(deptDoc.ref, { whatsapp_group: whatsappLink });
    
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
    // Find department ID
    const depsRef = collection(db, 'departments');
    const depsSnapshot = await getDocs(query(depsRef, where('name', '==', departmentName)));
    
    if (depsSnapshot.empty) {
      console.error('Department not found:', departmentName);
      return false;
    }
    
    const departmentId = depsSnapshot.docs[0].id;
    
    const batch = writeBatch(db);
    
    members.forEach((member, index) => {
      const memberRef = doc(db, 'team_members', member.id);
      batch.update(memberRef, { 
        display_order: index,
        department_id: departmentId
      });
    });
    
    await batch.commit();
    return true;
  } catch (error) {
    console.error('Erro ao atualizar ordem dos membros:', error);
    return false;
  }
};

// Update departments order
export const updateDepartmentsOrder = async (departments: Department[]): Promise<boolean> => {
  try {
    const batch = writeBatch(db);
    
    for (const [index, dept] of departments.entries()) {
      const depsRef = collection(db, 'departments');
      const depsSnapshot = await getDocs(query(depsRef, where('name', '==', dept.name)));
      
      if (!depsSnapshot.empty) {
        batch.update(depsSnapshot.docs[0].ref, { display_order: index });
      }
    }
    
    await batch.commit();
    return true;
  } catch (error) {
    console.error('Erro ao atualizar ordem dos departamentos:', error);
    return false;
  }
};

// Delete team member
export const deleteTeamMember = async (memberId: string, isDirector: boolean, userId?: string): Promise<{ success: boolean; error?: string }> => {
  try {
    console.log(`[deleteTeamMember] Removendo ${isDirector ? 'diretor' : 'membro'} ID: ${memberId}`);
    
    // For regular team members, check inventory
    if (!isDirector) {
      const inventoryRef = collection(db, 'inventory_items');
      const inventoryQuery = userId
        ? query(inventoryRef, where('assigned_to', '==', memberId), where('user_id', '==', userId))
        : query(inventoryRef, where('assigned_to', '==', memberId));
      const inventorySnapshot = await getDocs(inventoryQuery);
      
      if (!inventorySnapshot.empty) {
        const itemNames = inventorySnapshot.docs.map(doc => doc.data().name).join(', ');
        return { 
          success: false, 
          error: `Não é possível remover este membro pois ele possui itens do inventário atribuídos: ${itemNames}. Primeiro desatribua os itens do inventário.` 
        };
      }
    }
    
    const collectionName = isDirector ? 'directors' : 'team_members';
    console.log(`[deleteTeamMember] Deletando de ${collectionName}: ${memberId}`);
    
    // If userId provided, verify ownership before deleting
    const memberRef = doc(db, collectionName, memberId);
    if (userId) {
      const memberSnap = await getDoc(memberRef);
      if (!memberSnap.exists() || memberSnap.data().user_id !== userId) {
        return { success: false, error: 'Membro não encontrado ou não pertence ao usuário' };
      }
    }
    
    await deleteDoc(memberRef);
    
    console.log(`[deleteTeamMember] Sucesso: ${memberId} removido`);
    return { success: true };
  } catch (error: any) {
    console.error('[deleteTeamMember] Erro:', error);
    return { success: false, error: `Erro ao remover membro: ${error.message || 'Erro desconhecido'}` };
  }
};

// Delete department
export const deleteDepartment = async (departmentName: string, userId?: string): Promise<boolean> => {
  try {
    console.log(`[deleteDepartment] Removendo departamento: ${departmentName}`);
    
    const depsRef = collection(db, 'departments');
    const depsQuery = userId
      ? query(depsRef, where('name', '==', departmentName), where('user_id', '==', userId))
      : query(depsRef, where('name', '==', departmentName));
    const depsSnapshot = await getDocs(depsQuery);
    
    if (depsSnapshot.empty) {
      console.error('[deleteDepartment] Departamento não encontrado:', departmentName);
      return false;
    }
    
    console.log(`[deleteDepartment] Deletando documento ID: ${depsSnapshot.docs[0].id}`);
    await deleteDoc(depsSnapshot.docs[0].ref);
    
    console.log(`[deleteDepartment] Sucesso: ${departmentName} removido`);
    return true;
  } catch (error: any) {
    console.error('[deleteDepartment] Erro:', error);
    return false;
  }
};
