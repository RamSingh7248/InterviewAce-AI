const RESEND_ENDPOINT = 'https://api.resend.com/emails';

export const isEmailDeliveryConfigured = () =>
  Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

export const getClientOrigin = (req) => {
  const requestOrigin = req.get('origin');
  const configuredOrigins = [process.env.CLIENT_ORIGIN, process.env.RENDER_EXTERNAL_URL].filter(Boolean);
  const localOrigins = process.env.NODE_ENV === 'production'
    ? []
    : [
        'http://localhost:5001',
        'http://127.0.0.1:5001',
        'http://localhost:5173',
        'http://127.0.0.1:5173'
      ];

  if (requestOrigin && [...configuredOrigins, ...localOrigins].includes(requestOrigin)) {
    return requestOrigin;
  }

  return process.env.RENDER_EXTERNAL_URL || process.env.CLIENT_ORIGIN || 'http://localhost:5001';
};

export const sendTransactionalEmail = async ({ to, subject, html, text }) => {
  if (!isEmailDeliveryConfigured()) {
    return { delivered: false, reason: 'not_configured' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  let response;
  try {
    response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [to],
        subject,
        html,
        text
      }),
      signal: controller.signal
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Transactional email delivery timed out.');
    }
    throw new Error('Transactional email service is unreachable.');
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    // Do not log the provider response; keep recipient and token out of logs.
    throw new Error(`Transactional email delivery failed (HTTP ${response.status}).`);
  }

  return { delivered: true };
};
