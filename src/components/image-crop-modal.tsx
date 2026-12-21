"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Maximize2, Minimize2, Move, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";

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
  const [imgNatural, setImgNatural] = useState({ w: 1, h: 1 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, origX: 0, origY: 0 });
  const imgRef = useRef<HTMLImageElement | null>(null);

  const boxW = aspect === "banner" ? 450 : 240;
  const boxH = aspect === "banner" ? 150 : 240;

  useEffect(() => {
    if (!file) {
      queueMicrotask(() => setImgSrc(null));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImgSrc(reader.result);
        setOffset({ x: 0, y: 0 });
      }
    };
    reader.readAsDataURL(file);
  }, [file]);

  if (!file || !imgSrc) return null;

  // Base scale fits the ENTIRE image inside the frame ("contain" = 1.0x default so nothing is cropped!)
  const containScale = Math.min(boxW / imgNatural.w, boxH / imgNatural.h);
  const coverScale = Math.max(boxW / imgNatural.w, boxH / imgNatural.h);
  const fillZoom = Math.max(1, Number((coverScale / (containScale || 1)).toFixed(2)));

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

    const ratio = outW / boxW;

    // LinkedIn-style ambient blurred backdrop so "Fit Entire Image" never has harsh empty bars
    ctx.save();
    ctx.filter = "blur(24px) brightness(0.55)";
    const bgScale = Math.max(outW / img.naturalWidth, outH / img.naturalHeight) * 1.1;
    const bgW = img.naturalWidth * bgScale;
    const bgH = img.naturalHeight * bgScale;
    ctx.drawImage(img, (outW - bgW) / 2, (outH - bgH) / 2, bgW, bgH);
    ctx.restore();

    const totalScale = containScale * zoom * ratio;
    const drawW = img.naturalWidth * totalScale;
    const drawH = img.naturalHeight * totalScale;
    const drawX = (outW - drawW) / 2 + offset.x * ratio;
    const drawY = (outH - drawH) / 2 + offset.y * ratio;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    onApply(canvas.toDataURL("image/jpeg", 0.86));
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div>
            <h3 className="text-[15px] font-semibold">
              {aspect === "banner"
                ? "Fit, Zoom & Position Banner"
                : "Fit, Zoom & Position Profile Picture"}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Rescale to fit the full image without cropping, or zoom &amp; drag to frame.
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

        <div className="mt-4 flex flex-col items-center gap-3.5">
          {/* Quick Fit / Fill Mode Buttons */}
          <div className="flex w-full items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              className="inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[11px] font-medium hover:border-[var(--accent)]"
            >
              <Minimize2 className="h-3 w-3 text-[#27A644]" /> Fit Entire Image (No Crop)
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(fillZoom);
                setOffset({ x: 0, y: 0 });
              }}
              className="inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[11px] font-medium hover:border-[var(--accent)]"
            >
              <Maximize2 className="h-3 w-3 text-[var(--accent)]" /> Fill Frame
            </button>
          </div>

          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            style={{ width: boxW, height: boxH }}
            className={`relative max-w-full cursor-grab overflow-hidden border-2 border-[var(--accent)] bg-[#08090A] active:cursor-grabbing ${
              aspect === "avatar" ? "rounded-full" : "rounded-[10px]"
            }`}
          >
            {/* Ambient blurred backdrop matching LinkedIn banner framing */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imgSrc}
              alt=""
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-lg"
            />
            {/* Main Rescaled / Positioned Image */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={imgSrc}
              alt="Preview"
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget;
                setImgNatural({ w: el.naturalWidth || 1, h: el.naturalHeight || 1 });
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              style={{
                width: imgNatural.w * containScale * zoom,
                height: imgNatural.h * containScale * zoom,
                transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                left: "50%",
                top: "50%",
                maxWidth: "none",
              }}
              className="pointer-events-none absolute select-none"
            />
            <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-white">
              <Move className="h-2.5 w-2.5" /> Drag
            </span>
          </div>

          {/* Zoom Out / Slider / Zoom In */}
          <div className="flex w-full items-center gap-2 px-2">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.3, Number((z - 0.15).toFixed(2))))}
              title="Zoom out"
              className="rounded border border-[var(--border)] p-1 text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <input
              type="range"
              min={0.3}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 accent-[var(--accent)]"
            />
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
              title="Zoom in"
              className="rounded border border-[var(--border)] p-1 text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <span className="w-11 text-right font-mono text-[11px] text-[var(--text-muted)]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              title="Reset to fit"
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
            <Check className="h-3.5 w-3.5" /> Save Image
          </button>
        </div>
      </div>
    </div>
  );
}
