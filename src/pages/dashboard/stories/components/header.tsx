import "../stories-motion.css";
import { SearchIcon } from "@/components/icons";
import { useModal } from "@/hooks/use-modal";
import { storageKeys } from "@/utility/constant";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { TypographyMuted } from "@/components/ui/typography";
import { LayoutGrid, List } from "lucide-react";
import { SearchCommandShortcut } from "@/components/search-command-shortcut";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { pillTabClassName, pillTabsListClassName } from "@/components/ui/pill-tabs";
import { useIsSwiftLayout } from "@/hooks/use-layout-mode";

interface IStoriesHeader {
  mode?: string;
  onChangeMode: (m: string) => void;
}

interface StoriesFiltersProps {
  filter: string;
  onChangeFilter: (f: string) => void;
  /** Active stories (same as GET /memories/stories? filter=all). */
  count?: number;
  bookmarkedCount?: number;
  deletedCount?: number;
}

export default function StoriesHeader({
  mode = "list",
  onChangeMode,
}: IStoriesHeader) {
  const { open } = useModal();
  // Swift: the taller frosted chip of its top bar, in place of the thin outlined field.
  const swift = useIsSwiftLayout();

  const handleChangeMode = (m: string) => {
    if (!m) return;
    localStorage.setItem(storageKeys.listmode, m);
    onChangeMode(m);
  };

  return (
    <div
      data-slot="stories-sticky-search"
      className="stories-search-surface sticky top-4 z-[46] flex items-center gap-3 pb-3"
    >
      <Button
        type="button"
        variant="ghost"
        aria-label="Search memories"
        onClick={() => open("search-memory")}
        className={
          swift
            ? "swift-chip h-12 min-w-0 flex-1 justify-start gap-2.5 rounded-full border-0 px-4 font-rounded"
            : "h-10 min-w-0 flex-1 justify-start gap-3 rounded-full border border-stroke-neutral-weak bg-fill-neutral-weak px-4 text-text-neutral-weak hover:bg-fill-neutral-weaker hover:text-text-neutral-strong"
        }
      >
        <SearchIcon data-icon="inline-start" className={swift ? "size-5 opacity-70" : "icon-neutral-weak"} />
        <TypographyMuted className={cn("flex-1 text-left text-base", swift ? "font-rounded text-inherit opacity-60" : "font-inter text-text-neutral-weak")}>
          Search
        </TypographyMuted>
        <SearchCommandShortcut className="hidden sm:inline-flex" />
      </Button>

      <ToggleGroup
        type="single"
        spacing={0}
        value={mode}
        onValueChange={handleChangeMode}
        aria-label="Memory view"
        data-mode={mode}
        className={cn(
          "stories-view-toggle shrink-0 items-center rounded-full",
          swift ? "swift-chip h-12 p-1.5 [&_[data-slot=toggle-group-item]]:size-9" : "h-10 bg-fill-neutral-weaker p-1",
        )}
      >
        <ToggleGroupItem
          value="grid"
          aria-label="Grid view"
          className={cn(
            "size-8 rounded-[100px] p-0 text-icon-neutral-weak [&_svg]:size-4 transition-colors duration-150 data-[state=on]:bg-fill-neutral-weak data-[state=on]:text-icon-neutral-strong motion-reduce:transition-none",
            "hover:bg-transparent",
          )}
        >
          <LayoutGrid />
        </ToggleGroupItem>
        <ToggleGroupItem
          value="list"
          aria-label="List view"
          className={cn(
            "size-8 rounded-[100px] p-0 text-icon-neutral-weak [&_svg]:size-4 transition-colors duration-150 data-[state=on]:bg-fill-neutral-weak data-[state=on]:text-icon-neutral-strong motion-reduce:transition-none",
            "hover:bg-transparent",
          )}
        >
          <List />
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}

export function StoriesFilters({
  filter,
  onChangeFilter,
  count = 0,
  bookmarkedCount = 0,
  deletedCount = 0,
}: StoriesFiltersProps) {
  const filters = [
    { label: "All", value: "all", count },
    { label: "Bookmarked", value: "bookmarked", count: bookmarkedCount },
    { label: "Deleted", value: "deleted", count: deletedCount },
  ];

  return (
    <Tabs
      value={filter}
      onValueChange={(value) => onChangeFilter(String(value))}
      className="gap-0"
    >
      <TabsList
        aria-label="Filter memories"
        className={cn("stories-filter-tabs", pillTabsListClassName)}
      >
        {filters.map((item) => (
          <TabsTrigger
            key={item.value}
            value={item.value}
            aria-label={`${item.label} ${item.count}`}
            className={pillTabClassName}
          >
            {item.label}
            <span className="font-inter text-xs font-normal text-current opacity-70">
              {item.count}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
