# Viren Patidar — Portfolio

A dark, responsive Next.js portfolio with a private admin area for profile details, projects, and a profile photo. Supabase Auth protects admin access; Supabase Postgres and Storage persist edits and media.

## Run locally

```bash
npm install
cp .env.example .env.local
```

Create a Supabase project, then add its Project URL and anon/public key to `.env.local`. Never use or expose a Supabase service-role key in this app.

In the Supabase SQL Editor, run [`supabase/schema.sql`](./supabase/schema.sql). In **Authentication → Users**, create your admin account. Then run this SQL, replacing the email with the address you used:

```sql
insert into public.admin_users (user_id)
select id from auth.users where email = 'you@example.com'
on conflict (user_id) do nothing;
```

For a single-admin portfolio, disable public sign-ups in **Authentication → Settings** after creating your account.

Start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the portfolio and [http://localhost:3000/admin](http://localhost:3000/admin) to sign in and edit it. If Supabase is not configured, the public page shows starter content and the admin page explains the setup required.

## Deploy to GitHub and Vercel

1. Create an empty GitHub repository (without a README or license file), then from this project folder run:

   ```bash
   git init -b main
   git add .
   git commit -m "Create portfolio site"
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
   git push -u origin main
   ```

   `.env.local` is ignored by Git; only `.env.example` is safe to commit.
2. In Vercel, import that GitHub repository as a new project.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` under **Project Settings → Environment Variables** in Vercel. Add them for Production and Preview as needed.
4. Deploy. The database, admin account, and storage bucket are hosted by Supabase; Vercel hosts the site.

Portfolio edits are saved directly to Supabase, so they appear on the deployed site without a code change or redeploy. Keep RLS enabled and never put private keys in the browser or repository.
