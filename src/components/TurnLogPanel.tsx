import { Brain, ChevronDown, ChevronUp, Shield, Swords, Flag, AlertTriangle, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import type { PlayerHabitProfile, TurnEvent, TurnRecord } from '../game/types';

interface TurnLogPanelProps {
  history: TurnRecord[];
  habits: PlayerHabitProfile;
  compact?: boolean;
}

function eventIcon(kind: TurnEvent['kind']) {
  switch (kind) {
    case 'guard':
      return <Shield className="w-3.5 h-3.5 text-[#b87e14] shrink-0" aria-hidden="true" />;
    case 'capture':
      return <Flag className="w-3.5 h-3.5 text-[#b87e14] shrink-0" aria-hidden="true" />;
    case 'clash':
    case 'crash':
    case 'ko':
      return <AlertTriangle className="w-3.5 h-3.5 text-[#c23b2b] shrink-0" aria-hidden="true" />;
    case 'attack':
    case 'reflect':
    case 'push':
      return <Swords className="w-3.5 h-3.5 text-[#1d4ed8] shrink-0" aria-hidden="true" />;
    default:
      return <ArrowRight className="w-3.5 h-3.5 text-[#6b6154] shrink-0" aria-hidden="true" />;
  }
}

export function TurnLogPanel({ history, habits, compact = false }: TurnLogPanelProps) {
  const [showPast, setShowPast] = useState(false);
  const latest = history[0];
  const earlier = history.slice(1);

  return (
    <section aria-label="ผลลัพธ์เทิร์นและแผนแก้ทาง AI" className="paper-panel rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="font-display text-base font-semibold text-[#231f1b]">
          สรุปผลเทิร์น & การแก้ทางของ AI
        </h2>
        {latest && (
          <span className="text-xs text-[#6b6154] tabular-nums shrink-0">
            เทิร์น {latest.turn}
          </span>
        )}
      </div>

      {/* AI counter-plan readout */}
      <div className="rounded-xl bg-[#f5efe4] border border-[#e3dac7] p-3 mb-3">
        <div className="flex items-start gap-2.5">
          <Brain className="w-4 h-4 text-[#c23b2b] mt-0.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0 text-xs sm:text-[13px] leading-relaxed text-[#3d372f]">
            {latest ? (
              <>
                <p className="font-medium text-[#231f1b]">{latest.aiReason}</p>
                {habits.turnsObserved >= 1 && (
                  <p className="mt-1 text-xs text-[#6b6154]">
                    รูปแบบการเล่นของคุณ: {habits.dominantHabit}
                  </p>
                )}
              </>
            ) : (
              <p className="text-[#5c5449]">
                AI พร้อมสังเกตและแก้ทางแผนของคุณ หลังจบเทิร์นแรกจะแสดงเหตุผลของ AI ที่นี่
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Turn events */}
      {latest ? (
        <ul className={`space-y-1.5 text-xs sm:text-[13px] text-[#3d372f] ${compact ? 'max-h-36 overflow-y-auto pr-1' : 'max-h-48 overflow-y-auto pr-1'}`}>
          {latest.events.length === 0 ? (
            <li className="text-[#6b6154]">ทั้งสองฝ่ายรอดูเชิง ไม่มีเหตุการณ์ปะทะ</li>
          ) : (
            latest.events.map((ev) => (
              <li key={ev.id} className="flex items-start gap-2 leading-snug">
                <span className="mt-0.5">{eventIcon(ev.kind)}</span>
                <span>{ev.text}</span>
              </li>
            ))
          )}
        </ul>
      ) : (
        <div className="text-xs text-[#6b6154] leading-relaxed">
          แตะมินิเอเจอร์สีน้ำเงินบนกระดาน หรือเลือกจากการ์ดด้านล่างเพื่อออกคำสั่ง
        </div>
      )}

      {/* Expandable earlier history */}
      {earlier.length > 0 && (
        <div className="mt-3 pt-2.5 border-t border-[#e8e0d0]">
          <button
            type="button"
            onClick={() => setShowPast((v) => !v)}
            className="w-full min-h-[36px] flex items-center justify-between text-xs font-medium text-[#5c5449] hover:text-[#231f1b] focus-ring rounded-lg px-1"
          >
            <span>ประวัติเทิร์นก่อนหน้า ({earlier.length})</span>
            {showPast ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showPast && (
            <div className="mt-2 space-y-3 max-h-44 overflow-y-auto pr-1">
              {earlier.map((rec) => (
                <div key={rec.turn} className="text-xs border-t border-[#eee8db] pt-2 first:border-t-0 first:pt-0">
                  <div className="flex items-center justify-between font-semibold text-[#231f1b] mb-1 tabular-nums">
                    <span>เทิร์น {rec.turn}</span>
                    <span className="font-normal text-[#6b6154]">
                      แต้มธง {rec.playerVpAfter}–{rec.aiVpAfter}
                    </span>
                  </div>
                  <p className="text-[#6b6154] mb-1">{rec.aiReason}</p>
                  <ul className="space-y-0.5 text-[#4b4339]">
                    {rec.events.slice(0, 4).map((ev) => (
                      <li key={ev.id}>· {ev.text}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
