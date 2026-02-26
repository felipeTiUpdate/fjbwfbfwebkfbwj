export interface TeamMember {
  id: string;
  name: string;
  role: string;
  imageUrl: string;
  department: string;
  contacts?: {
    whatsappGroup?: string;
    email?: string;
    whatsapp?: string;
    teams?: string;
    phone?: string;
  };
  displayOrder?: number;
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