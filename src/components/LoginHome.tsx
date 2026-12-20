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
    <div className="ore-bg studio-scroll flex h-full w-full items-center justify-center overflow-x-hidden overflow-y-auto p-3 sm:p-5 lg:p-8">
      <main className="ore-panel my-auto grid w-full max-w-5xl grid-cols-1 overflow-hidden sm:grid-cols-12">
        {/* Left voxel world showcase — matches Windows side-by-side layout on tablet+ and compact banner on portrait Android */}
        <section className="relative flex min-h-[190px] flex-col justify-between overflow-hidden border-b-[3px] border-[#1e1e1f] bg-[#5e9bff] sm:col-span-6 sm:min-h-[430px] sm:border-r-[3px] sm:border-b-0 lg:col-span-7 lg:min-h-[540px]">
          {!heroBroken ? (
            <img
              src={HERO_IMG}
              alt="Floating voxel island with wooden cottage and waterfalls"
              referrerPolicy="no-referrer"
              onError={() => setHeroBroken(true)}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#4c86ff] via-[#76aaff] to-[#3c8527]" />
          )}

          {/* Top Ore highlight strip */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-white/25"
          />

          <div className="relative mt-auto bg-gradient-to-t from-[#161719]/92 via-[#161719]/68 to-transparent p-4 pt-14 sm:p-6 sm:pt-20 lg:p-8 lg:pt-28">
            <h1 className="font-mc-ten text-2xl leading-[1.08] font-normal tracking-wide text-white [text-shadow:0_3px_0_#1e1e1f] [text-wrap:balance] sm:text-3xl lg:text-[46px] lg:[text-shadow:0_4px_0_#1e1e1f]">
              Build in 3D, Export to Bedrock!
            </h1>
            <p className="mt-2 max-w-md text-xs leading-relaxed font-medium text-[#e4e6eb] [text-shadow:0_2px_0_#1e1e1f] sm:mt-3 sm:text-[13px] lg:text-[15px]">
              This website supports the creation of Minecraft Structures and converts them into Script Api Minecraft Structure code
            </p>
          </div>
        </section>

        {/* Right Ore UI entry panel */}
        <section className="flex min-w-0 flex-col justify-center gap-3.5 bg-[#313233] p-4 sm:col-span-6 sm:gap-4 sm:p-5 lg:col-span-5 lg:gap-5 lg:p-8">
          <div className="flex min-w-0 items-center gap-3 lg:gap-4">
            <div className="ore-frame h-12 w-12 shrink-0 overflow-hidden bg-[#48494a] sm:h-14 sm:w-14 lg:h-16 lg:w-16">
              {!mascotBroken ? (
                <img
                  src={MASCOT_IMG}
                  alt="Gridbench cube emblem"
                  referrerPolicy="no-referrer"
                  onError={() => setMascotBroken(true)}
                  className="pixelated h-full w-full object-cover"
                />
              ) : (
                <div className="font-mc-ten flex h-full w-full items-center justify-center bg-[#3c8527] text-lg font-normal text-white [text-shadow:0_2px_0_#1d4d13] sm:text-xl lg:text-2xl">
                  GB
                </div>
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-mc-ten truncate pb-0.5 text-2xl leading-none font-normal tracking-wide text-white [text-shadow:0_3px_0_#1e1e1f] lg:text-3xl">
                Gridbench
              </h2>
              <p className="mt-1 text-[11px] leading-snug font-medium text-[#d0d1d4] lg:mt-1.5 lg:text-xs">
                Generates custom structure and converts them into Script Api
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenApp}
            className="ore-btn-green flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 px-4 py-3 text-base tracking-wide focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#313233] sm:min-h-[52px] lg:min-h-[54px] lg:gap-2.5 lg:px-5 lg:py-3.5"
          >
            <Play className="h-4 w-4 shrink-0 fill-current" />
            <span className="font-mc-ten whitespace-nowrap text-lg leading-none font-normal tracking-wider lg:text-xl">
              Open Web App
            </span>
          </button>

          <div className="ore-inset space-y-2.5 p-3 text-[11px] leading-relaxed text-[#e4e6eb] lg:space-y-3 lg:p-4 lg:text-xs">
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#63c241] lg:h-4 lg:w-4" />
              <p>
                <strong className="font-mc-ui text-[10px] font-bold tracking-wide text-white lg:text-[11px]">
                  Free:
                </strong>{' '}
                this web not require any subscription.
              </p>
            </div>
            <div className="h-[2px] bg-[#1e1e1f] shadow-[0_1px_0_rgba(255,255,255,0.06)]" />
            <div className="flex items-start gap-2.5">
              <MousePointerClick className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#68b6ff] lg:h-4 lg:w-4" />
              <p>
                <strong className="font-mc-ui text-[10px] font-bold tracking-wide text-white lg:text-[11px]">
                  Easy to use:
                </strong>{' '}
                even those with no coding knowledge can use this tool.
              </p>
            </div>
            <div className="h-[2px] bg-[#1e1e1f] shadow-[0_1px_0_rgba(255,255,255,0.06)]" />
            <div className="flex items-start gap-2.5">
              <HardDrive className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ffd24d] lg:h-4 lg:w-4" />
              <p>
                <strong className="font-mc-ui text-[10px] font-bold tracking-wide text-white lg:text-[11px]">
                  Data Save:
                </strong>{' '}
                this web save your data on your{' '}
                <span className="font-mono font-semibold text-[#ffd24d]">LocalStorage</span>.
              </p>
            </div>
            <div className="ore-warning flex items-start gap-2 px-2.5 py-2 text-[10px] leading-snug font-medium text-[#ffe399] lg:px-3 lg:py-2.5 lg:text-[11px]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ffb938]" />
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
