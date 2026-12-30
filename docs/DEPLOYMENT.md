# Bazaario — Deployment Guide (Vercel + GitHub)

## Vercel Production Branch (sabse important setting)

- Vercel project **Settings → Git → Production Branch** hamesha **`main`** hona chahiye.
- Sirf `main` branch ke pushes **Production** deployment banate hain.
- Koi bhi aur branch (jaise `arena/...`) push karne par **Preview** deployment banta hai — ye normal hai, galti nahi.
- Agar production purane commit par atka dikhe (Deployments list me sabse upar wala Production purana hai),
  to pehle Settings → Git me Production Branch = `main` confirm karo, phir `main` par ek naya commit/PR merge karo —
  usi se naya production deployment trigger hoga.

## Agar deployments bilkul hi nahi ban rahe (connection toot gaya ho)

Symptom: Deployments list me naye commits ke deployment hi nahi aate (na Preview, na Production).

1. Vercel → Project → **Settings → Git** jao.
2. **Disconnect** karke **Connect Repository** se `itsector44457-coder/Bazaario` dobara jodo
   (GitHub par Vercel app ko is repo ka access authorize karo).
3. GitHub Settings → Applications → Vercel me bhi confirm karo ki Bazaario repo access granted hai.
4. **Production Branch = `main`** set karo.
5. Test: kisi branch par ek commit push karo — Preview deployment aana chahiye.
   Phir `main` par PR merge karo — Production deployment aana chahiye.

## Deploy ke baad yaad rakhne wali cheezein

- Backend migration: `cd Bazaario_Backend && npm run migrate:up` (har naye migration ke baad ek baar).
- Email Center: Super Admin → Email Center → "Apni email connect karo" me `connect@bazaario.online` SMTP set karo (dekho `docs/EMAIL_CENTER.md`).
- frontend env (Vercel): `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`.
- backend env (server/Vercel backend project): `DATABASE_URL`, `JWT_SECRET`, `SMTP_*`, `EMAIL_FROM=Bazaario <connect@bazaario.online>`.
