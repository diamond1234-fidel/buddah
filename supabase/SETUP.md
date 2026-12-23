# Moving the shop to Supabase

About 15 minutes, once. After this, the admin is at https://www.buddhatheplug.com/admin and works from any phone or computer.

## 1. Make the project

1. Go to https://supabase.com, sign up and press **New project**.
2. Name it `buddha-the-plug`, let it make a strong database password (save it somewhere safe), and pick the region closest to Nigeria (a West Europe one).

## 2. Create the tables

In the project, open **SQL Editor > New query**. Paste each file, press **Run**, then make a new query for the next one:

1. `1-setup.sql`: makes the tables, the security rules and the photo storage. If Supabase warns about a "destructive" query, that's the lines that replace old rules with new ones: run it.
2. `2-data.sql`: copies in the 35 example products and your settings. You can skip this to start with an empty shop and add your own products in the admin. Choose before you add anything: it won't run once the shop has data.

## 3. Make the login

1. **Authentication > Users > Add user > Create new user**. Type the email and a strong password, and keep **Auto Confirm User** ticked.
2. Open `3-add-admin.sql`, put that same email between the quotes, paste it in the SQL Editor and **Run**.
3. **Authentication > Sign In / Providers**: turn **off** "Allow new users to sign up". (Strangers couldn't change the shop anyway, but there's no reason to let them make logins.)
4. **Authentication > URL Configuration**:
   - Site URL: `https://www.buddhatheplug.com/admin`
   - Redirect URLs: add `https://www.buddhatheplug.com/admin` and `http://localhost:5173/admin`

## 4. Connect the website

Open `js/supabase-config.js` and paste two values between the quotes:

- **url**: the Project URL, like `https://abcdefgh.supabase.co`
- **key**: the **publishable** key, from **Project Settings > API Keys**

Never paste the **secret** or **service_role** key there, and never send it to anyone.

## 5. Try it, then put it online

On your computer: `node dev.js`, then open http://localhost:5173/admin and log in.

Then put up a **test copy** first: run `npx vercel`, choose your existing **buddhatheplug** project, and open the link it gives you. Check that these all open: `/`, any product, `/guides`, `/sitemap.xml` and `/admin`. The live site isn't touched by this.

If they're all fine, go live: `npx vercel --prod`. After this you don't need to deploy when products change, only when the website's code changes.

## Good to know

- **How fast do changes show?** Within about a minute.
- **Half-typed details wait:** a blank row or an unfinished WhatsApp number isn't saved until you complete it. Everything else goes live by itself, so switch Autosave off if you want to prepare a big change first.
- **Two devices at once:** if someone saved from another phone, the admin stops and asks which version to keep.
- **Forgot password:** Supabase's built-in email only sends to people in your Supabase team, and only a few an hour. If the admin login uses a different email, add an email service in **Authentication > Emails > SMTP Settings**, or reset links won't arrive.
- **Undo a big mistake:** every Save keeps a copy (autosave keeps one every 10 minutes, the newest 200 stay). In the SQL Editor:
  ```sql
  select id, made_at from public.backups order by id desc;
  select private.restore_backup(12);  -- use the number you want
  ```
- **Free plan:** Supabase pauses free projects that nobody uses for about a week. Normal visits to the shop should keep it awake, because each one reads from it. If it's ever paused, the shop keeps showing an older copy of the products, but the admin can't log in until you press **Restore** in Supabase.
- **The old admin** (from before Supabase) is kept in `backups/pre-supabase/`.
- **Removed photos** stay in Supabase storage (so Undo can bring them back). Clear old ones in **Storage > product-photos** if it ever fills up.
