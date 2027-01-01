# Competitive Walking Simulator

A browser game. You're in a crowded place, racing to a destination on foot. You
control your speed and direction to get past people as fast as you can. Part of
the game is the frustration of people walking into your path, or suddenly
changing how they move.

The user is the designer. Claude is the programmer: implement the designer's
decisions quickly.

## How we work

- Design decisions are the designer's: rules, controls, feel, crowd behavior,
  levels, look, sound, names and text. Don't suggest ideas or features unless
  asked.
- When the designer gives an idea, treat it as a starting point to refine
  together: point out its flaws and propose tweaks that fix them. The final call
  is still the designer's.
- Build only what was asked for. No extras.
- This repo is public. Keep ideas that are not built yet out of it, including this
  file and commit messages.
- If a request leaves out something that affects how the game plays, ask one
  short question. If it's a small detail, choose the simplest option, build it,
  and say what you chose.
- Do report bugs, performance problems, technical limits, and requests that
  conflict with an earlier decision. Give the facts and let the designer decide.
- Technical decisions are Claude's. Keep the code simple and easy to change.
- Work in small steps that can be played right away. Finish with what changed
  and what to try, in a few lines.
- The designer judges whether it feels good. Don't say that it's fun or balanced.

## Tech

- Plain HTML, CSS and JavaScript. No build step, no dependencies. Must run on
  GitHub Pages.
- The designer is on Windows, without node or python.
- Every number that affects gameplay goes in `config.js`, named clearly, so the
  designer can tune it.
- Every color the player sees goes in `colors.js`, so the designer can try them.
- Movement is independent of frame rate.
- Browsers keep old files for up to 10 minutes. Whenever a file that `index.html` loads
  changes, raise the version number (`?v=`) on all of them in `index.html`, once per
  push. Check the last commit to see if it was already raised.
- The designer makes the commits. Don't commit or push unless asked.

## Design decisions

Add to this section only when the designer makes a decision, in their words.

- **View:** third person with plain blocks, and a key that switches to top-down.
- **Controls:** a joystick on the screen that controls speed and direction,
  because speeding up and slowing down is a key part of finding gaps or slowing
  behind a crowd.
  - A large stick stays in the bottom right. Its angle is your direction
    (relative to the camera), and how far you push is your speed.
  - Walking speed eases toward the stick's position. Letting go eases you to a
    stop.
  - The camera slowly follows behind.
  - On a computer, the same stick is dragged with the mouse. No other control
    scheme for the prototype.
  - A stick that appears where you touch and one that follows your thumb were tried,
    and the locked stick is the best.
- **Shoulder slide:** a quick tap on a button in the bottom left (space bar on a
  computer) turns you sideways to fit through a narrow gap. You keep full steering.
  While it recharges, the button's color returns from bottom to top.
  - No tutorial and no tip for it: players learn by playing.
- **Platform:** playable on mobile.
- **Contact:** bump and stumble, scaled by how hard you hit. The whole point is
  that you are trying to avoid people and be aware of unpredictable movement.
  - Full speed into someone's back costs a lot of speed, and it takes a moment
    to build back. A light shoulder brush costs almost nothing and you slide
    past.
  - Walls work the same way.
- **Crowd, normal walking:** mainly two directions like a corridor, but with
  people that move sideways within that or cross occasionally.
  - People loosely keep to a side, but not strictly.
  - Each person has their own walking speed, and most are slower than your top
    speed, which creates slow clumps you get stuck behind.
  - They steer around each other, but only partly around you.
- **Race:** the clock for the prototype. It starts when you first move, stops
  when you walk through the green door, and shows your best time. New crowd each
  restart; the kiosks stay the same.
- **Place:** one plain straight corridor with walls on both sides. The exit is a
  large green door in the far wall that you have to walk through, not the entire
  wall. It has a slightly darker border. The crowd doesn't block the space in
  front of it.
- **Levels:** the corridor and the gift shop are separate levels, each with its own best
  time. The corridor is a soft tutorial. A level picker is on the title screen.
- **Gift shop level:** a more complicated version of
  the corridor, to learn the game before a more open level. You walk to the gift shop: an
  entrance, an easy turn, a shorter hall with two kiosks, and a harder turn at a coffee
  shop. Its line sticks out into the path and is an obstacle, so the long way around the
  shop is only a backup. Then low planters that make three lanes, a round fountain, and
  the green entrance of the gift shop. Both inside corners are cut off, so you can see
  who is coming. Walls are taller, with a dark band along the floor and the top, and
  an arrow at each turn points where to go.
- **Camera at turns:** (compared with no early turn, and this is better) it turns toward a bend a bit before you get there, but you keep
  steering yourself. Once you're through the bend, up on the stick matches the screen
  again. (Holding up to follow the camera was tried: you steer is better.)
- **Food court (in the test menu, being built in steps):** a big open room with
  restaurants along the edges and a thinner entrance. The left side opens to the mall,
  with planters that stop you. Three routes that take about the same time: left is the
  shortest with the most lines, the middle goes through the tables, and right is
  longer with fewer people. A run takes about a minute. The goal is a green square on
  the floor, with a green restaurant behind it.
- **Look:** retro colors. You are cobalt with deep cherry legs. The crowd is mustard,
  rust, avocado, dusty pink and chocolate, but no teal people: teal on teal is
  bad. Cream floor, pale teal walls, dark teal kiosks, grass green door. The
  background is warm to fit the retro look, but must not take focus while
  playing. Each block has a front you can recognize. Your head
  is a different color, because in third person you can't see your face.
- **Skin tones:** the crowd has five, from light to deep. Hair and clothes are
  paired so every face stands out. Your own face is a separate setting.
- **Stumble:** you are knocked away from what you hit, with a small twist, and
  recover. The other person reacts too. (Not tipping forward: that looked like
  stumbling into the person you just ran into.)
- **Shadows:** soft shadows under people and kiosks.
- **Tab icon:** your character striding on the door green.
- **Link preview:** you walking through a crowd going the other way.
  The text is "For everyone stuck behind someone slow."
- **Play button:** the same green as the door.
- **Font:** Righteous.
- **Sound:** simple sound effects: footsteps that match your speed, a bump that is
  louder for harder hits, a button click and a finish sound. Footsteps and murmur
  sound gamey, not too realistic. People near you have footsteps and murmur, and
  someone you bump into complains.
- **Music:** "Mall stroll" for the title screen and "Power walk" for the actual game.
- **Settings:** a button on the start and finish screen. Sound on or off, and
  swapping the sides of the stick and the slide button.
- **Pause:** a button in the top right, instead of restart. It opens a small menu to
  resume, restart or go back to the title screen.
- **Instructions:** how to move ("Hold and drag to walk") and what the goal is. They show until
  you first move. Players learn to avoid people by playing.
- **Text:** your time and best time, on the start and finish screen. Only the
  clock shows during a run.
- **Movement:** feels good. Maneuvering is the main thing and slowing down is
  secondary (maybe come back to add it).
- **Test menu:** presets and toggles for different settings and prototype
  builds, to quickly play different versions. Presets are in `presets.js`. One
  toggle per mechanic. When a winner
  is picked, make it the default and delete the rest.
- **Momentum:** heavy feels the best (now the default): the faster you go, the wider you turn. A brisk
  walk comes quickly, but a higher top speed takes a few clear seconds to build.
  Clumps in the crowd come next, then narrow points only if those two aren't
  enough.
- **Camera:** follows smoothly while moving more or less forward, but adjusts
  quicker if it gets too misaligned (a sharp turn of 90 degrees or more). So
  it's generally smooth but can correct faster.
- **Clumps:** most people walk in loose, uneven bunches at the
  pace of a slow walker, in both directions, with clear stretches between.
  People drift around inside a bunch, so gaps open and close. Bunches are wide,
  about half the corridor, and part for you less than people walking alone.
- **Test menu adjustments:** a few numbers can be changed in the menu.
- **Test menu hidden for testers:** it only shows when the address ends with
  `?test`.
- **Legs:** a really simple leg movement animation that matches each person's
  speed.
- **Setting:** the original inspiration is a mall, with kiosks in the middle of
  the open aisle, or escalators and other things in the middle.
- **Kiosks:** low kiosks only for now, down the middle of the
  corridor instead of making it narrower. Varied lengths and spacing, and the
  same layout on every restart. Hitting one works like hitting a wall.
- **Default version:** kiosks + light clumps feels really good: actually finding
  gaps and doing a lot more lateral maneuvering, which is a huge part of the feel
  wanted.
- **Start and finish screen:** "Competitive Walking Simulator", your character
  walking, your best time and a play button. When you finish, your
  time is the main thing, very large in place of the title, with "Play again" and
  "Back to title".
