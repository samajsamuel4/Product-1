/**
 * Email delivery: Resend when RESEND_API_KEY is set; otherwise mock (logged, not sent).
 */

type SendArgs = {
  to: string
  subject: string
  html: string
  text?: string
  attachments?: { filename: string; content: Buffer; contentType?: string }[]
}

export type SendResult =
  | { ok: true; mocked: false; id: string }
  | { ok: true; mocked: true; id: string }
  | { ok: false; error: string }

export async function sendEmail(args: SendArgs): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? ''
  const from = process.env.EMAIL_FROM?.trim() || 'Invoice Copilot <onboarding@resend.dev>'

  if (!apiKey) {
    // Hosted/production must not silently "succeed" without delivery.
    if (process.env.DATABASE_URL?.trim()) {
      return { ok: false, error: 'email_unavailable' }
    }
    console.info('[email:mock]', {
      to: args.to,
      subject: args.subject,
      attachments: args.attachments?.map((a) => a.filename),
    })
    return { ok: true, mocked: true, id: `mock_${Date.now()}` }
  }

  try {
    const body: Record<string, unknown> = {
      from,
      to: [args.to],
      subject: args.subject,
      html: args.html,
      text: args.text,
    }
    if (args.attachments?.length) {
      body.attachments = args.attachments.map((a) => ({
        filename: a.filename,
        content: a.content.toString('base64'),
      }))
    }
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    const data = (await res.json()) as { id?: string; message?: string }
    if (!res.ok) {
      return { ok: false, error: data.message || 'send_failed' }
    }
    return { ok: true, mocked: false, id: data.id || 'sent' }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'send_failed' }
  }
}
