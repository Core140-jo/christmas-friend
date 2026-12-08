
import { client, reply, preflight } from '../_shared/http.ts';

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;

  if (req.method !== 'POST') {
    return reply({ error: 'Method not allowed' }, 405);
  }

  try {
    const { group_name, participants } = await req.json();

    // Validate group name
    if (
      typeof group_name !== 'string' ||
      !group_name.trim() ||
      group_name.length > 60
    ) {
      return reply({ error: 'Invalid group name' }, 400);
    }

    // Validate participant count
    if (
      !Array.isArray(participants) ||
      participants.length < 3 ||
      participants.length > 100
    ) {
      return reply({ error: 'A group needs 3–100 people' }, 400);
    }

    // Clean participant details
    const clean = participants.map((p: any) => ({
      name: String(p.name || '').trim(),
      email: String(p.email || '').trim().toLowerCase(),
    }));

    // Validate names and emails
    if (
      clean.some(
        (p: any) =>
          !p.name ||
          p.name.length > 60 ||
          !/^\S+@\S+\.\S+$/.test(p.email)
      )
    ) {
      return reply(
        { error: 'Every participant needs a name and valid email' },
        400
      );
    }

    // Check duplicate emails
    if (new Set(clean.map((p: any) => p.email)).size !== clean.length) {
      return reply({ error: 'Emails must be unique' }, 400);
    }

    // First participant is the organizer
    const organizer = clean[0];

    // Generate a secure private organizer token
    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);

    const organizer_token = Array.from(randomBytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    const db = client();

    // Create group with organizer details and token
    const { data: g, error: ge } = await db
      .from('groups')
      .insert({
        name: group_name.trim(),
        organizer_email: organizer.email,
        organizer_token,
      })
      .select('id, invite_code')
      .single();

    if (ge) throw ge;

    // Add all participants
    const { error: pe } = await db
      .from('participants')
      .insert(
        clean.map((p: any) => ({
          ...p,
          group_id: g.id,
        }))
      );

    // Roll back group if participant insertion fails
    if (pe) {
      await db.from('groups').delete().eq('id', g.id);
      throw pe;
    }

    const origin =
      Deno.env.get('PUBLIC_SITE_URL') ||
      req.headers.get('origin') ||
      '';

    const baseUrl = origin.replace(/\/+$/, '');

    return reply({
      invite_code: g.invite_code,
      invite_url: `${baseUrl}/?invite=${g.invite_code}`,
      organizer_token,
    });
  } catch (e) {
    console.error(e);
    return reply({ error: 'Unable to create group' }, 500);
  }
});
