# Cocorodeids website

A static site (`public/`) on Vercel. Supabase provides the database and emailed sign-in links. There is no build step.

## 1. Supabase
1. Create a project. Choose a region that suits your privacy obligations, such as the EU or UK.
2. **SQL Editor**: paste `supabase/migrations/20261230120000_cocorodeids.sql` and run it once.
3. Add each staff member, in lower case: `insert into private.staff values ('you@yourdomain.com');`
4. **Project Settings > API**: copy the project URL and the **publishable** (or `anon`) key into `public/js/config.js`. These two are safe to commit. The secret / `service_role` key is not: never put it in this project.
5. **Authentication**:
   - Set the Site URL to your live address, and add `https://YOUR-DOMAIN/portal.html` to the redirect URLs.
   - Keep **Confirm email** on. Customers see requests that match their email address, so this setting protects their data.
   - Set up custom SMTP. Supabase's built-in email is for testing only and will not reliably reach customers.

## 2. GitHub
The first commit is already made. Create an empty **private** repository on GitHub (no README or licence), then in this folder:

    git remote add origin https://github.com/YOUR-NAME/cocorodeids.git
    git push -u origin main

## 3. Vercel
Import the repository and deploy. `vercel.json` already sets the output folder and security headers. Each push to `main` deploys again.
If you use a custom Supabase domain, add it to `connect-src` in `vercel.json`.

## Running it day to day
Staff sign in at `/portal.html` like customers do, and see every request, post updates and publish reviews.
New requests do not trigger an email, so check the portal, or add a Supabase database webhook on `private.requests`.

## Before launch
- Fill in the contact and company details in `public/js/config.js`.
- Have a lawyer review `public/legal.html`, and add terms of service (including cancellation rights) and how long you keep data.
- The form allows five requests per email address per hour. If it attracts spam, add a CAPTCHA such as Cloudflare Turnstile.

## Credits
three.js (MIT), supabase-js (MIT), flag-icons (MIT), Natural Earth (public domain), Marcellus and Figtree (SIL Open Font License).
