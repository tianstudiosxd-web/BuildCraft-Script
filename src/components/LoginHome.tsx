import { useState } from 'react';
import { AlertTriangle, Cloud, HardDrive, Loader2, Play } from 'lucide-react';
import heroImg from '../assets/images/login_hero_voxel_1797682172193.jpg';
import mascotImg from '../assets/images/login_mascot_cube_1797682172840.jpg';

interface LoginHomeProps {
  onGoogleLogin: () => Promise<void>;
  onOpenGuest: () => void;
  authError: string | null;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

const HERO_IMG = heroImg;
const MASCOT_IMG = mascotImg;

export function LoginHome({ onGoogleLogin, onOpenGuest, authError }: LoginHomeProps) {
  const [loading, setLoading] = useState(false);
  const [heroBroken, setHeroBroken] = useState(false);
  const [mascotBroken, setMascotBroken] = useState(false);

  const handleGoogleClick = async () => {
    setLoading(true);
    try {
      await onGoogleLogin();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cartoon-dot-bg flex h-full w-full items-center justify-center overflow-y-auto p-4 sm:p-8">
      <main className="cartoon-card grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-[28px] bg-[#fffef9] lg:grid-cols-12">
        {/* Left artwork showcase */}
        <section className="relative flex min-h-[240px] flex-col justify-between overflow-hidden border-b-[3px] border-[#141926] bg-[#78c8f5] lg:col-span-7 lg:min-h-[540px] lg:border-b-0 lg:border-r-[3px]">
          {!heroBroken ? (
            <img
              src={HERO_IMG}
              alt="Cartoon floating voxel island with wooden cottage and waterfalls"
              referrerPolicy="no-referrer"
              onError={() => setHeroBroken(true)}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-sky-400 via-sky-300 to-emerald-200" />
          )}

          <div className="relative mt-auto bg-gradient-to-t from-[#101828]/88 via-[#101828]/55 to-transparent p-6 pt-20 sm:p-8 sm:pt-28">
            <h1 className="font-display text-3xl leading-[1.08] font-bold tracking-tight text-white [text-wrap:balance] sm:text-4xl">
              Build in 3D, Export to Bedrock!
            </h1>
            <p className="mt-2.5 max-w-md text-sm leading-relaxed font-medium text-sky-100 sm:text-base">
              Place authentic Minecraft blocks, stairs, beds, torches, and lanterns with 360° preview and export ready-to-run <span className="font-mono text-amber-300">@minecraft/server</span> scripts.
            </p>
          </div>
        </section>

        {/* Right stylish cartoon login panel */}
        <section className="flex flex-col justify-center gap-6 bg-[#fffdf7] p-6 sm:p-9 lg:col-span-5">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-[3px] border-[#141926] bg-[#fff7dc] shadow-[4px_4px_0_#141926]">
              {!mascotBroken ? (
                <img
                  src={MASCOT_IMG}
                  alt="BedrockCraft Studio cube emblem"
                  referrerPolicy="no-referrer"
                  onError={() => setMascotBroken(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-emerald-400 font-display text-2xl font-bold text-slate-950">
                  BC
                </div>
              )}
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#141926]">
                BedrockCraft
              </h2>
              <p className="text-xs font-medium text-slate-600">
                Android · Tablet · Windows
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleClick}
              className="cartoon-btn flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-white px-5 py-3.5 text-sm font-bold text-[#141926] hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin text-sky-600" />
              ) : (
                <GoogleIcon />
              )}
              <span className="whitespace-nowrap">
                {loading ? 'Connecting...' : 'Sign in with Google'}
              </span>
            </button>

            <div className="flex items-center gap-3 text-xs font-semibold text-slate-400">
              <div className="h-[2px] flex-1 bg-slate-200" />
              <span>or</span>
              <div className="h-[2px] flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={onOpenGuest}
              className="cartoon-btn flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-[#ffd146] px-5 py-3.5 font-display text-base font-semibold text-[#141926] hover:bg-[#ffda68] disabled:cursor-not-allowed disabled:opacity-70"
            >
              <Play className="h-4 w-4 fill-current" />
              <span className="whitespace-nowrap">Open Web App</span>
            </button>
          </div>

          {authError && (
            <div className="rounded-xl border-2 border-rose-700 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
              {authError}
            </div>
          )}

          <div className="space-y-3 rounded-2xl border-2 border-[#141926] bg-[#fff5d6] p-4 text-xs leading-relaxed text-slate-800">
            <div className="flex items-start gap-2.5">
              <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
              <p>
                <strong className="font-bold text-[#141926]">Google Sign-In (Firebase):</strong> projects sync securely to the cloud across Android, tablet, and PC.
              </p>
            </div>
            <div className="h-px bg-[#141926]/15" />
            <div className="flex items-start gap-2.5">
              <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>
                <strong className="font-bold text-[#141926]">Open Web App (No Login):</strong> stores unsaved builds in browser <span className="font-mono font-semibold">localStorage</span>.
              </p>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-amber-700/35 bg-amber-100/90 px-3 py-2 text-[11px] font-medium text-amber-950">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
              <span>
                Limitation: any file not downloaded yet will be permanently deleted if you clear Chrome or browser site data.
              </span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
