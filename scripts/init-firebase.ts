/**
 * Script para inicializar as coleções do Firebase Firestore
 * Execute com: npx ts-node scripts/init-firebase.ts
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyD57MKIHyncR4LIUZ3jzI6NExnc1nj2FHU",
  authDomain: "organograma-edadb.firebaseapp.com",
  projectId: "organograma-edadb",
  storageBucket: "organograma-edadb.firebasestorage.app",
  messagingSenderId: "574642173956",
  appId: "1:574642173956:web:3006732902e0995d5e5d51",
  measurementId: "G-54W7N1E8RL"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function initializeCollections() {
  console.log('Inicializando coleções do Firebase...\n');

  try {
    // 1. Criar diretor de exemplo
    const directorId = crypto.randomUUID();
    await setDoc(doc(db, 'directors', directorId), {
      name: 'Diretor Exemplo',
      role: 'CEO',
      image_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
      email: 'diretor@empresa.com',
      whatsapp: '',
      teams: '',
      phone: '',
      whatsapp_group: '',
      display_order: 0,
      created_at: new Date().toISOString()
    });
    console.log('✅ Coleção "directors" criada');

    // 2. Criar departamento de exemplo
    const deptId = crypto.randomUUID();
    await setDoc(doc(db, 'departments', deptId), {
      name: 'Departamento Exemplo',
      whatsapp_group: '',
      display_order: 0,
      created_at: new Date().toISOString()
    });
    console.log('✅ Coleção "departments" criada');

    // 3. Criar membro de equipe de exemplo
    const memberId = crypto.randomUUID();
    await setDoc(doc(db, 'team_members', memberId), {
      name: 'Colaborador Exemplo',
      role: 'Analista',
      image_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
      department_id: deptId,
      email: 'colaborador@empresa.com',
      whatsapp: '',
      teams: '',
      phone: '',
      whatsapp_group: '',
      level: 'Operacional',
      display_order: 0,
      created_at: new Date().toISOString()
    });
    console.log('✅ Coleção "team_members" criada');

    // 4. Criar item de inventário de exemplo (opcional)
    const inventoryId = crypto.randomUUID();
    await setDoc(doc(db, 'inventory_items', inventoryId), {
      name: 'Notebook Exemplo',
      identifier: 'NB-001',
      assigned_to: null,
      last_sync: new Date().toISOString(),
      created_at: new Date().toISOString()
    });
    console.log('✅ Coleção "inventory_items" criada');

    // 5. Criar config do Convenia (vazia)
    await setDoc(doc(db, 'convenia_config', 'placeholder'), {
      name: 'placeholder',
      token: '',
      active: false,
      created_at: new Date().toISOString()
    });
    console.log('✅ Coleção "convenia_config" criada');

    console.log('\n🎉 Todas as coleções foram criadas com sucesso!');
    console.log('\n📝 Próximos passos:');
    console.log('1. Acesse o Firebase Console: https://console.firebase.google.com/project/organograma-edadb/firestore');
    console.log('2. Você pode deletar os documentos "placeholder" e de exemplo após verificar que as coleções existem');
    console.log('3. Configure as regras de segurança do Firestore e Storage');

  } catch (error) {
    console.error('❌ Erro ao criar coleções:', error);
  }

  process.exit(0);
}

initializeCollections();
