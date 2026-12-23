// Utility
export { cn } from "./utils/cn";

// Primitives — shadcn/radix base layer
// Note: button, badge, card, dialog, sheet primitives are not barrel-exported yet
// (composite counterparts with OSE-specific APIs are still in active use by apps).
// They will replace the composite exports in a later migration phase.
export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
} from "./primitives/command/command";
export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "./primitives/dropdown-menu/dropdown-menu";
export { Tabs, TabsList, TabsTrigger, TabsContent } from "./primitives/tabs/tabs";
export { tabsListVariants } from "./primitives/tabs/tabs-list-variants";
export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "./primitives/tooltip/tooltip";
export { ScrollArea, ScrollBar } from "./primitives/scroll-area/scroll-area";
export { Separator } from "./primitives/separator/separator";
export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableCaption } from "./primitives/table/table";

// Components — OSE composites (higher-level, app-specific)
export { Button } from "./components/button/button";
export { buttonVariants } from "./components/button/button-variants";
export { Alert, AlertTitle, AlertDescription } from "./components/alert/alert";
export { alertVariants } from "./components/alert/alert-variants";
export { Input } from "./components/input/input";
export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent } from "./components/card/card";
export { Label } from "./components/label/label";
export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "./components/dialog/dialog";
export { Icon, type IconProps } from "./components/icon/icon";
export type { IconName } from "./components/icon/icon-names";
export { Toggle, type ToggleProps } from "./components/toggle/toggle";
export { ProgressRing, type ProgressRingProps } from "./components/progress-ring/progress-ring";
export { Sheet, type SheetProps } from "./components/sheet/sheet";
export { AppHeader, type AppHeaderProps } from "./components/app-header/app-header";
export { HuePicker } from "./components/hue-picker/hue-picker";
export { HUES } from "./components/hue-picker/hues";
export type { HuePickerProps } from "./components/hue-picker/hue-picker";
export type { HueName } from "./components/hue-picker/hues";
export { InfoTip } from "./components/info-tip/info-tip";
export type { InfoTipProps } from "./components/info-tip/info-tip";
export { StatCard } from "./components/stat-card/stat-card";
export type { StatCardProps } from "./components/stat-card/stat-card";
export { TabBar } from "./components/tab-bar/tab-bar";
export type { TabItem, TabBarProps } from "./components/tab-bar/tab-bar";
export { SideNav } from "./components/side-nav/side-nav";
export type { SideNavBrand, SideNavProps } from "./components/side-nav/side-nav";
export { HighlightText } from "./components/highlight-text/highlight-text";
export { highlightText } from "./components/highlight-text/highlight-text-parts";
export { ScrollToTop } from "./components/scroll-to-top/scroll-to-top";
export { SearchComponent } from "./components/search-component/search-component";
export { ThemeToggle } from "./components/theme-toggle/theme-toggle";
export { Textarea } from "./components/textarea/textarea";
export { Badge } from "./components/badge/badge";
export { badgeVariants } from "./components/badge/badge-variants";
export type { BadgeProps } from "./components/badge/badge";
