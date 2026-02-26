import React, { useEffect, useState } from 'react';
import { TeamData } from '../types';
import { Phone, Globe, Mail, FileDown, Download, Facebook, Instagram, Linkedin, Upload, Image } from 'lucide-react';
import { supabase } from '../lib/supabase';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { saveAs } from 'file-saver';
import toast from 'react-hot-toast';

interface BusinessCardViewProps {
  teamData: TeamData;
}

export const BusinessCardView: React.FC<BusinessCardViewProps> = ({ teamData }) => {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  
  const allMembers = [
    ...teamData.directors,
    ...teamData.departments.flatMap(dept => dept.members)
  ];

  useEffect(() => {
    const fetchAssets = async () => {
      try {
        // Fetch logo
        const { data: logoData } = supabase.storage
          .from('logos')
          .getPublicUrl('logo-mar-brasil.png');
        
        if (logoData) {
          setLogoUrl(logoData.publicUrl);
        }

        // Fetch background
        const { data: bgData } = supabase.storage
          .from('logos')
          .getPublicUrl('card-background.png');
        
        if (bgData) {
          setBackgroundUrl(bgData.publicUrl);
        }
      } catch (error) {
        console.error('Erro ao carregar assets:', error);
      }
    };

    fetchAssets();
  }, []);

  const handleBackgroundUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file type
    if (!file.type.startsWith('image/')) {
      toast.error('Por favor, selecione um arquivo de imagem');
      return;
    }

    // Check file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('O tamanho da imagem deve ser menor que 2MB');
      return;
    }

    // Create an image element to check dimensions
    const img = new window.Image();
    const imgUrl = URL.createObjectURL(file);
    
    img.onload = async () => {
      URL.revokeObjectURL(imgUrl);

      // Recommended dimensions: 453x753 pixels
      if (img.width !== 453 || img.height !== 753) {
        toast.error('A imagem deve ter 453x753 pixels para melhor resultado');
        return;
      }

      setIsUploading(true);
      const loadingToast = toast.loading('Fazendo upload do plano de fundo...');

      try {
        const { data, error } = await supabase.storage
          .from('logos')
          .upload('card-background.png', file, {
            cacheControl: '3600',
            upsert: true
          });

        if (error) throw error;

        const { data: publicUrl } = supabase.storage
          .from('logos')
          .getPublicUrl('card-background.png');

        setBackgroundUrl(publicUrl.publicUrl);
        toast.success('Plano de fundo atualizado com sucesso');
      } catch (error) {
        console.error('Erro ao fazer upload:', error);
        toast.error('Erro ao fazer upload do plano de fundo');
      } finally {
        setIsUploading(false);
        toast.dismiss(loadingToast);
      }
    };

    img.src = imgUrl;
  };

  const handleExportPDF = async () => {
    const cards = document.querySelectorAll('.business-card');
    const pdf = new jsPDF('p', 'px', [453, 753]);
    let firstPage = true;

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i] as HTMLElement;
      const canvas = await html2canvas(card, {
        scale: 2,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/jpeg', 1.0);

      if (!firstPage) {
        pdf.addPage([453, 753], 'p');
      }

      pdf.addImage(imgData, 'JPEG', 0, 0, 453, 753);
      firstPage = false;
    }

    pdf.save('cartoes-visita-mar-brasil.pdf');
  };

  const handleExportCSV = () => {
    const csvContent = allMembers.map(member => {
      return [
        member.name,
        member.role || '',
        member.contacts?.email || '',
        member.contacts?.phone || '',
        member.contacts?.whatsapp || '',
        member.department || ''
      ].join(',');
    }).join('\n');

    const header = 'Nome,Cargo,Email,Telefone,WhatsApp,Departamento\n';
    const blob = new Blob([header + csvContent], { type: 'text/csv;charset=utf-8' });
    saveAs(blob, 'contatos-mar-brasil.csv');
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-4xl font-bold text-white">CARTÕES DE VISITA</h1>
        
        <div className="flex gap-4">
          <div className="relative group">
            <input
              type="file"
              accept="image/*"
              onChange={handleBackgroundUpload}
              disabled={isUploading}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <button
              className={`flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600 transition-colors ${
                isUploading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <Image size={20} />
              {isUploading ? 'Enviando...' : 'Plano de Fundo'}
            </button>
            <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-black text-white text-xs p-2 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
              453x753px • PNG/JPG • Max 2MB
            </div>
          </div>
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600 transition-colors"
          >
            <FileDown size={20} />
            Exportar PDF
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-md hover:bg-orange-600 transition-colors"
          >
            <Download size={20} />
            Exportar CSV
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 gap-8">
        {allMembers.map(member => (
          <div 
            key={member.id}
            className="business-card bg-white rounded-lg overflow-hidden shadow-xl mx-auto relative"
            style={{
              width: '453px',
              height: '753px',
              padding: '40px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center'
            }}
          >
            {/* Background Image */}
            {backgroundUrl && (
              <div 
                className="absolute inset-0 z-0"
                style={{
                  backgroundImage: `url(${backgroundUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  opacity: 0.3
                }}
              />
            )}

            {/* Content */}
            <div className="relative z-10 flex flex-col items-center w-full">
              {/* Profile Photo */}
              <div className="w-40 h-40 rounded-full overflow-hidden border-4 border-[#FF7A00] mb-8">
                <img 
                  src={member.imageUrl} 
                  alt={member.name} 
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Name */}
              <h2 className="text-[#FF7A00] text-3xl font-bold mb-16 text-center">
                {member.name}
              </h2>

              {/* Contact Icons - First Row */}
              <div className="grid grid-cols-4 gap-12 w-full mb-16">
                {member.contacts?.phone && (
                  <a 
                    href={`tel:${member.contacts.phone}`}
                    className="flex flex-col items-center text-[#FF7A00] hover:text-[#FF9A40] transition-colors"
                  >
                    <Phone size={28} />
                    <span className="mt-2 text-sm">Cel.</span>
                  </a>
                )}
                {member.contacts?.whatsapp && (
                  <a 
                    href={`https://wa.me/${member.contacts.whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center text-[#FF7A00] hover:text-[#FF9A40] transition-colors"
                  >
                    <Globe size={28} />
                    <span className="mt-2 text-sm">whatsapp</span>
                  </a>
                )}
                {member.contacts?.teams && (
                  <a 
                    href={member.contacts.teams}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center text-[#FF7A00] hover:text-[#FF9A40] transition-colors"
                  >
                    <Globe size={28} />
                    <span className="mt-2 text-sm">skype</span>
                  </a>
                )}
                {member.contacts?.email && (
                  <a 
                    href={`mailto:${member.contacts.email}`}
                    className="flex flex-col items-center text-[#FF7A00] hover:text-[#FF9A40] transition-colors"
                  >
                    <Mail size={28} />
                    <span className="mt-2 text-sm">e-mail</span>
                  </a>
                )}
              </div>

              {/* Social Media Icons - Second Row */}
              <div className="grid grid-cols-4 gap-12 w-full mb-16">
                <a 
                  href="https://marbrasil.ind.br"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center text-[#FF7A00] hover:text-[#FF9A40] transition-colors"
                >
                  <Globe size={28} />
                  <span className="mt-2 text-sm">site</span>
                </a>
                <a 
                  href="https://facebook.com/marbrasilind"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center text-[#FF7A00] hover:text-[#FF9A40] transition-colors"
                >
                  <Facebook size={28} />
                  <span className="mt-2 text-sm">facebook</span>
                </a>
                <a 
                  href="https://instagram.com/marbrasilind"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center text-[#FF7A00] hover:text-[#FF9A40] transition-colors"
                >
                  <Instagram size={28} />
                  <span className="mt-2 text-sm">instagram</span>
                </a>
                <a 
                  href="https://linkedin.com/company/mar-brasil"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center text-[#FF7A00] hover:text-[#FF9A40] transition-colors"
                >
                  <Linkedin size={28} />
                  <span className="mt-2 text-sm">linkedin</span>
                </a>
              </div>

              {/* Download Button */}
              <button 
                onClick={() => {
                  const vcard = `BEGIN:VCARD
VERSION:3.0
FN:${member.name}
${member.role ? `TITLE:${member.role}\n` : ''}
${member.contacts?.email ? `EMAIL:${member.contacts.email}\n` : ''}
${member.contacts?.phone ? `TEL:${member.contacts.phone}\n` : ''}
${member.contacts?.whatsapp ? `TEL;type=CELL:${member.contacts.whatsapp}\n` : ''}
ORG:Mar Brasil
END:VCARD`;

                  const blob = new Blob([vcard], { type: 'text/vcard' });
                  saveAs(blob, `${member.name.replace(/\s+/g, '_')}.vcf`);
                }}
                className="flex flex-col items-center text-[#FF7A00] hover:text-[#FF9A40] transition-colors mt-auto cursor-pointer"
              >
                <Globe size={28} className="mb-2" />
                <span className="text-sm text-center">
                  baixe os contatos e salve em sua agenda
                </span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};