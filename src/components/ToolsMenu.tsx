import { useState } from 'react';
import { ArrowLeft, ArrowRight, Boxes, LayoutTemplate, Lock } from 'lucide-react';
import mascotImg from '../assets/images/login_mascot_cube_1797682172840.jpg';
import toolsBgImg from '../assets/images/tools_bsl_sun_1797786482749.jpg';

interface ToolsMenuProps {
  onSelectBuildToScript: () => void;
  onSelectJsonUiBuilder: () => void;
  onBackHome: () => void;
}

const COMING_SOON_SLOTS = [1, 2];

export function ToolsMenu({
  onSelectBuildToScript,
  onSelectJsonUiBuilder,
  onBackHome,
}: ToolsMenuProps) {
  const [mascotBroken, setMascotBroken] = useState(false);
  const [bgBroken, setBgBroken] = useState(false);

  return (
    <div className="ore-bg flex h-full w-full flex-col overflow-hidden text-white select-none">
      {/* Full-width Ore UI top bar */}
      <header className="ore-header relative z-20 flex w-full shrink-0 items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="ore-frame h-9 w-9 shrink-0 overflow-hidden bg-[#48494a] sm:h-11 sm:w-11">
            {!mascotBroken ? (
              <img
                src={mascotImg}
                alt="Gridbench emblem"
                referrerPolicy="no-referrer"
                onError={() => setMascotBroken(true)}
                className="pixelated h-full w-full object-cover"
              />
            ) : (
              <div className="font-mc-ten flex h-full w-full items-center justify-center bg-[#3c8527] text-base font-normal text-white [text-shadow:0_2px_0_#1d4d13] sm:text-lg">
                GB
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h1 className="font-mc-ten truncate pb-0.5 text-lg leading-none font-normal tracking-wide text-white [text-shadow:0_2px_0_#1e1e1f] sm:text-2xl">
              Gridbench
            </h1>
            <p className="font-mc-ui mt-0.5 truncate text-[10px] leading-none tracking-wider text-[#8fe06a] sm:mt-1 sm:text-[11px]">
              Tools Menu
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          aria-label="Back to Home"
          className="ore-btn-stone flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 px-3 py-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#313233] sm:min-h-[42px] sm:gap-2 sm:px-3.5 sm:py-2"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="font-mc-ten whitespace-nowrap text-sm leading-none font-normal tracking-wider sm:text-base">
            Back
          </span>
        </button>
      </header>

      {/* Full-screen Ore UI backdrop with serene Minecraft sunset ocean and tilted BSL-lit square sun */}
      <main className="relative flex min-h-0 w-full flex-1 flex-col overflow-hidden">
        {!bgBroken ? (
          <img
            src={toolsBgImg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setBgBroken(true)}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[76%_50%] sm:object-[72%_50%] lg:object-center"
          />
        ) : null}

        {/* Gentle left-side scrim keeping text and bottom-left buttons crisp while preserving sunset glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0e1320]/62 via-[#0e1320]/20 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0b1220]/62 via-[#0b1220]/18 to-transparent"
        />

        {/* Top-left app description + bottom-left slim elongated tool buttons (identical Windows composition on Android, tablet, and desktop) */}
        <div className="studio-scroll relative z-10 flex min-h-0 w-full flex-1 flex-col overflow-x-hidden overflow-y-auto px-3 pt-5 pb-6 sm:px-5 sm:pt-7 sm:pb-7 lg:px-8 lg:pt-9 lg:pb-8">
          <div className="mr-auto mb-6 max-w-sm sm:max-w-md lg:max-w-lg">
            <h2 className="font-mc-ten text-2xl leading-none font-normal tracking-wide text-white sm:text-3xl lg:text-4xl">
              About Gridbench
            </h2>
            <p className="mt-2.5 text-xs leading-relaxed font-medium text-[#f1f5f9] sm:mt-3 sm:text-sm lg:text-[15px]">
              A free browser-based toolkit for Minecraft Bedrock creators. Design custom 3D structures, build Bedrock JSON UI screens, and export clean Script API code in seconds—no coding required, and all projects save locally on your device.
            </p>
          </div>

          <div className="mt-auto mr-auto flex w-full max-w-[380px] flex-col gap-2.5 sm:max-w-[460px] sm:gap-3 lg:max-w-[540px]">
            <h2 className="font-mc-ten min-w-0 truncate px-0.5 text-xl leading-none font-normal tracking-wide text-white sm:text-2xl">
              Select Tool
            </h2>

            <div className="flex w-full flex-col gap-2.5 sm:gap-3">
              {/* Active Tool Row: Build to Script (name only) */}
              <button
                type="button"
                onClick={onSelectBuildToScript}
                className="ore-tile-active group flex min-h-[46px] w-full cursor-pointer items-center gap-2.5 px-2.5 py-2 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#12151a] sm:min-h-[50px] sm:gap-3 sm:px-3.5 sm:py-2"
              >
                <div className="ore-frame flex h-8 w-8 shrink-0 items-center justify-center bg-[#285a19] text-white sm:h-9 sm:w-9">
                  <Boxes className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                </div>

                <span className="font-mc-ten min-w-0 flex-1 truncate text-base leading-tight font-normal tracking-wide text-white [text-shadow:0_2px_0_#1d4d13] sm:text-lg">
                  Build to Script
                </span>

                <span className="ore-frame flex h-7 shrink-0 items-center gap-1 bg-[#285a19] px-2 font-mc-ui text-[9px] tracking-wider text-white sm:px-2.5 sm:text-[10px]">
                  <span>Open</span>
                  <ArrowRight className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5" />
                </span>
              </button>

              {/* Active Tool Row: JSON UI Builder */}
              <button
                type="button"
                onClick={onSelectJsonUiBuilder}
                className="ore-tile-active group flex min-h-[46px] w-full cursor-pointer items-center gap-2.5 px-2.5 py-2 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#12151a] sm:min-h-[50px] sm:gap-3 sm:px-3.5 sm:py-2"
              >
                <div className="ore-frame flex h-8 w-8 shrink-0 items-center justify-center bg-[#285a19] text-white sm:h-9 sm:w-9">
                  <LayoutTemplate className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                </div>

                <span className="font-mc-ten min-w-0 flex-1 truncate text-base leading-tight font-normal tracking-wide text-white [text-shadow:0_2px_0_#1d4d13] sm:text-lg">
                  JSON UI Builder
                </span>

                <span className="ore-frame flex h-7 shrink-0 items-center gap-1 bg-[#285a19] px-2 font-mc-ui text-[9px] tracking-wider text-white sm:px-2.5 sm:text-[10px]">
                  <span>Open</span>
                  <ArrowRight className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5" />
                </span>
              </button>

              {/* 2 Locked Vertical Tool Rows: Coming Soon */}
              {COMING_SOON_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  disabled
                  aria-label={`Coming Soon tool slot ${slot}`}
                  className="ore-btn-locked flex min-h-[46px] w-full cursor-not-allowed items-center gap-2.5 px-2.5 py-2 text-left sm:min-h-[50px] sm:gap-3 sm:px-3.5 sm:py-2"
                >
                  <div className="ore-inset flex h-8 w-8 shrink-0 items-center justify-center text-[#7d838a] sm:h-9 sm:w-9">
                    <Lock className="h-4 w-4" />
                  </div>

                  <span className="font-mc-ten min-w-0 flex-1 truncate text-base leading-tight font-normal tracking-wide text-[#adb3ba] [text-shadow:0_2px_0_#141516] sm:text-lg">
                    Coming Soon
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
