import { Check, Copy, QrCode, X } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { CHITKARA_CAMPUSES, CHITKARA_HOSTELS, type CampusId } from "../../data/campuses";
import { PixelButton } from "../ui/PixelPrimitives";

export function FloorQrModal({
  defaultCampusId,
  onClose
}: {
  defaultCampusId: CampusId;
  onClose: () => void;
}) {
  const [campusId, setCampusId] = useState<CampusId>(defaultCampusId);
  const campusHostels = CHITKARA_HOSTELS.filter((h) => h.campusId === campusId);
  const [hostelCode, setHostelCode] = useState<string>(campusHostels[0]?.code || "CU-PB-MP");
  const [floor, setFloor] = useState<number>(2);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const list = CHITKARA_HOSTELS.filter((h) => h.campusId === campusId);
    if (!list.some((h) => h.code === hostelCode) && list[0]) {
      setHostelCode(list[0].code);
    }
  }, [campusId, hostelCode]);

  const campusSlug = campusId === "chitkara-hp" ? "hp" : "punjab";
  const selectedHostel =
    campusHostels.find((h) => h.code === hostelCode) || campusHostels[0];
  const hostelSlug = (selectedHostel?.name || "marco-polo")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const targetUrl = `${window.location.origin}/#/student/report?campus=${encodeURIComponent(
    campusSlug
  )}&hostel=${encodeURIComponent(hostelSlug)}&floor=${floor}`;

  useEffect(() => {
    QRCode.toDataURL(targetUrl, {
      width: 220,
      margin: 2,
      color: { dark: "#111827", light: "#FFFFFF" }
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [targetUrl]);

  function copyLink() {
    navigator.clipboard?.writeText(targetUrl).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
      <div className="pixel-card bg-cream-50 max-w-md w-full p-6 space-y-4">
        <div className="flex items-center justify-between border-b-2 border-ink pb-3">
          <h3 className="font-display text-lg font-bold flex items-center gap-2">
            <QrCode className="w-5 h-5" /> Generate Floor QR Poster
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 bg-white border-[1.5px] border-ink rounded shadow-pixel-sm"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-sm font-semibold mb-1">Campus</label>
            <select
              value={campusId}
              onChange={(e) => setCampusId(e.target.value as CampusId)}
              className="pixel-input"
            >
              {CHITKARA_CAMPUSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortName}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-sm font-semibold mb-1">Hostel</label>
              <select
                value={hostelCode}
                onChange={(e) => setHostelCode(e.target.value)}
                className="pixel-input"
              >
                {campusHostels.map((h) => (
                  <option key={h.code} value={h.code}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Floor</label>
              <input
                type="number"
                min={0}
                max={20}
                value={floor}
                onChange={(e) => setFloor(Number(e.target.value))}
                className="pixel-input font-mono"
              />
            </div>
          </div>
        </div>

        <div className="bg-white border-2 border-ink rounded-xl p-4 flex flex-col items-center gap-2 shadow-pixel-sm">
          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt={`Floor ${floor} QR Code`}
              className="w-44 h-44 border border-ink rounded"
            />
          )}
          <div className="text-sm font-bold text-ink text-center">
            {selectedHostel?.name} — Floor {floor}
          </div>
          <code className="text-[11px] font-mono text-ink-soft break-all text-center">
            {targetUrl}
          </code>
        </div>

        <div className="flex justify-end gap-2">
          <PixelButton variant="white" size="sm" onClick={copyLink}>
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? "Copied!" : "Copy QR Link"}
          </PixelButton>
          <PixelButton variant="yellow" size="sm" onClick={onClose}>
            Done
          </PixelButton>
        </div>
      </div>
    </div>
  );
}
