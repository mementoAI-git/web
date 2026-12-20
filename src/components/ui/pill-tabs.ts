/**
 * The one look for pill-shaped tab rows (Stories filters, Billing, Insights, People &
 * groups): small 32px pills, filled when active. Pass to `TabsList` / `TabsTrigger`.
 */
export const pillTabsListClassName =
  "h-auto w-full flex-wrap justify-start gap-3 rounded-none bg-transparent p-0 group-data-horizontal/tabs:h-auto";

export const pillTabClassName =
  "inline-flex h-8 flex-none items-center rounded-full border-0 bg-fill-neutral-weak px-3 font-inter text-xs font-medium text-text-neutral-weak transition-[background-color,color] duration-150 ease-out after:hidden hover:bg-fill-neutral-weak hover:text-text-neutral-strong data-active:bg-fill-tab-active data-active:text-text-tab-active dark:data-active:bg-fill-tab-active dark:data-active:text-text-tab-active dark:data-active:border-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong focus-visible:ring-offset-2 motion-reduce:transition-none";
