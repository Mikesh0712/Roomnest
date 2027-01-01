/**
 * Production Notification Dispatcher
 * Supports Resend Email REST API and MSG91 / Twilio SMS REST APIs via native fetch
 * without adding bloated third-party SDK dependencies.
 */

export const isDeliveryGatewayConfigured = () =>
  Boolean(
    process.env.RESEND_API_KEY ||
    process.env.MSG91_AUTH_KEY ||
    (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM)
  );

export async function dispatchVerificationCode({ channel, recipient, code, purpose = 'Verification' }) {
  // 1. Email via Resend API
  if (channel === 'email' && process.env.RESEND_API_KEY) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || 'RoomNest Security <no-reply@roomnest.in>',
          to: [recipient],
          subject: `RoomNest ${purpose} Code: ${code}`,
          text: `Your RoomNest 6-digit ${purpose.toLowerCase()} code is ${code}. It expires in 10 minutes. Do not share this code with anyone.`
        })
      });
      return { delivered: res.ok, provider: 'resend' };
    } catch (err) {
      return { delivered: false, provider: 'resend', error: err.message };
    }
  }

  // 2. SMS via MSG91 API
  if (channel === 'sms' && process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID) {
    try {
      const digits = String(recipient).replace(/\D/g, '');
      const mobile = digits.length === 10 ? `91${digits}` : digits;
      const res = await fetch('https://control.msg91.com/api/v5/flow/', {
        method: 'POST',
        headers: {
          authkey: process.env.MSG91_AUTH_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          template_id: process.env.MSG91_TEMPLATE_ID,
          recipients: [{ mobiles: mobile, otp: code }]
        })
      });
      return { delivered: res.ok, provider: 'msg91' };
    } catch (err) {
      return { delivered: false, provider: 'msg91', error: err.message };
    }
  }

  // 3. SMS via Twilio REST API
  if (
    channel === 'sms' &&
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_FROM
  ) {
    try {
      const digits = String(recipient).replace(/\D/g, '');
      const to = digits.length === 10 ? `+91${digits}` : `+${digits}`;
      const auth = Buffer.from(
        `${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`
      ).toString('base64');
      const form = new URLSearchParams({
        To: to,
        From: process.env.TWILIO_FROM,
        Body: `RoomNest ${purpose} Code: ${code}. Valid for 10 mins.`
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: form.toString()
        }
      );
      return { delivered: res.ok, provider: 'twilio' };
    } catch (err) {
      return { delivered: false, provider: 'twilio', error: err.message };
    }
  }

  return { delivered: false, provider: 'none' };
}
