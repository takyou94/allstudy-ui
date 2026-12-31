"use client";

import {
  Book,
  BookOpen,
  FileText,
  Folder,
  Home,
  ImagePlus,
  Languages,
  List,
  Megaphone,
  MessageSquareText,
  Shield,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  home: Home,
  "book-open": BookOpen,
  megaphone: Megaphone,
  shield: Shield,
  "image-plus": ImagePlus,
  languages: Languages,
  list: List,
  book: Book,
  "message-square-text": MessageSquareText,
};

interface MenuIconProps {
  name: string | null;
  isFolder?: boolean;
  className?: string;
}

/** DB icon_name 문자열에 대응하는 lucide-react 아이콘을 렌더링합니다. */
export function MenuIcon({
  name,
  isFolder = false,
  className = "h-4 w-4 shrink-0",
}: MenuIconProps) {
  const IconComponent =
    (name && ICON_MAP[name]) || (isFolder ? Folder : FileText);
  return <IconComponent className={className} strokeWidth={1.75} />;
}
