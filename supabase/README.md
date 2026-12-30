# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `npm exec -- supabase --help` from the repository root to see what the locally installed CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

## Local development

Start Docker Desktop, run `npm ci`, then run `npm run db:start`. Run
`npm run db:status` to find the local client key. Copy the repository's
`.env.example` to `.env.local` and set the local publishable key there.
Only the client publishable key belongs in an `EXPO_PUBLIC_` variable.

| Client | Local API URL |
| --- | --- |
| Windows host | `http://127.0.0.1:54321` |
| Android Studio emulator | `http://10.0.2.2:54321` |
| Physical Android phone on the same trusted network | `http://<PC-LAN-IP>:54321` if the port is reachable from the phone |

The Android Studio emulator's host alias is specific to that emulator. For
BlueStacks, use a host address reachable from the guest and verify connectivity.
Open Studio at `http://127.0.0.1:54323` and email preview at
`http://127.0.0.1:54324` from the Windows host.

[Supabase](https://supabase.com) is an open source Postgres development platform.
