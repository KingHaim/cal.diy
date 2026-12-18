import process from "node:process";
import { serverConfig } from "@calcom/lib/serverConfig";
import { createTransport } from "nodemailer";

const copy = {
  es: {
    subject: "Código de verificación de Booking Fisio",
    lead: "Tu código de verificación es:",
    ignore: "Si no has pedido este código, ignora el mensaje.",
  },
  en: {
    subject: "Booking Fisio verification code",
    lead: "Your verification code is:",
    ignore: "If you did not request this code, ignore this message.",
  },
  fr: {
    subject: "Code de vérification Booking Fisio",
    lead: "Votre code de vérification est :",
    ignore: "Si vous n’avez pas demandé ce code, ignorez ce message.",
  },
};

type Message = {
  // Resolved from an authorized testing draft by the server, not from a browser form.
  recipient: string;
  draftCode: string;
  language: keyof typeof copy;
};

/**
 * Uses Booking Fisio's configured SMTP transport. Deliberately not mounted on
 * any route. The app-wide feature stays disabled until preproduction is verified.
 * Accepts a code generated for one draft and does not use a booking/login TOTP.
 */
export async function deliverConsentVerificationInStaging(message: Message): Promise<void> {
  const recipient = message.recipient.trim();
  const allowed = process.env.CONSENT_STAGING_MAILBOX?.trim();
  if (
    process.env.CONSENT_STAGING_DELIVERY !== "allowlisted-test" ||
    !allowed ||
    recipient !== allowed ||
    !/^[^\s<>,@]+@[^\s<>,@]+\.[^\s<>,@]+$/.test(recipient)
  ) {
    throw new Error("Consent test delivery unavailable");
  }
  if (!/^\d{6}$/.test(message.draftCode) || !Object.hasOwn(copy, message.language) || !serverConfig.from) {
    throw new Error("Invalid consent verification delivery request");
  }
  const text = copy[message.language];
  const mailer = createTransport(serverConfig.transport);
  try {
    const result = await mailer.sendMail({
      from: serverConfig.from,
      to: recipient,
      subject: text.subject,
      text: text.lead + "\n\n" + message.draftCode + "\n\n" + text.ignore,
    });
    const accepted = (result.accepted || []).map((address) =>
      typeof address === "string" ? address : address.address
    );
    if (
      !accepted.some((address) => address.toLowerCase() === recipient.toLowerCase()) ||
      result.rejected?.length
    )
      throw new Error("SMTP did not accept the message");
  } catch {
    // Don't report addresses, codes, SMTP response, or credentials to a caller.
    throw new Error("Consent test delivery failed");
  } finally {
    mailer.close();
  }
}
