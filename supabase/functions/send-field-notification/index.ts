const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function buildEmailHtml(params: {
  fieldName: string;
  fieldType: string;
  type: 'approved' | 'rejected';
}): { subject: string; html: string } {
  const { fieldName, fieldType, type } = params;
  const year = new Date().getFullYear();
  const isApproved = type === 'approved';

  const bannerColor = isApproved ? '#16a34a' : '#dc2626';
  const bannerTextColor = isApproved ? '#dcfce7' : '#fee2e2';
  const fieldTypeLabel = fieldType.charAt(0).toUpperCase() + fieldType.slice(1);
  const subject = isApproved
    ? `Custom ${fieldTypeLabel} Approved – ${fieldName}`
    : `Custom ${fieldTypeLabel} Request Not Approved – ${fieldName}`;

  const bodyContent = isApproved
    ? `<p style="margin:0 0 16px;line-height:1.6;">Your request for the custom ${fieldType} <strong>"${fieldName}"</strong> has been approved by the Ministry. It is now available for use in your training requirement submissions.</p>`
    : `<p style="margin:0 0 16px;line-height:1.6;">Unfortunately, your request for the custom ${fieldType} <strong>"${fieldName}"</strong> was not approved by the Ministry.</p>
       <p style="margin:0 0 16px;line-height:1.6;">Please contact the Ministry of Higher Education, Labour and Skills Development directly if you have questions or wish to resubmit your request.</p>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width">
  <title>${subject}</title>
</head>
<body style="margin:0;padding:20px;background:#f8fafc;font-family:Arial,sans-serif;color:#1e293b;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 6px rgba(0,0,0,0.05);">
    <div style="background:${bannerColor};padding:32px;text-align:center;">
      <h1 style="color:#ffffff;margin:0;font-size:20px;font-weight:700;">${isApproved ? 'Custom Field Approved' : 'Custom Field Request Not Approved'}</h1>
      <p style="color:${bannerTextColor};margin:8px 0 0;font-size:13px;">Ministry of Higher Education, Labour and Skills Development</p>
    </div>
    <div style="padding:32px;">
      <p style="margin:0 0 16px;">Dear Organization Representative,</p>
      ${bodyContent}
      <p style="margin:24px 0 0;font-size:13px;color:#64748b;line-height:1.6;">Do not reply to this automated email. Contact the Ministry directly if you have questions.</p>
    </div>
    <div style="background:#f8fafc;padding:20px 32px;text-align:center;border-top:1px solid #e2e8f0;">
      <p style="margin:0;font-size:11px;color:#94a3b8;">© ${year} Ministry of Higher Education, Labour and Skills Development, Maldives</p>
    </div>
  </div>
</body>
</html>`;

  return { subject, html };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    const FROM_EMAIL = Deno.env.get('FROM_EMAIL') ?? 'TNR System <noreply@mohe.gov.mv>';

    if (!RESEND_API_KEY) {
      console.warn('RESEND_API_KEY not configured — skipping email');
      return new Response(JSON.stringify({ skipped: true, reason: 'RESEND_API_KEY not set' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { to, fieldName, fieldType, type } = await req.json() as {
      to: string;
      fieldName: string;
      fieldType: string;
      type: 'approved' | 'rejected';
    };

    const { subject, html } = buildEmailHtml({ fieldName, fieldType, type });

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [to],
        subject,
        html,
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(JSON.stringify(data));

    return new Response(JSON.stringify({ id: data.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('send-field-notification error:', err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
