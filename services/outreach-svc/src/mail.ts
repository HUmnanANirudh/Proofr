import nodemailer, { type Transporter } from "nodemailer";

let transport: Promise<Transporter> | undefined;

/** Ethereal (a fake inbox) by default; a Gmail app password to yourself is optional (D-013). */
function getTransport(): Promise<Transporter> {
  return (transport ??= (async () => {
    if (process.env.MAIL_TRANSPORT === "gmail") {
      return nodemailer.createTransport({
        service: "gmail",
        auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
      });
    }
    const acct = await nodemailer.createTestAccount();
    return nodemailer.createTransport({
      host: acct.smtp.host,
      port: acct.smtp.port,
      secure: acct.smtp.secure,
      auth: { user: acct.user, pass: acct.pass },
    });
  })().catch((e) => {
    transport = undefined; // let the next send retry
    throw e;
  }));
}

export async function sendMail(msg: {
  to: string;
  subject: string;
  text: string;
  attachments?: { filename: string; content: Buffer }[];
}): Promise<{ previewUrl?: string }> {
  const t = await getTransport();
  const info = await t.sendMail({ from: process.env.GMAIL_USER ?? "coldmail@example.com", ...msg });
  const previewUrl = nodemailer.getTestMessageUrl(info);
  return previewUrl ? { previewUrl } : {};
}
