import type { ReactElement, SVGProps } from "react";
import type { HugeiconsIconProps } from "@hugeicons/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  AiMagicIcon,
  Alert02Icon,
  AlertCircleIcon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowUp01Icon,
  Briefcase06Icon,
  Cancel01Icon,
  ChartIncreaseIcon,
  CheckmarkCircle02Icon,
  CloudUploadIcon,
  CompassIcon,
  Copy01Icon,
  Delete02Icon,
  DocumentValidationIcon,
  Download01Icon,
  FileAttachmentIcon,
  FlashIcon,
  FloppyDiskIcon,
  HelpCircleIcon,
  Home01Icon,
  LinkSquare01Icon,
  Loading03Icon,
  Logout01Icon,
  Mail01Icon,
  Menu01Icon,
  Moon01Icon,
  Notification01Icon,
  Search01Icon,
  SentIcon,
  Settings01Icon,
  SquareLock01Icon,
  Sun01Icon,
  Target01Icon,
  Tick01Icon,
  Upload01Icon,
  UserIcon,
  ViewIcon,
  ViewOffIcon,
  WorkHistoryIcon
} from "@hugeicons/core-free-icons";
import { cn } from "@/lib/cn";

/** Allow standard SVG attributes (e.g. `className`) alongside Hugeicons sizing props. */
export type IconProps = Omit<SVGProps<SVGSVGElement>, "ref" | "width" | "height"> & {
  size?: string | number;
  strokeWidth?: number;
  absoluteStrokeWidth?: boolean;
  primaryColor?: string;
  secondaryColor?: string;
  disableSecondaryOpacity?: boolean;
};

const defaults = { size: 20 as const, strokeWidth: 1.75 as const };

function mkIcon(
  icon: NonNullable<HugeiconsIconProps["icon"]>,
  displayName: string
): (props: IconProps) => ReactElement {
  function Icon({ size = defaults.size, strokeWidth = defaults.strokeWidth, ...rest }: IconProps) {
    return <HugeiconsIcon icon={icon} size={size} strokeWidth={strokeWidth} {...rest} />;
  }
  Icon.displayName = displayName;
  return Icon;
}

export const Sparkles = mkIcon(AiMagicIcon, "Sparkles");
export const FileText = mkIcon(FileAttachmentIcon, "FileText");
export const History = mkIcon(WorkHistoryIcon, "History");
export const Settings = mkIcon(Settings01Icon, "Settings");
export const LogOut = mkIcon(Logout01Icon, "LogOut");
export const Sun = mkIcon(Sun01Icon, "Sun");
export const Moon = mkIcon(Moon01Icon, "Moon");
export const Search = mkIcon(Search01Icon, "Search");
export const Bell = mkIcon(Notification01Icon, "Bell");
export const ChevronDown = mkIcon(ArrowDown01Icon, "ChevronDown");
export const ChevronRight = mkIcon(ArrowRight01Icon, "ChevronRight");
export const Menu = mkIcon(Menu01Icon, "Menu");
export const X = mkIcon(Cancel01Icon, "X");
export const Upload = mkIcon(Upload01Icon, "Upload");
export const UploadCloud = mkIcon(CloudUploadIcon, "UploadCloud");
export const Check = mkIcon(Tick01Icon, "Check");
export const CheckCircle = mkIcon(CheckmarkCircle02Icon, "CheckCircle");
export const AlertCircle = mkIcon(AlertCircleIcon, "AlertCircle");
export const AlertTriangle = mkIcon(Alert02Icon, "AlertTriangle");
export const ArrowLeft = mkIcon(ArrowLeft01Icon, "ArrowLeft");
export const ArrowRight = mkIcon(ArrowRight01Icon, "ArrowRight");
export const ArrowUp = mkIcon(ArrowUp01Icon, "ArrowUp");
export const ArrowDown = mkIcon(ArrowDown01Icon, "ArrowDown");
export const Plus = mkIcon(Add01Icon, "Plus");
export const Trash = mkIcon(Delete02Icon, "Trash");
export const Copy = mkIcon(Copy01Icon, "Copy");
export const Mail = mkIcon(Mail01Icon, "Mail");
export const Lock = mkIcon(SquareLock01Icon, "Lock");
export const User = mkIcon(UserIcon, "User");
export const Eye = mkIcon(ViewIcon, "Eye");
export const EyeOff = mkIcon(ViewOffIcon, "EyeOff");
export const Send = mkIcon(SentIcon, "Send");
export const Target = mkIcon(Target01Icon, "Target");
export const Briefcase = mkIcon(Briefcase06Icon, "Briefcase");
export const Zap = mkIcon(FlashIcon, "Zap");
export const TrendingUp = mkIcon(ChartIncreaseIcon, "TrendingUp");
export const ExternalLink = mkIcon(LinkSquare01Icon, "ExternalLink");
export const Download = mkIcon(Download01Icon, "Download");
export const Save = mkIcon(FloppyDiskIcon, "Save");
export const FileCheck = mkIcon(DocumentValidationIcon, "FileCheck");
export const HelpCircle = mkIcon(HelpCircleIcon, "HelpCircle");
export const Home = mkIcon(Home01Icon, "Home");
export const Compass = mkIcon(CompassIcon, "Compass");

export function Loader({
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
  className,
  ...rest
}: IconProps) {
  return (
    <HugeiconsIcon
      icon={Loading03Icon}
      size={size}
      strokeWidth={strokeWidth}
      className={cn("animate-spin-slow", className)}
      {...rest}
    />
  );
}
Loader.displayName = "Loader";
