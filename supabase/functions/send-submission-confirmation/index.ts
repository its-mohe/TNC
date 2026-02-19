const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Requirement {
  specialization?: string;
  detailedField: string;
  targetGroup: string;
  traineeCount: number;
  preferredYears: string[];
}

function buildEmailHtml(params: {
  orgName: string;
  submissionId: string;
  cycleName: string;
  contactName: string;
  requirements: Requirement[];
}): string {
  const { orgName, submissionId, cycleName, contactName, requirements } = params;
  const refId = submissionId.split('-')[0].toUpperCase();
  const year = new Date().getFullYear();

  const reqRows = requirements.map((r, i) => `
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:10px 12px;font-size:13px;color:#64748b;">${i + 1}</td>
      <td style="padding:10px 12px;font-size:13px;color:#1e293b;">${r.specialization || r.detailedField}</td>
      <td style="padding:10px 12px;font-size:13px;color:#1e293b;">${r.detailedField}</td>
      <td style="padding:10px 12px;font-size:13px;color:#1e293b;">${r.traineeCount}</td>
      <td style="padding:10px 12px;font-size:13px;color:#1e293b;">${r.preferredYears.join(', ')}</td>
    </tr>`).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width">
  <title>Submission Confirmed</title>
</head>
<body style="margin:0;padding:20px;background:#f8fafc;font-family:Arial,sans-serif;color:#1e293b;">
  <div style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 6px rgba(0,0,0,0.05);">
    <div style="background:#4f46e5;padding:32px;text-align:center;">
      <h1 style="color:#ffffff;margin:0;font-size:20px;font-weight:700;">Training Needs Submission Confirmed</h1>
      <p style="color:#c7d2fe;margin:8px 0 0;font-size:13px;">Ministry of Higher Education, Labour and Skills Development</p>
    </div>
    <div style="padding:32px;">
      <p style="margin:0 0 16px;">Dear <strong>${contactName}</strong>,</p>
      <p style="margin:0 0 16px;line-height:1.6;">Your training needs submission on behalf of <strong>${orgName}</strong> has been successfully received for the <strong>${cycleName}</strong> cycle. Please retain this email for your records.</p>
      <div style="background:#f1f5f9;border-radius:8px;padding:16px 20px;margin:24px 0;border-left:4px solid #4f46e5;">
        <p style="margin:0 0 4px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;">Submission Reference</p>
        <p style="margin:0;font-size:18px;font-weight:700;font-family:monospace;color:#4f46e5;">${refId}</p>
      </div>
      <h3 style="font-size:15px;margin:0 0 12px;color:#1e293b;">Requirements Submitted (${requirements.length})</h3>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
        <thead>
          <tr style="background:#f8fafc;">
            <th style="padding:10px 12px;text-align:left;font-size:11px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #e2e8f0;">#</th>
            <th style="padding:10px 12px;text-align:left;font-size:11px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #e2e8f0;">Specialization</th>
            <th style="padding:10px 12px;text-align:left;font-size:11px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #e2e8f0;">Training Field</th>
            <th style="padding:10px 12px;text-align:left;font-size:11px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #e2e8f0;">Trainees</th>
            <th style="padding:10px 12px;text-align:left;font-size:11px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #e2e8f0;">Year(s)</th>
          </tr>
        </thead>
        <tbody>${reqRows}</tbody>
      </table>
      <p style="margin:24px 0 0;font-size:13px;color:#64748b;line-height:1.6;">If you have questions or need to make corrections, please contact the Ministry directly. Do not reply to this email.</p>
    </div>
    <div style="background:#f8fafc;padding:20px 32px;text-align:center;border-top:1px solid #e2e8f0;">
      <p style="margin:0;font-size:11px;color:#94a3b8;">© ${year} Ministry of Higher Education, Labour and Skills Development, Maldives</p>
    </div>
  </div>
</body>
</html>`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    const FROM_EMAIL = Deno.env.get('FROM_EMAIL') ?? 'TNR System <noreply@higher.edu.mv>';

    if (!RESEND_API_KEY) {
      console.warn('RESEND_API_KEY not configured — skipping email');
      return new Response(JSON.stringify({ skipped: true, reason: 'RESEND_API_KEY not set' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { to, orgName, submissionId, cycleName, contactName, requirements } = await req.json();
    const html = buildEmailHtml({ orgName, submissionId, cycleName, contactName, requirements });

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [to],
        subject: `Submission Confirmed – ${cycleName}`,
        html,
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(JSON.stringify(data));

    return new Response(JSON.stringify({ id: data.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('send-submission-confirmation error:', err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
