import type { IssueStatus, IssueSummaryOut } from "../../api/types";

export type StudentCategoryTileKey =
  | "Electrical"
  | "Plumbing"
  | "Wi-Fi"
  | "Furniture"
  | "Cleaning"
  | "Other";

export interface CategoryTileMeta {
  key: StudentCategoryTileKey;
  label: string;
  aliases: string[];
  accentBg: string;
}

export const STUDENT_CATEGORY_TILES: CategoryTileMeta[] = [
  { key: "Electrical", label: "Electrical", aliases: ["electrical"], accentBg: "bg-[#FEF08A]" },
  { key: "Plumbing", label: "Plumbing", aliases: ["plumbing"], accentBg: "bg-[#DBEAFE]" },
  { key: "Wi-Fi", label: "Wi-Fi", aliases: ["wi-fi", "wifi", "network"], accentBg: "bg-[#E0E7FF]" },
  { key: "Furniture", label: "Furniture", aliases: ["furniture", "carpentry"], accentBg: "bg-[#FCE7F3]" },
  { key: "Cleaning", label: "Cleaning", aliases: ["cleaning", "sanitation"], accentBg: "bg-[#DCFCE7]" },
  { key: "Other", label: "Other", aliases: ["other", "security", "hvac"], accentBg: "bg-[#F3F4F6]" }
];

export const FEED_CATEGORY_CHIPS = [
  "All",
  "Electrical",
  "Plumbing",
  "Wi-Fi",
  "Furniture",
  "Cleaning"
] as const;

export type FeedCategoryChip = (typeof FEED_CATEGORY_CHIPS)[number];

export function matchesCategoryChip(categoryName: string, chip: string): boolean {
  if (chip === "All") return true;
  const normalized = categoryName.toLowerCase();
  const tile = STUDENT_CATEGORY_TILES.find((t) => t.key === chip);
  if (!tile) return normalized.includes(chip.toLowerCase());
  return tile.aliases.some((alias) => normalized.includes(alias));
}

export function resolveCategoryTileKey(categoryName: string): StudentCategoryTileKey {
  const normalized = categoryName.toLowerCase();
  for (const tile of STUDENT_CATEGORY_TILES) {
    if (tile.aliases.some((alias) => normalized.includes(alias))) {
      return tile.key;
    }
  }
  return "Other";
}

export function PixelCategoryIcon({
  category,
  className = "w-5 h-5"
}: {
  category: string;
  className?: string;
}) {
  const key = resolveCategoryTileKey(category);

  switch (key) {
    case "Electrical":
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <path d="M9 1H5v2H4v3h2v2H4v1h2v5h1v-2h2v-2h2V8H8V6h3V3H9V1z" fill="#141416" />
          <path d="M8 2H6v3h3v2H7v5l3-4H8V6h2V4H8V2z" fill="#FACC15" />
        </svg>
      );
    case "Plumbing":
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <path d="M7 2h2v2h1v2h2v3h1v3h-2v2H5v-2H3V9h1V6h2V4h1V2z" fill="#141416" />
          <path d="M7 4h2v2h2v4H9v2H7v-2H5V6h2V4z" fill="#60A5FA" />
        </svg>
      );
    case "Wi-Fi":
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="4" width="12" height="2" fill="#141416" />
          <rect x="4" y="7" width="8" height="2" fill="#2563EB" />
          <rect x="6" y="10" width="4" height="2" fill="#141416" />
          <rect x="7" y="13" width="2" height="2" fill="#FACC15" />
        </svg>
      );
    case "Furniture":
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <path d="M2 5h12v5H2V5zm1 5h2v4H3v-4zm8 0h2v4h-2v-4z" fill="#141416" />
          <rect x="4" y="6" width="8" height="2" fill="#FACC15" />
        </svg>
      );
    case "Cleaning":
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <path d="M10 1h2v5h-2V1zM5 7h8v3H5V7zm-1 3h10v4H4v-4z" fill="#141416" />
          <rect x="6" y="11" width="6" height="2" fill="#4ADE80" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="2" width="12" height="12" fill="#141416" />
          <rect x="4" y="4" width="8" height="8" fill="#FACC15" />
          <rect x="7" y="5" width="2" height="4" fill="#141416" />
          <rect x="7" y="10" width="2" height="2" fill="#141416" />
        </svg>
      );
  }
}

export function formatTicketId(id: number): string {
  return `#SK-${1000 + id}`;
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function inferUserFloor(roomNumber?: string | null, fallbackFloor = 2): number {
  if (!roomNumber) return fallbackFloor;
  const match = roomNumber.match(/(\d)/);
  if (!match) return fallbackFloor;
  const parsed = Number(match[1]);
  return parsed >= 0 && parsed <= 12 ? parsed : fallbackFloor;
}

export function formatPublicReporter(issue: IssueSummaryOut): string {
  if (issue.is_anonymous_public && !issue.is_own_report) {
    return `${issue.room_or_location} • Verified Student`;
  }
  return issue.reporter_name || `${issue.room_or_location} • Verified Student`;
}

export function mapStudentStatusLabel(status: IssueStatus | string): string {
  switch (status) {
    case "OPEN":
      return "Open";
    case "IN_REVIEW":
      return "Warden Reviewed";
    case "ASSIGNED":
      return "Assigned";
    case "IN_PROGRESS":
      return "In Progress";
    case "AWAITING_VERIFICATION":
      return "Pending Sign-Off";
    case "RESOLVED":
      return "Closed";
    case "REOPENED":
      return "Reopened";
    default:
      return status;
  }
}
