import { Clock, Play, RotateCcw, Shield } from 'lucide-react';
import { getSuggestedPlayerOrderLabel } from '../game/engine';
import {
  UNIT_STATS,
  type ResolutionPhase,
  type Unit,
  type UnitOrder,
} from '../game/types';
import { MiniatureSvg } from './MiniatureSvg';

interface CommandDockProps {
  playerUnits: Unit[];
  selectedUnitId: string | null;
  playerOrders: Record<string, UnitOrder>;
  phase: ResolutionPhase;
  disabled: boolean;
  onSelectUnit: (unitId: string) => void;
  onSetGuard: (unitId: string) => void;
  onSetWait: (unitId: string) => void;
  onResetOrders: () => void;
  onExecuteTurn: () => void;
}

const PHASE_STATUS_TEXT: Record<ResolutionPhase, string> = {
  idle: '',
  reveal: 'กำลังเปิดแผนของทั้งสองฝ่าย...',
  guard: 'กำลังตั้งโล่ป้องกัน...',
  move: 'กำลังเคลื่อนที่...',
  attack: 'กำลังปะทะและโจมตี...',
  capture: 'กำลังนับแต้มเสาธง...',
};

export function CommandDock({
  playerUnits,
  selectedUnitId,
  playerOrders,
  phase,
  disabled,
  onSelectUnit,
  onSetGuard,
  onSetWait,
  onResetOrders,
  onExecuteTurn,
}: CommandDockProps) {
  const selectedUnit = playerUnits.find((u) => u.id === selectedUnitId && u.alive);
  const selectedOrder = selectedUnit ? playerOrders[selectedUnit.id] : undefined;
  const alivePlayers = playerUnits.filter((u) => u.alive);
  const readyCount = alivePlayers.filter((u) => {
    const o = playerOrders[u.id];
    return o && o.type !== 'wait';
  }).length;

  return (
    <section aria-label="แผงสั่งการมินิเอเจอร์" className="paper-panel rounded-2xl p-3.5 sm:p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="font-display text-base font-semibold text-[#231f1b]">
          คำสั่งทีมคุณ
        </h2>
        <span className="text-xs text-[#6b6154] tabular-nums">
          {phase !== 'idle'
            ? PHASE_STATUS_TEXT[phase]
            : `วางแผนแล้ว ${readyCount}/${alivePlayers.length} ตัว`}
        </span>
      </div>

      {/* 3 Miniature Selection Cards */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        {playerUnits.map((unit) => {
          const stats = UNIT_STATS[unit.role];
          const ord = playerOrders[unit.id];
          const isSelected = unit.id === selectedUnitId && unit.alive && phase === 'idle';
          const orderText = unit.alive ? getSuggestedPlayerOrderLabel(ord) : 'พ่ายแพ้';
          const isAssigned = unit.alive && ord && ord.type !== 'wait';

          return (
            <button
              key={unit.id}
              type="button"
              disabled={!unit.alive || disabled}
              onClick={() => onSelectUnit(unit.id)}
              aria-pressed={isSelected}
              aria-label={`${stats.name} HP ${unit.hp} คำสั่งปัจจุบัน ${orderText}`}
              className={`relative min-h-[76px] p-2 rounded-xl border text-left transition-all focus-ring flex flex-col items-center justify-between ${
                !unit.alive
                  ? 'bg-[#eee8db] border-[#e0d8c8] opacity-55 cursor-not-allowed'
                  : isSelected
                    ? 'bg-[#e0ebff] border-[#1d4ed8] shadow-sm'
                    : 'bg-[#f8f4eb] border-[#e0d8c8] hover:border-[#b9b09f]'
              }`}
            >
              <div className="flex items-center gap-1.5 w-full justify-center">
                <MiniatureSvg
                  role={unit.role}
                  team="player"
                  guarding={unit.alive && ord?.type === 'guard'}
                  className="w-8 h-8 shrink-0"
                />
                <div className="min-w-0 text-left hidden sm:block">
                  <div className="text-xs font-semibold text-[#231f1b] truncate leading-tight">
                    {stats.name}
                  </div>
                  <div className="text-[11px] text-[#6b6154] tabular-nums leading-tight">
                    HP {unit.hp}/{unit.maxHp}
                  </div>
                </div>
              </div>

              <div className="w-full text-center sm:hidden leading-tight">
                <span className="text-[11px] font-semibold text-[#231f1b]">{stats.name}</span>
                <span className="text-[10px] text-[#6b6154] ml-1 tabular-nums">{unit.hp}</span>
              </div>

              <span
                className={`text-[11px] leading-tight truncate max-w-full mt-1 ${
                  !unit.alive
                    ? 'text-[#7a7165]'
                    : ord?.type === 'attack'
                      ? 'font-semibold text-[#c23b2b]'
                      : ord?.type === 'guard'
                        ? 'font-semibold text-[#8a5d0c]'
                        : isAssigned
                          ? 'font-medium text-[#1d4ed8]'
                          : 'text-[#6b6154]'
                }`}
              >
                {orderText}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected unit quick hint & action buttons */}
      {selectedUnit && phase === 'idle' && (
        <div className="mb-3 space-y-2">
          <p className="text-xs text-[#5c5449] leading-snug">
            <strong className="text-[#231f1b]">{UNIT_STATS[selectedUnit.role].name}:</strong>{' '}
            {UNIT_STATS[selectedUnit.role].summary}
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSetGuard(selectedUnit.id)}
              aria-pressed={selectedOrder?.type === 'guard'}
              className={`min-h-[44px] px-2 rounded-xl border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors focus-ring whitespace-nowrap ${
                selectedOrder?.type === 'guard'
                  ? 'bg-[#fef3cd] border-[#c78a1c] text-[#6d4806]'
                  : 'bg-[#fffefa] border-[#d8cfbe] text-[#3d372f] hover:bg-[#f5efe4]'
              }`}
            >
              <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ตั้งรับ
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => onSetWait(selectedUnit.id)}
              aria-pressed={!selectedOrder || selectedOrder.type === 'wait'}
              className={`min-h-[44px] px-2 rounded-xl border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors focus-ring whitespace-nowrap ${
                !selectedOrder || selectedOrder.type === 'wait'
                  ? 'bg-[#ede5d4] border-[#b7ab97] text-[#231f1b]'
                  : 'bg-[#fffefa] border-[#d8cfbe] text-[#3d372f] hover:bg-[#f5efe4]'
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              รอจังหวะ
            </button>

            <button
              type="button"
              disabled={disabled || readyCount === 0}
              onClick={onResetOrders}
              className="min-h-[44px] px-2 rounded-xl border border-[#d8cfbe] bg-[#fffefa] hover:bg-[#f5efe4] disabled:opacity-45 text-xs font-medium text-[#5c5449] inline-flex items-center justify-center gap-1.5 transition-colors focus-ring whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ล้างทั้งหมด
            </button>
          </div>
        </div>
      )}

      {/* Primary Execute Turn CTA */}
      <button
        type="button"
        disabled={disabled || phase !== 'idle'}
        onClick={onExecuteTurn}
        className="w-full min-h-[52px] rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] disabled:bg-[#9aa9c9] active:scale-[0.985] text-white font-display font-semibold text-base sm:text-lg inline-flex items-center justify-center gap-2 shadow-md shadow-[#1d4ed8]/20 transition-all focus-ring"
      >
        <Play className="w-4 h-4 fill-current" aria-hidden="true" />
        {phase !== 'idle' ? 'กำลังเฉลยเทิร์น...' : 'เริ่มเทิร์น'}
      </button>
    </section>
  );
}
