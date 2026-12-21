import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { User } from 'firebase/auth';

interface HeaderProps {
  brandTitle: string;
  user: User | null;
  isAdmin: boolean;
  authLoading: boolean;
  onSignIn: () => void;
  onOpenAdmin: () => void;
  onOpenMobileModal: () => void;
}

export function Header({
  brandTitle,
  user,
  isAdmin,
  authLoading,
  onSignIn,
  onOpenAdmin,
  onOpenMobileModal,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryActionLabel = isAdmin ? 'Publicar' : user ? 'Painel' : 'Entrar';
  const handlePrimaryAction = () => {
    if (isAdmin || user) {
      onOpenAdmin();
    } else {
      onSignIn();
    }
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#070709]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#topo"
          className="font-display text-base sm:text-xl font-bold tracking-wide sm:tracking-wider text-white hover:text-red-500 transition-colors whitespace-nowrap shrink-0"
        >
          {brandTitle}
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-300"
        >
          <a
            href="#diario"
            className="hover:text-white underline-offset-8 hover:underline decoration-red-600 decoration-2 transition-colors whitespace-nowrap shrink-0"
          >
            Diário
          </a>
          <a
            href="#eventos"
            className="hover:text-white underline-offset-8 hover:underline decoration-red-600 decoration-2 transition-colors whitespace-nowrap shrink-0"
          >
            Eventos
          </a>
          <a
            href="#instagram"
            className="hover:text-white underline-offset-8 hover:underline decoration-red-600 decoration-2 transition-colors whitespace-nowrap shrink-0"
          >
            Instagram
          </a>
          <button
            type="button"
            onClick={onOpenMobileModal}
            className="hover:text-white underline-offset-8 hover:underline decoration-red-600 decoration-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Link mobile
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={authLoading}
            onClick={handlePrimaryAction}
            className="hidden md:inline-flex items-center justify-center px-5 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {authLoading ? 'Aguarde' : primaryActionLabel}
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex h-11 w-11 items-center justify-center border border-zinc-800 text-zinc-200 hover:border-red-600 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-zinc-800 bg-[#0c0c0f] px-4 py-4">
          <nav className="flex flex-col gap-1 text-base font-medium text-zinc-200">
            <a
              href="#diario"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3 border-b border-zinc-800/70 hover:text-red-500 transition-colors"
            >
              Diário
            </a>
            <a
              href="#eventos"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3 border-b border-zinc-800/70 hover:text-red-500 transition-colors"
            >
              Eventos
            </a>
            <a
              href="#instagram"
              onClick={() => setMobileMenuOpen(false)}
              className="py-3 border-b border-zinc-800/70 hover:text-red-500 transition-colors"
            >
              Instagram
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenMobileModal();
              }}
              className="py-3 text-left border-b border-zinc-800/70 hover:text-red-500 transition-colors cursor-pointer"
            >
              Link mobile
            </button>
            <button
              type="button"
              disabled={authLoading}
              onClick={handlePrimaryAction}
              className="mt-4 w-full py-3 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {authLoading ? 'Aguarde' : primaryActionLabel}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
