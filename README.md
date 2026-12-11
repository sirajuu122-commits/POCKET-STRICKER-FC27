# Pocket Striker FC

A playable browser-based 5-a-side soccer game where you compete in simulated matches to earn coins and sign higher-rated players on the transfer market.

## Files Included
- `index.html`: Main game layout with Match, Squad, and Transfer Market tabs.
- `style.css`: Responsive dark-mode sports UI styling.
- `game.js`: Match simulation engine, pitch canvas renderer, transfer market economy, and `localStorage` save system.
- `README.md`: Setup and gameplay instructions.

## How to Run
1. Keep all files (`index.html`, `style.css`, `game.js`) in the same folder.
2. Double-click `index.html` to open it in any web browser.

## Core Gameplay Loop
1. **Play Matches:** Pick an opponent difficulty tier and click **Kick Off**. Your squad's average **OVR** rating affects your scoring chances.
2. **Earn Coins:** Collect coin payouts after every match (wins pay the most).
3. **Buy Players:** Open the **Transfer Market** tab and spend your coins to sign stronger players, which automatically upgrades your starting lineup.
