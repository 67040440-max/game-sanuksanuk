import { useState } from 'react';
import { BookOpen, Play, Trophy } from 'lucide-react';
import { MAPS } from '../game/maps';
import type { Difficulty, SavedStats } from '../game/types';
import { TitleEmblemSvg } from './MiniatureSvg';

interface TitleScreenProps {
  difficulty: Difficulty;
  mapId: string;
  stats: SavedStats;
  onSelectDifficulty: (d: Difficulty) => void;
  onSelectMap: (id: string) => void;
  onStart: () => void;
  onOpenHelp: () => void;
}

const DIFFICULTY_OPTIONS: { value: Difficulty; label: string }[] = [
  { value: 'easy', label: 'ฝึกซ้อม' },
  { value: 'normal', label: 'มาตรฐาน' },
  { value: 'hard', label: 'ชำนาญ' },
];

export function TitleScreen({
  difficulty,
  mapId,
  stats,
  onSelectDifficulty,
  onSelectMap,
  onStart,
  onOpenHelp,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const selectedMap = MAPS.find((m) => m.id === mapId) ?? MAPS[0];
  const totalGames = stats.wins + stats.losses + stats.draws;

  return (
    <main className="relative min-h-screen w-full overflow-hidden desk-grid-bg flex flex-col">
      {/* Generated tabletop key art backdrop */}
      {!imgFailed && (
        <div className="pointer-events-none fixed inset-0 z-0">
          <img
            src="/src/assets/images/title_tabletop_bg_1798194012497.jpg"
            alt="กระดานวางกลยุทธ์มินิเอเจอร์ไม้และเซรามิก"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-right"
          />
          {/* Calm matte linen scrim for crisp high-contrast Thai typography */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(243,239,230,0.96) 0%, rgba(243,239,230,0.9) 38%, rgba(243,239,230,0.34) 68%, rgba(243,239,230,0.12) 100%)',
            }}
          />
          <div
            className="absolute inset-0 lg:hidden"
            style={{
              background: 'rgba(243,239,230,0.78)',
            }}
          />
        </div>
      )}

      {/* Primary content anchored in calm left negative space */}
      <div className="relative z-10 flex-1 flex flex-col justify-between max-w-6xl w-full mx-auto px-5 sm:px-8 lg:px-12 py-8 sm:py-12">
        <div className="flex-1 flex items-center">
          <div className="w-full max-w-md sm:max-w-lg">
            {/* Title Emblem Lockup */}
            <div className="flex items-center gap-4 mb-5">
              <TitleEmblemSvg className="w-14 h-14 shrink-0" />
              <div>
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#231f1b] leading-none">
                  ยุทธการกระดาน
                </h1>
              </div>
            </div>

            <p className="text-base sm:text-lg text-[#4b4339] leading-relaxed mb-7 max-w-[400px]" style={{ textWrap: 'balance' }}>
              วางแผนออกคำสั่งมินิเอเจอร์ 3 ตัวบนกระดาน 5×5 ดวลพร้อมกันกับ AI ที่อ่านนิสัยและแก้ทางคุณทุกเทิร์น
            </p>

            {/* Setup Controls */}
            <div className="space-y-4 mb-8">
              <div>
                <span className="block text-xs font-semibold text-[#6b6154] mb-2">
                  ระดับความท้าทาย AI
                </span>
                <div
                  role="group"
                  aria-label="ระดับความท้าทาย AI"
                  className="inline-flex w-full sm:w-auto p-1 rounded-xl bg-[#e7e0d2] border border-[#d5cbb8]"
                >
                  {DIFFICULTY_OPTIONS.map((opt) => {
                    const active = difficulty === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onSelectDifficulty(opt.value)}
                        aria-pressed={active}
                        className={`flex-1 sm:flex-none min-h-[44px] px-4 sm:px-5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors focus-ring ${
                          active
                            ? 'bg-[#fffefa] text-[#231f1b] shadow-sm'
                            : 'text-[#5c5449] hover:text-[#231f1b]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#6b6154] mb-2">
                  เลือกกระดาน
                </span>
                <div
                  role="group"
                  aria-label="เลือกกระดาน"
                  className="inline-flex w-full sm:w-auto p-1 rounded-xl bg-[#e7e0d2] border border-[#d5cbb8]"
                >
                  {MAPS.map((m) => {
                    const active = mapId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onSelectMap(m.id)}
                        aria-pressed={active}
                        className={`flex-1 sm:flex-none min-h-[44px] px-3 sm:px-4 rounded-lg text-sm font-medium whitespace-nowrap transition-colors focus-ring ${
                          active
                            ? 'bg-[#fffefa] text-[#231f1b] shadow-sm'
                            : 'text-[#5c5449] hover:text-[#231f1b]'
                        }`}
                      >
                        {m.name}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-[#6b6154]">{selectedMap.tagline}</p>
              </div>
            </div>

            {/* Primary CTA */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={onStart}
                className="min-h-[52px] px-8 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] active:scale-[0.98] text-white font-display font-semibold text-lg inline-flex items-center gap-2.5 shadow-lg shadow-[#1d4ed8]/25 transition-all whitespace-nowrap focus-ring"
              >
                <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                เริ่มเล่น
              </button>

              <button
                type="button"
                onClick={onOpenHelp}
                className="min-h-[52px] px-5 rounded-xl bg-[#fffefa] hover:bg-[#f6f1e4] text-[#231f1b] border border-[#d5cbb8] font-medium text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap focus-ring"
              >
                <BookOpen className="w-4 h-4 text-[#5c5449]" aria-hidden="true" />
                วิธีเล่น
              </button>
            </div>

            {/* Saved local record (unboxed metadata) */}
            {totalGames > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5c5449] tabular-nums">
                <Trophy className="w-3.5 h-3.5 text-[#b87e14]" aria-hidden="true" />
                <span>ชนะ {stats.wins}</span>
                <span aria-hidden="true">·</span>
                <span>แพ้ {stats.losses}</span>
                {stats.draws > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>เสมอ {stats.draws}</span>
                  </>
                )}
                {stats.bestWinTurn !== null && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>ชนะเร็วสุดเทิร์น {stats.bestWinTurn}</span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Clean borderless control hint */}
        <footer className="pt-6 text-xs text-[#6b6154]">
          แตะตัวละครเพื่อสั่งงาน · ยึดธงครบ 4 แต้มหรือกำจัดครบ 3 ตัว · เล่นได้ในเบราว์เซอร์ทันที
        </footer>
      </div>
    </main>
  );
}
