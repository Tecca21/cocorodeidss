# Cocorodeids website

A static site (`public/`) on Vercel. Supabase provides the database and emailed sign-in links. There is no build step.

## Current setup
- **Live site:** https://cocorodeidss.vercel.app
- **Repository:** github.com/Tecca21/cocorodeidss. Every push to `main` goes live through Vercel.
- **Supabase:** the database script in `supabase/migrations` has been run, and the site and redirect URLs are set.
- **Settings:** contact details and the public Supabase key are in `public/js/config.js`. Never put the secret / `service_role` key in this project.
- **Add staff** in the Supabase SQL Editor, in lower case: `insert into private.staff values ('you@yourdomain.com');`
- Keep **Confirm email** on in Supabase Authentication. Customers see requests that match their email address, so this setting protects their data.

## When you have a domain
1. Add it in Vercel under **Settings > Domains**.
2. In Supabase **Authentication > URL Configuration**, change the Site URL and add `https://YOUR-DOMAIN/portal.html` to the redirect URLs.
3. Replace `cocorodeidss.vercel.app` in the `og:` tags of `public/index.html`.
4. Verify the domain with an email service and enter its SMTP details in Supabase. Until then most customers will not receive sign-in emails, so the site also sends them to WhatsApp.

## Running it day to day
Staff sign in at `/portal.html` like customers do, and see every request, post updates and publish reviews.
New requests do not trigger an email, so check the portal, or add a Supabase database webhook on `private.requests`.

## Before launch
- Add your registered company details in `public/js/config.js`.
- Have a lawyer review `public/terms.html` and `public/legal.html`. Still to decide: company details, governing law and how long you keep data.
- The form allows five requests per email address per hour. If it attracts spam, add a CAPTCHA such as Cloudflare Turnstile.

## Credits
three.js (MIT), supabase-js (MIT), flag-icons (MIT), Natural Earth (public domain), Marcellus and Figtree (SIL Open Font License).
