# Fiesta Food Market website + rewards

## What's in here
- `index.html`: the public website, including the rewards sign-up and stamp check
- `staff.html`: the staff page for adding stamps and redeeming rewards (needs the PIN)
- `netlify/functions/rewards.mjs`: the public API for joining and checking stamps
- `netlify/functions/staff.mjs`: the staff API, protected by the PIN and locked for 15 minutes after 8 wrong tries
- Data is saved in Netlify Blobs, which is built into Netlify, so there's no outside database to set up

## Deploy
Drag-and-drop deploys don't run functions. Use **one** of these instead.

**A. GitHub (works from a browser)**
1. Make a new GitHub repo, such as `fiesta-food-market`, and upload everything in this folder. Keep the folder structure the same.
2. In Netlify, go to **Add new site → Import an existing project → GitHub** and pick the repo.
3. Leave the build command empty. The publish directory is `.` (already set in `netlify.toml`).

**B. Netlify CLI (from a computer)**
```
npm install -g netlify-cli
netlify login
cd fiesta-food-market
netlify deploy --prod
```

## Settings (Netlify → Site configuration → Environment variables)
| Name | Example | Required |
|---|---|---|
| `STAFF_PIN` | `your-secret-pin` | Yes. Use 6+ digits and give it only to staff. |
| `REWARD_GOAL` | `10` | No. Stamps needed for a reward (default 10). |
| `REWARD_TEXT` | `a free sandwich` | No. What the reward is. |

Redeploy after changing these.

## Using it at the counter
1. Bookmark `yoursite.netlify.app/staff.html` on the store phone or tablet, then enter the PIN.
2. Type the customer's phone number, tap **Look up**, then tap **+1 stamp**.
3. New customers can be added right there with their first name.
4. When they reach the goal, **Redeem reward** shows up.
5. Tapped twice by mistake? Use **Undo last stamp**.
