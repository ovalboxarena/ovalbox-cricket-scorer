# Ovalbox Cricket Scorer

Static web app with two pages:
- `index.html` — scorer control panel (Firebase Email/Password sign-in)
- `display.html` — public 1920×1080 LED scoreboard

## Scoring behaviour
- Run buttons: 0, 1, 2, 3, 4, 5, 6, 8, 10, 12 (legal delivery)
- Wide / No Ball: one penalty run plus selected additional runs; does not increment legal-ball count
- Quick Wicket: adds one wicket and a legal delivery
- All Out and End Innings
- Start second innings automatically calculates target (first innings total + 1)
- Undo last scoring action

## Setup
1. Copy the Firebase web app config from the existing Ovalbox Football Scoreboard Firebase project into `firebase-config.js`.
2. In Firebase Authentication, enable Email/Password and create a scorer user.
3. In Realtime Database rules, keep public read and authenticated write for the dedicated cricket path. Example:
```json
{
  "rules": {
    "cricketScorer": {
      ".read": true,
      ".write": "auth != null"
    }
  }
}
```
4. Deploy the contents of this folder to a new GitHub repository and connect it to Cloudflare Pages/Workers using the same static deployment settings as the Football Scoreboard (no build command; root directory `/`).
5. Visit `index.html` to operate the scorer. Open `display.html` on the LED/OBS machine and set it to full screen.

## Logo
Place the supplied transparent Ovalbox logo in this folder as `ovalbox-logo.png`. The display falls back to a text wordmark if the image is not present.

## Notes
- Firebase config values are placeholders until copied from your existing project.
- Test the app with a practice match before using it for a live tournament.


## Match-day scoring updates
- The No Ball popup includes an optional **Add Wicket** toggle. Select it, then select completed additional runs (if any). The scorer records the no-ball penalty plus completed runs and adds one wicket; the delivery remains illegal and does not advance the over. Use this only for dismissals permitted on a no-ball, such as run out, hit the ball twice, or obstructing the field.
- **Negative Runs** opens a panel where the scorer chooses Team 1 or Team 2 and deducts 1–10 runs. It does not add a ball or change wickets. If the first-innings team is adjusted during the second innings, the target is recalculated. All adjustments are undoable with the existing Undo button.

- **BYE / LB buttons**: open the extras selector, add the selected runs to the team total as byes or leg byes, and count the delivery as a legal ball.
