
import { client, reply, preflight } from '../_shared/http.ts';

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;

  if (req.method !== 'POST') {
    return reply({ error: 'Method not allowed' }, 405);
  }

  try {
    const { invite_code, name, email } = await req.json();

    if (
      !invite_code ||
      !String(name || '').trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''))
    ) {
      return reply({ error: 'Invalid details' }, 400);
    }

    const db = client();

    const { data: g, error: ge } = await db
      .from('groups')
      .select('id')
      .eq('invite_code', invite_code)
      .single();

    if (ge || !g) {
      return reply({ error: 'Invitation not found' }, 404);
    }

    // Participants can request reveal links after the draw.
    const { data: p, error: pe } = await db
      .from('participants')
      .select('id, reveal_token, name')
      .eq('group_id', g.id)
      .eq('email', String(email).trim().toLowerCase())
      .single();

    if (
      pe ||
      !p ||
      p.name.toLowerCase() !== String(name).trim().toLowerCase()
    ) {
      return reply({
        error: 'Name and email do not match the organizer list'
      }, 404);
    }

    const origin =
      Deno.env.get('PUBLIC_SITE_URL') ||
      req.headers.get('origin') ||
      '';

    const baseUrl = origin.replace(/\/+$/, '');

    return reply({
      reveal_url: `${baseUrl}/?reveal=${p.reveal_token}`,
    });
  } catch (e) {
    console.error(e);
    return reply({ error: 'Unable to join group' }, 500);
  }
});
