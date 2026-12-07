# Christmas Friend 🎄

A Secret Santa / Christmas Friend website with a responsive HTML/CSS/JavaScript frontend, GitHub Pages hosting, and Supabase Edge Functions for private assignments.

## Features
- Create a group and add participants with name and email.
- Organizer can start one draw from the group creation screen.
- Join through an invitation link.
- Each person receives a personal reveal URL and must verify their registered email.
- Random one-to-one assignment; nobody is assigned themselves.
- Assignments are never fetched directly by browser clients.

## 1. Supabase setup
1. Create a project at https://supabase.com/dashboard.
2. Open **SQL Editor** and run `supabase/schema.sql`.
3. In **Project Settings → API**, copy the Project URL and anon/publishable key.
4. Update `config.js` with those two values. The anon key is browser-safe when RLS is correctly configured. Never put the service-role key in `config.js` or GitHub.

## 2. Deploy the Edge Functions
Install the Supabase CLI, then run these commands from the project folder:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
supabase secrets set PUBLIC_SITE_URL=https://Core140-jo.github.io/christmas-friend
supabase functions deploy create-group
supabase functions deploy join-group
supabase functions deploy draw
supabase functions deploy reveal
```

Supabase provides `SUPABASE_URL` to deployed functions. `SUPABASE_SERVICE_ROLE_KEY` is a secret used only inside Edge Functions.

## 3. Publish with GitHub Pages
1. Push/upload the contents of this folder to the root of `Core140-jo/christmas-friend` on the `main` branch.
2. Open **Settings → Pages** in the repository.
3. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/(root)`, then Save.
4. Visit https://Core140-jo.github.io/christmas-friend/ after GitHub Pages finishes deploying.

## 4. Organizer and participant flow
- Organizer creates the group and is automatically included as a participant. Add at least two other people (three people total).
- The organizer shares the invitation URL.
- Participants open the link and enter the name/email the organizer recorded. This returns a personal reveal link; save it.
- When everyone is ready, organizer clicks **Start the secret draw**. This is a one-time operation.
- Everyone opens their private reveal URL and enters their registered email.

## Security notes
- Row Level Security is enabled and no public policies are created.
- Browser code uses only the anon/publishable key.
- The service-role key stays in Edge Function secrets.
- Reveal checks both an unguessable personal token and the participant's registered email.
- The draw function validates a participant email as organizer identity. For stronger organizer authentication, use Supabase Auth and bind group creation to an authenticated user ID before using this with sensitive data.
- The app does not send email automatically. Organizer shares the invite URL manually, and each participant saves their own reveal URL.
- Avoid putting real email addresses into public screenshots or issues. Review privacy/security before production use.

## Local preview
Run a static server from this folder, for example:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.
