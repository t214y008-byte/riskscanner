import tls from "tls";

export interface SSLInfo {
  valid: boolean;
  issuer: string;
  subject: string;
  type: "ev" | "ov" | "dv" | "invalid";
  expires: string | null;
  daysUntilExpiry: number | null;
  protocol: string | null;
}

export async function checkSSL(domain: string): Promise<SSLInfo> {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      socket.destroy();
      resolve({ valid: false, issuer: "", subject: "", type: "invalid", expires: null, daysUntilExpiry: null, protocol: null });
    }, 6000);

    const socket = tls.connect(443, domain, { servername: domain, rejectUnauthorized: false }, () => {
      clearTimeout(timeout);
      try {
        const cert = socket.getPeerCertificate(false);
        const authorized = socket.authorized;
        const protocol = socket.getProtocol() || null;

        if (!cert || !cert.subject) {
          socket.end();
          return resolve({ valid: false, issuer: "", subject: "", type: "invalid", expires: null, daysUntilExpiry: null, protocol });
        }

        const rawIssuer = cert.issuer?.O || cert.issuer?.CN || "";
        const issuer = Array.isArray(rawIssuer) ? rawIssuer[0] : rawIssuer;
        const rawSubject = cert.subject?.CN || "";
        const subject = Array.isArray(rawSubject) ? rawSubject[0] : rawSubject;
        const expires = cert.valid_to || null;

        let daysUntilExpiry: number | null = null;
        if (expires) {
          daysUntilExpiry = Math.floor((new Date(expires).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        }

        // EV判定: subject.serialNumber が存在 + subject.O が存在
        // OV判定: subject.O が存在
        // DV判定: それ以外
        let type: SSLInfo["type"] = "dv";
        if (!authorized || (daysUntilExpiry !== null && daysUntilExpiry < 0)) {
          type = "invalid";
        } else if (cert.subject?.serialNumber && (cert.subject?.O || cert.issuer?.O)) {
          type = "ev";
        } else if (cert.subject?.O) {
          type = "ov";
        }

        socket.end();
        resolve({
          valid: authorized && (daysUntilExpiry === null || daysUntilExpiry > 0),
          issuer,
          subject,
          type,
          expires,
          daysUntilExpiry,
          protocol,
        });
      } catch {
        socket.end();
        resolve({ valid: false, issuer: "", subject: "", type: "invalid", expires: null, daysUntilExpiry: null, protocol: null });
      }
    });

    socket.on("error", () => {
      clearTimeout(timeout);
      resolve({ valid: false, issuer: "", subject: "", type: "invalid", expires: null, daysUntilExpiry: null, protocol: null });
    });
  });
}
