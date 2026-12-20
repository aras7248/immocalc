import {
  IconBuildingEstate,
  IconCalculator,
  IconChartHistogram,
  IconTargetArrow,
} from "@tabler/icons-react";

import { ICON_STROKE } from "@/components/immocalc/ui";

export type CalculatorMode = "standard" | "reverse" | "premium" | "portfolio";

interface CalculatorModeTabsProps {
  activeMode: CalculatorMode;
  onModeChange: (mode: CalculatorMode) => void;
  /** „top“: Tab-Pillen in der Kopfzeile, „bottom“: Leiste am unteren Rand (Handy). */
  placement?: "top" | "bottom";
}

const MODES = [
  { id: "standard" as const, label: "Kalkulation", icon: IconCalculator },
  { id: "reverse" as const, label: "Rückwärts", icon: IconTargetArrow },
  { id: "premium" as const, label: "Analyse", icon: IconChartHistogram },
  { id: "portfolio" as const, label: "Portfolio", icon: IconBuildingEstate },
];

export function CalculatorModeTabs({ activeMode, onModeChange, placement = "top" }: CalculatorModeTabsProps) {
  const isTop = placement === "top";
  return (
    <nav
      className={isTop ? "ic-tabs" : "ic-tabbar"}
      aria-label={isTop ? "Rechenmodus" : "Rechenmodus (untere Leiste)"}
    >
      {MODES.map(({ id, label, icon: Icon }) => {
        const active = activeMode === id;
        return (
          <button
            key={id}
            type="button"
            id={isTop ? `${id}-tab` : undefined}
            className={`${isTop ? "ic-tabs__tab" : "ic-tabbar__tab"}${active ? " is-active" : ""}`}
            aria-current={active ? "page" : undefined}
            onClick={() => onModeChange(id)}
          >
            <Icon size={isTop ? 17 : 22} stroke={ICON_STROKE} aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
