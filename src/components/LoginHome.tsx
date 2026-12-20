import { useState } from 'react';
import { AlertTriangle, HardDrive, MousePointerClick, Play, Sparkles } from 'lucide-react';
import heroImg from '../assets/images/login_hero_voxel_1797682172193.jpg';
import mascotImg from '../assets/images/login_mascot_cube_1797682172840.jpg';

interface LoginHomeProps {
  onOpenApp: () => void;
}

const HERO_IMG = heroImg;
const MASCOT_IMG = mascotImg;

export function LoginHome({ onOpenApp }: LoginHomeProps) {
  const [heroBroken, setHeroBroken] = useState(false);
  const [mascotBroken, setMascotBroken] = useState(false);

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
              This website supports the creation of Minecraft Structures and converts them into Script Api Minecraft Structure code
            </p>
          </div>
        </section>

        {/* Right stylish cartoon entry panel */}
        <section className="flex flex-col justify-center gap-5 bg-[#fffdf7] p-6 sm:p-9 lg:col-span-5">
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
                Generates custom structure and converts them into Script Api
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenApp}
            className="cartoon-btn flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-[#ffd146] px-5 py-4 font-display text-base font-semibold text-[#141926] hover:bg-[#ffda68]"
          >
            <Play className="h-4 w-4 fill-current" />
            <span className="whitespace-nowrap">Open Web App</span>
          </button>

          <div className="space-y-3 rounded-2xl border-2 border-[#141926] bg-[#fff5d6] p-4 text-xs leading-relaxed text-slate-800">
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <p>
                <strong className="font-bold text-[#141926]">Free:</strong> this web not require any subscription.
              </p>
            </div>
            <div className="h-px bg-[#141926]/15" />
            <div className="flex items-start gap-2.5">
              <MousePointerClick className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
              <p>
                <strong className="font-bold text-[#141926]">Easy to use:</strong> even those with no coding knowledge can use this tool.
              </p>
            </div>
            <div className="h-px bg-[#141926]/15" />
            <div className="flex items-start gap-2.5">
              <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>
                <strong className="font-bold text-[#141926]">Data Save:</strong> this web save your data on your <span className="font-mono font-semibold">LocalStorage</span>.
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
