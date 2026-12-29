const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";
const PUBLIC_WEB3FORMS_KEY = process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY ?? "";

export interface Message {
  name: string;
  email: string;
  subject: string;
  message: string;
  botcheck: boolean;
}

/** Emails through Web3Forms from the browser, then notifies Telegram through /api/contact. */
export async function sendMessage(input: Message): Promise<{ ok: boolean; error?: string }> {
  try {
    let key = PUBLIC_WEB3FORMS_KEY;
    if (!key) {
      const res = await fetch("/api/contact", { cache: "no-store" });
      if (res.ok) {
        const config = await res.json().catch(() => ({}));
        key = typeof config.web3formsKey === "string" ? config.web3formsKey.trim() : "";
      }
    }

    let mailed = false;
    let mailError = "";
    if (key) {
      const form = new FormData();
      form.append("access_key", key);
      form.append("name", input.name);
      form.append("email", input.email);
      form.append("subject", `[From Arin's Portfolio] ${input.subject} — ${input.name}`);
      form.append("from_name", "Arin's Portfolio");
      form.append("message", input.message);
      const res = await fetch(WEB3FORMS_ENDPOINT, { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      mailed = Boolean(res.ok && data.success);
      if (!mailed) mailError = data.message || "The email could not be delivered.";
    }

    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ ...input, skipWeb3Forms: Boolean(key) }),
    });
    const data = await res.json().catch(() => ({}));
    const notified = Boolean(res.ok && data.success);

    if (key && !mailed) return { ok: false, error: mailError };
    if (mailed || notified) return { ok: true };
    return { ok: false, error: data.message };
  } catch {
    return { ok: false, error: "No connection." };
  }
}
