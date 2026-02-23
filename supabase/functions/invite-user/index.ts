import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function buildInviteEmailHtml(params: {
  fullName: string;
  email: string;
  password?: string;
  loginUrl: string;
  roleName: string;
}): string {
  const { fullName, email, password, loginUrl, roleName } = params;
  const year = new Date().getFullYear();

  const credentialsBlock = password
    ? `
      <div style="background:#f1f5f9;border-radius:8px;padding:16px 20px;margin:24px 0;border-left:4px solid #4f46e5;">
        <p style="margin:0 0 12px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;font-weight:600;">Your Login Credentials</p>
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:4px 0;font-size:13px;color:#64748b;width:80px;">Email</td>
            <td style="padding:4px 0;font-size:13px;color:#1e293b;font-weight:500;">${email}</td>
          </tr>
          <tr>
            <td style="padding:4px 0;font-size:13px;color:#64748b;">Password</td>
            <td style="padding:4px 0;font-size:14px;color:#1e293b;font-weight:700;font-family:monospace;letter-spacing:2px;">${password}</td>
          </tr>
        </table>
        <p style="margin:12px 0 0;font-size:12px;color:#94a3b8;">Please change your password after your first login.</p>
      </div>`
    : `
      <div style="background:#f1f5f9;border-radius:8px;padding:16px 20px;margin:24px 0;border-left:4px solid #4f46e5;">
        <p style="margin:0 0 4px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;font-weight:600;">Your Login Email</p>
        <p style="margin:0;font-size:14px;color:#1e293b;font-weight:500;">${email}</p>
        <p style="margin:10px 0 0;font-size:12px;color:#94a3b8;">Use the button below to set your password and access the portal.</p>
      </div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width">
  <title>You've been invited to Hunaru Vani</title>
</head>
<body style="margin:0;padding:20px;background:#f8fafc;font-family:Arial,sans-serif;color:#1e293b;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 6px rgba(0,0,0,0.05);">
    <div style="background:#4f46e5;padding:32px;text-align:center;">
      <h1 style="color:#ffffff;margin:0;font-size:20px;font-weight:700;">You've Been Invited</h1>
      <p style="color:#c7d2fe;margin:8px 0 0;font-size:13px;">Hunaru Vani – TNR Administration Portal</p>
    </div>
    <div style="padding:32px;">
      <p style="margin:0 0 16px;">Dear <strong>${fullName}</strong>,</p>
      <p style="margin:0 0 16px;line-height:1.6;">You have been invited to access the <strong>Hunaru Vani</strong> administration portal for the Ministry of Higher Education, Labour and Skills Development. Your account has been created with the role of <strong>${roleName}</strong>.</p>
      ${credentialsBlock}
      <div style="text-align:center;margin:28px 0;">
        <a href="${loginUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 32px;border-radius:8px;font-size:14px;font-weight:600;">Access the Portal</a>
      </div>
      <p style="margin:24px 0 0;font-size:13px;color:#64748b;line-height:1.6;">If you did not expect this invitation, please ignore this email or contact your system administrator.</p>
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
    const FROM_EMAIL = Deno.env.get('FROM_EMAIL') ?? 'Hunaru Vani <noreply@mohe.gov.mv>';
    const ADMIN_PORTAL_URL = Deno.env.get('ADMIN_PORTAL_URL') ?? 'https://hunaru-vani.vercel.app';

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const { full_name, email, role_id, password } = await req.json() as {
      full_name: string;
      email: string;
      role_id: string;
      password?: string;
    };

    // Resolve role name for the email
    const { data: roleData } = await supabaseAdmin
      .from('roles')
      .select('name')
      .eq('id', role_id)
      .single();
    const roleName = roleData?.name ?? 'Staff';

    // Generate a random password if none provided
    const finalPassword = password?.trim()
      ? password.trim()
      : Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-4).toUpperCase() + '!';

    // Check if this email already exists in auth
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const existingAuthUser = existingUsers?.users.find(u => u.email === email);

    let userId: string;

    if (existingAuthUser) {
      // Check if they already have an admin profile
      const { data: existingProfile } = await supabaseAdmin
        .from('profiles')
        .select('id, role_id')
        .eq('id', existingAuthUser.id)
        .maybeSingle();

      if (existingProfile?.role_id) {
        return new Response(JSON.stringify({ error: 'This email is already registered as an admin user.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // They are a public portal user — set their password and promote to admin
      const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(existingAuthUser.id, {
        password: finalPassword,
        email_confirm: true,
        user_metadata: { full_name },
      });
      if (updateError) throw updateError;

      userId = existingAuthUser.id;
    } else {
      // Brand new user — create auth account
      const { data: userData, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: finalPassword,
        email_confirm: true,
        user_metadata: { full_name },
      });
      if (createError) throw createError;
      userId = userData.user.id;
    }

    // Upsert profile
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert({ id: userId, full_name, role_id, email }, { onConflict: 'id' });
    if (profileError) throw profileError;

    // Send invitation email via Resend
    if (RESEND_API_KEY) {
      const html = buildInviteEmailHtml({
        fullName: full_name,
        email,
        password: finalPassword,
        loginUrl: ADMIN_PORTAL_URL,
        roleName,
      });

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: FROM_EMAIL,
          to: [email],
          subject: `You've been invited to Hunaru Vani`,
          html,
        }),
      });

      const emailData = await res.json();
      if (!res.ok) console.error('Resend error:', emailData);
    } else {
      console.warn('RESEND_API_KEY not set — skipping invitation email');
    }

    return new Response(JSON.stringify({ id: userId, email }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('invite-user error:', err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
