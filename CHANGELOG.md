# Changelog

Notable changes to gilly.space, newest first, by commit date. Full history:
`git log`. Add an entry with each change worth telling a visitor or an agent.

## Unreleased

- Sun pizza fixes: a stopped pizza is shared stopped, a slow spin keeps its speed in the saved 4 days,
  a second save waits until the first has put the movie back, closing the viewer during a save keeps
  it paused, and the page falls back to the old viewer if the bucket does not answer in 10 seconds.
- Sun pizza on the Sun page (`assets/sun-pizza.js`): one Sun in slices, one AIA channel per slice, with
  the spin, the cut, labels, a date and time stamp, and saving as a picture, a spinning loop or the
  4 days. It appears once sunback publishes its joined movie (`manifest/joined.json`); until then the
  4 day viewer is as it was. Old `#stage=` links keep working, and the coronagraph, HMI and composite
  movies stay in the old viewer, one button away.
- The Sun page says how the LASCO C2 and C3 cards are made now that sunback draws them from
  FITS with RHEF (live since 2026-12-30): the lead, the note under the grid and the two About
  panels, with the mission's JPEG named as the backup. "Median of 5 exposures" now says AIA.
- The RHEF page's "How it works" animation is now the one from Gilly's AGU 2026 talk
  (SDO/AIA 171 Å, unwrap, rank, wrap back up, then a swipe), in place of the black and
  white synthetic Sun. The old clip, its poster and its tool stay in place (`ATTIC.md`).
- The Sun page, the wall and the pages that describe them say 4 days instead of 48 hours,
  and the Stage reads each clip's own length, so it is right for 48 hour, growing and
  4 day clips. The movies started growing on 2026-12-28 and reach 4 days on 2026-12-30.

## 2026-10-11

- Software names brought up to date: HelioFITS Studio is described as its README
  describes it (a desktop viewer for coronagraph and wide-field data, an unofficial
  fork of JHelioviewer) on its page, the HelioSoftware card, the nav menu and search;
  its card lists Mac and Windows with Intel Mac and Linux in testing. The print store
  is called My Heliograph (its public brand) on the home page and the `/shop/` stub,
  not Solar Archive. The HelioSoftware description counts four tools, RHEF included.
- The HelioSoftware umbrella name is retired from the site's visible text (Gilly's
  pick, 2026-10-11): the nav, footers, back links, hub heading, search palette and
  feed title say Software. Every `/heliosoftware/` URL, the feed and `spec/` stay.

## 2026-10-01

- `whichclaude.html`: lineup refreshed to the current Claude models (048c0f2) and
  the HelioSoftware nav link mirrored (45af7e5).

## 2026-09-29

- Heliograph renamed Heliogram on the site: four links point at `/heliogram/` and
  `assets/sw/heliogram.png` is added (b3806ba). The `/heliogram/` folder arrives
  with the next Heliogram publish; until then those links are known failures.

## 2026-09-28

- Heliograph 0.7 published into `heliograph/` by the Heliograph publish step; it
  replaced the site-styled download page with the app's own page (c272b93).

## 2026-09-27

- About rebuilt around the CV; the homepage leads with Research Scientist at
  NWRA, and the editable CV is no longer published (0bff9d9, 427f98f).
- Outreach rebuilt around the space-isn't-empty mission (1acab17).
- Research rebuilt around current work; RHEF added to HelioSoftware (5846ec8).
- Publications list rebuilt from ORCID and Crossref (b418c0d).
- HelioFITS Studio described as a compositor, not a viewer (f93b465).
- Shared CSS and JS links carry a `?v=` stamp so pages and styles deploy
  together, and are served fresh (9943aaf, 1145e0a).
- HelioSoftware menu and title page for the three programs (18d3658).
- Uppercase duplicate folders dropped; `404.html` sends a cased address to its
  lowercase twin (f378bbf); `/HelioFITS/` forwards to `/heliofits/` (6c51bf6).

## 2026-09-26

- The software pages take the site's look and join the top nav (4cb843f).

## 2026-09-23

- Studio download page moved to `/heliofits-studio/`; every older address
  forwards (893d784).
- HelioFITS Peek page shows the AIA 171 icon and points at HelioFITS Studio
  (cb5a4f8, a73968f).

## 2026-09-22

- HelioFITS Peek page shows its icon (5ab80c7).

## 2026-09-21

- Studio download page moved to `/punchstudio/`; old addresses forward (604cee6).

## 2026-09-20

- Heliograph 0.6 (d6bd7c3).

## 2026-09-19

- Untested 0.8.2 Studio packages linked under Installing (9e068a1).

## 2026-09-18

- HFStudio download page: a tile per platform (Windows and Linux off until
  tested, the Intel Mac tile matched by exact name), the field guide and the
  repository beside the download; `/hfstudio` and `/HFS` sent to it (597da55,
  45d2073, f1c82f2, 0b4bc75, 95f555f).
- Heliograph 0.5 (029435e).

## 2026-09-16

- Short link `/hfs` (and `/HFS`) for HelioFITS Studio; `/jhv` pointed at it
  (04ea749, 8aa8b70, 3626259, e6f677f).

## 2026-09-12

- `sun-wall.html`: loops and shuffle; a fresh video element per clip with a
  crossfade; video pinned to SDR; a canvas path for HDR displays tried and
  dropped (1cc5aaa, e432829, ce7acb0, 6603e69, c630601).

## 2026-09-11

- `sun-wall.html`: a local manifest when served by the wall app, and an optional
  attribution line for screens in public places (e33d2d1, 38315d2).

## 2026-09-09

- `sun-wall.html`: full-screen page for the 48-hour solar timelapses (32daa84).
