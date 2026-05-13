export interface TeamMember {
  id: string;
  name: string;
  role: string;
  imageUrl: string;
  department: string;
  level?: 'Operacional' | 'Tático' | 'Estratégico';
  employmentType?: string;
  source?: string;
  contacts?: {
    whatsappGroup?: string;
    email?: string;
    whatsapp?: string;
    teams?: string;
    phone?: string;
  };
  displayOrder?: number;
  externalId?: string;
}

export interface Department {
  name: string;
  members: TeamMember[];
  whatsappGroup?: string;
  displayOrder?: number;
}

export interface TeamData {
  directors: TeamMember[];
  departments: Department[];
}