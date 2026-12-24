/** Swift's chat settings follow iOS: its switch size, and its list text sizes and label colours. */
export const swiftSwitch =
  "data-[size=default]:h-[31px] data-[size=default]:w-[51px] data-[state=checked]:border-transparent data-[state=checked]:bg-[#20C660] [&_[data-slot=switch-thumb]]:!size-[27px] [&_[data-slot=switch-thumb]]:!bg-white [&_[data-slot=switch-thumb]]:shadow-[0_2px_6px_rgba(0,0,0,0.16)] [&_[data-slot=switch-thumb][data-state=checked]]:!translate-x-[20px] [&_[data-slot=switch-thumb][data-state=unchecked]]:!translate-x-px";
/** iOS list text: 17 regular for a row's name, 13 in the secondary label colour beneath it. */
export const swiftRowTitle = "font-rounded text-[17px] font-normal leading-[22px] text-[var(--swift-text)]";
export const swiftRowHelp = "font-rounded text-[13px] leading-[18px] text-[var(--swift-text-secondary)]";
/** A row's value, on the right. */
export const swiftRowValue = "font-rounded text-[17px] leading-[22px] text-[var(--swift-text-secondary)]";
