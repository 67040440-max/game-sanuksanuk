import { RotateCcw, Play, Home, X, Trophy, Shield, Mountain, Flag } from 'lucide-react';
import { UNIT_STATS, type GameState, type SavedStats, type UnitRole } from '../game/types';
import { FlagPropSvg, MiniatureSvg, RockPropSvg } from './MiniatureSvg';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export function HelpModal({ open, onClose }: HelpModalProps) {
  if (!open) return null;
  const roles: UnitRole[] = ['knight', 'archer', 'mage'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#231f1b]/50"
      onClick={onClose}
    >
      <div
        className="paper-panel rounded-2xl w-full max-w-lg max-h-[88vh] overflow-y-auto p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 id="help-modal-title" className="font-display text-2xl font-bold text-[#231f1b]">
            กติกาและวิธีเล่น
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดคู่มือ"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5c5449] hover:bg-[#ede5d4] focus-ring"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5 text-sm text-[#3d372f]">
          <section>
            <h3 className="font-semibold text-[#231f1b] mb-2">วิธีชนะ (จบในไม่เกิน 10 เทิร์น)</h3>
            <ul className="space-y-1.5 leading-relaxed">
              <li className="flex items-start gap-2">
                <Flag className="w-4 h-4 mt-0.5 text-[#b87e14] shrink-0" aria-hidden="true" />
                <span>ยืนคุม <strong>เสาธงกลาง</strong> ตอนจบเทิร์นรับ +1 แต้ม สะสมครบ <strong>4 แต้ม</strong> ชนะทันที</span>
              </li>
              <li className="flex items-start gap-2">
                <Trophy className="w-4 h-4 mt-0.5 text-[#1d4ed8] shrink-0" aria-hidden="true" />
                <span>หรือกำจัดมินิเอเจอร์ของ AI ให้หมดทั้ง 3 ตัว</span>
              </li>
              <li className="flex items-start gap-2">
                <Shield className="w-4 h-4 mt-0.5 text-[#5c5449] shrink-0" aria-hidden="true" />
                <span>สั่งงานครบแล้วกด <strong>เริ่มเทิร์น</strong> ทั้งสองฝ่ายจะเดินพร้อมกัน หากวิ่งเข้าช่องเดียวกันจะ <strong>กระเด้งและเสีย 1 HP</strong></span>
              </li>
            </ul>
          </section>

          <section>
            <h3 className="font-semibold text-[#231f1b] mb-2">มินิเอเจอร์ทั้ง 3 แบบ</h3>
            <div className="divide-y divide-[#e6dfd0]">
              {roles.map((role) => {
                const s = UNIT_STATS[role];
                return (
                  <div key={role} className="py-2.5 flex items-center gap-3">
                    <MiniatureSvg role={role} team="player" className="w-12 h-12 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold text-[#231f1b]">
                        {s.name}
                        <span className="ml-2 text-xs font-normal text-[#6b6154] tabular-nums">
                          HP {s.maxHp} · โจมตี {s.damage} · ระยะ {s.minRange === s.maxRange ? s.minRange : `${s.minRange}–${s.maxRange}`}
                        </span>
                      </div>
                      <p className="text-xs text-[#5c5449] mt-0.5">{s.summary}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section>
            <h3 className="font-semibold text-[#231f1b] mb-2">ภูมิประเทศ</h3>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-[#dce5d2] p-2.5 text-center">
                <Mountain className="w-5 h-5 mx-auto mb-1 text-[#3f5a36]" aria-hidden="true" />
                <div className="font-semibold text-[#231f1b]">เนินสูง</div>
                <div className="text-[#4a5743]">โจมตี +1</div>
              </div>
              <div className="rounded-xl bg-[#f8ecc7] p-2.5 text-center">
                <FlagPropSvg className="w-6 h-6 mx-auto mb-0.5" />
                <div className="font-semibold text-[#231f1b]">เสาธงกลาง</div>
                <div className="text-[#725114]">+1 แต้ม/เทิร์น</div>
              </div>
              <div className="rounded-xl bg-[#e7e2d7] p-2.5 text-center">
                <RockPropSvg className="w-6 h-6 mx-auto mb-0.5" />
                <div className="font-semibold text-[#231f1b]">ก้อนหิน</div>
                <div className="text-[#5c5449]">ขวาง/ชนกระแทก</div>
              </div>
            </div>
          </section>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full min-h-[48px] rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-semibold text-sm transition-colors focus-ring"
        >
          เข้าใจแล้ว กลับไปวางแผน
        </button>
      </div>
    </div>
  );
}

interface PauseModalProps {
  open: boolean;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({ open, onRestart, onResume, onTitle }: PauseModalProps) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#231f1b]/50"
    >
      <div className="paper-panel rounded-2xl w-full max-w-sm p-6 text-center">
        <h2 id="pause-modal-title" className="font-display text-2xl font-bold text-[#231f1b] mb-2">
          พักเกมชั่วคราว
        </h2>
        <p className="text-sm text-[#5c5449] mb-6">
          กระดานและคำสั่งที่คุณวางไว้ยังคงถูกเก็บอยู่
        </p>
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[48px] rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 focus-ring"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            เล่นต่อ
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[48px] rounded-xl bg-[#f3efe6] hover:bg-[#e7e0d2] text-[#231f1b] border border-[#d5cbb8] font-medium text-sm inline-flex items-center justify-center gap-2 focus-ring"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            เริ่มเกมใหม่
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full min-h-[44px] rounded-xl text-[#5c5449] hover:text-[#231f1b] hover:bg-[#f3efe6] font-medium text-sm inline-flex items-center justify-center gap-2 focus-ring"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            กลับหน้าแรก
          </button>
        </div>
      </div>
    </div>
  );
}

interface ResultModalProps {
  game: GameState;
  stats: SavedStats;
  onPlayAgain: () => void;
  onTitle: () => void;
}

export function ResultModal({ game, stats, onPlayAgain, onTitle }: ResultModalProps) {
  if (!game.winner) return null;
  const { outcome, reason } = game.winner;

  const heading =
    outcome === 'player'
      ? 'คุณชนะแล้ว'
      : outcome === 'ai'
        ? 'AI ชนะในรอบนี้'
        : 'เสมอกัน';

  const accentColor =
    outcome === 'player'
      ? 'text-[#1d4ed8]'
      : outcome === 'ai'
        ? 'text-[#c23b2b]'
        : 'text-[#b87e14]';

  const pHp = game.units.filter((u) => u.alive && u.team === 'player').reduce((s, u) => s + u.hp, 0);
  const aHp = game.units.filter((u) => u.alive && u.team === 'ai').reduce((s, u) => s + u.hp, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#231f1b]/55"
    >
      <div className="paper-panel rounded-2xl w-full max-w-sm p-6 text-center animate-tile-pop">
        <div className="mb-3 flex justify-center">
          <MiniatureSvg
            role="knight"
            team={outcome === 'ai' ? 'ai' : 'player'}
            className="w-16 h-16"
          />
        </div>

        <h2
          id="result-modal-title"
          className={`font-display text-3xl font-bold mb-1.5 ${accentColor}`}
        >
          {heading}
        </h2>
        <p className="text-sm text-[#5c5449] mb-5">{reason}</p>

        {/* Compact result metrics */}
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#f3efe6] p-3 mb-5 tabular-nums">
          <div>
            <div className="text-[11px] text-[#6b6154]">แต้มธง</div>
            <div className="font-display text-xl font-bold text-[#231f1b]">
              {game.playerVp}–{game.aiVp}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#6b6154]">จำนวนเทิร์น</div>
            <div className="font-display text-xl font-bold text-[#231f1b]">{game.turn}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#6b6154]">HP คงเหลือ</div>
            <div className="font-display text-xl font-bold text-[#231f1b]">
              {pHp}–{aHp}
            </div>
          </div>
        </div>

        <div className="text-xs text-[#6b6154] mb-5 tabular-nums">
          สถิติรวม: ชนะ {stats.wins} · แพ้ {stats.losses}
          {stats.draws > 0 ? ` · เสมอ ${stats.draws}` : ''}
          {stats.streak > 1 ? ` · ชนะต่อเนื่อง ${stats.streak}` : ''}
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="w-full min-h-[50px] rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-display font-semibold text-base inline-flex items-center justify-center gap-2 focus-ring"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            เล่นอีกครั้ง
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full min-h-[44px] rounded-xl text-[#5c5449] hover:text-[#231f1b] hover:bg-[#f3efe6] font-medium text-sm inline-flex items-center justify-center gap-2 focus-ring"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            เปลี่ยนกระดาน / ระดับ AI
          </button>
        </div>
      </div>
    </div>
  );
}
