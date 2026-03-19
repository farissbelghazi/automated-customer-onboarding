function findMatch(text, patterns) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  return null;
}

export class EmailCaseExtractor {
  extract(payload) {
    const subject = payload.subject ?? "";
    const body = payload.body ?? "";
    const combined = `${subject}\n${body}`;

    const customerName =
      payload.customerName ??
      findMatch(combined, [
        /Customer Name:\s*([^\r\n]+)/i,
        /Customer:\s*([^\r\n]+)/i,
        /Name:\s*([^\r\n]+)/i
      ]);

    if (!customerName) {
      throw new Error("Could not determine customerName from email payload");
    }

    const customerCode =
      payload.customerCode ??
      findMatch(combined, [
        /Customer Code:\s*([^\r\n]+)/i,
        /Code:\s*([^\r\n]+)/i
      ]);

    const targetGoLiveDate =
      payload.targetGoLiveDate ??
      findMatch(combined, [
        /Target Go-Live Date:\s*([^\r\n]+)/i,
        /Go-Live Date:\s*([^\r\n]+)/i
      ]);

    return {
      customerName,
      customerCode,
      targetGoLiveDate: targetGoLiveDate ? new Date(targetGoLiveDate).toISOString() : null,
      source: {
        subject,
        from: payload.from ?? null,
        receivedAt: payload.receivedAt ?? null
      }
    };
  }
}
