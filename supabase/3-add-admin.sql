-- ============================================================================
-- BUDDHA THE PLUG: WHO CAN USE THE ADMIN (run this third)
-- 1. First make the login: Authentication > Users > Add user > Create new user
--    (type the email and a strong password, keep "Auto Confirm User" ticked).
-- 2. Put that same email between the quotes below, then Run.
-- Run it again with another email to add a second person.
-- ============================================================================

select private.add_admin('PUT-THE-EMAIL-HERE');

-- To remove someone later (delete the two dashes in front, change the email, Run):
-- delete from public.admins where email = 'someone@example.com';
