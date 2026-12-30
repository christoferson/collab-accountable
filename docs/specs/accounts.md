# Accounts

## Requirements

| ID | Requirement |
|---|---|
| U1 | People sign in with an email and password, checked by Supabase Auth. There is no sign-up page and no password reset. People are added in Supabase's dashboard, and new sign-ups and anonymous sign-ins are turned off there. |
| U2 | Signed out, every address shows the sign-in screen. Signing in opens the address that was asked for. |
| U3 | Signed in, the session survives a reload and a restart of the browser until the person signs out. If Supabase can't be reached when the session needs renewing, the person stays signed in and is told it couldn't be reached. |
| U4 | "Sign out", in the menu under the person's initials, ends the session, clears the records held in the browser and shows the sign-in screen. |
| U5 | Every API route refuses a request without a valid token, with 401. The exceptions are `GET /api/health` and `GET /api/config`, which hold no records and no secrets. If a request is refused while the app is open, the sign-in screen shows. |
| U6 | The backend takes the user from the checked token, never from anything else in the request. |
| U7 | Everyone who is signed in can see and change everything. |
| U8 | A person is shown by the display name their user had in Supabase when they first used the app, or by their email address if there was none. They can't change it afterwards; whoever runs the project changes it in the `users` table with Supabase's table editor. The initials come from the same: the first letters of the first and last words of a name, or the first letter of an email address. A name longer than 200 characters is shortened. |
| U9 | Each organization, contact, deal and activity records who added it and who last changed it. When a record is new, both are the same person. Editing it, moving its card or marking it done counts as changing it. Other cards renumbered by a move, and a deal whose main contact is cleared by a delete, don't count. |
| U10 | The database can be reached only through the backend. Row-level security is on for every table, with no policies, so the publishable key can't read or change any row. Supabase's Data API is also turned off in the dashboard. |

With `npm run dev` there is no Supabase: people sign in as made-up teammates (X3).

A person removed or signed out in Supabase's dashboard can go on using an open session until its token expires, which is one hour unless changed there.
