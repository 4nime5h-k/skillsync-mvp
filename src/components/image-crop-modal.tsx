"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Move, RotateCcw, X, ZoomIn } from "lucide-react";

interface ImageCropModalProps {
  file: File | null;
  aspect: "banner" | "avatar";
  onCancel: () => void;
  onApply: (croppedDataUrl: string) => void;
}

export function ImageCropModal({ file, aspect, onCancel, onApply }: ImageCropModalProps) {
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, origX: 0, origY: 0 });
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!file) {
      queueMicrotask(() => setImgSrc(null));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImgSrc(reader.result);
        setZoom(1);
        setOffset({ x: 0, y: 0 });
      }
    };
    reader.readAsDataURL(file);
  }, [file]);

  if (!file || !imgSrc) return null;

  const boxW = aspect === "banner" ? 450 : 240;
  const boxH = aspect === "banner" ? 150 : 240;

  const handlePointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    setOffset({
      x: dragStartRef.current.origX + (e.clientX - dragStartRef.current.x),
      y: dragStartRef.current.origY + (e.clientY - dragStartRef.current.y),
    });
  };

  const handlePointerUp = () => setDragging(false);

  const handleApply = () => {
    const img = imgRef.current;
    if (!img) return;
    const outW = aspect === "banner" ? 1200 : 320;
    const outH = aspect === "banner" ? 400 : 320;
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const baseScale = Math.max(boxW / img.naturalWidth, boxH / img.naturalHeight);
    const totalScale = baseScale * zoom;
    const ratio = outW / boxW;

    const drawW = img.naturalWidth * totalScale * ratio;
    const drawH = img.naturalHeight * totalScale * ratio;
    const drawX = (outW - drawW) / 2 + offset.x * ratio;
    const drawY = (outH - drawH) / 2 + offset.y * ratio;

    ctx.fillStyle = "#08090A";
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    onApply(canvas.toDataURL("image/jpeg", 0.85));
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div>
            <h3 className="text-[15px] font-semibold">
              {aspect === "banner" ? "Crop & Position Banner" : "Crop & Position Profile Picture"}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Drag the image to position, and use zoom to frame it cleanly.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-col items-center gap-4">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            style={{ width: boxW, height: boxH }}
            className={`relative max-w-full cursor-grab overflow-hidden border-2 border-[var(--accent)] bg-black active:cursor-grabbing ${
              aspect === "avatar" ? "rounded-full" : "rounded-[10px]"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={imgSrc}
              alt="Crop preview"
              draggable={false}
              style={{
                transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) scale(${zoom})`,
                left: "50%",
                top: "50%",
                maxWidth: "none",
                minWidth: "100%",
                minHeight: "100%",
                objectFit: "cover",
              }}
              className="pointer-events-none absolute select-none"
            />
            <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-white">
              <Move className="h-2.5 w-2.5" /> Drag
            </span>
          </div>

          <div className="flex w-full items-center gap-3 px-2">
            <ZoomIn className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <input
              type="range"
              min={1}
              max={2.6}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 accent-[var(--accent)]"
            />
            <span className="w-10 text-right font-mono text-[11px] text-[var(--text-muted)]">
              {zoom.toFixed(1)}x
            </span>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              title="Reset position"
              className="rounded border border-[var(--border)] p-1 text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-[var(--border)] pt-3">
          <button
            type="button"
            onClick={onCancel}
            className="h-8 rounded-[6px] border border-[var(--border)] px-3 text-[12px]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[12px] font-medium text-[var(--btn-primary-fg)]"
          >
            <Check className="h-3.5 w-3.5" /> Apply Crop
          </button>
        </div>
      </div>
    </div>
  );
}
