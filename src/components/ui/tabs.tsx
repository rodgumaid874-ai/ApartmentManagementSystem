import type { ReactNode } from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";

interface TabsProps {
  value: string;
  onValueChange: (value: string) => void;
  tabs: { value: string; label: ReactNode; count?: number }[];
  children: ReactNode;
  className?: string;
}

export function Tabs({ value, onValueChange, tabs, children, className }: TabsProps) {
  return (
    <TabsPrimitive.Root value={value} onValueChange={onValueChange} className={className}>
      <TabsPrimitive.List
        className="flex w-full gap-1 overflow-x-auto rounded-xl border border-line bg-white p-1.5"
        aria-label="Sections"
      >
        {tabs.map((tab) => (
          <TabsPrimitive.Trigger
            key={tab.value}
            value={tab.value}
            className="group inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-[15px] font-medium text-muted transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal data-[state=active]:bg-royal data-[state=active]:text-white sm:px-4"
          >
            {tab.label}
            {typeof tab.count === "number" ? (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white">
                {tab.count}
              </span>
            ) : null}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {children}
    </TabsPrimitive.Root>
  );
}

export const TabsContent = TabsPrimitive.Content;
