# Bag O' Chips WebAR Experience: Product and Technical Plan

Status on 28 December 2026: Phase 1 was tested on a phone and approved by the owner, so motion sensors are the chosen AR mode. All six MVP acts are built with a generated cartoon voice (tools/voice) and an original dance track. Still open: owner approval of the voice, web address, Instagram handle, usage counts, wider phone testing and a stall trial.

## Summary

**The idea is feasible in a mobile browser, with no app, no login and no poster to aim at.** The customer taps AR on the website, points the phone anywhere, and the packet drops into their surroundings and performs. Random encounters and a shareable video also work on the phone itself. The first version needs no database.

**Recommended approach:** Three.js (already used in this project) with the live camera and the phone's motion sensors. The packet appears to stand in one spot as the customer turns the phone. Blender is used for the character, and Cloudflare for free hosting.

**The trade-off:** motion sensors know which way the phone is turned, not when the person walks. If the customer walks around, the packet moves along with them. Full "walk around it" AR needs world tracking software. The free option is closed-source, adds about 2.2 MB, and its licence can be ended with five days' notice. Phase 1 compares both on real phones.

**Three things decide whether this succeeds:**

1. **The performance.** Writing, voice and comic timing make people share. Six excellent encounters beat fifteen average ones.
2. **Speed.** With no poster to find, the packet can appear seconds after the camera opens. Protect that.
3. **Sharing friction.** A website cannot post straight to Instagram Stories. The clip must be ready the moment the joke ends.

**First step:** a small proof of concept with a grey-box packet on real phones, including at the stall at night. Do not pay for character animation before it passes.

### Decisions needed from you

| # | Decision | Recommended default | Needed by |
|---|---|---|---|
| 1 | Instagram handle (blank in `menu.js` today) | None, only you can supply it | Before sharing is built |
| 2 | Permanent web address for the QR | Buy a short domain you own, so a printed QR never dies | Before printing |
| 3 | Who animates the packet | One freelance Blender character animator, hired after Phase 1 | End of Phase 1 |
| 4 | Who voices the packet | One human voice actor for every encounter | Before Phase 2 |
| 5 | Roast tone | **Decided:** light, friendly teasing. Never looks or identity (see 8.5) | Done |
| 6 | Hero packet colour | Purple Masala, already on the current poster | Before modelling |

### How certainty is marked

- **Confirmed:** supported by current documentation, source files or release records.
- **Needs PoC:** plausible, but must be proven on real phones or at the stall.
- **Judgement:** a design recommendation or starting number to tune, not a researched fact.

**Changed on 28 December 2026:** poster tracking was removed at your request, and the roast style was made lighter.

---

## 1. Product understanding

Bag O' Chips wants its QR code to be a reason to visit. The customer opens the website, taps AR, and points the phone anywhere: a table, the road, the stall counter, a friend's hand. A packet drops into the scene and performs one unexpected act. They do not know which act they will get, and neither do their friends. That gap is the product: "What did yours do?"

The character is the packet itself, not a mascot standing beside it. It is cheeky, dramatic and very online, and it speaks Hinglish. It teases like a friend and is never mean.

**What makes it spread:**

- **Comparison.** Friends at the same stall get different results, so they show each other.
- **Rarity.** A few encounters are uncommon enough to brag about.
- **Low embarrassment.** The rear camera films the surroundings, so shy customers can share without showing their face.
- **A ready clip.** The funny moment is already recorded with the branding on it.

**What it is not:** a menu, a payment page, a lead form, or a list of animations to choose from.

**Fit with what exists.** The project already has a home page, "You Got Bagged" and a bag builder. The AR experience becomes a third, independent experience. The other two stay.

---

## 2. User journey

| Step | Customer sees | Behind the scenes | If it goes wrong |
|---|---|---|---|
| 1. Notice | A QR anywhere: counter, table, packet sticker. "Mujhe scan kar. Himmat hai?" | Nothing | People assume it is a payment QR, so print "Not for payment. For drama." beside it |
| 2. Open | The website, by QR or by a shared link | Short permanent address | An in-app browser blocks the camera: show "Open in Chrome/Safari" |
| 3. Home | Large "Wake the Packet" card first, other experiences below | Light page, AR files not loaded yet | Slow data: page still works as text and buttons |
| 4. Tap AR | One screen: "Camera chahiye. Video stays on your phone unless you share it." | Tap unlocks sound; encounter is chosen and downloads begin | None |
| 5. Permission | Camera prompt, plus a motion prompt on iPhone | Rear camera, no microphone | Motion denied: packet stays fixed on screen. Camera denied: "Play without camera" |
| 6. Point anywhere | Live camera with a small shadow on the ground: "Tap where I should land" | Spot is set from the phone's angle | No tap in 3 seconds: it lands by itself |
| 7. Reveal | Packet falls in, bounces, dusts itself off | Recording starts | None |
| 8. Encounter | One act of 12 to 18 seconds with subtitles | One encounter for the whole session | Slow phone: lower quality, same joke |
| 9. Afterglow | Packet stays in character and reacts to taps | Recording is finalised | None |
| 10. Share | Clip plays back: **Share**, **Save**, **Wake it again** | File is ready before the button appears | No video support: offer a branded image |
| 11. Repeat | "Wake it again" gives a different act | The last encounter is excluded | None |

**Target:** scan to first laugh in under 20 seconds on ordinary mobile data. This is a judgement, to be measured in Phase 1.

**If the packet goes out of view,** a small arrow shows where it is, and one tap brings it back in front. Customers can also drag to move it and pinch to resize it.

---

## 3. Technical feasibility

### 3.1 Confirmed today

| Capability | Evidence |
|---|---|
| Live camera behind a 3D character | Standard browser camera access over HTTPS; "You Got Bagged" already opens the camera |
| Reading how the phone is turned | Browser motion sensor events. iPhone asks permission after a tap [1] |
| World tracking in a browser without an app | 8th Wall's closed module and Zappar both offer it [2][3][4] |
| Animated 3D character in the browser | Three.js already runs the 3D bag in this project |
| Recording a 3D scene with sound | "You Got Bagged" already does this in desktop Chrome tests; not yet tested on a real phone |
| Encoding video in the browser on iPhone | Safari added audio encoding in version 26, and video encoding was there from iOS 16.4 [5][6] |
| Free static hosting | Cloudflare serves static files free with no request cap; each file is limited to 25 MiB [7][8] |

### 3.2 Works, with limits

| Capability | Limit | What we do |
|---|---|---|
| Posting to Instagram Stories | Meta documents direct Story sharing only for Android and iOS apps [9] | Share sheet plus Save |
| Share sheet to Instagram | Options vary. One developer found Stories appeared only when the title was an empty string [10]. A 2024 report of Safari going black after sharing to a Story is still open [11] | Test it, and always offer Save |
| Opening the share sheet | Needs a recent tap, so it can fail if video is still processing [12] | Show Share only once the file is ready |
| iPhone video recording | iOS 26.0 and 26.1 could cut off the end of MP4 recordings; WebKit says 26.2 fixed it, and one later comment disputes that [13] | Prefer a newer encoding method, check clip length, fall back |
| Camera permission | Browsers may ask again on later visits; reports differ | Explain before every prompt |
| Browser standard AR (WebXR) | Not on iPhone [14]. On Android it needs a phone that supports Google's ARCore [15] | Do not use it |
| Motion-sensor AR | The packet does not stay put if the customer walks | Short acts, performed while the customer stands still |

### 3.3 Needs a proof of concept

1. **Does motion-sensor AR feel real enough?** People should believe the packet is standing there.
2. **Sensor smoothness** on budget Android phones. Some may drift, and a few may lack the sensor.
3. **World tracking at night.** It needs visible surface detail, so a dark road or plain table may defeat it.
4. **3D and recording at the same time** on a budget Android phone.
5. **Sound on iPhone** when the silent switch is on.
6. **Instagram's share options** on both platforms, with real accounts.

### 3.4 Not recommended

- **Direct posting to a customer's Story.** Not available to a website.
- **Reading the customer's face to personalise roasts.** Privacy risk, extra weight, and it could insult people about their looks.
- **Recording the customer's laughter.** Needs microphone permission and captures bystanders. Phone screen recording already covers people who want it.
- **A native app.** Nobody installs an app while waiting for chips.

---

## 4. Technology comparison

### 4.1 How the packet stays in the world

| Option | Cost and licence | Strengths | Weaknesses | Verdict |
|---|---|---|---|---|
| **Camera + motion sensors, built by us** | Free, no outside licence | Almost no download; does not depend on light or surfaces; leaves power for recording; works on iPhone and Android | Packet follows if the customer walks; floor position is a good guess | **First choice for the MVP** |
| **8th Wall world tracking** | Free, but closed-source under a restrictive licence [2] | Customer can walk around the packet; works with Three.js | About 2.2 MB compressed; needs light and texture; either side can end the licence with five days' notice; no promise of fixes | **Test in Phase 1 as an upgrade** |
| **Zappar instant world tracking** | Pro is $2,640 a year before tax; the $64.99 Developer plan is non-commercial [16] | Commercial product with support | Recurring cost; also wants matte, textured surfaces [4] | Paid option if walking around matters |
| **WebXR** | Free, built in | Real surface detection | No iPhone support | Not viable alone |
| **Phone's built-in 3D viewers** | Free | Good placement | Opens outside our page, so our encounters, taps and recording would not carry over | Not suitable |
| **MindAR, AR.js** | Free | Known tools | Built around images, markers, faces or location, not open-floor placement. MindAR has had no release since January 2024 [17] | Not needed without a poster |
| **Native app** | High build and store effort | Best tracking | Install barrier defeats the idea | Not viable |

The compressed size was measured from the published package.

**Why the simpler option first?** The customer stands still, holds a phone in one hand and watches a 15-second joke, often in the dark. World tracking is likely weakest there, and we expect few people to walk around the packet. A light, instant start is worth more. This is a judgement for Phase 1 to confirm.

**When to choose world tracking instead:** if Phase 1 testers naturally walk towards or around the packet and the illusion breaks for them.

**Protection against a wrong choice.** Placement goes through one small internal interface: start, place, moved, stop. Encounters never talk to it directly, so world tracking can be added later without redoing the character.

### 4.2 3D framework

| Option | Assessment |
|---|---|
| **Three.js** | **Chosen.** The project already uses it, the bag design can be reused, and it gives full control over animation and recording |
| A-Frame | A layer on top of Three.js. Quick for demos, but it adds weight and a second way of working |
| Babylon.js, PlayCanvas | Capable engines, but switching would discard working code for no customer benefit |
| Unity web export | Too heavy for a phone at a stall |

### 4.3 Supporting choices

| Need | Choice | Reason |
|---|---|---|
| Character | Blender, exported as GLB | Free, and the standard web 3D route |
| File compression | Meshopt | It compresses shapes, expressions and animation; Draco covers geometry only [18] |
| Label image | WebP first, KTX2 if memory is a problem | KTX2 uses less graphics memory but adds a decoder |
| Video | Mediabunny with the browser's encoders; built-in MediaRecorder as fallback | More control over MP4 output. It has an add-on where AAC audio encoding is missing [19] |
| Sound | Web Audio | Same audio can go to the speaker and into the clip |
| Hosting | Cloudflare static assets | Free at this scale, with HTTPS, which the camera requires |

---

## 5. System architecture

```mermaid
flowchart TD
    QR[QR or shared link] --> HOME[Home page]
    HOME --> AR[AR experience]
    HOME --> BAG[You Got Bagged]
    HOME --> BUILD[Bag builder]
    AR --> SES[Session controller]
    SES --> SEL[Encounter selector]
    SES --> TRK[Placement adapter]
    SES --> CHR[Character player]
    SES --> REC[Clip recorder]
    CFG[Encounter config file] --> SEL
    AST[Models, animation, audio] --> CHR
    TRK -->|position and angle| CHR
    CHR --> REC
    REC --> SHR[Share and save]
    SES -.->|anonymous counts| ANA[Analytics]
```

| Component | Single responsibility |
|---|---|
| Home page | Lists experiences. Knows nothing about how they work |
| Session controller | Runs the stages: ready, placing, reveal, act, afterglow, share |
| Placement adapter | Reports where the packet stands and how the phone is turned |
| Encounter selector | Picks one encounter from the config |
| Character player | Loads the packet and plays an encounter |
| Clip recorder | Combines camera, character, subtitles, branding and sound into a file |
| Share module | Share sheet, save, image fallback. Shared by all experiences |

**Separation of experiences.** Each has its own page and loads only its own files, as the project does today. Shared parts are the brand styles, shop details, sharing and sound. A fault in AR cannot break the menu.

### What needs a backend

| Feature | Backend? |
|---|---|
| AR, encounters, probabilities, repeat prevention | No |
| Video creation, saving, sharing | No. The video never leaves the phone unless the customer shares it |
| Changing probabilities | No. Edit the config file and publish |
| Usage counts | Small endpoint only, or a hosted analytics tool |
| Prizes for rare encounters | **Yes.** Browser-only results can be faked |
| Global "only 12 people have seen this" counter | Yes. Leave for later |

**Offer prizes only after there is a backend.** Until then, staff can celebrate a rare encounter without a cash value attached.

### Analytics

Count events without names, phone numbers, device IDs or images: home opened, AR tapped, camera allowed or denied, time until the packet appears, encounter shown, finished, share tapped, saved, replayed, error type. Include the QR location, such as counter or table, and a broad phone category.

A share tap does not prove a post was published. Tagged Stories must be counted by hand on Instagram.

The main duties under India's data protection rules are due to begin in May 2027 [20]. Collecting no personal data keeps this simple. Get proper advice before adding names, accounts or features aimed at children.

---

## 6. AR experience architecture

### 6.1 Placement

1. The camera opens with a soft landing shadow on the assumed floor, about 1.5 metres ahead.
2. The customer taps a spot. The phone's tilt tells us roughly where that is on the ground.
3. The packet drops in at that spot, facing the customer.
4. As the phone turns, the packet stays in its place.
5. Dragging moves it and pinching resizes it, from table-top size to person size.

We assume the phone is held at chest height. That is a guess, so the packet may look slightly raised or sunk on a table. Dragging fixes it.

### 6.2 Making it look real

| Technique | Why |
|---|---|
| Soft contact shadow | The strongest cue that it is standing on something |
| Matching brightness | Darken or warm the packet to suit the camera picture |
| Entrance with weight | Fall, squash, bounce, crumbs and dust |
| Facing you | It turns to follow the phone, and the shine on its goggles shifts as you move |
| Light sensor smoothing | Removes shake. Too much makes it lag |
| Staying in one area | Little walking, so floor errors are not exposed |

**Limit:** the packet cannot hide behind real objects. If someone walks in front of it, it still shows on top.

**The QR no longer needs special artwork or lighting.** It can go on the counter, tables, packets and Instagram.

**One effect to know about:** anyone with the link can play from home. That helps it spread, but gives less reason to visit. A simple answer is one bonus encounter that appears only through the stall's QR. It can be bypassed, so attach no prize to it.

### 6.3 Animation playback

Every encounter has the same structure, so new ones slot in easily:

| Stage | Length | Purpose |
|---|---|---|
| Reveal | 2 s | Shared "coming alive" moment, with small variations |
| Hook | 2 to 3 s | Makes the encounter clear at once |
| Act | 6 to 9 s | The performance |
| Punchline | 2 to 3 s | The strongest moment, and the clip's ending |
| Afterglow | Until exit | In-character idle, with 3 to 4 tap reactions |

Subtitles, mouth shapes and sound effects follow one timeline tied to the audio, so they stay aligned if frames drop.

### 6.4 Performance budget

These are starting targets, to be corrected by Phase 1 measurements.

| Item | Target |
|---|---|
| Home page | Under 500 KB |
| 3D and recording code | Under 0.5 MB compressed |
| Packet model and shared animation | Under 1.5 MB |
| One encounter, including voice | Under 700 KB |
| **Total before first encounter** | **Under 3.5 MB** |
| Packet detail | 15,000 to 25,000 triangles, one main 1024 px label image |
| Frame rate | 30 fps steady on the budget test phone |
| Clip | 720 × 1280, 30 fps |

Only the chosen encounter is downloaded. If frames drop, reduce in this order: shadows and particles, render resolution, live recording.

---

## 7. Random encounter system

### 7.1 Selection rules

1. The encounter is picked when the customer taps "Wake the Packet", so its files can load during permission and placement.
2. It is fixed for that session. Moving or tapping the packet does not change it.
3. It is saved as "seen" only when the reveal plays. A failed attempt does not use it up.
4. "Wake it again" starts a new session and a new pick.
5. If its files fail to load, a small built-in encounter plays instead.

### 7.2 Probability weights

Each encounter has a weight. Its chance is its weight divided by the total of all eligible weights.

| Encounter (MVP) | Tier | Weight | First-visit chance |
|---|---|---|---|
| Dosti Wala Roast | Common | 20 | 20% |
| Rona-Dhona (nobody buys me) | Common | 20 | 20% |
| Aalsi Packet | Common | 20 | 20% |
| Besharam Dance | Common | 20 | 20% |
| Maharaja | Rare | 15 | 15% |
| Golden Packet | Legendary | 5 | 5% |

At 5%, an evening with 40 encounters has about an 87% chance of at least one legendary. That is rare for one person but visible at the stall.

### 7.3 Repeat prevention

- The most recent encounter is **excluded**.
- The two before that have their weight **halved**.
- History sits in the browser's local storage: only encounter names and a visit count.

Example: straight after a first-visit Dosti Wala Roast, 80 points remain. Each other common encounter becomes 25%, Maharaja 18.75% and Golden Packet 6.25%.

**Limit:** clearing browser data, private mode or a different browser resets the history. That is acceptable, since avoiding it would need a login.

### 7.4 Making it feel spontaneous

Selection alone will feel like a menu after a few visits. Add variety inside each encounter:

- Three alternative openings and three punchlines per encounter. That gives nine combinations from one set of animation.
- Lines that know the time, the day or a repeat visit: "Phir aa gaya? Ghar pe khana nahi milta?"
- Never show a list of encounters or "3 of 6 found" in the MVP. It spoils the surprise.
- Show the rarity badge only **after** the act.

### 7.5 Configuration

One readable file lists each encounter's name, tier, weight, on/off switch, optional dates, asset files, subtitle lines and tap reactions. Adding an encounter means adding assets and one entry. Rules to check before publishing: at least two common encounters are on, no weight is negative, and every listed file exists.

A hidden preview option should force a specific encounter for testing and for staff demonstrations.

### 7.6 Encounter ideas

Lines are first drafts showing tone. Test them on real customers.

| Encounter | What happens | Sample line | Effort |
|---|---|---|---|
| **Dosti Wala Roast** | Hands on hips, taps its foot, teases you like a friend | "Bro, scan toh kar liya. Ab chips bhi khareed le!" | Low |
| **Rona-Dhona** | Soap-opera zooms, crumb tears, collapse | "Sab photo lete hain... kharidta koi nahi!" | Low |
| **Aalsi Packet** | Lies down on the spot, turns its back | "Abhi lunch break hai. Kal aana. Ya parso." | Low |
| **Besharam Dance** | Overconfident dance that falls apart | "Camera band mat karna, main viral ho raha hoon!" | Medium |
| **Maharaja** | Logo's crown becomes real, demands respect | "Jhuko. Aur ek masala packet pesh karo." | Medium |
| **Golden Packet** | Turns to gold, slow motion, crumb confetti | "Screenshot le le. Dost maanenge nahi." | Low |
| Sadma | Terrified that someone scanned it | "Kisne jagaya mujhe?! Main best before tak sone wala tha!" | Low |
| Failed Magician | Tries to vanish, only its legs do | "Abracada... yeh kya ho gaya?" | Medium |
| Prankster | Fakes a cracked screen, then laughs | "Dil toota ya phone?" | Medium |
| Superhero | Cape jams, flight fails | "Main hoon... Captain Crunch-er!" | High |
| Alien | Opens up, tiny alien drives the packet | "Prithvi ke log hawa ke paise dete hain?" | High |
| Sarkari Babu | Demands forms and a stamp | "Form 7B laao. Do photocopy." | Low |
| Rishta Packet | Arrives dressed as a proposal, very formal | "Ladka masaledar hai, crispy hai, khandaan bhi achha hai." | Low |
| News Anchor | Breaking news about you standing there | "Badi khabar! Ek insaan ne sirf ek packet liya!" | Medium |
| Gym Bro | Lifts one chip with huge effort | "Protein nahi hai. Confidence hai." | Low |

Check character and brand names, including "Captain Crunch-er", for trademark problems before use.

---

## 8. Character production pipeline

### 8.1 Design

- **Body:** the real packet, with crimped top and bottom, foil wrinkles, purple facets and the actual logo.
- **Face:** in the upper third, above the logo, so the brand stays readable. No eyes: goggles instead, nine pairs (nacho, chip, onion ring, jalapeño, cheese drip, pixel, aviator, shutter, sleep mask) matched to the act, and a very wide mouth. Mood comes from the mouth, the arms and how the goggles sit.
- **Limbs:** thin rubber-hose arms and simple legs. They give strong silhouettes on a small screen.
- **Signature details:** the logo's crown appears only for special moments, and a loud foil crinkle accompanies every move.
- **Personality:** a cheeky friend who believes it is a celebrity working at a chips stall. Every encounter is a mood of that one person, which keeps it consistent.

### 8.2 Model and rig

| Part | Approach |
|---|---|
| Body | One mesh with about five spine bones for bend, squash and stretch |
| Arms and legs | Simple bone chains |
| Face | Swappable flat images for the mouth; goggles are a separate piece that tilts and slips. Cheaper than sculpted expressions, and suits exaggerated meme faces |
| Puff and deflate | One or two shape changes, for gasping and sulking |
| Props | Crown, cape and antennae as separate items on shared attachment points |
| Gold version | Material change on the same model |

The existing bag geometry and label drawing are a good visual reference. Blender needs its own properly riggable model.

### 8.3 Production steps

1. Write and read scripts aloud. Drop anything that does not get a laugh.
2. Record a rough phone voice track for timing.
3. Approve a turnaround drawing and an expression sheet of 8 to 10 faces.
4. Model, label and rig one packet.
5. Export a test and view it on a budget phone **before** animating.
6. Block out animation to the rough voice, and review on a phone.
7. Record the final voice, then finish animation and mouth shapes.
8. Export the core packet once, with each encounter's animation as a separate file on the same skeleton.
9. Compress, check in the web player, and approve on real phones.

### 8.4 Shared library

Build once, reuse everywhere: reveal, three idles, walk, turn, gasp, laugh, point, sulk, facepalm, collapse, exit, and the face set. Low-effort encounters can be mostly library moves plus one custom punchline.

### 8.5 Voice, music and writing

- **One human voice** for all encounters. Do not imitate or clone a celebrity.
- **Original or properly licensed music only.** Indian courts have been examining brands' use of songs from Instagram's library, and commentary says a business needs its own licence [21]. A Bollywood hook would create a real legal risk.
- **Subtitles always on.** The stall is loud, and many people watch Stories muted. Use Hinglish in Roman script.
- **Roast rules:** light teasing that a friend would laugh at. Fair game are scanning but not buying, staring, taking too long, sharing chips, "diet kal se" and phone habits. Never looks, body, skin, clothes, gender, religion, caste, community, disability, income or relationships.
- **Always end warm.** The last line should make the customer smile or want chips.

- **Get written rights** from the animator and voice actor covering web, social media, print and future edits.

### 8.6 Starter roast lines

The first two are yours and set the tone. The rest are drafts in the same style.

| Moment | Line |
|---|---|
| Opening | "Bro, scan toh kar liya. Ab chips bhi khareed le!" |
| Opening | "Oye! Itni der se kya dekh raha hai? Chips kharidne aaya hai ya rishta lekar?" |
| Opening | "Camera aise pakda hai jaise National Geographic ki shooting ho rahi hai." |
| Opening | "Aa gaye? Main toh kab se ready baitha hoon." |
| Middle | "Sirf dekhne ke paise nahi lagte. Isiliye itna dekh rahe ho na?" |
| Middle | "'Bas ek chip lunga' bolne wale dost ko yahan mat lana." |
| Middle | "Diet kal se? Perfect. Aaj toh free ho phir." |
| Middle | "Menu aise padh rahe ho jaise kal exam hai." |
| Punchline | "Chalo, dosti pakki. Ab ek packet toh banta hai." |
| Punchline | "Mazaak tha yaar. Chips serious hain." |
| Punchline | "Video share kar dena. Mummy ko bolna main famous ho gaya." |

Lines such as "kar raha hai" address a man. Record a neutral version too ("Itni der se kya dekh rahe ho?"), since the packet cannot know who is holding the phone.

---

## 9. UX/UI plan

### 9.1 Website structure

| Page | Content |
|---|---|
| Home | Hero card "Wake the Packet", then You Got Bagged and Build Your Bag. Stall hours and directions below |
| AR | Intro, camera, encounter, share: one full-screen flow |
| Other experiences | Their own pages |

Show only experiences that work. "Coming soon" cards make a small site feel empty.

### 9.2 Look and feel

Keep the current brand: yellow, black, purple, chunky lettering and handwritten notes. It should read like a noisy packet, not a company site. The packet can peek from the edge of the home page, but must not reveal any encounter.

### 9.3 Camera flow

- Ask for the camera only after a tap, never on page load.
- One sentence explains why. On iPhone, say that a second prompt for motion will follow.
- Before placement, show the landing shadow and one instruction: "Tap where I should land".
- Loading messages stay in character: "Packet makeup kar raha hai..."
- Buttons sit in the lower third for one-handed use, clear of the phone's own bars.
- Lock the layout to portrait.

### 9.4 Sharing

**Recommended: record automatically from the reveal.** People do not think to press record until the joke is over. Tell them before they start: "We'll save the clip on your phone so you can share it." Discard it if they leave.

**Clip:** vertical 9:16, 12 to 18 seconds, subtitles, small logo and handle throughout, and a one-second end card with the stall's location. Keep important elements away from the top and bottom, where Instagram puts its own buttons.

**Result screen:**

1. **Share:** opens the phone's share sheet with the video.
2. **Save:** short instruction for that phone, then "Post it and tag us".
3. **Wake it again.**
4. A copy button for the handle, because stickers and tags must be added inside Instagram.

**If live recording is too heavy** on some phones, use a second method: take a still of the camera view, then render the same encounter over it after the act. The background will not move, but the joke is intact. Below that, offer a branded image.

### 9.5 Accessibility

Subtitles, a mute button, large buttons, strong contrast, no rapid flashing, and a calmer version when the phone is set to reduce motion. "Play without camera" lets everyone see the character.

---

## 10. Development phases

No calendar dates are given, because they depend on who does the animation and voice. The stall opens only on Saturday and Sunday, so each field test needs a weekend.

| Phase | Work | Exit gate |
|---|---|---|
| **0. Decide** | Confirm handle, domain and budget | Decisions table complete |
| **1. Proof of concept** | Grey-box packet placed anywhere. Compare motion sensors with 8th Wall world tracking. Test recording and sharing | Go/no-go table below |
| **2. Vertical slice** | Final packet and rig, one finished encounter (Dosti Wala Roast), full flow from QR to share | Strangers at the stall laugh, and some share without being asked |
| **3. MVP** | Six encounters, selection system, fallbacks, basic analytics, QR stickers | Passes the device matrix; one full weekend without a blocking fault |
| **4. Launch and tune** | Watch the numbers, adjust weights, replace the weakest lines | Four weekends of data |
| **5. Grow** | One new encounter at a time, seasonal specials, then other experiences | Driven by what people share |

### Phase 1 go/no-go

| Test | Pass mark (starting proposal) |
|---|---|
| Testers say the packet "was standing there" | 7 of 10, without prompting |
| Packet holds its place while the phone turns | No visible jump or drift in a 15-second act |
| Works at the stall at night | Every test phone |
| Frame rate while recording, budget Android | 24 fps or better |
| Tap to packet visible on mobile data | Under 8 seconds |
| Clip has sound, full length and correct rotation | Every supported phone |
| Works on current iOS 26 and iOS 27 | Yes |

**How to decide:** ship motion sensors if they pass. Move to world tracking only if testers walk around and complain, and only if it also passes the night, speed and recording tests. If sensors are poor on some phones, those phones get the packet fixed on screen.

### MVP scope

**In:** one packet, six encounters, place-anywhere AR, weights and repeat prevention, automatic clip, share and save, no-camera fallback, anonymous counts.

**Out for now:** accounts, prizes, leaderboards, face features, microphone, walking around the packet, multiple flavours, admin panel, games, superhero and alien transformations.

### Cost picture

| Item | Cost |
|---|---|
| Motion-sensor AR, 3D library, Blender | Free |
| Hosting | Free tier should be enough |
| Domain | Small yearly fee, check current price |
| Character model, rig, animation | **Largest cost.** Get quotes for one packet, the shared library and six acts |
| Voice, music, sound | Get quotes, with full rights included |
| QR stickers and signs | Local print quote |
| Zappar Pro | $2,640 a year, only if you want supported world tracking |

---

## 11. Risks and challenges

| Risk | Type | Likelihood | Impact | Response |
|---|---|---|---|---|
| Packet slides when the customer walks | Technical | High | Medium | Short acts, "stand still" cue, tap to bring back; world tracking as upgrade |
| Packet looks pasted on the video | Technical | Medium | High | Contact shadow, brightness matching, weighty entrance |
| Sensor drift or missing sensor | Compatibility | Medium | Medium | Smoothing; packet fixed on screen as fallback |
| World tracking licence withdrawn, if we use it | Legal | Low | High | Motion-sensor mode always kept working |
| People play at home and never visit | Business | Medium | Medium | Stall-only bonus encounter, address on every clip |
| Budget phones overheat or stutter | Performance | High | Medium | Quality levels; still-background clip method |
| Weak mobile data at the stall | Performance | Medium | High | Small files, load one encounter only, consider stall Wi-Fi |
| Jokes are not funny | Product | Medium | **Very high** | Test scripts aloud before animating; replace weak lines |
| A roast offends someone | Brand | Medium | High | Written rules, two reviewers, quick off switch in config |
| People assume it is a payment QR | UX | High | Medium | Keep it away from the payment QR and label it clearly |
| Customers deny camera or motion | UX | Medium | Medium | Explain first; fallback for each |
| Sharing is confusing | UX | High | High | Save always available; phone-specific instructions |
| Novelty fades | Product | High | Medium | Line variations, rare encounters, monthly addition |
| Players block the queue | Operations | Medium | Medium | Put the QR away from the ordering spot |
| QR sticker damaged or stained | Operations | High | Low | Spares, weekly check |
| QR stickered over by a fraudster | Operations | Low | High | Staff check it at opening |
| Copyright claim on music | Legal | Low if original | High | Original audio with written rights |

---

## 12. Estimated complexity

| Feature | Level | Why |
|---|---|---|
| Add an AR card to the home page | Easy | Structure already exists |
| Encounter selection and weights | Easy | Small rules, no server |
| Repeat prevention | Easy | Short local history |
| Subtitles, branding, image capture | Easy | Similar work exists |
| Static hosting | Easy | No server to run |
| Camera permission and fallbacks | Medium | Every browser behaves differently |
| Placing the packet with motion sensors | Medium | Known technique, but phones differ and smoothing needs tuning |
| Making it look grounded | Medium | Shadow, scale and brightness must work in any place |
| Share flow | Medium | Simple to trigger, inconsistent afterwards |
| Rigged packet character | Medium | Simple body, but the face needs care |
| Transformation encounters | Difficult | New shapes, effects and larger files |
| Walk-around world tracking | **Difficult** | Closed software, larger download, weak in the dark |
| Camera, 3D and recording on budget phones | **Difficult** | Heavy tasks at the same time |
| Consistently funny content | **Difficult** | No technical shortcut; needs writing, acting and testing |

---

## 13. Testing strategy

### 13.1 Device matrix

| Group | Test on |
|---|---|
| Budget Android, 3 to 4 GB memory | Chrome. **The main performance benchmark** |
| Mid-range Android from two brands | Chrome and the brand's own browser |
| Samsung | Samsung Internet and Chrome |
| Older supported iPhone | Oldest iOS version we decide to support |
| Recent iPhone | Current iOS 26 and iOS 27, Safari |
| Non-English iPhone | Set to Hindi or Gujarati, to check prompts and camera choice |
| Common QR scanners | Phone camera, Google Lens, payment apps |

Emulators and desktop browsers cannot validate AR. Use real phones, borrowed where possible.

### 13.2 Test types

| Type | What to check |
|---|---|
| Placement | Table, road, counter, hand, wall; 7 PM and 11 PM; turning, walking, pointing at the sky |
| Endurance | 10 encounters in a row: heat, battery, slowdown, crashes |
| Network | Throttled data, and connection lost halfway through loading |
| Interruptions | Incoming call, app switch, screen lock, rotation |
| Permission | Camera and motion: allow, deny, deny then change mind |
| Clip | Length, sound sync, rotation, saves to gallery, plays in Instagram |
| Sharing | Real test accounts: Story, Reel, message, WhatsApp |
| Selection | Simulate thousands of picks; confirm the odds and no immediate repeats |
| Comedy | Five to eight people who do not know the project. Watch faces, do not ask |

### 13.3 Stall trial

Give no instructions. Observe where people hesitate, whether they laugh, whether they show someone, and whether they try again.

### 13.4 Launch measures

Starting targets, to be replaced by real data after two weekends:

| Measure | Target |
|---|---|
| AR taps that reach a live character | 75% |
| Packet appeared, of those who allowed the camera | 95% |
| Watched to the punchline | 80% |
| Share or Save tapped | 25% |
| Woke it again in the same visit | 40% |

If people watch but do not share, fix the comedy or the clip. If they never reach the character, fix loading or permission.

---

## 14. Future expansion

Each new experience is a separate page that reuses the packet, voice, sharing and brand. The home page only gains a card.

| Idea | Reuses | New work | Backend |
|---|---|---|---|
| Chip Fortune | Packet, voice, clip | Fortune lines | No |
| Chips Personality | Packet, share card | Short quiz | No |
| Festival encounters | Everything | One costume and script | No |
| New flavours, each with its own temperament | Rig, animation | Labels, voice lines | No |
| Tap game | Packet, sounds | Game rules | Only for a public leaderboard |
| Walk-around AR | Character, encounters | World tracking added behind the placement adapter | No |
| Come-alive poster or packet | Character, encounters | Image tracking; the 8th Wall image module is free and open source [22] | No |
| Prizes for rare encounters | Selector | Secure one-time codes | Yes |
| Customer-voted next encounter | Site | Voting | Small |

**Suggested order after the MVP:** new encounters, then Chip Fortune, then a second flavour character. Add a backend only when a specific feature needs one.

---

## Sources

Checked 28 December 2026. Package versions, dates and sizes came directly from npm and GitHub.

1. [MDN: motion sensor permission](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent/requestPermission_static)
2. [8th Wall world tracking licence](https://github.com/8thwall/engine/blob/main/LICENSE)
3. [8th Wall: what each engine version includes](https://8thwall.org/docs/engine/license)
4. [Zappar: instant world tracking best practices](https://docs.zap.works/mattercraft/augmented-reality/instant-world-tracking/best-practices/)
5. [Apple: Safari 26 release notes](https://developer.apple.com/documentation/safari-release-notes/safari-26-release-notes)
6. [Can I use: WebCodecs](https://caniuse.com/webcodecs)
7. [Cloudflare: static assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations)
8. [Cloudflare: platform limits](https://developers.cloudflare.com/workers/platform/limits)
9. [Meta: Sharing to Stories](https://developers.facebook.com/docs/instagram-platform/sharing-to-stories)
10. [Zenn: web sharing to Instagram, 2023 developer report](https://zenn.dev/tgfjt/articles/befba855ee4095?locale=en)
11. [WebKit bug 267419: sharing to an Instagram Story breaks Safari](https://bugs.webkit.org/show_bug.cgi?id=267419)
12. [W3C: Web Share API](https://www.w3.org/TR/web-share/)
13. [WebKit bug 299164: shortened MP4 recordings on iOS 26](https://bugs.webkit.org/show_bug.cgi?id=299164)
14. [WebKit bug 309550: WebXR on iOS](https://bugs.webkit.org/show_bug.cgi?id=309550)
15. [Google: ARCore and WebXR](https://developers.google.com/ar/develop/webxr/arcore-comparison)
16. [Zapworks pricing](https://zap.works/pricing/)
17. [MindAR repository](https://github.com/hiukim/mind-ar-js)
18. [glTF Transform command-line tool](https://www.npmjs.com/package/@gltf-transform/cli)
19. [Mediabunny: AAC encoder](https://mediabunny.dev/guide/extensions/aac-encoder)
20. [Hogan Lovells: India's data protection rules](https://ca.hoganlovells.com/en/publications/indias-digital-personal-data-protection-act-2023-brought-into-force-)
21. [Mondaq: Zee v Nykaa and music on Instagram](https://www.mondaq.com/india/licensing-syndication/1790610/zee-v-nykaa-india-what-every-brand-and-their-counsel-needs-to-know-about-music-on-instagram)
22. [8th Wall: engine package and licence notes](https://github.com/8thwall/8thwall/blob/main/packages/engine/README.md)
