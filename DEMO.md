# SafeKid 30% Demo Script

**Goal of the demo:** show a child device being paired with the parent portal, and a YouTube restriction set by the parent being enforced on the child's phone, with the parent seeing the real outcome.

**Length:** about 6 to 8 minutes. **Presenters:** Mehmood (portal), Maisam (phone), Zohaib (backend and tests).

---

## 1. Before the demo (do this 15 minutes earlier)

| Check | Who | Done |
|---|---|---|
| Open `https://<SERVICE>.onrender.com/health` and wait for `{"status":"ok"}` (wakes the free server) | Zohaib | [ ] |
| Portal and app both point at the live base URL | Mehmood, Maisam | [ ] |
| Phone is charged, connected to working internet, YouTube installed, and the app has its required permissions | Maisam | [ ] |
| Parent account exists on the live server (`parent@test.com`) | Zohaib | [ ] |
| Previous test devices removed, or a fresh parent account used | Zohaib | [ ] |
| Render Logs tab open (to show activity, or to diagnose a problem) | Zohaib | [ ] |
| `npm test` result screenshot ready (31 passing) | Zohaib | [ ] |
| Backup ready: local backend running on a laptop with a phone hotspot (see section 5) | Zohaib | [ ] |
| Screen recording of a full successful run saved on a laptop | Anyone | [ ] |

---

## 2. Demo flow

### Part 1: Pair the device (main objective)

| # | Who | Action | What to say |
|---|---|---|---|
| 1 | Mehmood | Log in to the portal as the parent | "The parent signs in to the portal. The backend issues a token that only works for parent routes." |
| 2 | Mehmood | Click add device and show the 6-digit code | "The backend generates a one-time code, valid for 10 minutes. Only a hash is stored." |
| 3 | Maisam | Type the code into the child app and pair | "The child app redeems the code. The backend creates the device and returns a device token with limited rights." |
| 4 | Mehmood | The phone appears in the device list | "The portal now shows the paired device, linked to this parent only." |

### Part 2: YouTube restriction (secondary objective)

| # | Who | Action | What to say |
|---|---|---|---|
| 5 | Maisam | Open YouTube on the phone to show it works | "Before the rule, YouTube opens normally." |
| 6 | Mehmood | Save the YouTube block for the device | "The parent saves a rule. The backend stores it as a new policy version." |
| 7 | Mehmood | Show the status **pending** | "The portal does not claim the rule is active. It shows pending until the phone confirms." |
| 8 | Maisam | Phone fetches the policy and applies it, then opens YouTube again | "The phone downloads the new version, enforces it locally, and YouTube is blocked." |
| 9 | Mehmood | Status changes to **applied** | "The phone reports back, and the parent now sees the real state: applied, unsupported or failed." |

### Part 3: Usage evidence

| # | Who | Action | What to say |
|---|---|---|---|
| 10 | Maisam | Open a couple of apps, then trigger the usage upload | "The app collects usage and uploads it in batches. Each event has a unique id, so retrying never creates duplicates." |
| 11 | Mehmood | Show the usage summary in the portal | "The parent sees time per app, read from the backend." |

### Part 4: Backend proof (Zohaib, 1 minute)

Show the `npm test` screenshot or run it live (about 20 seconds):

"The backend has 31 automated tests. They check that expired and reused codes are rejected, a device token cannot use parent routes, one parent cannot see another parent's devices, stale acknowledgments are refused, and duplicate usage uploads are ignored."

---

## 3. Likely questions and short answers

| Question | Answer |
|---|---|
| How do you stop someone guessing a pairing code? | Codes are 6 digits, expire in 10 minutes, work once, and the pairing endpoint is rate-limited. |
| What if the phone is offline when a rule is saved? | The rule is stored as a versioned policy. The phone fetches the newest version when it reconnects, and the portal shows `pending` until then. |
| How does the phone learn about a new policy? | It polls the backend. A push signal (FCM) is planned; polling stays as the fallback. |
| What stops one parent from controlling another parent's child? | Every device route checks ownership. Other parents get 404, and this is covered by automated tests. |
| Where are passwords stored? | Only as bcrypt hashes. |
| What happens if the same usage batch is uploaded twice? | Events have client-generated ids, and the database ignores duplicates. |
| Is domain filtering done? | Not at this milestone. The backend already accepts domain rules, and enforcement on the phone is later work, depending on feasibility. |
| What is not finished yet? | Refresh tokens, the push signal, domain rules, stricter CORS, pagination and logging. |

---

## 4. Evidence to bring (screenshots or a short recording)

- Pairing code shown in the portal, and the device appearing in the list
- Status **pending**, then **applied**
- YouTube blocked on the phone
- Usage summary in the portal
- `npm test` showing 31 passing tests
- Render dashboard showing the service as **Live**

---

## 5. If something goes wrong

| Problem | What to do |
|---|---|
| First request is very slow | The free server is waking up. Wait up to a minute, then retry. Do not click repeatedly. |
| Portal shows an error | Zohaib checks the Render Logs and reads the error code to the team. |
| Phone cannot reach the server | Check the phone's internet, then the base URL in the app. Switch to the backup if it still fails. |
| Everything online fails | **Backup:** start the local backend (`npm run dev`) on the backup laptop, connect the laptop, phone and portal machine to the same phone hotspot, and use `http://<laptop IP>:3000/api/v1`. |
| Live demo cannot continue | Play the saved screen recording and walk through it, then show the passing tests. |

Keep calm and narrate what is happening. A visible `pending` or `failed` status is itself a feature, because the system never hides the real state from the parent.
