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
  const [signed, setSigned] = useState(false);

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
        title="Consentimiento para la valoración inicial"
        description="Demostración: lee en qué consiste, firma y después confirma la reserva de prueba."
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
          <p>La simulación no crea una cita real ni guarda la firma dibujada.</p>
          <h3 className="text-emphasis font-semibold">Qué se propone</h3>
          <p>Una valoración inicial a domicilio: hablar de tus síntomas y objetivos y observar cómo te mueves con movimientos suaves, dentro de lo que toleres. No incluye de antemano un tratamiento que aún no se haya definido.</p>
          <h3 className="text-emphasis font-semibold">Qué puedes esperar</h3>
          <p>Algunos movimientos pueden reproducir temporalmente tus molestias. Puedes pedir una adaptación o parar. La valoración ayuda a decidir qué opciones podrían convenirte; no obliga a iniciar tratamiento.</p>
          <h3 className="text-emphasis font-semibold">Tu decisión</h3>
          <p>Puedes preguntar antes de decidir, no firmar o retirar tu consentimiento. Si luego se propone una actuación distinta, se te informará y podrás decidir sobre ella. Si reservas para otra persona o no puedes dibujar la firma, consulta antes con el profesional.</p>
          <p className="font-semibold">Fin del documento de prueba.</p>
        </div>
        {signed && <p role="status">Firma de prueba completada. Todavía no has reservado.</p>}
        {read && !signed && (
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
              He leído la información de prueba y acepto la valoración inicial descrita. La firma no autoriza otros tratamientos.
            </label>
          </div>
        )}
        <DialogFooter noSticky>
          <Button type="button" color="minimal" onClick={onClose}>Volver</Button>
          {signed ? (
            <Button type="button" color="primary" onClick={onSigned}>Confirmar reserva de prueba</Button>
          ) : (
            <Button type="button" color="primary" disabled={!read || !ink || !accepted} onClick={() => {
              if (read && ink && accepted) { clear(); setSigned(true); }
            }}>Firmar consentimiento de prueba</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
