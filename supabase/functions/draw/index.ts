
import { client, reply, preflight } from '../_shared/http.ts';

Deno.serve(async req => {
  const pre = preflight(req);
  if (pre) return pre;

  if (req.method !== 'POST') {
    return reply({ error: 'Method not allowed' }, 405);
  }

  try {
    const { invite_code, organizer_token } = await req.json();

    if (
      typeof invite_code !== 'string' ||
      typeof organizer_token !== 'string' ||
      organizer_token.length < 40
    ) {
      return reply({ error: 'Organizer verification required' }, 401);
    }

    const db = client();

    const { data: group, error: groupError } = await db
      .from('groups')
      .select('id, status, organizer_token')
      .eq('invite_code', invite_code)
      .single();

    if (groupError || !group) {
      return reply({ error: 'Group not found' }, 404);
    }

    if (group.organizer_token !== organizer_token) {
      return reply({ error: 'Only the organizer can start the draw' }, 403);
    }

    if (group.status !== 'collecting') {
      return reply({ error: 'This group has already drawn' }, 409);
    }

    const { data: people, error: peopleError } = await db
      .from('participants')
      .select('id')
      .eq('group_id', group.id);

    if (peopleError) throw peopleError;

    if (!people || people.length < 3) {
      return reply({ error: 'At least 3 participants required' }, 400);
    }

    // Sattolo's algorithm: creates a cycle with no self-assignments.
    const shuffled = [...people];

    for (let i = shuffled.length - 1; i > 0; i--) {
      const random = new Uint32Array(1);
      crypto.getRandomValues(random);
      const j = random[0] % i;

      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const assignments = people.map((person, i) => ({
      participant_id: person.id,
      friend_id: shuffled[i].id
    }));

    const { error: insertError } = await db
      .from('assignments')
      .insert(assignments);

    if (insertError) throw insertError;

    const { error: updateError } = await db
      .from('groups')
      .update({ status: 'drawn' })
      .eq('id', group.id)
      .eq('status', 'collecting');

    if (updateError) {
      await db.from('assignments')
        .delete()
        .in('participant_id', people.map(p => p.id));

      throw updateError;
    }

    return reply({
      success: true,
      message: 'The secret draw is complete.'
    });

  } catch (error) {
    console.error(error);
    return reply({ error: 'Unable to complete draw' }, 500);
  }
});
