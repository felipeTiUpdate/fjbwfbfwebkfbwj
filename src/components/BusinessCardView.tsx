import React, { useEffect, useState, useRef, useCallback } from 'react';
import { TeamData, TeamMember } from '../types';
import { Phone, Mail, FileDown, Download, Image, Briefcase, Layers, MessageCircle, Video, X, Upload, Info } from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { saveAs } from 'file-saver';
import toast from 'react-hot-toast';

const LOGO_STORAGE_KEY = 'orb-tree-logo';
const BACKGROUND_STORAGE_KEY = 'orb-tree-background';

interface BusinessCardViewProps {
  teamData: TeamData;
}

type MemberWithDept = TeamMember & { department: string };

export const BusinessCardView: React.FC<BusinessCardViewProps> = ({ teamData }) => {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showBgModal, setShowBgModal] = useState(false);
  const pdfContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const allMembers: MemberWithDept[] = [
    ...teamData.directors.map(d => ({ ...d, department: d.department || 'Diretoria' })),
    ...teamData.departments.flatMap(dept => 
      dept.members.map(m => ({ ...m, department: m.department || dept.name }))
    )
  ];

  useEffect(() => {
    // Load from localStorage
    const savedLogo = localStorage.getItem(LOGO_STORAGE_KEY);
    const savedBackground = localStorage.getItem(BACKGROUND_STORAGE_KEY);
    
    if (savedLogo) setLogoUrl(savedLogo);
    if (savedBackground) setBackgroundUrl(savedBackground);
  }, []);

  const handleBackgroundUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Por favor, selecione um arquivo de imagem');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('O tamanho da imagem deve ser menor que 5MB');
      return;
    }

    setIsUploading(true);
    const loadingToast = toast.loading('Processando imagem...');
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      localStorage.setItem(BACKGROUND_STORAGE_KEY, base64);
      setBackgroundUrl(base64);
      toast.dismiss(loadingToast);
      toast.success('Plano de fundo atualizado com sucesso');
      setShowBgModal(false);
      setIsUploading(false);
    };
    reader.onerror = () => {
      toast.dismiss(loadingToast);
      toast.error('Erro ao processar imagem');
      setIsUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveBackground = () => {
    localStorage.removeItem(BACKGROUND_STORAGE_KEY);
    setBackgroundUrl(null);
    toast.success('Plano de fundo removido');
    setShowBgModal(false);
  };

  const buildPdfCard = useCallback((member: MemberWithDept, bgUrl: string | null, logo: string | null): HTMLDivElement => {
    const card = document.createElement('div');
    card.style.cssText = `
      width: 453px; height: 753px; position: relative; overflow: hidden;
      background: #ffffff; font-family: system-ui, -apple-system, sans-serif;
      display: flex; flex-direction: column;
    `;

    // Background image (subtle)
    if (bgUrl) {
      const bg = document.createElement('div');
      bg.style.cssText = `
        position: absolute; inset: 0; z-index: 0;
        background-image: url(${bgUrl});
        background-size: cover; background-position: center;
        opacity: 0.08;
      `;
      card.appendChild(bg);
    }

    // Orange top bar
    const bar = document.createElement('div');
    bar.style.cssText = `
      width: 100%; height: 6px; position: relative; z-index: 1;
      background: linear-gradient(90deg, #f97316, #fb923c, #ea580c);
    `;
    card.appendChild(bar);

    // Content wrapper
    const content = document.createElement('div');
    content.style.cssText = `
      position: relative; z-index: 1; padding: 50px 45px 40px;
      display: flex; flex-direction: column; flex: 1;
    `;

    // Photo
    const photoWrap = document.createElement('div');
    photoWrap.style.cssText = `
      width: 140px; height: 140px; border-radius: 50%; overflow: hidden;
      border: 5px solid #f97316; margin: 0 auto 28px; flex-shrink: 0;
      background: #f5f5f5; box-shadow: 0 8px 24px rgba(249,115,22,0.2);
    `;
    if (member.imageUrl) {
      const img = document.createElement('img');
      img.crossOrigin = 'anonymous';
      img.src = member.imageUrl;
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;';
      photoWrap.appendChild(img);
    } else {
      const initials = document.createElement('div');
      initials.style.cssText = `
        width:100%;height:100%;display:flex;align-items:center;justify-content:center;
        font-size:52px;font-weight:bold;color:#f97316;
      `;
      initials.textContent = member.name.charAt(0);
      photoWrap.appendChild(initials);
    }
    content.appendChild(photoWrap);

    // Name
    const name = document.createElement('div');
    name.style.cssText = `
      color: #1a1a1a; font-size: 26px; font-weight: 700; text-align: center;
      margin-bottom: 8px; line-height: 1.2;
    `;
    name.textContent = member.name;
    content.appendChild(name);

    // Role
    if (member.role) {
      const role = document.createElement('div');
      role.style.cssText = `
        color: #f97316; font-size: 15px; text-align: center; margin-bottom: 24px;
        font-weight: 500;
      `;
      role.textContent = member.role;
      content.appendChild(role);
    }

    // Tags row (department + level)
    const tags = document.createElement('div');
    tags.style.cssText = `
      display: flex; justify-content: center; gap: 12px; margin-bottom: 32px; flex-wrap: wrap;
    `;

    if (member.department) {
      const tag = document.createElement('span');
      tag.style.cssText = `
        padding: 6px 16px; border-radius: 22px; font-size: 13px; font-weight: 600;
        background: #f97316; color: #ffffff; box-shadow: 0 2px 8px rgba(249,115,22,0.2);
      `;
      tag.textContent = member.department;
      tags.appendChild(tag);
    }
    if (member.level) {
      const tag = document.createElement('span');
      tag.style.cssText = `
        padding: 6px 16px; border-radius: 22px; font-size: 13px; font-weight: 600;
        background: #f3f4f6; color: #374151; border: 1px solid #e5e7eb;
      `;
      tag.textContent = member.level;
      tags.appendChild(tag);
    }
    content.appendChild(tags);

    // Divider
    const divider = document.createElement('div');
    divider.style.cssText = `
      width: 100%; height: 1px; background: #e5e7eb; margin-bottom: 28px;
    `;
    content.appendChild(divider);

    // Contact rows
    const contacts = document.createElement('div');
    contacts.style.cssText = 'display:flex;flex-direction:column;gap:16px;';

    const addRow = (icon: string, color: string, text: string) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:16px;';
      const iconBox = document.createElement('div');
      iconBox.style.cssText = `
        width:40px;height:40px;border-radius:12px;background:#f3f4f6;
        display:flex;align-items:center;justify-content:center;flex-shrink:0;
        font-size:18px;color:${color};border:1px solid #e5e7eb;
      `;
      iconBox.textContent = icon;
      row.appendChild(iconBox);
      const span = document.createElement('span');
      span.style.cssText = 'color:#374151;font-size:15px;';
      span.textContent = text;
      row.appendChild(span);
      contacts.appendChild(row);
    };

    if (member.contacts?.phone) addRow('📞', '#f97316', member.contacts.phone);
    if (member.contacts?.whatsapp) addRow('💬', '#25d366', member.contacts.whatsapp);
    if (member.contacts?.email) addRow('✉️', '#2563eb', member.contacts.email);
    if (member.contacts?.teams) addRow('🎥', '#7c3aed', 'Teams');

    if (!member.contacts?.phone && !member.contacts?.whatsapp && !member.contacts?.email && !member.contacts?.teams) {
      const noContact = document.createElement('div');
      noContact.style.cssText = 'color:#9ca3af;font-size:14px;text-align:center;';
      noContact.textContent = 'Nenhum contato cadastrado';
      contacts.appendChild(noContact);
    }

    content.appendChild(contacts);

    // Logo at bottom
    if (logo) {
      const logoWrap = document.createElement('div');
      logoWrap.style.cssText = `
        margin-top: auto; padding-top: 32px; display: flex; justify-content: center;
      `;
      const logoImg = document.createElement('img');
      logoImg.crossOrigin = 'anonymous';
      logoImg.src = logo;
      logoImg.style.cssText = 'height:48px;opacity:0.7;';
      logoWrap.appendChild(logoImg);
      content.appendChild(logoWrap);
    }

    card.appendChild(content);
    return card;
  }, []);

  const handleExportPDF = async () => {
    if (!allMembers.length) { toast.error('Nenhum membro encontrado.'); return; }

    const loadingToast = toast.loading('Gerando PDF...');

    try {
      // Pre-load background image if exists
      if (backgroundUrl) {
        await new Promise<void>((resolve) => {
          const img = new window.Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve();
          img.onerror = () => resolve();
          img.src = backgroundUrl;
        });
      }

      const container = document.createElement('div');
      container.style.cssText = 'position:fixed;left:-9999px;top:0;z-index:-1;';
      document.body.appendChild(container);

      const pdf = new jsPDF('p', 'px', [453, 753]);
      let firstPage = true;

      for (let i = 0; i < allMembers.length; i++) {
        const card = buildPdfCard(allMembers[i], backgroundUrl, logoUrl);
        container.appendChild(card);

        // Wait for images to load
        const imgs = card.querySelectorAll('img');
        await Promise.all(
          Array.from(imgs).map(img => 
            img.complete ? Promise.resolve() : new Promise<void>(r => {
              img.onload = () => r();
              img.onerror = () => r();
            })
          )
        );

        // Small delay to ensure rendering
        await new Promise(r => setTimeout(r, 100));

        const canvas = await html2canvas(card, {
          width: 453,
          height: 753,
          scale: 2,
          backgroundColor: '#ffffff',
          useCORS: true,
          allowTaint: false,
          logging: false,
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        if (!firstPage) pdf.addPage([453, 753], 'p');
        pdf.addImage(imgData, 'JPEG', 0, 0, 453, 753);
        firstPage = false;

        container.removeChild(card);
      }

      document.body.removeChild(container);
      pdf.save('cartoes-visita-mar-brasil.pdf');
      toast.success('PDF exportado com sucesso!');
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      toast.error('Erro ao gerar PDF. Tente novamente.');
    } finally {
      toast.dismiss(loadingToast);
    }
  };

  const handleExportCSV = () => {
    const csvContent = allMembers.map(member => {
      return [
        member.name,
        member.role || '',
        member.contacts?.email || '',
        member.contacts?.phone || '',
        member.contacts?.whatsapp || '',
        member.department || '',
        member.level || ''
      ].join(';');
    }).join('\n');

    const header = 'Nome;Cargo;Email;Telefone;WhatsApp;Departamento;Nível\n';
    const bom = '\uFEFF';
    const blob = new Blob([bom + header + csvContent], { type: 'text/csv;charset=utf-8' });
    saveAs(blob, 'contatos-mar-brasil.csv');
  };

  const downloadVCard = (member: MemberWithDept) => {
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${member.name}`,
      member.role ? `TITLE:${member.role}` : '',
      member.contacts?.email ? `EMAIL:${member.contacts.email}` : '',
      member.contacts?.phone ? `TEL;TYPE=WORK:${member.contacts.phone}` : '',
      member.contacts?.whatsapp ? `TEL;TYPE=CELL:${member.contacts.whatsapp}` : '',
      `ORG:Mar Brasil`,
      member.department ? `X-DEPARTMENT:${member.department}` : '',
      'END:VCARD'
    ].filter(Boolean).join('\n');

    const blob = new Blob([lines], { type: 'text/vcard' });
    saveAs(blob, `${member.name.replace(/\s+/g, '_')}.vcf`);
  };

  const hasContacts = (member: MemberWithDept) => {
    const c = member.contacts;
    return c?.phone || c?.whatsapp || c?.email || c?.teams;
  };

  return (
    <div className="min-h-screen px-4 pt-24 pb-16">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-10">
        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-[0.3em] text-center mb-2">CARTÕES DE VISITA</h1>
        <p className="text-gray-400 text-center text-sm mb-8">Exporte os cartões em PDF ou baixe os contatos individualmente.</p>

        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => setShowBgModal(true)}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border border-white/20 text-white hover:bg-white/10 transition-colors ${
              isUploading ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <Image size={16} />
            Plano de Fundo
          </button>
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-orange-500 text-white hover:bg-orange-600 transition-colors"
          >
            <FileDown size={16} />
            Exportar PDF
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border border-white/20 text-white hover:bg-white/10 transition-colors"
          >
            <Download size={16} />
            Exportar CSV
          </button>
        </div>
      </div>
      
      {/* Cards Grid */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {allMembers.map(member => (
          <div 
            key={member.id}
            className="rounded-2xl overflow-hidden relative group/card bg-white border border-gray-200 shadow-sm hover:shadow-md transition-shadow"
          >
            {/* Background Image */}
            {backgroundUrl && (
              <div 
                className="absolute inset-0 z-0"
                style={{
                  backgroundImage: `url(${backgroundUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  opacity: 0.05
                }}
              />
            )}

            {/* Orange accent top bar */}
            <div className="h-1 w-full bg-gradient-to-r from-orange-500 via-orange-400 to-orange-600" />

            {/* Card Content */}
            <div className="relative z-10 p-6">
              {/* Top section: photo + name + role */}
              <div className="flex items-center gap-4 mb-5">
                <div className="w-20 h-20 avatar-ring flex-shrink-0">
                  {member.imageUrl ? (
                    <img 
                      src={member.imageUrl} 
                      alt={member.name} 
                      className="w-full h-full object-cover"
                      crossOrigin="anonymous"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-orange-500">
                      {member.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-gray-900 text-lg font-bold leading-tight truncate">{member.name}</h2>
                  {member.role && (
                    <p className="text-orange-500 text-sm mt-0.5 truncate">{member.role}</p>
                  )}
                </div>
              </div>

              {/* Tags: department + level */}
              <div className="flex flex-wrap gap-2 mb-5">
                {member.department && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-700 border border-orange-200">
                    <Briefcase size={12} />
                    {member.department}
                  </span>
                )}
                {member.level && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
                    <Layers size={12} />
                    {member.level}
                  </span>
                )}
              </div>

              {/* Divider */}
              <div className="h-px bg-gray-200 mb-5" />

              {/* Contact info rows */}
              {hasContacts(member) ? (
                <div className="space-y-3 mb-5">
                  {member.contacts?.phone && (
                    <a href={`tel:${member.contacts.phone}`} className="flex items-center gap-3 text-gray-600 hover:text-gray-900 transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                        <Phone size={14} className="text-orange-500" />
                      </div>
                      <span className="text-sm truncate">{member.contacts.phone}</span>
                    </a>
                  )}
                  {member.contacts?.whatsapp && (
                    <a href={`https://wa.me/${member.contacts.whatsapp}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-600 hover:text-gray-900 transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                        <MessageCircle size={14} className="text-green-500" />
                      </div>
                      <span className="text-sm truncate">{member.contacts.whatsapp}</span>
                    </a>
                  )}
                  {member.contacts?.email && (
                    <a href={`mailto:${member.contacts.email}`} className="flex items-center gap-3 text-gray-600 hover:text-gray-900 transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                        <Mail size={14} className="text-blue-500" />
                      </div>
                      <span className="text-sm truncate">{member.contacts.email}</span>
                    </a>
                  )}
                  {member.contacts?.teams && (
                    <a href={member.contacts.teams} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-600 hover:text-gray-900 transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                        <Video size={14} className="text-purple-500" />
                      </div>
                      <span className="text-sm truncate">Teams</span>
                    </a>
                  )}
                </div>
              ) : (
                <p className="text-gray-400 text-sm mb-5">Nenhum contato cadastrado.</p>
              )}

              {/* Download vCard button */}
              <button
                onClick={() => downloadVCard(member)}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-orange-50 text-orange-600 text-sm font-medium border border-orange-200 hover:bg-orange-100 transition-colors"
              >
                <Download size={14} />
                Salvar contato (.vcf)
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Background Upload Modal */}
      {showBgModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900">Plano de Fundo dos Cartões</h3>
              <button
                onClick={() => setShowBgModal(false)}
                className="p-1 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6">
              {/* Current Background Preview */}
              {backgroundUrl && (
                <div className="mb-6">
                  <p className="text-sm font-medium text-gray-700 mb-2">Plano de fundo atual:</p>
                  <div className="relative rounded-xl overflow-hidden border border-gray-200 h-32">
                    <img 
                      src={backgroundUrl} 
                      alt="Background atual" 
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={handleRemoveBackground}
                      disabled={isUploading}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors disabled:opacity-50"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              )}

              {/* Requirements Info */}
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6">
                <div className="flex items-start gap-3">
                  <Info size={20} className="text-orange-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-orange-800 mb-2">Requisitos da imagem:</p>
                    <ul className="text-sm text-orange-700 space-y-1">
                      <li>• <strong>Dimensões recomendadas:</strong> 453 x 753 pixels</li>
                      <li>• <strong>Formatos aceitos:</strong> PNG, JPG, JPEG, WebP</li>
                      <li>• <strong>Tamanho máximo:</strong> 5MB</li>
                      <li>• <strong>Dica:</strong> Use imagens sutis ou com baixo contraste</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Upload Area */}
              <div className="relative">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleBackgroundUpload}
                  disabled={isUploading}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <div className={`border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-orange-400 hover:bg-orange-50/50 transition-colors ${isUploading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                  <Upload size={32} className="mx-auto text-gray-400 mb-3" />
                  <p className="text-sm font-medium text-gray-700">
                    {isUploading ? 'Enviando...' : 'Clique ou arraste uma imagem'}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">PNG, JPG até 5MB</p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
              <button
                onClick={() => setShowBgModal(false)}
                className="w-full py-2.5 rounded-xl bg-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-300 transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};