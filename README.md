# Line Following Robot Competition website

The website for the Line Following Robot Competition at Chantilly High School, run with the FSLA Club and the Arduino Club.

**See it live: https://line-following-robot-competition.vercel.app**

Visitors can watch a 3D robot follow its line and nudge it off course, see the track and the size rules drawn to scale, and find out how and when to enter. The interest form is the organizers' own Google Form. This site has no accounts, cookies or tracking.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.18 or newer.

```
npm install
npm run dev
```

Then open http://localhost:4400.

## Change the event details

Everything the page says about the event is in [content/event.ts](content/event.ts). Only confirmed facts go there. When something is confirmed, add it to `RULES` and remove its line from `AWAITING`.

To change the interest form's deadline, change `INTEREST_LAST_DAY` in that file. The button disappears by itself after that day. Change the Google Form first, because this site can't keep it open.

## Check that it works

| Command | What it checks |
| --- | --- |
| `npm run typecheck` | The code's types |
| `npm test` | The confirmed facts, the closing time, and the robot's steering |
| `npm run build` | Builds the site into `out/`. The next command needs this first |
| `npm run test:browser` | The built site in Chrome: phone to desktop, keyboard, accessibility and 3D |

## Where things are

| Folder | What is in it |
| --- | --- |
| `app/` | The page and the styles |
| `components/` | The parts of the page. The 3D robot and track are in `components/scene/` |
| `content/` | Event facts, questions and organizers |
| `lib/` | The deadline and the robot's steering |

The names and logos belong to Chantilly High School, the FSLA Club and the Arduino Club.
