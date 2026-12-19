import {
  BottleContourIcon,
  ClocheIcon,
  CodeEntryIcon,
  CoinIcon,
} from "@/components/icons/code-icons";
import type { ParticipateIcon } from "@/constants/campaign";

const ICONS = {
  bottle: BottleContourIcon,
  code: CodeEntryIcon,
  coin: CoinIcon,
  cloche: ClocheIcon,
} as const satisfies Record<ParticipateIcon, unknown>;

export function StepIcon({ icon }: { icon: ParticipateIcon }) {
  const Icon = ICONS[icon];
  return <Icon data-icon={icon} />;
}
