import React from 'react';
import { TeamMember } from '../types';
import { TeamMemberCard } from './TeamMemberCard';
import { ArrowLeft, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const LEVEL_ORDER: TeamMember['level'][] = ['Estratégico', 'Tático', 'Operacional'];

const normalizeText = (value: string) =>
  value.normalize('NFD').replace(/[\u0000-\u001F\u007F]|[\u0300-\u036f]/g, '');

const normalizeLevel = (level?: string | null): TeamMember['level'] => {
  if (!level) return 'Operacional';

  const sanitized = normalizeText(level).toLowerCase();

  if (sanitized.startsWith('estrat')) return 'Estratégico';
  if (sanitized.startsWith('tat')) return 'Tático';

  return 'Operacional';
};

const sortMembersByLevel = (members: TeamMember[]) => {
  const getPriority = (member: TeamMember) => LEVEL_ORDER.indexOf(normalizeLevel(member.level));
  return [...members].sort((a, b) => getPriority(a) - getPriority(b));
};

interface DepartmentChartProps {
  departmentName: string;
  members: TeamMember[];
  onUpdateMember: (member: TeamMember) => void;
  onUpdateDepartmentWhatsApp: (departmentName: string, whatsappLink: string) => void;
  onBack: () => void;
  canEdit: boolean;
}

export const DepartmentChart: React.FC<DepartmentChartProps> = ({
  departmentName,
  members,
  onUpdateMember,
  onUpdateDepartmentWhatsApp,
  onBack,
  canEdit
}) => {
  const sortedMembers = sortMembersByLevel(members);
  
  // Group all members by level (including potential leader)
  const allGroupedMembers = LEVEL_ORDER.map((level) => ({
    label: level,
    members: sortedMembers.filter((member) => normalizeLevel(member.level) === level)
  })).filter((group) => group.members.length > 0);
  
  // Only separate leader if first group has single member at Estrategico level
  const firstGroup = allGroupedMembers[0];
  const hasSeparateLeader = firstGroup?.members.length === 1 && firstGroup?.label === 'Estratégico';
  
  const leader = hasSeparateLeader ? firstGroup.members[0] : null;
  const groupedMembers = hasSeparateLeader 
    ? allGroupedMembers.slice(1) // Remove first group (leader) from grouped display
    : allGroupedMembers; // Show all members in their level groups

  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.8, opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen p-8"
    >
      <button
        onClick={onBack}
        className="fixed top-4 left-4 bg-orange-500 text-white px-4 py-2 rounded-md hover:bg-orange-600 transition-colors flex items-center gap-2 z-[55]"
      >
        <ArrowLeft size={18} />
        Voltar
      </button>

      <div className="max-w-[1600px] mx-auto px-4">
        <h1 className="text-4xl font-bold text-white text-center mb-12">
          {departmentName.toUpperCase()}
        </h1>

        {/* Leader with vertical line above */}
        {leader && (
          <div className="flex flex-col items-center">
            <div className="relative flex flex-col items-center gap-3 pt-4">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-6 bg-orange-300/60"></div>
              <TeamMemberCard
                member={leader}
                onUpdate={onUpdateMember}
                canEdit={canEdit}
              />
            </div>
            {/* Horizontal line below leader if there are groups below */}
            {groupedMembers.length > 0 && (
              <div className="w-full max-w-5xl mx-auto h-px bg-orange-300/30 my-12"></div>
            )}
          </div>
        )}

        {/* Team Members */}
        {groupedMembers.length > 0 ? (
          <div className="flex flex-col items-center">
            {groupedMembers.map((group, groupIndex) => (
              <div key={group.label} className="flex flex-col items-center w-full">
                <div className="relative w-full max-w-5xl flex flex-wrap justify-center gap-10 pt-8">
                  {group.members.map((member) => (
                    <div key={member.id} className="relative flex flex-col items-center gap-3 pt-4">
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-6 bg-orange-300/60"></div>
                      <TeamMemberCard
                        member={member}
                        onUpdate={onUpdateMember}
                        canEdit={canEdit}
                      />
                    </div>
                  ))}
                </div>
                {/* Horizontal line below group, except for last group (Operacionais) */}
                {groupIndex < groupedMembers.length - 1 && (
                  <div className="w-full max-w-5xl mx-auto h-px bg-orange-300/30 my-12"></div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-400 mt-12">Nenhum membro adicional cadastrado neste setor.</p>
        )}
      </div>
    </motion.div>
  );
};