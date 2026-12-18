import { Button } from "@calcom/ui/components/button";
import { Dialog, DialogContent, DialogFooter } from "@calcom/ui/components/dialog";
import type { PointerEvent } from "react";
import { useRef, useState } from "react";
import consentCopy from "./firstVisitConsentCopy.json";

export function firstVisitLanguage(locale?: string): keyof typeof consentCopy {
  const code = locale?.trim().toLowerCase().split(/[-_]/)[0];
  return code === "en" || code === "fr" ? code : "es";
}

export function firstVisitCopy(locale?: string) {
  return consentCopy[firstVisitLanguage(locale)];
}

type Point = { x: number; y: number };
export type FixtureSignature = {
  language: keyof typeof consentCopy;
  accepted: true;
  ink: ([number, number] | null)[];
};

export type FixtureVerification = {
  requestCode: () => Promise<void>;
  verifyCode: (code: string) => Promise<void>;
};

const verificationCopy = {
  es: {
    title: "Verificar código",
    description: "Te enviaremos un código por correo para confirmar tu identidad antes de firmar.",
    send: "Pedir código",
    code: "Código",
    verify: "Verificar",
    error: "No se pudo completar este paso. Revisa el código o vuelve a intentarlo.",
  },
  en: {
    title: "Verify code",
    description: "We will email you a code to confirm your identity before you sign.",
    send: "Request code",
    code: "Code",
    verify: "Verify",
    error: "This step could not be completed. Check the code or try again.",
  },
  fr: {
    title: "Vérifier le code",
    description: "Nous t’enverrons un code par e-mail pour confirmer ton identité avant de signer.",
    send: "Demander un code",
    code: "Code",
    verify: "Vérifier",
    error: "Cette étape a échoué. Vérifiez le code ou réessayez.",
  },
};

export function FirstVisitConsentPreview({
  onClose,
  onSigned,
  locale,
  verification,
}: {
  onClose: () => void;
  onSigned: (signature: FixtureSignature) => void | Promise<void>;
  locale?: string;
  verification?: FixtureVerification;
}) {
  const language = firstVisitLanguage(locale);
  const copy = firstVisitCopy(locale);
  const verifyText = verificationCopy[language];
  const [verified, setVerified] = useState(!verification);
  const [requested, setRequested] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [failed, setFailed] = useState(false);

  async function run(action: () => void | Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setFailed(false);
    try {
      await action();
    } catch {
      setFailed(true);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const canvas = useRef<HTMLCanvasElement>(null);
  const readingArea = useRef<HTMLDivElement>(null);
  const stroke = useRef<{ id: number; point: Point; started?: boolean } | null>(null);
  const [read, setRead] = useState(false);
  const [ink, setInk] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [signed, setSigned] = useState<FixtureSignature | null>(null);
  const lines = useRef<([number, number] | null)[]>([]);
  function normalized(p: Point, node: HTMLCanvasElement): [number, number] {
    return [p.x / node.width, p.y / node.height].map((v) =>
      Math.round(Math.min(1, Math.max(0, v)) * 100)
    ) as [number, number];
  }

  function checkEnd(node: HTMLDivElement) {
    if (node.scrollTop + node.clientHeight >= node.scrollHeight - 2) setRead(true);
  }

  function point(e: PointerEvent<HTMLCanvasElement>): Point {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * e.currentTarget.width) / rect.width,
      y: ((e.clientY - rect.top) * e.currentTarget.height) / rect.height,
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
    if (lines.current.length >= 490) return;
    const from = normalized(active.point, e.currentTarget);
    const to = normalized(next, e.currentTarget);
    if (from[0] === to[0] && from[1] === to[1]) return;
    if (next.x === active.point.x && next.y === active.point.y) return;
    context.strokeStyle = getComputedStyle(e.currentTarget).color;
    context.lineWidth = 3;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(active.point.x, active.point.y);
    context.lineTo(next.x, next.y);
    context.stroke();
    if (!active.started) {
      if (lines.current.length) lines.current.push(null);
      lines.current.push(from);
    }
    lines.current.push(to);
    stroke.current = { id: e.pointerId, point: next, started: true };
    setInk(true);
  }

  function stop(e: PointerEvent<HTMLCanvasElement>) {
    if (stroke.current?.id === e.pointerId) stroke.current = null;
  }

  function clear() {
    const node = canvas.current;
    if (node) node.getContext("2d")?.clearRect(0, 0, node.width, node.height);
    stroke.current = null;
    lines.current = [];
    setInk(false);
  }

  if (verification && !verified) {
    return (
      <Dialog
        key="verification-fixture"
        open
        onOpenChange={(open) => {
          if (!open && !pending.current) onClose();
        }}>
        <DialogContent title={verifyText.title} description={verifyText.description} enableOverflow>
          {requested && (
            <label>
              {verifyText.code}
              <input
                data-testid="fixture-consent-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.currentTarget.value)}
              />
            </label>
          )}
          {failed && <p role="alert">{verifyText.error}</p>}
          <DialogFooter noSticky>
            <Button type="button" color="minimal" disabled={busy} onClick={onClose}>
              {copy.back}
            </Button>
            {!requested ? (
              <Button
                type="button"
                data-testid="fixture-consent-request-code"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await verification.requestCode();
                    setRequested(true);
                  })
                }>
                {verifyText.send}
              </Button>
            ) : (
              <Button
                type="button"
                data-testid="fixture-consent-verify-code"
                disabled={busy || !/^\d{6}$/.test(code)}
                onClick={() =>
                  run(async () => {
                    await verification.verifyCode(code);
                    setCode("");
                    setVerified(true);
                  })
                }>
                {verifyText.verify}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending.current) onClose();
      }}>
      <DialogContent
        title={copy.title}
        description={copy.description}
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
          aria-label={copy.title}
          lang={firstVisitLanguage(locale)}
          data-testid="first-visit-consent-document"
          onScroll={(e) => checkEnd(e.currentTarget)}
          className="text-default border-subtle max-h-[34dvh] space-y-3 overflow-y-auto overscroll-contain rounded-md border p-4 text-sm">
          {copy.lines.map((line) => (
            <p key={line} data-consent-line>
              {line}
            </p>
          ))}
          <p className="font-semibold">{copy.end}</p>
        </div>
        {signed && <p role="status">{copy.signed}</p>}
        {read && !signed && (
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-emphasis text-sm font-medium">{copy.signWith}</p>
              <Button
                type="button"
                color="secondary"
                size="sm"
                StartIcon="trash"
                disabled={!ink}
                data-testid="first-visit-consent-clear"
                onClick={clear}>
                {copy.clear}
              </Button>
            </div>
            <canvas
              ref={canvas}
              data-testid="first-visit-consent-canvas"
              aria-label={copy.signature}
              width={600}
              height={160}
              className="border-subtle bg-default text-emphasis block h-24 w-full touch-none rounded-md border"
              onPointerDown={start}
              onPointerMove={draw}
              onPointerUp={stop}
              onPointerCancel={stop}
              onLostPointerCapture={stop}
            />
            <label className="text-default flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.currentTarget.checked)}
              />
              {copy.accept}
            </label>
          </div>
        )}
        {failed && <p role="alert">{verifyText.error}</p>}
        <DialogFooter noSticky>
          <Button type="button" color="minimal" disabled={busy} onClick={onClose}>
            {copy.back}
          </Button>
          {signed ? (
            <Button type="button" color="primary" loading={busy} disabled>
              {copy.confirm}
            </Button>
          ) : (
            <Button
              type="button"
              color="primary"
              disabled={!read || !ink || !accepted || busy}
              onClick={() => {
                if (!read || !ink || !accepted) return;
                const signature: FixtureSignature = {
                  language: firstVisitLanguage(locale),
                  accepted: true,
                  ink: lines.current.slice(),
                };
                clear();
                setSigned(signature);
                // Archive + book immediately — avoid a second consent confirm screen.
                void run(async () => {
                  try {
                    await onSigned(signature);
                  } catch (error) {
                    setSigned(null);
                    throw error;
                  }
                });
              }}>
              {copy.sign}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
