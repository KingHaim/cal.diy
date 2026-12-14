import { useRef, useState } from "react";
import type { PointerEvent } from "react";

import { Button } from "@calcom/ui/components/button";
import { Dialog, DialogContent, DialogFooter } from "@calcom/ui/components/dialog";

type Point = { x: number; y: number };

export function FirstVisitConsentPreview({ onClose, onSigned }: { onClose: () => void; onSigned: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const readingArea = useRef<HTMLDivElement>(null);
  const stroke = useRef<{ id: number; point: Point } | null>(null);
  const [read, setRead] = useState(false);
  const [ink, setInk] = useState(false);
  const [accepted, setAccepted] = useState(false);

  function checkEnd(node: HTMLDivElement) {
    if (node.scrollTop + node.clientHeight >= node.scrollHeight - 2) setRead(true);
  }

  function point(e: PointerEvent<HTMLCanvasElement>): Point {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * e.currentTarget.width / rect.width,
      y: (e.clientY - rect.top) * e.currentTarget.height / rect.height,
    };
  }

  function start(e: PointerEvent<HTMLCanvasElement>) {
    if (!read || stroke.current || e.button !== 0) return;
    stroke.current = { id: e.pointerId, point: point(e) };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function draw(e: PointerEvent<HTMLCanvasElement>) {
    const active = stroke.current;
    const context = e.currentTarget.getContext("2d");
    if (!context || active?.id !== e.pointerId) return;
    const next = point(e);
    if (next.x === active.point.x && next.y === active.point.y) return;
    context.strokeStyle = getComputedStyle(e.currentTarget).color;
    context.lineWidth = 3;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(active.point.x, active.point.y);
    context.lineTo(next.x, next.y);
    context.stroke();
    stroke.current = { id: e.pointerId, point: next };
    setInk(true);
  }

  function stop(e: PointerEvent<HTMLCanvasElement>) {
    if (stroke.current?.id === e.pointerId) stroke.current = null;
  }

  function clear() {
    const node = canvas.current;
    if (node) node.getContext("2d")?.clearRect(0, 0, node.width, node.height);
    stroke.current = null;
    setInk(false);
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        title="Documento de primera visita"
        description="Demostración: lee hasta el final para firmar sin salir de la reserva."
        aria-labelledby="modal-title"
        enableOverflow
        onOpenAutoFocus={(event) => {
          const node = readingArea.current;
          if (!node) return;
          event.preventDefault();
          node.focus();
          checkEnd(node);
        }}>
        <div
          ref={readingArea}
          tabIndex={0}
          role="region"
          aria-label="Documento de prueba"
          data-testid="first-visit-consent-document"
          onScroll={(e) => checkEnd(e.currentTarget)}
          className="text-default border-subtle max-h-[34dvh] space-y-3 overflow-y-auto overscroll-contain rounded-md border p-4 text-sm">
          <p><strong>Ejemplo ficticio. No es un consentimiento clínico válido.</strong></p>
          <p>Esta pantalla prueba la lectura y la firma de un documento durante la reserva. No crea una cita real ni guarda la firma dibujada.</p>
          <h3 className="text-emphasis font-semibold">Antes de la visita</h3>
          <p>En una visita real, el profesional te informaría de la valoración prevista. Puedes hacer preguntas y solicitar una copia antes de decidir.</p>
          <h3 className="text-emphasis font-semibold">En la visita</h3>
          <p>El profesional te explicará el tratamiento concreto. Podrás decidir si lo aceptas o rechazas. Este documento no sustituye un consentimiento específico cuando corresponda.</p>
          <h3 className="text-emphasis font-semibold">Si necesitas ayuda</h3>
          <p>Contacta con el profesional si no puedes dibujar la firma o estás reservando para otra persona.</p>
          <p className="font-semibold">Fin del documento de prueba.</p>
        </div>
        {read && (
          <div className="mt-4 space-y-2">
            <p className="text-emphasis text-sm font-medium">Firma con el dedo o el ratón</p>
            <canvas
              ref={canvas}
              data-testid="first-visit-consent-canvas"
              aria-label="Recuadro de firma de prueba"
              width={600}
              height={160}
              className="border-subtle bg-default text-emphasis block h-24 w-full touch-none rounded-md border"
              onPointerDown={start}
              onPointerMove={draw}
              onPointerUp={stop}
              onPointerCancel={stop}
              onLostPointerCapture={stop}
            />
            <Button type="button" color="minimal" onClick={clear}>Borrar firma</Button>
            <label className="text-default flex items-center gap-2 text-sm">
              <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.currentTarget.checked)} />
              He leído el documento de prueba y acepto firmarlo.
            </label>
          </div>
        )}
        <DialogFooter noSticky>
          <Button type="button" color="minimal" onClick={onClose}>Volver</Button>
          <Button type="button" color="primary" disabled={!read || !ink || !accepted} onClick={() => {
            if (read && ink && accepted) { clear(); onSigned(); }
          }}>Firmar y confirmar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
