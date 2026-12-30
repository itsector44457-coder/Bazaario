# Bazaario — Super Admin Email Center

Super Admin ab **kisi bhi specific shop ko email bhej sakta hai**, apni khud ki email ID
(`connect@bazaario.online`) panel se connect karke. Saare emails Bazaario branded templates me jate hain.

Kahan milega: **Super Admin → Sidebar → Communication → Email Center**
(URL: `/admin/emails`) · Shops list / shop detail par **"Email"** button se seedha us shop ke saath khulta hai.

---

## Pehli baar setup (sirf 2 minute)

### Step 1 — Database migration lagao (ek baar)

Backend me nayi tables banengi (`admin_email_settings`, `admin_email_logs`):

```bash
cd Bazaario_Backend
npm run migrate:up      # 021_admin_email_center.sql apply ho jayega
```

### Step 2 — Apni email connect karo

1. Hostinger hPanel → **Emails** me `connect@bazaario.online` mailbox ka password ready rakho
   (nahi bana hai to pehle wahan email banao).
2. Super Admin → **Email Center → "Apni email connect karo"** tab kholo.
3. **Hostinger preset** button dabao — Host/Port/SSL auto bhar jayega:
   - Host: `smtp.hostinger.com` · Port: `465` · SSL: ON
   - Email ID: `connect@bazaario.online`
4. **Password** me mailbox wala password bharo (Gmail use kar rahe ho to normal password nahi chalega —
   Google Account → Security → App Password banana padta hai).
5. **"Save karo aur connect karo"** dabao. Green tick aaya matlab connect ho gaya.
   Uske baad OTP, order, payout — saare system emails bhi isi email se jayenge.

> Password server par encrypted (AES-256-GCM) save hota hai, panel me kabhi dikhai nahi deta.
> Agar panel se connect na karo to purani tarah server `.env` (`SMTP_*`) se bhi chalega — dono me se jo saved hai wahi use hota hai, panel wali ko priority milti hai.

### Step 3 — Test karo

Upar wale **Test** box me apni email likh kar "Test" dabao. Test email aaya = sab sahi hai.

---

## Kisi specific shop ko email bhejna

1. **Email bhejo** tab me **"Ek shop ko"** chuno.
2. Shop search karke select karo — owner ka naam, shop ka naam, city auto bhar jayenge
   (Shops list me kisi shop ke saamne **Email** button dabane se shop pehle se selected khulti hai).
3. Bazaario template chuno, details bharo, right side **live preview** dekho.
4. **"Is shop ko email bhejo"** dabao. Bheja gaya email **History** tab me save ho jata hai.

Aur options:
- **Custom email** — kisi bhi email ID par khud likha message.
- **Saari shops (Broadcast)** — status (Approved/Pending/…) ki saari shops ko ek saath, confirm karke.

## Bazaario branded templates (17)

| Template | Kab bhejna hai |
|---|---|
| Custom message — khud likho | Jo chaaho likh kar bhejo |
| Welcome — nayi shop ko swagat | Register ke baad |
| Shop approved — shop live ho gayi | Approval ke baad |
| Documents / KYC reminder | Documents pending ho to |
| Application update / Shop suspended notice | Reject/suspend par |
| Super Admin ne product add kiya | Shop me product add karne par |
| Aur products add karo — guide | Kam products wali shops ko |
| Product approved / moderation update | Review ke baad |
| Naya order aaya — alert | Naya order aane par |
| Payout processed | Payout ke baad |
| Subscription renew reminder | Plan khatam hone se pehle |
| Commission / charges update | Rate badalne par |
| Festive / seasonal offer | Diwali, Eid, sale season |
| Festival greeting | Sirf badhai ke liye |
| Feedback / review request | Service feedback ke liye |
| Test email — connection check | Setup ke baad test |

Har template me `{{shop_name}}`, `{{owner_name}}`, `{{city}}`, `{{product_name}}`, `{{price}}` jaise variables
hote hain jo shop select karte hi auto bhar jate hain. Baaki details (product ka naam, offer, reason…) form me bharte ho.

---

## Products badhana ("kam products hain")

- **Ek click me 54 products:** Super Admin → **Shops** page → **"Demo products add karo (54)"** button.
  6 Bhopal shops (General Store, Electronics, Fashion, Home, Foods, Sports) + 54 products live ho jayenge.
  Dobara dabane par duplicate nahi banta. Demo seller login: `demo.seller@bazaario.online` / `DemoSeller@123`
  (kaam ho jaye to is seller/shop ko Shops page se hata sakte ho).
- Terminal se bhi: `cd Bazaario_Backend && npm run db:seed-products`
- **Kisi asli shop me product add karna:** Shops → shop kholo → **Add product** (Super Admin seedha live add karta hai,
  aur chaaho to "Super Admin ne product add kiya" wale template se shop ko email bhi bhej do).

---

## Troubleshooting

| Dikkat | Hal |
|---|---|
| "Email connect nahi hai" aata hai | Email Center → Settings me SMTP bharo, ya server `.env` me `SMTP_USER`/`SMTP_PASS` set karo |
| Test email nahi aaya, connection fail | Password galat hai ya Gmail par App Password nahi banaya. Hostinger par mailbox ka password dobara check karo |
| Email gaya par shop ko nahi mila | Shop list me us shop ki owner email check karo; History tab me status dekho, phir saamne wale ko dubara bhejo |
| Settings save nahi hoti / History khaali error | Migration lagao: `cd Bazaario_Backend && npm run migrate:up` |
| Gmail se bhej rahe ho par "535" error | Normal Gmail password nahi chalta — App Password banao (2-Step Verification ON karke) |

## Kaise kaam karta hai (dev note)

- Backend: `GET/PUT /api/v1/admin/email/settings`, `POST /api/v1/admin/email/test-connection`,
  `POST /api/v1/admin/email/send-to-shop`, `.../send-custom`, `.../broadcast`, `.../preview`,
  `GET /api/v1/admin/email/templates`, `GET /api/v1/admin/email/logs`
- Saare system emails aur panel emails ek hi jagah se jate hain: `Bazaario_Backend/src/services/email.service.ts`
  (pehle panel settings, warna `.env` fallback) — isliye connect karte hi OTP/order emails bhi connect@ se jane lagte hain.
- Templates: `Bazaario_Backend/src/services/emailTemplates.ts` (17 templates, sab `renderEmailShell` branded).
- Demo products: `Bazaario_Backend/src/modules/admin/demoCatalog.service.ts`
