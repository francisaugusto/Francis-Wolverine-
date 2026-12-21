import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Share2, Smartphone, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface MobileAccessModalProps {
  open: boolean;
  blogTitle: string;
  onClose: () => void;
}

export function MobileAccessModal({ open, blogTitle, onClose }: MobileAccessModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const currentUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: blogTitle,
          text: `Acompanhe o blog, fotos, vídeos e eventos no ${blogTitle}`,
          url: currentUrl,
        });
        return;
      } catch {
        // User cancelled share
      }
    }
    await handleCopy();
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `${blogTitle} — acompanhe fotos, vídeos e eventos: ${currentUrl}`,
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-access-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg border border-zinc-800 bg-[#0d0d11] p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs text-zinc-400 mb-1 flex items-center gap-2">
              <Smartphone className="w-3.5 h-3.5 text-red-500" aria-hidden="true" />
              <span>Acesso web e celular</span>
            </p>
            <h2
              id="mobile-access-title"
              className="font-display text-3xl font-semibold tracking-tight text-white"
            >
              Link direto do blog
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="h-10 w-10 inline-flex items-center justify-center border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-zinc-400 leading-relaxed mb-6">
          Aponte a câmera do celular para o QR Code ou copie o endereço abaixo para abrir e adicionar à tela inicial do aparelho.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-6 border border-zinc-800/90 bg-[#070709] p-5 mb-6">
          <div className="bg-white p-3 shrink-0">
            <QRCodeSVG value={currentUrl || 'https://insanosmc.com.br'} size={136} level="M" />
          </div>
          <div className="min-w-0 flex-1 w-full">
            <p className="text-xs text-zinc-500 mb-1">Endereço ativo</p>
            <p className="font-mono text-xs text-zinc-200 break-all mb-4 select-all">
              {currentUrl}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copiado' : 'Copiar link'}</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-2 px-4 py-2 border border-zinc-700 hover:border-zinc-500 text-zinc-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Compartilhar</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-400">
          <span>Dica: no celular, toque em &quot;Adicionar à tela inicial&quot; para abrir como app.</span>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-zinc-200 hover:text-red-500 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Enviar no WhatsApp</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
