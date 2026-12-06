import { connect } from "node:net";

export type ProbeResult = "accepted" | "rejected" | "unknown" | "unreachable";

/** RCPT TO reply -> result. 4xx (greylisting, rate limits) proves nothing either way. */
export function classify(code: number): ProbeResult {
  if (code === 250 || code === 251) return "accepted";
  if (code >= 550 && code <= 553) return "rejected";
  return "unknown";
}

export function providerFromMx(mx: string): "google" | "microsoft" | "other" {
  if (/google(mail)?\.com\.?$/i.test(mx)) return "google";
  if (/outlook\.com\.?$|protection\.outlook\.com\.?$/i.test(mx)) return "microsoft";
  return "other";
}

/** SMTP handshake up to RCPT TO, then QUIT. Never sends DATA, so no mail is ever delivered. */
export function probe(mx: string, address: string, timeoutMs = 8000): Promise<ProbeResult> {
  return new Promise((resolve) => {
    const sock = connect(25, mx);
    let buf = "";
    let step = 0;
    const done = (r: ProbeResult) => {
      sock.destroy();
      resolve(r);
    };
    sock.setTimeout(timeoutMs, () => done(step === 0 ? "unreachable" : "unknown"));
    sock.on("error", () => done(step === 0 ? "unreachable" : "unknown"));
    sock.on("data", (d) => {
      buf += d.toString();
      const lines = buf.split("\r\n");
      const last = lines[lines.length - 2];
      if (!last || last[3] === "-") return; // multi-line reply not finished
      buf = "";
      const code = Number(last.slice(0, 3));
      if (step === 0) {
        if (code !== 220) return done("unreachable");
        sock.write("EHLO probe.local\r\n");
        step = 1;
      } else if (step === 1) {
        sock.write("MAIL FROM:<probe@probe.local>\r\n");
        step = 2;
      } else if (step === 2) {
        sock.write(`RCPT TO:<${address}>\r\n`);
        step = 3;
      } else {
        sock.write("QUIT\r\n");
        done(classify(code));
      }
    });
  });
}
