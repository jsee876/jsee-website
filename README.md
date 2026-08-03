# JSEE Supabase + Netlify Site

This version removes the Express backend entirely.

It uses:

- React + Vite + Tailwind
- Supabase Auth for admin login
- Supabase Database for member profiles
- Supabase Storage for member photos
- Netlify Forms for the Join Society form and email notifications
- Netlify hosting for the website

## 1. Create a Supabase project

Go to Supabase and create a new project.

Then go to:

```text
Project Settings → API
```

Copy:

```text
Project URL
anon public key
```

## 2. Create the database and storage bucket

In Supabase, go to:

```text
SQL Editor → New Query
```

Paste the contents of:

```text
supabase/schema.sql
```

Click Run.

This creates:

- `members` table
- public read access for members
- authenticated write access for admins
- `member-photos` storage bucket
- 200 sample members

## 3. Create the admin user

In Supabase, go to:

```text
Authentication → Users → Add user
```

Create an admin email/password.

Only people with a Supabase Auth account can add, edit, or delete members.

## 4. Local setup

Create `.env`:

```bash
cp .env.example .env
```

Edit `.env`:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

Install and run:

```bash
npm install
npm run dev
```

Open:

```text
http://localhost:5173
```

Admin:

```text
http://localhost:5173/admin
```

## 5. Deploy to Netlify

Push this project to GitHub.

In Netlify:

```text
Add new site → Import from GitHub
```

Use:

```text
Build command: npm run build
Publish directory: dist
```

Add environment variables in Netlify:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

Deploy.

## 6. Enable Join Society email notifications

The Join Society form uses Netlify Forms.

After the first successful deploy, go to Netlify:

```text
Site configuration → Forms
```

You should see:

```text
join-society
```

Then set email notifications:

```text
Forms → Form notifications → Add notification → Email notification
```

Enter the email address that should receive Join Society submissions.

## 7. Update SEO terms

SEO terms are in:

```text
index.html
```

Look for:

```html
<meta name="keywords" ... />
```

Also update this once the real domain is known:

```html
<link rel="canonical" href="https://www.jsee.org/" />
```

## Important security note

This setup allows any authenticated Supabase user in your project to edit members.

For a small nonprofit site, that is usually fine if you only create accounts for trusted admins.

If you want stricter role-based permissions later, add an `admin_profiles` table and update the Row Level Security policies to check that table.

## Add Member behavior

The Admin `Add Member` button now opens a blank member form without creating a database row.
The member is inserted into Supabase only after `Save New Member` is clicked. Blank certification
dates are stored as SQL `NULL`, preventing PostgreSQL date parsing errors.
