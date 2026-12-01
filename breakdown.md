# Prism → mylynk.ai: video breakdown and adaptation

Reference: `vidssave.com Prism_ Your AI Recruiting Agency 720P.mp4`. It runs 85.6 s at 1048×720 and 30 fps. The downloader looks to have cropped it from 16:9, so framing notes are approximate.

Working files are in `analysis/`:
- `transcript.srt` is the voiceover.
- `scenes/s_XX.jpg` holds one frame per cut.
- `shots_1.jpg` and `shots_2.jpg` are contact sheets of every cut.
- `sheet_*.jpg` are contact sheets at one frame per second.

Brand assets are in `brand/`.

---

## 1. What the reference does, in one line

A recruiter drowns in junk CVs. He finds a Prism card, briefs an AI in a chat box, watches it source, rank and contact people, then meets only great candidates and puts his feet up. It is a classic before → reset → after spot. The jokes sit in the on-screen text, and the product UI fills about 25 of the 85 seconds.

## 2. Beat structure (keep this skeleton)

| Beat | Time | Job | Look |
|---|---|---|---|
| A. Calm hook | 0–5 s | Relaxed recruiter, super "Hiring shouldn't be…" | Teal and cold. Wide, then push-ins |
| B. The ping | 5–8 s | Slack notifications stack up: the request lands | Desktop UI |
| C. Pile-up montage | 8–28 s | Bad-CV gags, stress builds, ends on "still no one" | Teal. POV, stamp inserts, whip pans |
| D. Reset | 28–32 s | Finds a Prism card in the pile. VO: "Okay, start again." | Teal |
| E. Product demo | 32–60 s | Chat brief → loader → candidate cards → refine → outreach graph → "6 interviews booked" | Dark UI intercut with glass-HUD shots of the hero |
| F. Payoff | 60–77 s | Montage of good interviews with floating trait chips, handshake | **Grade shifts to warm cream** |
| G. Resolution | 77–85 s | Feet up (bookend of shot 1), "signed the offer" phone ping, logo end card | Warm |

Recurring devices worth stealing:
- **Bookends.** Shot 1 (leaning back, bored) mirrors shot 52 (leaning back, satisfied).
- **Props.** A Newton's cradle and a "RECRUITER" nameplate sit on the desk and anchor continuity.
- **Serif-italic supers** carry the jokes.
- **Fake HUD.** Glass UI floats in front of the actor in shots 32, 36 and 38, so the software feels physical.
- **The brand icon** turns up everywhere: business card, laptop boot screen, hub of the outreach graph, end card.

## 3. Script: two tracks

### 3a. Voiceover (whisper large-v3, cleaned up)

| Time | VO |
|---|---|
| 0:00 | Hiring shouldn't be hard. Especially when you need someone by Friday. |
| 0:07 | Hundreds of applications. Most are bad. |
| 0:12 | Fifty years of experience… apparently. The AI-generated CV. The candidate who had "alpha" under soft skills. |
| 0:22 | You read everything. Interview everyone. And yet, still… no one. |
| 0:29 | *(beat / music drop)* |
| 0:30 | Okay. Start again. |
| 0:32 | Introducing Prism, an AI recruiting firm. |
| 0:38 | You tell it what you need, and it gets to work. |
| 0:42 | Finds people who actually fit what you're looking for. |
| 0:48 | Not hundreds. A few. |
| 0:50 | As your requirements evolve, so do the results. |
| 0:54 | *(beat, UI sound design)* |
| 0:57 | Prism cuts through the noise, so you get to meet the people worth speaking to. |
| 1:02 | Faster and cheaper than a traditional agency. |
| 1:09 | With better matches from the start. |
| 1:13 | Prism. Built to make hiring feel human again. *(whisper hears "for human", most likely "feel")* |

The VO is about 115 words over 85 s, with lots of air. That pacing is part of why it lands.

### 3b. On-screen text and UI track (this is where the jokes are)

| Time | Text |
|---|---|
| 0:03 | Super: *Hiring shouldn't be* (cut off, then the VO finishes it) |
| 0:05–0:08 | Slack, from HIRING MANAGER: "Hey.. quick task for you" → "We need a Web Developer 🙏🙏" → "ASAP (Friday latest)" |
| 0:12 | Stamp insert: **REJECTED** |
| 0:16 | Super: *50 years of experience* → *…apparently* |
| 0:19 | CV gag: a template still reading "<your name here>" |
| 0:20 | Super: *AI-generated CV*. A CV named "Shmingus Dates" |
| 0:22 | Super: *the candidate who had "alpha" under soft skills* (shown over a smug candidate) |
| 0:29 | Business card: "Prism, AI recruiting agency / TryPrism.com" |
| 0:35 | Laptop boot screen with the Prism icon |
| 0:38 | Chat input: "I want a web developer with 3+…" |
| 0:39–0:45 | Bot: "Got it. Any specific language they need to know?" → "Yes – TypeScript" → "Anything else that matters?" → "They need to be based in SF and have startup experience." |
| 0:46 | Loader: ✓ Sourcing 900M+ profiles ✓ Scoring against your role ✓ Filtering by location, seniority ✓ Ranking by fit |
| 0:48–0:54 | Candidate cards (Tabita B. 92%, Cameron H., Aiyana R.) with tags, experience and education |
| 0:51 | Refine bar: "Actually – let's narrow this. They need B2B software experience" |
| 0:56 | "Candidates being contacted…" Animated graph: Prism icon → LinkedIn and email nodes → six avatars |
| 0:59 | Dashboard grid, then "6 interviews booked" |
| 1:04–1:15 | Floating chips beside each candidate: Visa-ready, 2+ Years of exp., GraphQL + REST, Owned 0→1 product launch, 4+ years of exp., Tech lead on 2+ teams, Conference speaker |
| 1:19 | Phone lock screen: "Theo signed the offer!" |
| 1:21 | End card: Prism icon and "tryprism.com" over the wide shot |

## 4. Shot list (54 cuts)

Codes: W = wide, M = medium, MCU = medium close-up, CU = close-up, ECU = extreme close-up, POV = point of view, OTS = over the shoulder.

| # | In–Out (s) | Dur | Shot | Action | Text / UI | Beat |
|---|---|---|---|---|---|---|
| 1 | 0.0–1.3 | 1.3 | W, static, glass office | Recruiter leans back, feet up | – | A |
| 2 | 1.3–2.7 | 1.4 | M, slow push, desk foreground | Newton's cradle and laptop, him relaxed behind | – | A |
| 3 | 2.7–4.0 | 1.3 | M | Turns in his chair | Super "Hiring shouldn't be" | A |
| 4 | 4.0–5.3 | 1.3 | CU | Looks at the screen, frowns | – | A |
| 5 | 5.3–7.9 | 2.6 | Screen insert | Slack notifications stack | 3 pings | B |
| 6 | 7.9–11.8 | 3.9 | M, low angle behind the cradle, CV pile grows (time-lapse) | Head in hands as the paper stack rises | – | C |
| 7 | 11.8–12.5 | 0.6 | ECU | Rubber stamp comes down | – | C |
| 8 | 12.5–12.9 | 0.5 | ECU | Stamp lifts | – | C |
| 9 | 12.9–14.0 | 1.1 | ECU | CV marked REJECTED, flung away | REJECTED | C |
| 10 | 14.0–15.2 | 1.1 | Back-of-head OTS | He looks up at the next candidate | – | C |
| 11 | 15.2–17.9 | 2.7 | POV across desk | Candidate in the chair | "50 years of experience…apparently" | C |
| 12 | 17.9–18.6 | 0.7 | POV | Shuffling papers, candidate leaves | – | C |
| 13 | 18.6–19.5 | 0.9 | POV insert | CV with "<your name here>" | gag | C |
| 14 | 19.5–20.9 | 1.4 | POV | Candidate presents a laptop | "AI-generated CV" | C |
| 15 | 20.9–21.6 | 0.7 | POV insert | CV "Shmingus Dates" | gag | C |
| 16 | 21.6–23.9 | 2.3 | POV | Smug candidate, feet on his desk | "alpha under soft skills" | C |
| 17 | 23.9–24.1 | 0.2 | Whip-pan flash | Transition | – | C |
| 18 | 24.1–25.8 | 1.7 | MCU | Head in hands, defeated | – | C |
| 19 | 25.8–28.3 | 2.5 | W through a glass jar, foreground blur | Alone and small in the office ("still no one") | – | C |
| 20 | 28.3–30.2 | 1.9 | CU hands | Pulls a black card out of the pile | Prism card | D |
| 21 | 30.2–32.5 | 2.3 | MCU, frontal | Flips the card, studies it | TryPrism.com | D |
| 22 | 32.5–34.1 | 1.7 | CU, side | Starts typing | – | E |
| 23 | 34.1–35.0 | 0.9 | Frontal, laptop POV | Fingers ready, determined | – | E |
| 24 | 35.0–36.5 | 1.4 | M, laptop | Boots to the Prism logo | Logo | E |
| 25 | 36.5–37.5 | 1.1 | Laptop POV | Typing | – | E |
| 26 | 37.5–39.4 | 1.9 | Full-screen UI | Types the brief | "I want a web developer with 3+" | E |
| 27 | 39.4–40.4 | 1.0 | UI on the laptop | Bot asks a question | chat | E |
| 28 | 40.4–41.2 | 0.8 | Laptop POV | Mock-thinking face (comic beat) | – | E |
| 29 | 41.2–43.1 | 1.9 | UI | Answers TypeScript | chat | E |
| 30 | 43.1–44.2 | 1.1 | CU, low | Typing | – | E |
| 31 | 44.2–49.0 | 4.8 | Full-screen UI, then laptop | More chat → loader checklist → first card | loader, card | E |
| 32 | 49.0–49.6 | 0.6 | MCU behind a glass HUD | Swipes a card away (✓) | HUD | E |
| 33 | 49.6–51.0 | 1.3 | UI | Next candidate card | card | E |
| 34 | 51.0–53.9 | 3.0 | M, HUD bar in front | Types a refinement | "Actually – let's narrow this…" | E |
| 35 | 53.9–54.8 | 0.8 | UI | New card | card | E |
| 36 | 54.8–56.1 | 1.3 | MCU, HUD | Swipes, approves | HUD | E |
| 37 | 56.1–60.3 | 4.3 | Full-screen UI | Outreach graph animates, then the dashboard on the laptop | "Candidates being contacted…" | E |
| 38 | 60.3–63.1 | 2.8 | MCU, low, HUD halo | Arms crossed, smug grin | "6 interviews booked" (mirrored, on glass) | E→F |
| 39 | 63.1–63.3 | 0.2 | Whip pan | Transition, **grade turns warm** | – | F |
| 40 | 63.3–64.2 | 0.9 | M | Stands, shakes a candidate's hand | – | F |
| 41 | 64.2–64.5 | 0.3 | Whip pan | Chips fly past | chips | F |
| 42 | 64.5–66.5 | 2.0 | MCU, candidate 1 | Talks, relaxed | Visa-ready / 2+ yrs | F |
| 43 | 66.5–67.4 | 0.9 | MCU, candidate 1 | Gestures | chips | F |
| 44 | 67.4–68.4 | 1.0 | MCU, recruiter, reverse | Engaged, laughing | – | F |
| 45 | 68.4–70.3 | 1.9 | MCU, candidate 2 | Laughing | GraphQL + REST | F |
| 46 | 70.3–72.3 | 2.0 | MCU, candidate 3 | Talking | Owned 0→1 launch | F |
| 47 | 72.3–73.1 | 0.8 | W OTS | Recruiter animated | – | F |
| 48 | 73.1–74.2 | 1.1 | MCU, candidate 4 | Talking | 4+ yrs | F |
| 49 | 74.2–75.0 | 0.9 | MCU, recruiter | Talking | – | F |
| 50 | 75.0–76.4 | 1.3 | MCU, candidate 5 | Talking | Tech lead / Conference speaker | F |
| 51 | 76.4–77.4 | 1.0 | CU | Handshake | – | F |
| 52 | 77.4–79.0 | 1.6 | M (bookend of 1) | Hands behind head, feet up, eyes closed | – | G |
| 53 | 79.0–81.0 | 2.0 | Top-down insert | Phone lights up | "Theo signed the offer!" | G |
| 54 | 81.0–85.6 | 4.6 | W (bookend of 1) | Logo builds over the shot | logo + URL | G |

Sound (inferred, since whisper can't detect music or effects): a light, ticking score under A to C, then a drop and silence at 29 s. Stamp thuds and paper whooshes. UI blips and chimes in E, and a warmer, fuller track from the 63 s whip.

---

## 5. mylynk.ai: what to carry over

**What mylynk actually is (from the site):** "The AI-native recruitment agency." It is a service, not software: you brief it like an agency. Its agent, **Lynk**, does four things:
1. Reads your brief and pulls out the criteria as editable chips.
2. Reads every profile from the open web (portfolios, papers, talks, communities) against the brief.
3. Shortlists and ranks the strongest first ("High match" or "Worth a call"), then writes the first message in your voice.
4. **Interviews every candidate itself on a call**, then sends a written report: the claims made, what held up when probed, and what is still open.

Roles: engineering, product, design and GTM, senior to lead.

Hero line: "Meet the relevant Candidate, *a lot faster.*" Section line: "Lynk reads all of them. *You meet the best.*"

That fourth step is the big upgrade over Prism. Prism ends at "6 interviews booked". mylynk can show Lynk *running* the interviews, which makes the payoff stronger.

**Brand kit** (in `brand/`):

| Element | Value |
|---|---|
| Logo | `Logo_mylynkai.png`, the "mylynk.ai" wordmark in a blue gradient, 803×311, transparent |
| Mascot | **Lynk**, a glossy periwinkle-blue 3D blob with two black oval eyes. It peeks and smiles (^^) on the site. Use it everywhere Prism uses its triangle icon. |
| Background | `#131311` (warm near-black) |
| Text | `#EDEAE1` (warm off-white) |
| Accent | `#6E9BFF` (soft blue, the italic highlight) |
| CTA | `#2563EB` (blue button) |
| Display type | **Source Serif 4**, with the italic in accent blue. This already matches Prism's serif-italic supers. |
| UI type | Inter |
| UI motifs | Brief card with highlighted phrases, criteria chips, a "profiles read" counter, a ranked shortlist with initials avatars (PS, JA, MK), a "First message, in your voice" card |

Social proof on the site comes from Indian brands: PensionBox, Wakefit, FedBank, Tap Invest. **Don't put those real founders in the video.** Use fictional people only.

Prism is a direct competitor in the same category. **Keep the structure and devices, and rewrite every line.** Don't reuse "900M+ profiles", "faster and cheaper", or any number mylynk doesn't claim. The site's "profiles read" counter is the honest equivalent.

## 6. Adaptation: "Build for ten"

**Thesis (from your friend):** every org chases $1M ARR rather than $10M. What stops them is the team. "You fall to the level of your capabilities," so in the film: *you fall to the level of your team.*

**Protagonist:** a newly funded Indian founder in their late 20s, hiring alone. The setting is a Bengaluru startup office: exposed brick or glass, a whiteboard, a filter-coffee steel tumbler. Swap the props:
- The **Newton's cradle** becomes a **whiteboard with "$1M ARR" crossed out and "$10M" written next to it**. Keep it in the bookend shots.
- The **"RECRUITER" nameplate** becomes **"FOUNDER & CEO (and Head of Hiring, apparently)"**.

**Grade:** keep the cold-to-warm shift. Problem half: cool and slightly teal. Payoff: warm cream, which also suits the brand's warm `#EDEAE1` and `#131311`.

### Draft script (about 125 words of VO, so it still breathes over 85 s)

| Beat | Time | Picture | VO | Super / UI |
|---|---|---|---|---|
| A | 0–5 | Wide: founder leaning back, whiteboard behind with "$1M ARR" | Everyone's building to a million. | *Everyone's building to 1M.* |
| A | | Push-in on the whiteboard: "$1M" crossed out, "$10M" written | You raised to build ten. | |
| B | 5–8 | Phone or Slack: investor pings stack | Then the money lands, and the real question shows up. | "Congrats on the round 🎉" → "What's the hiring plan?" → "Board meeting Friday. Need 3 senior hires in." |
| C | 8–24 | Pile-up montage: LinkedIn and Naukri inbox at 400+, POV interviews, REJECTED stamp | Four hundred applications. | Gags (pick 4): *Notice period: 90 days (negotiable to 120)* · *"Proficient in ChatGPT"* · *12 years of experience in a 6-year-old framework* · *"Basically a 10x" (cousin's referral)* · *"You're on mute"* · *Accepted the offer… then the counter-offer* |
| | | | Ninety-day notice periods. The "10x" referral. The one who ghosted after the offer. | |
| | | | You read everything. Take every call. And still… no one. | |
| C′ | 24–28 | CU, founder defeated. Slow pull-out through the glass, small in the frame | This is where most ten-million dreams break. You don't rise to your vision. You fall to the level of your team. | |
| D | 28–32 | Music drops. Lynk (the blob) peeks over the top of the laptop screen and blinks. Founder notices, half-smiles | Okay. Start again. | |
| E | 32–36 | Laptop wakes to the mylynk.ai wordmark. Lynk bounces in | Introducing mylynk.ai, the AI-native recruitment agency. | |
| E | 36–42 | Founder pastes a brief. Phrases highlight and pop out as chips | Brief it like you'd brief an agency. | "Senior backend engineer, payments. Bengaluru or remote. Has owned on-call." → chips: Senior · 5–8 yrs · Payments · On-call · Bengaluru/Remote |
| E | 42–48 | "Profiles read" counter spins up. Glass HUD of profiles streams past the founder | Lynk reads every profile against it. Not hundreds. The right few. | *profiles read* (ticking) |
| E | 48–52 | Founder types a refinement on the HUD bar, and the shortlist re-ranks | Change your mind? So does the shortlist. | "Actually: they need to have scaled a fintech, 0→1." |
| E | 52–56 | Shortlist: PS, JA, MK with High match / Worth a call. "First message, in your voice" card writes itself | It reaches out in your voice… | |
| E | 56–60 | **New beat:** Lynk on a call. Blob with a voice waveform and a candidate on video. Cut to the written report card | …interviews every candidate, and sends you what held up. | Report: *Claims made · What held up · Still open* |
| E→F | 60–63 | Founder, arms crossed, grinning. Glass halo | | *3 finalists, ready to say yes* |
| F | 63–77 | Whip pan, grade turns warm. Founder meets 4 candidates (Indian, varied), chips float by each | You only meet the people worth meeting. | Chips: *Scaled UPI payments to 10M txns/day* · *Owned on-call* · *Ex-founder* · *Notice: 30 days* (gag payoff) · *Led a team of 8* |
| G | 77–79 | Bookend wide: feet up, whiteboard now reads "$10M" with hires filled | | |
| G | 79–81 | Phone insert | | "Arjun accepted the offer 🎉" |
| G | 81–85 | End card over the wide shot: wordmark, and Lynk blinks once | mylynk.ai. Build the team that gets you to ten. | *Meet the relevant candidate, a lot faster.* · mylynk.ai |

Alternate end lines:
- "Hire for ten, not one."
- "Your vision, fully staffed."
- "Don't fall to the level of your team. Raise it."

## 7. Production prep (next stage: Seedance and similar)

Tag every shot before prompting:

| Tag | Use for | Shots (adapted) |
|---|---|---|
| **GEN** | Live-action clips of 2–5 s from Seedance, Kling or Veo | A, C (POV interviews, stamp, head in hands, wides), D, F, G wides |
| **UI-MOTION** | Build in After Effects, Figma or Rive from real mylynk UI. Gen video garbles text. | Slack pings, brief → chips, counter, shortlist, outreach message, report, phone notification, end card |
| **COMP** | Gen plate with text added in post | Glass HUD shots, floating chips in F, Lynk peeking over the laptop (3D blob composited) |

Before any prompting:
1. **Character sheet** for the founder: face, wardrobe and office, so you get the same person across around 30 clips. Use a reference image in every prompt.
2. **Lynk 3D model or turnaround.** Get the real asset from the mylynk team if they have it, rather than generating it.
3. **Location bible**: one office, plus fixed prop positions (whiteboard, nameplate, tumbler).
4. **Aspect ratios:** master in 16:9, and plan a 9:16 cut for LinkedIn and Instagram, since founders watch on phones.
5. **Voiceover:** a real VO artist or a cloned voice, recorded first, then edit picture to the VO, the way Prism clearly did.
