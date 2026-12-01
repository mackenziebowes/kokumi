import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemText,
  CommandList,
  CommandStatus,
} from "@ui-sdk/react/command";
import { DialogClose } from "@ui-sdk/react/dialog";
import { Check, CornerDownLeft, Search, Terminal, X } from "lucide-react";
import { COMMAND_ITEMS } from "../content/command-items";
import { groupCommands, type CommandItem as PaletteItem } from "../domain/command-palette";

const GROUPS = groupCommands(COMMAND_ITEMS);

function badgeLabel(item: PaletteItem, copied: boolean): string {
  if (copied) return "Copied";
  if (item.action.kind === "copy") return "Copy CLI";
  return item.group === "Inspect" ? "Inspect" : "Open";
}

export function CommandPaletteBody({
  query,
  copiedId,
  onQueryChange,
  onAction,
}: {
  query: string;
  copiedId: string | null;
  onQueryChange: (query: string) => void;
  onAction: (id: string) => void;
}) {
  return (
    <Command query={query} onQueryChange={onQueryChange} onAction={onAction} autoHighlight loop className="flex flex-col">
      <div className="flex items-center gap-2.5 border-b border-[var(--basalt-hair)] px-4 py-3">
        <Search className="size-4 shrink-0 text-[var(--basalt-muted)]" aria-hidden="true" />
        <CommandInput
          aria-label="Search telemetry views, routes, and CLI commands"
          placeholder="Search views, routes, or CLI..."
          className="w-full bg-transparent text-sm text-[var(--basalt-ink)] placeholder:text-[var(--basalt-muted)] focus:outline-none"
        />
        <DialogClose
          aria-label="Close command palette"
          className="inline-flex h-6 items-center gap-1 rounded border border-[var(--basalt-hair)] px-1.5 font-mono text-xs text-[var(--basalt-muted)] hover:text-[var(--basalt-ink)]"
        >
          <span>ESC</span>
          <X className="size-3" aria-hidden="true" />
        </DialogClose>
      </div>
      <CommandList className="cmd-scroll max-h-[min(26rem,62vh)] overflow-y-auto p-2">
        {GROUPS.map((bucket) => (
          <CommandGroup key={bucket.group} className="mb-2 last:mb-0">
            <CommandGroupLabel className="px-2.5 py-1.5 font-mono text-xs font-medium tracking-wider text-[var(--basalt-muted)] uppercase">
              {bucket.group}
            </CommandGroupLabel>
            {bucket.items.map((item) => {
              const copied = copiedId === item.id;
              return (
                <CommandItem
                  key={item.id}
                  value={item.id}
                  label={item.label}
                  keywords={[...item.keywords, item.hint]}
                  className="group flex cursor-pointer items-center justify-between gap-2.5 rounded-lg border border-transparent px-2.5 py-2 text-left transition-colors"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="hanko-dot shrink-0 opacity-0 transition-opacity group-data-[highlighted]:opacity-100" aria-hidden="true" />
                    {item.action.kind === "copy" ? (
                      <Terminal className="size-3.5 shrink-0 text-[var(--band-verified)]" aria-hidden="true" />
                    ) : null}
                    <div className="min-w-0">
                      <CommandItemText className="block text-sm leading-snug font-medium text-[var(--basalt-ink)] sm:truncate" />
                      <span className="block truncate font-mono text-xs text-[var(--basalt-muted)]">{item.hint}</span>
                    </div>
                  </div>
                  <span className="hidden shrink-0 items-center gap-1 rounded border border-[var(--basalt-hair)] px-1.5 py-0.5 font-mono text-xs text-[var(--basalt-muted)] sm:inline-flex">
                    {copied ? <Check className="size-3 text-[var(--band-verified)]" aria-hidden="true" /> : null}
                    {badgeLabel(item, copied)}
                  </span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        ))}
      </CommandList>
      <CommandEmpty className="px-4 py-8 text-center text-sm text-[var(--basalt-muted)]">
        No observatory route or command matches.
      </CommandEmpty>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--basalt-hair)] bg-[oklch(0.135_0.008_258)] px-4 py-2 font-mono text-xs text-[var(--basalt-muted)]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft className="size-3" aria-hidden="true" />
            Run action
          </span>
          <span>⌘K toggle</span>
        </div>
        <CommandStatus>
          {({ count }) => <span>{count} commands · @ui-sdk agent-ready</span>}
        </CommandStatus>
      </div>
    </Command>
  );
}
