"use client";
import Link from "next/link";
import { useState, useRef, useEffect, useCallback } from "react";
import { getCredits, consumeCredit } from "@/lib/credits";
import styles from "./editor.module.css";

const PDFJS_CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
const PDFJS_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
const PDFLIB_CDN = "https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js";

function loadScript(src: string): Promise<void> {
  return new Promise((res, rej) => {
    if (document.querySelector(`script[src="${src}"]`)) { res(); return; }
    const s = document.createElement("script");
    s.src = src; s.onload = () => res(); s.onerror = rej;
    document.head.appendChild(s);
  });
}

declare const pdfjsLib: any;
declare const PDFLib: any;

const TOOLS = [
  { id: "select", icon: "↖", label: "Select" },
  { id: "text", icon: "T", label: "Text" },
  { id: "highlight", icon: "▬", label: "Highlight" },
  { id: "rectangle", icon: "▭", label: "Rectangle" },
  { id: "freehand", icon: "✏", label: "Draw" },
  { id: "erase", icon: "⌫", label: "Eraser" },
];

const COLORS = ["#0a0908", "#c1440e", "#c9a84c", "#4a6741", "#1d4e8f", "#7a3b8c", "#ffffff", "#f2efe8"];

type Annotation = {
  type: "freehand" | "text" | "rectangle" | "highlight";
  points?: { x: number; y: number }[];
  x?: number; y?: number; w?: number; h?: number;
  text?: string; fontSize?: number;
  color: string; size?: number;
};

export default function EditorPage() {
  const [credits, setCredits] = useState(0);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [fileName, setFileName] = useState("");
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1.2);
  const [tool, setTool] = useState("select");
  const [color, setColor] = useState("#0a0908");
  const [fontSize, setFontSize] = useState(16);
  const [annotations, setAnnotations] = useState<Record<number, Annotation[]>>({});
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState<{ x: number; y: number }[]>([]);
  const [libsReady, setLibsReady] = useState(false);
  const [textInput, setTextInput] = useState({ visible: false, x: 0, y: 0, value: "" });
  const [rectStart, setRectStart] = useState<{ x: number; y: number } | null>(null);
  const [currentRect, setCurrentRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [highlightStart, setHighlightStart] = useState<{ x: number; y: number } | null>(null);
  const [currentHighlight, setCurrentHighlight] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [selectedAnnotation, setSelectedAnnotation] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [showCreditModal, setShowCreditModal] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const textInputRef = useRef<HTMLInputElement>(null);
  const pdfDocRef = useRef<any>(null);
  const renderTaskRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const pendingTextPosRef = useRef<{ x: number; y: number } | null>(null);

  // autoFocus is unreliable when triggered from mousedown; focus imperatively after render
  useEffect(() => {
    if (textInput.visible) {
      requestAnimationFrame(() => textInputRef.current?.focus());
    }
  }, [textInput.visible, textInput.x, textInput.y]);

  useEffect(() => {
    async function init() {
      await loadScript(PDFJS_CDN);
      await loadScript(PDFLIB_CDN);
      (window as any).pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
      setLibsReady(true);
    }
    init();
    setCredits(getCredits());
  }, []);

  const drawAnnotations = useCallback((pageNum: number, annots: Record<number, Annotation[]>) => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const ctx = overlay.getContext("2d")!;
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    (annots[pageNum] || []).forEach((a, idx) => {
      ctx.save();
      if (a.type === "freehand" && a.points) {
        ctx.beginPath(); ctx.strokeStyle = a.color; ctx.lineWidth = a.size || 2;
        ctx.lineCap = "round"; ctx.lineJoin = "round";
        a.points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
        ctx.stroke();
      } else if (a.type === "text" && a.x !== undefined && a.y !== undefined) {
        ctx.font = `${a.fontSize}px Georgia, serif`;
        ctx.fillStyle = a.color;
        ctx.fillText(a.text!, a.x, a.y);
        if (selectedAnnotation === idx) {
          const m = ctx.measureText(a.text!);
          ctx.strokeStyle = "#c9a84c"; ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
          ctx.strokeRect(a.x - 4, a.y - a.fontSize!, m.width + 8, a.fontSize! + 8);
        }
      } else if (a.type === "rectangle" && a.x !== undefined) {
        ctx.strokeStyle = a.color; ctx.lineWidth = 2;
        ctx.strokeRect(a.x, a.y!, a.w!, a.h!);
      } else if (a.type === "highlight" && a.x !== undefined) {
        ctx.fillStyle = a.color + "55";
        ctx.fillRect(a.x, a.y!, a.w!, a.h!);
      }
      ctx.restore();
    });
  }, [selectedAnnotation]);

  const renderPage = useCallback(async (pageNum: number) => {
    if (!pdfDocRef.current || !canvasRef.current) return;
    if (renderTaskRef.current) { try { renderTaskRef.current.cancel(); } catch(e){} }
    const page = await pdfDocRef.current.getPage(pageNum);
    const viewport = page.getViewport({ scale: zoom });
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d")!;
    canvas.width = viewport.width; canvas.height = viewport.height;
    if (overlayRef.current) {
      overlayRef.current.width = viewport.width;
      overlayRef.current.height = viewport.height;
    }
    const task = page.render({ canvasContext: ctx, viewport });
    renderTaskRef.current = task;
    try { await task.promise; } catch (e: any) { if (e?.name !== "RenderingCancelledException") console.error(e); }
    drawAnnotations(pageNum, annotations);
  }, [zoom, annotations, drawAnnotations]);

  useEffect(() => {
    if (pdfDocRef.current) renderPage(currentPage);
  }, [currentPage, zoom, renderPage]);

  useEffect(() => { drawAnnotations(currentPage, annotations); }, [annotations, currentPath, currentRect, currentHighlight, isDrawing, selectedAnnotation, drawAnnotations, currentPage]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !libsReady) return;
    setStatus("Loading…");
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    setPdfBytes(bytes); setFileName(file.name);
    setAnnotations({}); setCurrentPage(1);
    try {
      const pdfDoc = await (window as any).pdfjsLib.getDocument({ data: bytes }).promise;
      pdfDocRef.current = pdfDoc;
      setNumPages(pdfDoc.numPages);
      setStatus("");
    } catch { setStatus("Failed to load PDF."); }
  }

  function getCanvasPos(e: React.MouseEvent) {
    const rect = overlayRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function hitTest(pos: { x: number; y: number }, annots: Annotation[]): number {
    if (!overlayRef.current) return -1;
    const ctx = overlayRef.current.getContext("2d")!;
    for (let i = annots.length - 1; i >= 0; i--) {
      const a = annots[i];
      if (a.type === "text" && a.x !== undefined) {
        ctx.font = `${a.fontSize}px Georgia, serif`;
        const w = ctx.measureText(a.text!).width;
        if (pos.x >= a.x - 4 && pos.x <= a.x + w + 4 && pos.y >= a.y! - a.fontSize! && pos.y <= a.y! + 8) return i;
      } else if ((a.type === "rectangle" || a.type === "highlight") && a.x !== undefined) {
        const pad = 4;
        if (pos.x >= a.x! - pad && pos.x <= a.x! + a.w! + pad && pos.y >= a.y! - pad && pos.y <= a.y! + a.h! + pad) return i;
      } else if (a.type === "freehand" && a.points) {
        for (const p of a.points) {
          if (Math.abs(pos.x - p.x) < 8 && Math.abs(pos.y - p.y) < 8) return i;
        }
      }
    }
    return -1;
  }

  function handleMouseDown(e: React.MouseEvent) {
    if (!pdfDocRef.current) return;
    const pos = getCanvasPos(e);
    if (tool === "freehand" || tool === "erase") { setIsDrawing(true); setCurrentPath([pos]); }
    else if (tool === "rectangle") { setRectStart(pos); }
    else if (tool === "highlight") { setHighlightStart(pos); }
    else if (tool === "text") {
      if (textInput.visible) {
        // blur will fire commitText which reads pendingTextPosRef and reopens
        pendingTextPosRef.current = pos;
      } else {
        setTextInput({ visible: true, x: pos.x, y: pos.y, value: "" });
      }
    } else if (tool === "select") {
      const annots = annotations[currentPage] || [];
      const found = hitTest(pos, annots);
      setSelectedAnnotation(found === -1 ? null : found);
      if (found !== -1) {
        setDragging(true);
        dragStartRef.current = pos;
      }
    }
  }

  function handleMouseMove(e: React.MouseEvent) {
    const pos = getCanvasPos(e);
    if ((tool === "freehand" || tool === "erase") && isDrawing) { setCurrentPath(p => [...p, pos]); }
    else if (tool === "rectangle" && rectStart) {
      setCurrentRect({ x: Math.min(rectStart.x, pos.x), y: Math.min(rectStart.y, pos.y), w: Math.abs(pos.x - rectStart.x), h: Math.abs(pos.y - rectStart.y) });
    } else if (tool === "highlight" && highlightStart) {
      setCurrentHighlight({ x: Math.min(highlightStart.x, pos.x), y: Math.min(highlightStart.y, pos.y), w: Math.abs(pos.x - highlightStart.x), h: Math.abs(pos.y - highlightStart.y) });
    } else if (tool === "select" && dragging && selectedAnnotation !== null && dragStartRef.current) {
      const dx = pos.x - dragStartRef.current.x;
      const dy = pos.y - dragStartRef.current.y;
      dragStartRef.current = pos;
      setAnnotations(prev => {
        const annots = [...(prev[currentPage] || [])];
        const a = { ...annots[selectedAnnotation] };
        if (a.x !== undefined) { a.x = a.x + dx; a.y = (a.y || 0) + dy; }
        if (a.points) { a.points = a.points.map(p => ({ x: p.x + dx, y: p.y + dy })); }
        annots[selectedAnnotation] = a;
        return { ...prev, [currentPage]: annots };
      });
      return;
    }
    // Draw live preview
    const overlay = overlayRef.current;
    if (!overlay) return;
    const ctx = overlay.getContext("2d")!;
    drawAnnotations(currentPage, annotations);
    ctx.save();
    if ((tool === "freehand" || tool === "erase") && isDrawing && currentPath.length > 1) {
      ctx.beginPath(); ctx.strokeStyle = tool === "erase" ? "#fff" : color; ctx.lineWidth = tool === "erase" ? 24 : 2;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      currentPath.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.stroke();
    }
    if (currentRect) { ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.strokeRect(currentRect.x, currentRect.y, currentRect.w, currentRect.h); }
    if (currentHighlight) { ctx.fillStyle = color + "55"; ctx.fillRect(currentHighlight.x, currentHighlight.y, currentHighlight.w, currentHighlight.h); }
    ctx.restore();
  }

  function handleMouseUp() {
    if ((tool === "freehand" || tool === "erase") && isDrawing) {
      if (currentPath.length > 1) addAnnotation({ type: "freehand", points: currentPath, color: tool === "erase" ? "#ffffff" : color, size: tool === "erase" ? 24 : 2 });
      setIsDrawing(false); setCurrentPath([]);
    } else if (tool === "rectangle" && currentRect) {
      if (currentRect.w > 5 || currentRect.h > 5) addAnnotation({ type: "rectangle", ...currentRect, color });
      setRectStart(null); setCurrentRect(null);
    } else if (tool === "highlight" && currentHighlight) {
      if (currentHighlight.w > 5 || currentHighlight.h > 5) addAnnotation({ type: "highlight", ...currentHighlight, color });
      setHighlightStart(null); setCurrentHighlight(null);
    } else if (tool === "select") {
      setDragging(false);
      dragStartRef.current = null;
    }
  }

  function addAnnotation(a: Annotation) {
    setAnnotations(prev => ({ ...prev, [currentPage]: [...(prev[currentPage] || []), a] }));
  }

  function commitText() {
    if (textInput.value.trim()) addAnnotation({ type: "text", x: textInput.x, y: textInput.y + fontSize, text: textInput.value, color, fontSize });
    const next = pendingTextPosRef.current;
    pendingTextPosRef.current = null;
    if (next) {
      setTextInput({ visible: true, x: next.x, y: next.y, value: "" });
    } else {
      setTextInput({ visible: false, x: 0, y: 0, value: "" });
    }
  }

  function undoLast() {
    setAnnotations(prev => { const p = [...(prev[currentPage] || [])]; p.pop(); return { ...prev, [currentPage]: p }; });
    setSelectedAnnotation(null);
  }

  function deleteSelected() {
    if (selectedAnnotation === null) return;
    setAnnotations(prev => { const p = [...(prev[currentPage] || [])]; p.splice(selectedAnnotation, 1); return { ...prev, [currentPage]: p }; });
    setSelectedAnnotation(null);
  }

  async function handleDownload() {
    if (!pdfBytes) return;
    const currentCredits = getCredits();
    if (currentCredits <= 0) { setShowCreditModal(true); return; }
    const ok = consumeCredit();
    if (!ok) { setShowCreditModal(true); return; }
    setCredits(getCredits());
    setDownloading(true);
    setStatus("Generating PDF…");
    try {
      const { PDFDocument, rgb, StandardFonts } = (window as any).PDFLib;
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const pages = pdfDoc.getPages();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      for (let pNum = 1; pNum <= pdfDoc.getPageCount(); pNum++) {
        const annots = annotations[pNum] || [];
        if (!annots.length) continue;
        const pdfPage = pages[pNum - 1];
        const { width: pdfW, height: pageH } = pdfPage.getSize();
        const canvas = canvasRef.current!;
        const scaleX = pdfW / canvas.width;
        const scaleY = pageH / canvas.height;
        for (const a of annots) {
          const toRgb = (hex: string) => {
            const h = hex.replace("#","");
            return rgb(parseInt(h.slice(0,2),16)/255, parseInt(h.slice(2,4),16)/255, parseInt(h.slice(4,6),16)/255);
          };
          if (a.type === "text" && a.x !== undefined) {
            pdfPage.drawText(a.text!, { x: a.x * scaleX, y: pageH - a.y! * scaleY, size: Math.max(a.fontSize! * scaleY, 6), font, color: toRgb(a.color) });
          } else if (a.type === "rectangle" && a.x !== undefined) {
            pdfPage.drawRectangle({ x: a.x * scaleX, y: pageH - (a.y! + a.h!) * scaleY, width: a.w! * scaleX, height: a.h! * scaleY, borderColor: toRgb(a.color), borderWidth: 2 });
          } else if (a.type === "highlight" && a.x !== undefined) {
            const h = a.color.replace("#","");
            pdfPage.drawRectangle({ x: a.x * scaleX, y: pageH - (a.y! + a.h!) * scaleY, width: a.w! * scaleX, height: a.h! * scaleY, color: rgb(parseInt(h.slice(0,2),16)/255, parseInt(h.slice(2,4),16)/255, parseInt(h.slice(4,6),16)/255), opacity: 0.35 });
          } else if (a.type === "freehand" && a.points && a.points.length > 1) {
            for (let i = 1; i < a.points.length; i++) {
              pdfPage.drawLine({ start: { x: a.points[i-1].x * scaleX, y: pageH - a.points[i-1].y * scaleY }, end: { x: a.points[i].x * scaleX, y: pageH - a.points[i].y * scaleY }, thickness: 2, color: toRgb(a.color) });
            }
          }
        }
      }
      const out = await pdfDoc.save();
      const blob = new Blob([out], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = fileName.replace(".pdf", "_edited.pdf") || "edited.pdf";
      a.click(); URL.revokeObjectURL(url);
      setStatus("Downloaded! ✓");
      setTimeout(() => setStatus(""), 3000);
    } catch (err) { console.error(err); setStatus("Export failed."); }
    setDownloading(false);
  }

  const hasPdf = !!pdfDocRef.current && numPages > 0;
  const cursors: Record<string, string> = { select: dragging ? "grabbing" : "default", text: "text", freehand: "crosshair", highlight: "crosshair", rectangle: "crosshair", erase: "cell" };

  return (
    <div className={styles.root}>
      {/* Header */}
      <header className={styles.header}>
        <Link href="/" className={styles.logo}>PDF<span>Studio</span></Link>
        {fileName && <span className={styles.filename}>{fileName}</span>}
        <div style={{ flex: 1 }} />
        {status && <span className={styles.status}>{status}</span>}
        <div className={styles.creditBadge}>
          <span className={styles.creditNum}>{credits}</span>
          <span className={styles.creditLabel}>credits</span>
          <Link href="/pricing" className={styles.topUp}>Top up</Link>
        </div>
        {hasPdf && (
          <button onClick={handleDownload} disabled={downloading} className={styles.downloadBtn}>
            {downloading ? "Generating…" : `↓ Download PDF ${credits > 0 ? `(${credits} left)` : "— buy credits"}`}
          </button>
        )}
        <button onClick={() => fileInputRef.current?.click()} className={styles.openBtn}>
          {hasPdf ? "Open another" : "Open PDF"}
        </button>
        <input ref={fileInputRef} type="file" accept=".pdf" onChange={handleFileUpload} style={{ display: "none" }} />
      </header>

      <div className={styles.workspace}>
        {/* Toolbar */}
        {hasPdf && (
          <div className={styles.toolbar}>
            <div className={styles.toolGroup}>
              {TOOLS.map(t => (
                <button key={t.id} title={t.label} onClick={() => setTool(t.id)}
                  className={`${styles.toolBtn} ${tool === t.id ? styles.toolActive : ""}`}>
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
            <div className={styles.divider} />
            <div className={styles.colorGroup}>
              {COLORS.map(c => (
                <button key={c} onClick={() => setColor(c)}
                  className={`${styles.colorSwatch} ${color === c ? styles.colorActive : ""}`}
                  style={{ background: c }} />
              ))}
            </div>
            {tool === "text" && (
              <>
                <div className={styles.divider} />
                <div className={styles.fontSizeGroup}>
                  <span className={styles.toolLabel}>Size</span>
                  <input type="range" min="8" max="64" value={fontSize} onChange={e => setFontSize(+e.target.value)} className={styles.slider} />
                  <span className={styles.toolLabel}>{fontSize}px</span>
                </div>
              </>
            )}
            <div style={{ flex: 1 }} />
            <button onClick={undoLast} className={styles.iconBtn} title="Undo">↩ Undo</button>
            {selectedAnnotation !== null && (
              <button onClick={deleteSelected} className={styles.deleteBtn} title="Delete selected">✕ Delete</button>
            )}
          </div>
        )}

        {/* Canvas */}
        <div className={styles.canvasArea}>
          {!hasPdf ? (
            <div className={styles.dropZone} onClick={() => fileInputRef.current?.click()}>
              <div className={styles.dropIcon}>◎</div>
              <h2>Open a PDF to start editing</h2>
              <p>All editing is free. One credit is used only when you download.</p>
              <div className={styles.dropCta}>Choose PDF file</div>
              {!libsReady && <p style={{ fontSize: "0.8rem", color: "var(--muted)", marginTop: "1rem" }}>Loading editor…</p>}
            </div>
          ) : (
            <div className={styles.canvasWrapper}>
              <div className={styles.pageControls}>
                <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className={styles.pageBtn}>‹</button>
                <span>Page {currentPage} / {numPages}</span>
                <button onClick={() => setCurrentPage(p => Math.min(numPages, p + 1))} disabled={currentPage === numPages} className={styles.pageBtn}>›</button>
                <div className={styles.pageDivider} />
                <button onClick={() => setZoom(z => Math.max(0.5, +(z - 0.1).toFixed(1)))} className={styles.pageBtn}>−</button>
                <span>{Math.round(zoom * 100)}%</span>
                <button onClick={() => setZoom(z => Math.min(3, +(z + 0.1).toFixed(1)))} className={styles.pageBtn}>+</button>
                <button onClick={() => setZoom(1.2)} className={styles.pageBtn} style={{ fontSize: "0.75rem" }}>Reset</button>
              </div>
              <div className={styles.pdfContainer}
                onMouseDown={textInput.visible ? (e) => {
                  const pos = getCanvasPos(e);
                  if (tool === "text") pendingTextPosRef.current = pos;
                  else setTextInput({ visible: false, x: 0, y: 0, value: "" });
                } : undefined}
              >
                <canvas ref={canvasRef} className={styles.pdfCanvas} />
                <canvas ref={overlayRef} className={styles.overlayCanvas}
                  style={{ cursor: cursors[tool], pointerEvents: textInput.visible ? "none" : "auto" }}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                />
                {textInput.visible && (
                  <input ref={textInputRef} value={textInput.value}
                    onChange={e => setTextInput(t => ({ ...t, value: e.target.value }))}
                    onKeyDown={e => { if (e.key === "Enter") commitText(); if (e.key === "Escape") setTextInput({ visible: false, x: 0, y: 0, value: "" }); }}
                    onBlur={commitText}
                    className={styles.textInput}
                    style={{ left: textInput.x, top: textInput.y, fontSize, color }}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Credit modal */}
      {showCreditModal && (
        <div className={styles.modalOverlay} onClick={() => setShowCreditModal(false)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <div className={styles.modalIcon}>◎</div>
            <h2>Out of credits</h2>
            <p>You've used all your free exports. Buy a credit pack to keep downloading your edited PDFs.</p>
            <Link href="/pricing" className={styles.modalCta}>See pricing →</Link>
            <button onClick={() => setShowCreditModal(false)} className={styles.modalClose}>Maybe later</button>
          </div>
        </div>
      )}
    </div>
  );
}
