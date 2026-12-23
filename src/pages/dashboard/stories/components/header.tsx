import "../stories-motion.css";
import { storageKeys } from "@/utility/constant";
import { cn } from "@/lib/utils";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { LayoutGrid, List } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { pillTabClassName, pillTabsListClassName } from "@/components/ui/pill-tabs";

interface StoriesFiltersProps {
  filter: string;
  onChangeFilter: (f: string) => void;
  /** Active stories (same as GET /memories/stories? filter=all). */
  count?: number;
  bookmarkedCount?: number;
  deletedCount?: number;
}

/** Grid or list, beside the filter tabs. Remembers the choice for next time. Swift uses its frosted chip. */
export function StoriesViewToggle({
  mode = "list",
  onChangeMode,
  swift = false,
}: {
  mode?: string;
  onChangeMode: (m: string) => void;
  swift?: boolean;
}) {
  const handleChangeMode = (m: string) => {
    if (!m) return;
    localStorage.setItem(storageKeys.listmode, m);
    onChangeMode(m);
  };
  return (
    <ToggleGroup
      type="single"
      spacing={0}
      value={mode}
      onValueChange={handleChangeMode}
      aria-label="Memory view"
      data-mode={mode}
      className={cn(
        "stories-view-toggle shrink-0 items-center rounded-full",
        "h-9 p-1 [&_[data-slot=toggle-group-item]]:size-7",
        swift ? "swift-chip" : "bg-fill-neutral-weaker",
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
      className="min-w-0 gap-0"
    >
      <TabsList
        aria-label="Filter memories"
        // One row beside the view switch, even on a phone.
        className={cn("stories-filter-tabs", pillTabsListClassName, "flex-nowrap gap-2")}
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
