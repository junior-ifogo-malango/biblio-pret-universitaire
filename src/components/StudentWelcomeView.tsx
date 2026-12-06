import React, { useState } from 'react';
import { BookOpen, AlertCircle, Loader2, Copy, Check, Mail, ArrowRight } from 'lucide-react';
import { ConnectedStudent, seConnecterGoogle, seConnecter, AuthResult } from '../services/authService';
import { useLibrary } from '../context/LibraryContext';

interface StudentWelcomeViewProps {
  onLoginSuccess: (student: ConnectedStudent) => void;
}

const PRODUCTION_APP_URL = 'https://gestion-pret-bibliotheque.web.app/';

export const StudentWelcomeView: React.FC<StudentWelcomeViewProps> = ({ onLoginSuccess }) => {
  const { adherents, allowedAcademicDomain, ensureStudentAdherent } = useLibrary();
  const [isConnecting, setIsConnecting] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [authError, setAuthError] = useState<{ message: string; code?: string } | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setIsConnecting(true);
    try {
      const result: AuthResult = await seConnecterGoogle(adherents, allowedAcademicDomain);
      if (result.success && result.student) {
        if (ensureStudentAdherent) {
          ensureStudentAdherent(result.student);
        }
        onLoginSuccess(result.student);
      } else {
        setAuthError({
          message: result.error || "Échec de l'authentification Google.",
          code: result.errorCode
        });
      }
    } catch (err: any) {
      setAuthError({
        message: err?.message || "Une erreur inattendue est survenue.",
        code: err?.code
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const handleEmailSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const result = seConnecter(emailInput, adherents, allowedAcademicDomain);
    if (result.success && result.student) {
      if (ensureStudentAdherent) {
        ensureStudentAdherent(result.student);
      }
      onLoginSuccess(result.student);
    } else {
      setAuthError({
        message: result.error || "Veuillez saisir une adresse e-mail valide."
      });
    }
  };

  const handleCopyProductionUrl = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(PRODUCTION_APP_URL);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 3000);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Contenu centré */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8">
        <div className="max-w-md w-full text-center space-y-6 animate-in fade-in duration-200">
          
          {/* Logo, Titre et Sous-titre */}
          <div className="space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-amber-600 text-white flex items-center justify-center mx-auto shadow-md">
              <BookOpen className="w-8 h-8" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-slate-900 tracking-tight">
              Bibliothèque Universitaire
            </h1>
            <p className="text-sm text-slate-600 font-medium">
              Connectez-vous avec votre compte Google ou votre e-mail
            </p>
          </div>

          {/* Bloc d'authentification */}
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-sm space-y-5 text-left">

            {/* Alerte si domaine AI Studio non autorisé pour Google OAuth : message simple avec lien copiable */}
            {authError && authError.code === 'auth/unauthorized-domain' && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-2.5 animate-in fade-in">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed font-medium">
                    Pour tester l&apos;authentification, veuillez copier ce lien dans votre navigateur et ouvrir l&apos;application :
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 p-2.5 bg-white rounded-lg border border-amber-200 font-mono text-[11px] text-slate-800 break-all select-all">
                  <span>{PRODUCTION_APP_URL}</span>
                  <button
                    type="button"
                    onClick={handleCopyProductionUrl}
                    className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-md text-[11px] flex items-center gap-1 shrink-0 font-sans font-semibold transition cursor-pointer"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Copié</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copier</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Autres erreurs d'authentification */}
            {authError && authError.code !== 'auth/unauthorized-domain' && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs animate-in fade-in">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="leading-snug font-medium">
                    {authError.message}
                  </div>
                </div>
              </div>
            )}

            {/* Bouton de connexion Google unique */}
            <button
              type="button"
              disabled={isConnecting}
              onClick={handleGoogleSignIn}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:bg-slate-100 disabled:cursor-not-allowed text-slate-800 text-sm font-semibold shadow-xs flex items-center justify-center gap-3 transition group active:scale-[0.99] cursor-pointer"
            >
              {isConnecting ? (
                <>
                  <Loader2 className="w-5 h-5 text-amber-600 animate-spin" />
                  <span>Connexion Google en cours...</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                    />
                  </svg>
                  <span>Se connecter avec Google</span>
                </>
              )}
            </button>

            {/* Séparateur */}
            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200" />
              <span className="shrink-0 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                ou
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            {/* Champ de saisie d'e-mail juste en dessous du bouton Google */}
            <form onSubmit={handleEmailSignIn} className="space-y-3">
              <div>
                <label htmlFor="student-email-login" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Adresse e-mail
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="student-email-login"
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="exemple@gmail.com"
                    required
                    className="w-full h-11 pl-10 pr-3.5 text-sm rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer shadow-xs active:scale-[0.99]"
              >
                <span>Se connecter par e-mail</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

        </div>
      </div>

      {/* Pied de page */}
      <footer className="py-6 text-center text-xs text-slate-500 border-t border-slate-200/60 bg-white">
        <div className="max-w-md mx-auto px-4 flex items-center justify-center">
          <span className="text-slate-400">Espace Étudiant & Lecteur</span>
        </div>
      </footer>
    </div>
  );
};
