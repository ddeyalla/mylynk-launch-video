"""Build the script review page (review/index.html) and script-v7.md from one source of truth.
python3 review/build_review.py
"""
import html, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
E = html.escape

# Each beat: (time, label, picture, audio). Audio lines starting "VO:" / "LYNK:" etc. are spoken; [..] is a stage note.
SCRIPTS = [
    dict(
        id="hire-ten", n=1, title="So you want to hire ten?", length="30 s", hook="2 s",
        kind="Short · founder-facing · AlgoExpert structure",
        idea="The AlgoExpert ad, aimed at founders. One deadpan question, then a rapid verb chain that walks the whole product in seven seconds, a red-to-green payoff, and a closing line that echoes the opening question.",
        borrows="AlgoExpert: second-person hook in 2 s, one cut per verb (~1 s), repeated framing for the failures, deadpan face as the turn, loop-close ending. Text lives inside the product UI, never as captions.",
        beats=[
            ("0:00", "Hook", "Founder to camera, plain pale wall, deadpan. Static.", "FOUNDER: So you want to hire ten engineers by March?"),
            ("0:02", "", "Browser. Types mylynk.ai, pastes their company URL.", "VO: Go to mylynk. Paste your website."),
            ("0:04", "Verb chain", "One cut per verb, ~1 s each: company card builds from the URL → role chip typed → candidate stack fans out → cards re-rank → top six lift → phone rings.", "VO: Lynk learns your company. Name the role. It reads every candidate. Ranks them. Picks the few. Calls each one."),
            ("0:10", "", "Lynk's call screen. Same framing twice. Both end on a red ✗.", "VO: Says they're a 10x? Lynk asks how. Says they scaled payments? Lynk asks to what.\nCANDIDATE: Uh… a lot?"),
            ("0:17", "Turn", "Back to the founder's deadpan face.", "VO: Can't defend it? Doesn't reach you."),
            ("0:19", "Payoff", "Lynk (the blob) gives one tiny nod. Report card flips red to green: Claims made · Held up · Still open.", "VO: Can? You get them, with a note on every claim that held up."),
            ("0:25", "Pitch", "mylynk.ai wordmark, Lynk blinks.", "VO: mylynk. The AI-native recruitment agency."),
            ("0:28", "Loop close", "Founder, same framing as 0:00.", "FOUNDER: So. Still want to hire ten by March? Tell Lynk."),
        ],
        notes="Cut-down for paid social. Works without sound if the UI carries the verbs.",
    ),
    dict(
        id="level", n=2, title="The level of your team", length="51 s", hook="3 s",
        kind="Hero · founder-facing · problem → agitate → solution → pitch",
        idea="The full story for founders. Name the pain fast, twist the knife with one real moment (the hire who can't explain their own resume), then show the four steps and end on a single ask.",
        borrows="OSlash/Prism: comic resume gags as the pile-up. tal: one beat of silence before the reveal. AlgoExpert: the repeated-framing call chain inside the solution. Apple: one idea per shot, supers only on the spoken word.",
        beats=[
            ("0:00", "Hook", "Black. A notification: 'Congrats on the round 🎉'. A second slides under it: 'Board: 10 engineers by March.'", "VO: You raised. Now you need ten engineers. By March."),
            ("0:03", "Problem", "Fast cuts, ~1 s: job post goes live → inbox 400+ → resume gags as supers: 'Proficient in ChatGPT' · 'Notice: 90 days' · 'Basically a 10x'.", "VO: So you post the role. Four hundred applications. Every one says senior. Every one says ten x. You take forty calls a week."),
            ("0:11", "Agitate", "Founder on a call. Candidate: 'The… which outage?' Founder alone at night; slow pull-out through the glass.", "VO: And the one you finally hire can't explain the system on their own resume. You don't rise to your plan. You fall to the level of your team."),
            ("0:21", "Turn", "Music drops to near-silence for 0.6 s. Lynk peeks over the laptop and blinks.", "VO: Unless someone checks first."),
            ("0:23", "Solution", "Founder pastes the company URL → context cards build (product, stage, stack). Types the role in plain words. Counter spins through candidates; cards rank.", "VO: Send mylynk your website. Lynk learns what you build. Tell it the role, in plain words. It reads every candidate, ranks them, picks the few…"),
            ("0:34", "", "Lynk's call screen, same framing twice: red ✗, then green ✓.", "VO: …and calls each one. Claims ten x? Lynk asks how. Led the migration? Lynk asks what broke."),
            ("0:40", "Pitch", "Three shortlist cards land on the founder's screen, each with its report: Claims made · Held up · Still open.", "VO: Only the ones who can defend their resume reach you."),
            ("0:44", "CTA", "End card: Lynk, mylynk.ai. Super: Hire what holds up.", "VO: mylynk. The AI-native recruitment agency. Bring us one open role."),
            ("0:49", "Stinger", "The 10x candidate's call tile pops up over the end card.", "CANDIDATE: Hey… can I redo that call?"),
        ],
        notes="Replaces v6. Carries over its best bits (the gags, the thesis line, the stinger) and drops the slow Zoom-gallery opening.",
    ),
    dict(
        id="which-outage", n=3, title="Which outage?", length="30 s", hook="3 s",
        kind="Short · founder-facing · cold open on the product",
        idea="Open on the funniest true moment in the product: Lynk catching a padded resume mid-call. The laugh is the hook, the rest explains it.",
        borrows="Prism: the product doing its job as the opening shot. AlgoExpert: three calls in identical framing, red/green. v6: the stinger.",
        beats=[
            ("0:00", "Hook", "Lynk's call screen: waveform on the left, a confident candidate on the right.", "LYNK: Walk me through the outage you fixed.\nCANDIDATE: The… which outage?"),
            ("0:03", "", "Hard cut to black. Supers word by word on the VO.", "VO: Every resume says senior. Lynk calls to check."),
            ("0:06", "", "Company URL pasted → context card. Role typed. Candidate cards rank.", "VO: Paste your website. Name the role. Lynk reads every candidate, ranks them, and calls the best few."),
            ("0:12", "Proof", "Three calls, ~2.5 s each, identical framing: green, red, green.", "LYNK: Why Kafka over a queue?  C1: Ordering. We replay events. ✓\nLYNK: Which team did you lead?  C2: …define lead? ✗\nLYNK: Where did p99 land?  C3: Ninety milliseconds. ✓"),
            ("0:20", "Payoff", "The two green candidates' report cards slide to the founder.", "VO: You get the ones who held up. With the receipts."),
            ("0:25", "CTA", "End card.", "VO: mylynk. Hire what holds up."),
            ("0:28", "Stinger", "The first candidate again.", "CANDIDATE: Can I… redo that call?"),
        ],
        notes="Shortest path to the product's unique feature: an agent that calls and checks. The opening and the stinger are the same character, so the film closes on itself.",
    ),
    dict(
        id="hey-lynk", n=4, title="hey lynk", length="35 s", hook="4 s",
        kind="No voiceover · chat-told · music only",
        idea="The tal film's language: the whole story told in a chat between the founder and Lynk, black and white until Lynk starts working, then colour. Lynk talks lowercase and a bit cheeky.",
        borrows="tal: no VO, phone close-ups with shallow focus, black and white as 'the old way', one silent beat before the payoff, outcome as proof, silent end card.",
        beats=[
            ("0:00", "Hook", "Black and white. Founder at 2 a.m., laptop glow, 400 unread. Supers slam in on the beat: '412 applications.' → '0 hires.'", "[music: low pulse]"),
            ("0:04", "", "Phone close-up, shallow focus. Founder types.", "FOUNDER: hey lynk\nFOUNDER: need 10 backend engineers by march 😭\nLYNK: send me your website."),
            ("0:09", "", "Founder pastes the URL. Older bubbles blur as new ones stack.", "LYNK: got it. payments infra, series A, bengaluru. who first?\nFOUNDER: senior platform eng. must have owned on-call."),
            ("0:14", "Turn", "Counter spins through candidates. Music cuts for 0.5 s.", "LYNK: reading everyone 👀"),
            ("0:16", "Solution", "Colour floods in. Voice-note waveforms float up; claim cards: 'basically a 10x' → couldn't explain how ✗ · 'cut p99 380 → 90 ms' → held up ✓.", "LYNK: called 12. asked them the hard stuff."),
            ("0:22", "Payoff", "Three ranked cards slide in: High match · High match · Worth a call.", "LYNK: 5 defended every line. sending them over."),
            ("0:27", "", "Lynk the blob bounces into the corner of the chat.", "FOUNDER: wait. you called them?\nLYNK: you were busy 🙂"),
            ("0:30", "End", "Silent end card: Lynk, mylynk.ai, 'The AI-native recruitment agency.' · 'Bring us one open role.'", "[music out]"),
        ],
        notes="Cheapest to produce and safest on mute (feeds, LinkedIn autoplay). The numbers in the chat are illustrative.",
    ),
]

RULES = [
    ("Type", "Inter Display 600 for supers (tracking −3.5%, leading 0.95), with Instrument Serif italic on one accent word. Replaces the current font."),
    ("Voice pace", "About 3.0–3.3 words a second. It feels close to 1.5×, but comes mostly from fewer words and pauses under 0.25 s. A literal 1.5× (~225 wpm) tires listeners."),
    ("Cuts", "Average shot 1.5 s; about 1 s per clause in the verb chains. Hard cuts on the beat."),
    ("Text", "A super appears only on the word being spoken, six words at most. Nothing on screen over silence except the end card."),
    ("Music", "Three hits: the hook, the Lynk reveal (with half a second of near-silence before it), and the end card."),
    ("Build", "three.js and HTML as before, no Blender. Lynk's call screen and the claim cards become the hero UI."),
]

FLOW = ["Paste your website", "Lynk learns the company", "Name the role", "Reads and ranks every candidate", "Shortlists a few", "Calls each one", "Sends you who held up"]

QUESTIONS = [
    "Which one script would you make first? Is there a second you'd cut down from it?",
    "Is 'Bring us one open role' the right ask, or should the film end on 'Tell Lynk who you need'?",
    "Is any line too cute, or too long to say in one breath?",
]

FILMS = {  # rendered cut shown under its script
    "level": ("v7_hero.mp4", "v7_hero_poster.jpg", "v7 · 47.6 s", "First cut: problem, agitate, turn, product flow, CTA, stinger. New type (Inter + Instrument Serif), faster VO, no dead air."),
    "hire-ten": ("v7_cut30.mp4", "v7_cut30_poster.jpg", "v7 · 30.0 s", "Cut-down in the AlgoExpert shape: presenter hook, one cut per verb, two failed calls, payoff, loop close."),
}
VIDEOS = [
    ("v6", "v6.mp4", "v6_poster.jpg", "53.8 s", "Things you hear after you raise", "Zoom-call soundbites, callback ending, 1.2× pace. Feedback so far: script weak, dead air under random text, font cheap."),
    ("v5", "v5.mp4", "v5_poster.jpg", "55.6 s", "Same story, older ending", "Before the callback ending and the speed-up."),
]


def words(s):
    spoken = " ".join(l.split(":", 1)[1] if re.match(r"^[A-Z0-9 ]+:", l) else "" for l in s.split("\n") if not l.startswith("["))
    return len(re.findall(r"[A-Za-z0-9']+", spoken))


def secs(t):
    m, s = t.split(":"); return int(m) * 60 + int(s)


def audio_html(a):
    out = []
    for line in a.split("\n"):
        if line.startswith("["):
            out.append(f'<p class="cue">{E(line.strip("[]"))}</p>')
            continue
        m = re.match(r"^([A-Z0-9 ]+):\s*(.*)$", line)
        if m:
            who, txt = m.groups()
            # inline extra speakers (C1:, C2:) inside one line
            txt = re.sub(r"\s{2}(C\d):", lambda mm: f'</span> <b class="who">{mm.group(1)}</b> <span>', E(txt))
            out.append(f'<p><b class="who">{E(who.title() if who not in ("VO",) else "VO")}</b> <span>{txt}</span></p>')
        else:
            out.append(f"<p>{E(line)}</p>")
    return "".join(out)


def script_html(s):
    total_words = sum(words(b[3]) for b in s["beats"])
    rows = []
    for t, label, pic, aud in s["beats"]:
        rows.append(f"""<div class="beat"><div class="t"><span>{t}</span>{f'<em>{E(label)}</em>' if label else ''}</div>
<div class="pic">{E(pic)}</div><div class="aud">{audio_html(aud)}</div></div>""")
    read = []
    for _, _, _, aud in s["beats"]:
        for line in aud.split("\n"):
            if line.startswith("["): continue
            m = re.match(r"^([A-Z0-9 ]+):\s*(.*)$", line)
            if m: read.append(f"<p><b>{E(m.group(1).title() if m.group(1) != 'VO' else 'VO')}</b> {E(re.sub(r'  (C[0-9]):', r' / \1:', m.group(2)))}</p>")
    return f"""<section class="script" id="{s['id']}">
<header><span class="num">Script {s['n']}</span><h2>{E(s['title'])}</h2>
<p class="kind">{E(s['kind'])}</p>
<dl class="meta"><div><dt>Length</dt><dd>{s['length']}</dd></div><div><dt>Hook lands</dt><dd>{s['hook']}</dd></div><div><dt>Spoken words</dt><dd>{total_words}</dd></div></dl></header>
<p class="idea">{E(s['idea'])}</p>
<p class="borrows"><b>Borrowed from the references</b> {E(s['borrows'])}</p>
<div class="beats"><div class="beat head"><div>Time</div><div>Picture</div><div>Audio</div></div>{''.join(rows)}</div>
<details class="read"><summary>Clean read</summary>{''.join(read) or '<p>No voiceover. Chat and music only.</p>'}</details>
<p class="note">{E(s['notes'])}</p>
{film(s['id'])}
</section>"""


def film(sid):
    if sid not in FILMS: return ""
    f, p, d, c = FILMS[sid]
    return f"""<figure class="vid film"><p class="sec-h">Watch the cut</p><video controls preload="none" playsinline poster="{p}" src="{f}"></video>
<figcaption><b>{d}</b><span>{E(c)}</span></figcaption></figure>"""


def page():
    nav = "".join(f'<a href="#{s["id"]}"><span>{s["n"]}</span>{E(s["title"])}<small>{s["length"]}</small></a>' for s in SCRIPTS)
    vids = "".join(f"""<figure class="vid"><video controls preload="none" playsinline poster="{p}" src="{f}"></video>
<figcaption><b>{k}</b> · {d} · {E(t)}<span>{E(c)}</span></figcaption></figure>""" for k, f, p, d, t, c in VIDEOS)
    rules = "".join(f"<div><dt>{E(a)}</dt><dd>{E(b)}</dd></div>" for a, b in RULES)
    flow = "".join(f"<li>{E(x)}</li>" for x in FLOW)
    qs = "".join(f"<li>{E(q)}</li>" for q in QUESTIONS)
    return f"""<title>Lynk Film Scripts</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap">
<style>
/* Layout: a screenplay binder. Sticky script index on the left, one long column of beat sheets on the right. */
:root {{
  --bg:#131311; --panel:#1b1b18; --line:#2c2b27; --fg:#edeae1; --mute:#9b978c; --lynk:#8b9bff; --red:#ff7a6b; --green:#7fd6a0;
  --display:"Inter",system-ui,sans-serif; --serif:"Instrument Serif",Georgia,serif; --mono:"JetBrains Mono",ui-monospace,monospace;
  color-scheme:dark;
}}
@media (prefers-color-scheme: light) {{ :root:not([data-theme="dark"]) {{ --bg:#f5f4ef; --panel:#ecebe4; --line:#d9d6cc; --fg:#17171a; --mute:#6b685f; --lynk:#3446d6; --red:#c2412f; --green:#1f8a4c; color-scheme:light; }} }}
:root[data-theme="light"] {{ --bg:#f5f4ef; --panel:#ecebe4; --line:#d9d6cc; --fg:#17171a; --mute:#6b685f; --lynk:#3446d6; --red:#c2412f; --green:#1f8a4c; color-scheme:light; }}
* {{ box-sizing:border-box; }}
body {{ background:var(--bg); color:var(--fg); font:400 15px/1.55 var(--display); font-variation-settings:"opsz" 14; }}
.wrap {{ max-width:1180px; margin:0 auto; padding-block:48px 96px; padding-left:max(16px, env(safe-area-inset-left, 0px)); padding-right:max(16px, env(safe-area-inset-right, 0px)); display:grid; grid-template-columns:230px minmax(0,1fr); gap:56px; }}
nav {{ position:sticky; top:calc(env(safe-area-inset-top, 0px) + 24px); align-self:start; display:grid; gap:2px; }}
nav .lbl {{ font:500 11px/1 var(--mono); letter-spacing:.08em; text-transform:uppercase; color:var(--mute); margin:0 0 10px; }}
nav a {{ display:grid; grid-template-columns:22px 1fr auto; gap:8px; align-items:baseline; color:var(--fg); text-decoration:none; padding:7px 8px; border-radius:6px; font-size:14px; }}
nav a:hover, nav a:focus-visible {{ background:var(--panel); outline:none; }}
nav a span {{ font:500 12px var(--mono); color:var(--lynk); }} nav a small {{ font:12px var(--mono); color:var(--mute); }}
nav .sep {{ height:1px; background:var(--line); margin:12px 0; }}
main {{ min-width:0; display:grid; gap:72px; }}
.hero h1 {{ font:600 clamp(40px,6vw,72px)/.95 var(--display); font-variation-settings:"opsz" 32; letter-spacing:-.04em; margin:0 0 18px; text-wrap:balance; }}
.hero h1 i {{ font-family:var(--serif); font-weight:400; letter-spacing:-.01em; color:var(--lynk); }}
.hero p {{ max-width:62ch; color:var(--mute); margin:0 0 12px; font-size:16px; }}
.flow {{ list-style:none; padding:0; margin:24px 0 0; display:flex; flex-wrap:wrap; gap:6px; counter-reset:f; }}
.flow li {{ counter-increment:f; font-size:13px; padding:6px 10px 6px 8px; border:1px solid var(--line); border-radius:999px; }}
.flow li::before {{ content:counter(f); font:500 11px var(--mono); color:var(--lynk); margin-right:6px; }}
.sec-h {{ font:500 11px/1 var(--mono); letter-spacing:.08em; text-transform:uppercase; color:var(--mute); margin:0 0 16px; }}
.rules {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:1px; background:var(--line); border:1px solid var(--line); border-radius:10px; overflow:hidden; margin:0; }}
.rules div {{ background:var(--bg); padding:16px 18px; }} .rules dt {{ font-weight:600; margin-bottom:4px; }} .rules dd {{ margin:0; color:var(--mute); font-size:14px; }}
.script header {{ display:grid; gap:6px; margin-bottom:18px; }}
.num {{ font:500 12px var(--mono); color:var(--lynk); letter-spacing:.04em; }}
.script h2 {{ font:600 clamp(30px,4vw,44px)/1 var(--display); font-variation-settings:"opsz" 32; letter-spacing:-.035em; margin:0; text-wrap:balance; }}
.kind {{ margin:0; color:var(--mute); }}
.meta {{ display:flex; flex-wrap:wrap; gap:28px; margin:10px 0 0; }}
.meta dt {{ font:500 10.5px var(--mono); letter-spacing:.08em; text-transform:uppercase; color:var(--mute); }} .meta dd {{ margin:2px 0 0; font:500 18px var(--mono); font-variant-numeric:tabular-nums; }}
.idea {{ font:400 21px/1.4 var(--serif); max-width:60ch; margin:0 0 12px; }}
.borrows {{ font-size:14px; color:var(--mute); max-width:75ch; margin:0 0 22px; }} .borrows b {{ color:var(--fg); font-weight:600; margin-right:6px; }}
.beats {{ border-top:1px solid var(--line); }}
.beat {{ display:grid; grid-template-columns:92px minmax(0,1fr) minmax(0,1.15fr); gap:20px; padding:14px 0; border-bottom:1px solid var(--line); }}
.beat.head {{ font:500 10.5px var(--mono); letter-spacing:.08em; text-transform:uppercase; color:var(--mute); padding:10px 0; }}
.t span {{ display:block; font:500 14px var(--mono); font-variant-numeric:tabular-nums; }} .t em {{ font-style:normal; font-size:12px; color:var(--lynk); }}
.pic {{ color:var(--mute); font-size:14px; }}
.aud p {{ margin:0 0 6px; }} .aud p:last-child {{ margin:0; }}
.who {{ font:600 10.5px var(--mono); letter-spacing:.06em; text-transform:uppercase; color:var(--lynk); margin-right:4px; }}
.cue {{ font-style:italic; color:var(--mute); }}
.read {{ margin-top:18px; border:1px solid var(--line); border-radius:10px; padding:4px 18px; }}
.read summary {{ cursor:pointer; font-weight:600; padding:10px 0; }} .read p {{ margin:0 0 6px; }} .read p:last-child {{ margin-bottom:14px; }} .read b {{ font:600 11px var(--mono); text-transform:uppercase; letter-spacing:.06em; color:var(--lynk); margin-right:6px; }}
.note {{ margin:14px 0 0; font-size:14px; color:var(--mute); }}
.pick {{ background:var(--panel); border-radius:12px; padding:22px 24px; }}
.pick p {{ margin:0 0 10px; max-width:70ch; }} .pick p:last-child {{ margin:0; }}
.vids {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(280px,1fr)); gap:20px; }}
.vid {{ margin:0; }} .vid video {{ width:100%; max-width:100%; aspect-ratio:16/9; background:#000; border-radius:10px; display:block; }}
.film {{ margin-top:28px; }} .film .sec-h {{ margin-bottom:12px; }}
.vid figcaption {{ font-size:14px; margin-top:10px; }} .vid figcaption span {{ display:block; color:var(--mute); margin-top:4px; }}
ol.q {{ margin:0; padding-left:20px; display:grid; gap:8px; max-width:70ch; }}
a:focus-visible {{ outline:2px solid var(--lynk); outline-offset:2px; }}
@media (max-width:860px) {{
  .wrap {{ grid-template-columns:minmax(0,1fr); gap:32px; padding-block:28px 64px; }}
  nav {{ position:static; }}
  .beat {{ grid-template-columns:minmax(0,1fr); gap:6px; }} .beat.head {{ display:none; }}
  .t {{ display:flex; gap:10px; align-items:baseline; }}
}}
@media (prefers-reduced-motion: reduce) {{ * {{ scroll-behavior:auto !important; }} }}
html {{ scroll-behavior:smooth; }}
</style>
<div class="wrap">
<nav aria-label="Scripts"><p class="lbl">Scripts</p>{nav}<div class="sep"></div>
<a href="#pick"><span>→</span>My pick<small></small></a><a href="#rules"><span>→</span>How it'll be cut<small></small></a><a href="#earlier"><span>→</span>Earlier cuts<small></small></a><a href="#questions"><span>→</span>Questions<small></small></a></nav>
<main>
<section class="hero">
<h1>Four ways to launch <i>Lynk.</i></h1>
<p>Four scripts for the mylynk.ai launch film, written for founders scaling to $10M ARR. Two are 30-second cuts with the hook inside five seconds. One is the full problem-to-pitch story. One has no voiceover at all.</p>
<p>All four stick to the product as it works today, and stop when Lynk hands the founder the shortlist:</p>
<ol class="flow">{flow}</ol>
</section>
{''.join(script_html(s) for s in SCRIPTS)}
<section id="pick"><p class="sec-h">My pick</p><div class="pick">
<p><b>Make Script 2 the hero film.</b> It has the most story and the strongest close.</p>
<p><b>Cut Script 1 from the same footage</b> for paid social. Script 4 is the cheapest fallback if time is short.</p>
</div></section>
<section id="rules"><p class="sec-h">How it'll be cut</p><dl class="rules">{rules}</dl></section>
<section id="earlier"><p class="sec-h">Earlier cuts, for reference</p><div class="vids">{vids}</div></section>
<section id="questions"><p class="sec-h">Questions for review</p><ol class="q">{qs}</ol>
<p class="note">Numbers inside the scripts (412 applications, 12 calls, the latency figures) are placeholders, and 'send us your website' onboarding isn't on the site yet. Both need a yes from the mylynk team.</p></section>
</main></div>
"""


def markdown():
    out = ["# mylynk.ai launch film: script v7, four options", "",
           "References: AlgoExpert ad, tal by Grapevine, OSlash, Prism (breakdowns in analysis/refs/). Review page: review/index.html.", "",
           "Product flow (stop at the hand-off): " + " → ".join(FLOW) + ".", ""]
    for s in SCRIPTS:
        out += [f"## {s['n']}. {s['title']} ({s['length']}, hook by {s['hook']})", "", f"*{s['kind']}*", "", s["idea"], "",
                f"**Borrowed:** {s['borrows']}", "", "| Time | Beat | Picture | Audio |", "|---|---|---|---|"]
        out += [f"| {t} | {l} | {p} | {a.replace(chr(10), '<br>')} |" for t, l, p, a in s["beats"]]
        out += ["", f"Spoken words: {sum(words(b[3]) for b in s['beats'])}. {s['notes']}", ""]
    out += ["## Cutting rules", ""] + [f"- **{a}:** {b}" for a, b in RULES] + [""]
    return "\n".join(out)


if __name__ == "__main__":
    (ROOT / "review" / "index.html").write_text(page())
    (ROOT / "script-v7.md").write_text(markdown())
    for s in SCRIPTS:
        w = sum(words(b[3]) for b in s["beats"]); L = int(s["length"].split()[0])
        print(f"{s['n']} {s['title']:28s} {w:3d} words  {w / L:.2f} w/s over {L}s")
