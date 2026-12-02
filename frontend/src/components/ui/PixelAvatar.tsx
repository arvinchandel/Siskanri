import { useState } from "react";
import { X } from "lucide-react";
import { AVATAR_STORAGE_KEY } from "../../api/client";

export interface PixelAvatarDef {
  id: string;
  label: string;
  bg: string;
  hair: "side" | "hoodie" | "glasses" | "cap" | "bun" | "beard" | "buzz" | "curly";
  glasses?: boolean;
  beard?: boolean;
  hat?: boolean;
  hood?: boolean;
}

export const PIXEL_AVATARS: PixelAvatarDef[] = [
  { id: "side-coder", label: "Pixel Side-Part", bg: "#B4C8EE", hair: "side" },
  { id: "hoodie-ops", label: "Hoodie Ops", bg: "#FAD0E6", hair: "hoodie", hood: true, glasses: true },
  { id: "scholar-specs", label: "Night Scholar", bg: "#FDE47F", hair: "glasses", glasses: true },
  { id: "cap-warden", label: "Cap Captain", bg: "#A8DF8E", hair: "cap", hat: true, glasses: true },
  { id: "bun-architect", label: "Systems Bun", bg: "#EFECE2", hair: "bun" },
  { id: "beard-chief", label: "Chief Engineer", bg: "#B4C8EE", hair: "beard", beard: true, glasses: true },
  { id: "buzz-ranger", label: "Block Ranger", bg: "#FAD0E6", hair: "buzz" },
  { id: "curly-spark", label: "Curly Spark", bg: "#FCEB78", hair: "curly" }
];

export function getStoredAvatarId(): string {
  return localStorage.getItem(AVATAR_STORAGE_KEY) || PIXEL_AVATARS[0].id;
}

export function setStoredAvatarId(id: string): void {
  localStorage.setItem(AVATAR_STORAGE_KEY, id);
}

/** Crisp 1-bit pixel portrait rendered on a 16x16 grid matching the 1-bit character inspiration sheet. */
export function PixelAvatar({
  avatarId,
  size = 40,
  className = ""
}: {
  avatarId?: string;
  size?: number;
  className?: string;
}) {
  const def = PIXEL_AVATARS.find((a) => a.id === avatarId) || PIXEL_AVATARS[0];

  return (
    <div
      style={{ width: size, height: size, backgroundColor: def.bg }}
      className={`inline-flex items-center justify-center border-2 border-ink rounded-full overflow-hidden shrink-0 shadow-pixel-sm ${className}`}
      title={def.label}
    >
      <svg
        viewBox="0 0 16 16"
        className="w-full h-full"
        shapeRendering="crispEdges"
        aria-label={def.label}
      >
        {/* Hoodie outer silhouette if hooded */}
        {def.hood && (
          <path d="M2 5h12v11H2z M3 3h10v2H3z M4 2h8v1H4z" fill="#1A1A1A" />
        )}

        {/* Face block */}
        <rect x="4" y="4" width="8" height="8" fill="#FFFFFF" />
        <rect x="3" y="6" width="1" height="3" fill="#FFFFFF" />
        <rect x="12" y="6" width="1" height="3" fill="#FFFFFF" />

        {/* Face outline pixels */}
        <rect x="3" y="5" width="1" height="1" fill="#1A1A1A" />
        <rect x="2" y="6" width="1" height="3" fill="#1A1A1A" />
        <rect x="3" y="9" width="1" height="3" fill="#1A1A1A" />
        <rect x="12" y="9" width="1" height="3" fill="#1A1A1A" />
        <rect x="13" y="6" width="1" height="3" fill="#1A1A1A" />
        <rect x="4" y="12" width="8" height="1" fill="#1A1A1A" />

        {/* Neck & shoulders */}
        <rect x="6" y="13" width="4" height="2" fill="#FFFFFF" />
        <rect x="3" y="14" width="10" height="2" fill="#1A1A1A" />
        <rect x="6" y="14" width="4" height="2" fill="#FFFFFF" />

        {/* Hair variants */}
        {def.hair === "side" && (
          <>
            <rect x="4" y="2" width="8" height="2" fill="#1A1A1A" />
            <rect x="3" y="3" width="6" height="2" fill="#1A1A1A" />
            <rect x="11" y="3" width="2" height="3" fill="#1A1A1A" />
          </>
        )}
        {def.hair === "glasses" && (
          <>
            <rect x="4" y="2" width="8" height="2" fill="#1A1A1A" />
            <rect x="3" y="4" width="2" height="2" fill="#1A1A1A" />
            <rect x="11" y="4" width="2" height="2" fill="#1A1A1A" />
          </>
        )}
        {def.hair === "bun" && (
          <>
            <rect x="1" y="5" width="2" height="3" fill="#1A1A1A" />
            <rect x="4" y="2" width="8" height="3" fill="#1A1A1A" />
            <rect x="11" y="4" width="2" height="2" fill="#1A1A1A" />
          </>
        )}
        {def.hair === "buzz" && (
          <>
            <rect x="4" y="2" width="8" height="2" fill="#1A1A1A" />
            <rect x="5" y="3" width="1" height="1" fill="#FFFFFF" />
            <rect x="7" y="3" width="1" height="1" fill="#FFFFFF" />
            <rect x="9" y="3" width="1" height="1" fill="#FFFFFF" />
          </>
        )}
        {def.hair === "curly" && (
          <>
            <rect x="3" y="2" width="10" height="2" fill="#F7F5EE" stroke="#1A1A1A" strokeWidth="0.6" />
            <rect x="4" y="1" width="3" height="2" fill="#1A1A1A" />
            <rect x="9" y="1" width="3" height="2" fill="#1A1A1A" />
          </>
        )}
        {def.hair === "beard" && (
          <>
            <rect x="4" y="2" width="8" height="2" fill="#1A1A1A" />
            <rect x="4" y="10" width="8" height="3" fill="#1A1A1A" />
            <rect x="6" y="11" width="4" height="1" fill="#FFFFFF" />
          </>
        )}
        {def.hat && (
          <>
            <rect x="4" y="2" width="8" height="3" fill="#1A1A1A" />
            <rect x="6" y="3" width="4" height="1" fill="#FFFFFF" />
            <rect x="3" y="5" width="12" height="1" fill="#1A1A1A" />
          </>
        )}

        {/* Eyes / Glasses */}
        {def.glasses ? (
          <>
            <rect x="4" y="6" width="3" height="2" fill="#1A1A1A" />
            <rect x="9" y="6" width="3" height="2" fill="#1A1A1A" />
            <rect x="7" y="6" width="2" height="1" fill="#1A1A1A" />
            <rect x="5" y="7" width="1" height="1" fill="#FFFFFF" />
            <rect x="10" y="7" width="1" height="1" fill="#FFFFFF" />
          </>
        ) : (
          <>
            <rect x="5" y="7" width="1" height="1" fill="#1A1A1A" />
            <rect x="10" y="7" width="1" height="1" fill="#1A1A1A" />
          </>
        )}

        {/* Mouth */}
        {!def.beard && <rect x="7" y="10" width="2" height="1" fill="#1A1A1A" />}
      </svg>
    </div>
  );
}

export function AvatarPickerModal({
  selectedId,
  onSelect,
  onClose
}: {
  selectedId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(selectedId);

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
      <div className="pixel-card bg-cream-50 max-w-md w-full p-5">
        <div className="flex items-center justify-between border-b-2 border-ink pb-3 mb-4">
          <h3 className="font-display text-base font-bold">SELECT PIXEL CHARACTER</h3>
          <button
            type="button"
            onClick={onClose}
            className="border-2 border-ink bg-white rounded p-1 shadow-pixel-sm"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-3 mb-5">
          {PIXEL_AVATARS.map((av) => {
            const active = draft === av.id;
            return (
              <button
                key={av.id}
                type="button"
                onClick={() => setDraft(av.id)}
                className={`flex flex-col items-center gap-1.5 p-2 border-2 border-ink rounded-lg transition-all ${
                  active ? "bg-pastel-yellow shadow-pixel -translate-y-0.5" : "bg-white hover:bg-cream-200"
                }`}
              >
                <PixelAvatar avatarId={av.id} size={46} />
                <span className="text-[10px] font-display leading-tight text-center">
                  {av.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="pixel-btn bg-cream-200">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              setStoredAvatarId(draft);
              onSelect(draft);
              onClose();
            }}
            className="pixel-btn bg-pastel-yellow"
          >
            Equip Character
          </button>
        </div>
      </div>
    </div>
  );
}
