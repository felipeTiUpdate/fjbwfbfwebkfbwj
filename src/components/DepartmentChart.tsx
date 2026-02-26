import React, { useState } from 'react';
import { TeamMember } from '../types';
import { TeamMemberCard } from './TeamMemberCard';
import { ArrowLeft, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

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
  const [leader, ...teamMembers] = members;

  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.8, opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen bg-[#1a1a1a] p-8"
    >
      <button
        onClick={onBack}
        className="fixed top-4 left-4 bg-orange-500 text-white px-4 py-2 rounded-md hover:bg-orange-600 transition-colors flex items-center gap-2 z-50"
      >
        <ArrowLeft size={18} />
        Voltar
      </button>

      <div className="max-w-[1600px] mx-auto px-4">
        <h1 className="text-4xl font-bold text-white text-center mb-12">
          {departmentName.toUpperCase()}
        </h1>

        {/* Leader */}
        <div className="flex justify-center mb-12 relative">
          <div className="absolute bottom-0 left-1/2 w-[2px] h-12 bg-orange-400 transform -translate-x-1/2"></div>
          <TeamMemberCard
            member={leader}
            onUpdate={onUpdateMember}
            canEdit={canEdit}
          />
        </div>

        {/* Team Members */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
          {teamMembers.map((member, index) => (
            <div key={member.id} className="relative">
              <div className="absolute top-0 left-1/2 w-[2px] h-8 bg-orange-400 transform -translate-x-1/2"></div>
              <TeamMemberCard
                member={member}
                onUpdate={onUpdateMember}
                canEdit={canEdit}
              />
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};