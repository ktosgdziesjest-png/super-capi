import { ArrowBigUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { CitrusSvg } from './Icons';

export type VirtualControl = 'left' | 'right' | 'down' | 'jump' | 'action';

interface MobileControlsProps {
  onInput: (control: VirtualControl, pressed: boolean) => void;
}

interface TouchBtnProps {
  control: VirtualControl;
  label: string;
  onInput: (control: VirtualControl, pressed: boolean) => void;
  className: string;
  haptic?: boolean;
  children: React.ReactNode;
}

function TouchBtn({ control, label, onInput, className, haptic = false, children }: TouchBtnProps) {
  const [active, setActive] = useState(false);

  const press = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors on older WebViews
    }
    if (!active) {
      setActive(true);
      onInput(control, true);
      if (haptic && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(10);
        } catch {
          // Ignore vibrate restrictions
        }
      }
    }
  };

  const release = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (active) {
      setActive(false);
      onInput(control, false);
    }
  };

  return (
    <button
      type="button"
      aria-label={label}
      data-touch-control={control}
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
      style={{ touchAction: 'none' }}
      className={`${className} transition-transform select-none ${
        active ? 'scale-95 translate-y-1 brightness-95' : 'opacity-85'
      }`}
    >
      {children}
    </button>
  );
}

export function MobileControls({ onInput }: MobileControlsProps) {
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-10 pointer-events-none flex items-end justify-between"
      style={{
        paddingLeft: 'max(14px, env(safe-area-inset-left))',
        paddingRight: 'max(14px, env(safe-area-inset-right))',
        paddingBottom: 'max(14px, env(safe-area-inset-bottom))',
      }}
    >
      {/* Left D-pad thumb cluster */}
      <div className="pointer-events-auto flex items-end gap-2">
        <TouchBtn
          control="left"
          label="W lewo"
          onInput={onInput}
          className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl bg-[#FBF3D5] border-[3px] border-[#2C1A12] shadow-[0_4px_0_#2C1A12] flex items-center justify-center text-[#2C1A12]"
        >
          <ChevronLeft size={34} strokeWidth={3} />
        </TouchBtn>

        <TouchBtn
          control="down"
          label="W dół"
          onInput={onInput}
          className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-[#F2E4B3] border-[3px] border-[#2C1A12] shadow-[0_4px_0_#2C1A12] flex items-center justify-center text-[#2C1A12]"
        >
          <ChevronDown size={28} strokeWidth={3} />
        </TouchBtn>

        <TouchBtn
          control="right"
          label="W prawo"
          onInput={onInput}
          className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl bg-[#FBF3D5] border-[3px] border-[#2C1A12] shadow-[0_4px_0_#2C1A12] flex items-center justify-center text-[#2C1A12]"
        >
          <ChevronRight size={34} strokeWidth={3} />
        </TouchBtn>
      </div>

      {/* Right action buttons: Akcja + Skok */}
      <div className="pointer-events-auto flex items-end gap-2.5">
        <TouchBtn
          control="action"
          label="xD - akcja i strzał ananasem"
          haptic
          onInput={onInput}
          className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full bg-[#F48C25] border-[3px] border-[#2C1A12] shadow-[0_4px_0_#2C1A12] flex flex-col items-center justify-center text-[#2C1A12]"
        >
          <CitrusSvg kind="pineapple" size={28} />
          <span className="font-display text-xs font-bold leading-none mt-0.5">
            xD
          </span>
        </TouchBtn>

        <TouchBtn
          control="jump"
          label="Skok"
          haptic
          onInput={onInput}
          className="w-[74px] h-[74px] sm:w-[82px] sm:h-[82px] rounded-full bg-[#82BFA8] border-[3px] border-[#2C1A12] shadow-[0_4px_0_#2C1A12] flex flex-col items-center justify-center text-[#2C1A12]"
        >
          <ArrowBigUp size={30} strokeWidth={2.8} />
          <span className="font-display text-[11px] font-bold leading-none">
            Skok
          </span>
        </TouchBtn>
      </div>
    </div>
  );
}
