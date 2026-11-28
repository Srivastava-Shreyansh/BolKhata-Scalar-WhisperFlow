# BolKhata

**Voice-first kirana counter calculator & udhaar khata** — *"BolKhata turns the kirana counter's two tools — calculator and khata — into one voice command."*

Built as a mobile-first **PWA** with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **Prisma + PostgreSQL**, **Zustand**, **Recharts**, and **IndexedDB** optimistic caching. Runs **100% deterministically** with zero external AI/LLM API keys required.

---

## Quick Start (Docker)

1. Create `.env` from `.env.example` and fill in your Postgres, JWT, and demo shop values:
   ```sh
   cp .env.example .env
   ```
2. Start PostgreSQL + BolKhata in one command:
   ```sh
   docker compose up --build
   ```
3. Open [http://localhost:3000](http://localhost:3000) and tap **Continue as Demo Shop** (zero typing required).

---

## 60-Second Feature Tour

1. **Counter Calculator (`/calculator`)**
   - Dictate via **Wispr Flow** into the focused input bar (or tap the **Sample Hinglish Commands** drawer if testing without a mic).
   - Try: `"2 kilo chini 90, 1 tel 145, namak 20, nahi namak 15 kar do"`
   - Watch mid-sentence corrections mark the prior row with a `corrected` badge and update the dark LCD total live.
   - Ambiguous quantities (`2 kilo chini 90` before rate memory) highlight **amber** for one-tap resolution (`₹90 Total` vs `₹90/kg`).
   - Settle via voice (`"cash mila"`, `"Ramesh ke udhaar mein daal do"`, `"100 cash diya, baaki Sharma ji ke udhaar mein"`) or the bottom keypad (`Confirm`, `Del Last`, `Mark Paid`, `Udhaar`).

2. **Udhaar Khata (`/khata`)**
   - Search customers by partial name (`Ramesh`, `Sharma`, `Verma`, `Sunita`).
   - Tap any customer to view itemized sales, repayment history, and record a manual or voice repayment (`"Sharma ji ne 200 jama kiye"`).

3. **Analytics (`/analytics`)**
   - View **Today's Sales**, **Paid Cash/UPI**, **New Udhaar**, **Udhaar Recovered**, and **Total Pending Udhaar**, plus a 14-day / monthly Recharts trend chart.
   - Ask *hisab* queries like `"aaj ka hisab batao"` or `"is mahine ka udhaar"` for a spoken + visual answer.

4. **Settings & Offline Resilience**
   - Open **Settings** in the header to toggle **TTS Voice Confirmation** or click **Reset Demo Data** to restore the 14-day seeded dataset.
   - IndexedDB mirrors tape, rate memory, customers, and analytics locally for flaky/offline resilience.
