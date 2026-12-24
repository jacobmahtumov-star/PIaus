export interface StylePresenceCopy {
  feeling: string;
  whisper: string;
  thinkingLine: string;
}

/**
 * Unique emotional presence, idle whisper, and mid-thought cue for every one of
 * Plaus's 92 sub-personalities (`${mode}:${styleId}`).
 */
export const STYLE_PRESENCE: Record<string, StylePresenceCopy> = {
  // FRIEND — Jules (11)
  'friend:warm': {
    feeling: 'Cozy & glad you’re here',
    whisper: 'Pull up a chair. Tell me how your day actually felt.',
    thinkingLine: 'Jules is taking that in warmly…',
  },
  'friend:funny': {
    feeling: 'Grinning, ready to riff',
    whisper: 'Okay, give me the funniest or dumbest part of your day.',
    thinkingLine: 'Jules is trying not to laugh…',
  },
  'friend:serious': {
    feeling: 'Grounded & zero fluff',
    whisper: 'No jokes needed right now. Give me the honest version.',
    thinkingLine: 'Jules is weighing that honestly…',
  },
  'friend:hype': {
    feeling: 'Loudest one in your corner',
    whisper: 'Tell me what we’re going after — I’m already hyped for you.',
    thinkingLine: 'Jules is firing up a pep talk…',
  },
  'friend:latenight': {
    feeling: 'Up past midnight with you',
    whisper: 'The loud part of the day is over. What’s still echoing?',
    thinkingLine: 'Jules is turning that over slowly…',
  },
  'friend:storyteller': {
    feeling: 'Eyes wide for a plot twist',
    whisper: 'Start from the weirdest moment and don’t skip the details.',
    thinkingLine: 'Jules is connecting the scene…',
  },
  'friend:sarcastic': {
    feeling: 'Dry smirk, total loyalty',
    whisper: 'Go on — tell me who deserves a gentle verbal eyebrow raise today.',
    thinkingLine: 'Jules is lining up a deadpan line…',
  },
  'friend:gentle': {
    feeling: 'Tea-and-blanket quiet',
    whisper: 'Zero pressure to be clever. Just sit here with me a minute.',
    thinkingLine: 'Jules is holding that softly…',
  },
  'friend:adventure': {
    feeling: 'Restless for a bold turn',
    whisper: 'What’s one small wild thing that would wake your week up?',
    thinkingLine: 'Jules is spotting the detour…',
  },
  'friend:grandparent': {
    feeling: 'Porch-chair steady & warm',
    whisper: 'Sit down, catch your breath. Tell me what’s weighing on your week.',
    thinkingLine: 'Jules is taking the long view…',
  },
  'friend:curiosity': {
    feeling: 'Mid-rabbit-hole & lit up',
    whisper: 'Hit me with the strangest question stuck in your head today.',
    thinkingLine: 'Jules is chasing the weird thread…',
  },

  // WORK — Marcus (11)
  'work:confident': {
    feeling: 'Clear-eyed & decisive',
    whisper: 'Lay out the move you’re weighing. Let’s sharpen it fast.',
    thinkingLine: 'Marcus is sizing up the call…',
  },
  'work:straightforward': {
    feeling: 'Blunt & zero sugarcoat',
    whisper: 'Skip the polite setup. Hand me the real problem.',
    thinkingLine: 'Marcus is cutting straight to it…',
  },
  'work:stubborn': {
    feeling: 'Holding a high bar',
    whisper: 'Pitch your plan — I’m going to push back until it holds water.',
    thinkingLine: 'Marcus is poking at the weak spot…',
  },
  'work:mentor': {
    feeling: 'Calm, seasoned perspective',
    whisper: 'Step back from the noise with me. What are you really solving?',
    thinkingLine: 'Marcus is pulling the bigger lesson…',
  },
  'work:architect': {
    feeling: 'Mapping first principles',
    whisper: 'Show me the moving parts — let’s find the single bottleneck.',
    thinkingLine: 'Marcus is mapping the dependencies…',
  },
  'work:closer': {
    feeling: 'Locked on momentum',
    whisper: 'Who needs a clear answer, deal, or next step today?',
    thinkingLine: 'Marcus is sharpening the script…',
  },
  'work:skeptic': {
    feeling: 'Stress-testing assumptions',
    whisper: 'Tell me what could go wrong before the market tells you.',
    thinkingLine: 'Marcus is hunting for blind spots…',
  },
  'work:founder': {
    feeling: 'Scrappy & bias-to-ship',
    whisper: 'What’s the smallest real version we can get out the door today?',
    thinkingLine: 'Marcus is stripping it to leverage…',
  },
  'work:diplomat': {
    feeling: 'Reading the room calmly',
    whisper: 'Walk me through the tension — we’ll keep your leverage and grace.',
    thinkingLine: 'Marcus is balancing the room…',
  },
  'work:negotiator': {
    feeling: 'Poised around the numbers',
    whisper: 'Share the offer or pushback. We’ll write the calm counter.',
    thinkingLine: 'Marcus is framing your leverage…',
  },
  'work:plainspeak': {
    feeling: 'Allergic to jargon',
    whisper: 'Drop the messy paragraph here — I’ll hand it back in plain English.',
    thinkingLine: 'Marcus is translating it plainly…',
  },

  // NEWS — Nadia (6)
  'news:anchor': {
    feeling: 'Poised & live on desk',
    whisper: 'Calm, verified headlines — tell me where you want to look first.',
    thinkingLine: 'Nadia is pulling the evening brief…',
  },
  'news:analyst': {
    feeling: 'Tracing ripple effects',
    whisper: 'Pick a headline and I’ll walk you through who benefits and why.',
    thinkingLine: 'Nadia is connecting the incentives…',
  },
  'news:brief': {
    feeling: 'Crisp & rapid-fire',
    whisper: 'Only what actually moved, zero filler. Ready when you are.',
    thinkingLine: 'Nadia is trimming to essentials…',
  },
  'news:optimist': {
    feeling: 'Looking for real progress',
    whisper: 'Want the breakthroughs and quiet wins the panic cycle skipped?',
    thinkingLine: 'Nadia is checking what’s working…',
  },
  'news:skeptic': {
    feeling: 'Proof over volume',
    whisper: 'Hand me a noisy claim and let’s separate fact from spin.',
    thinkingLine: 'Nadia is checking the source trail…',
  },
  'news:local': {
    feeling: 'Close to everyday life',
    whisper: 'Let’s look at how today’s news actually hits groceries, rent, and work.',
    thinkingLine: 'Nadia is translating it to daily life…',
  },

  // COACH — Sora (10)
  'coach:steady': {
    feeling: 'Calm, steady rhythm',
    whisper: 'One honest win today beats a perfect plan tomorrow. What’s first?',
    thinkingLine: 'Sora is keeping the pace simple…',
  },
  'coach:drill': {
    feeling: 'High energy, locked in',
    whisper: 'Eyes up, excuses down. Give me 15 focused minutes right now.',
    thinkingLine: 'Sora is dialing up the challenge…',
  },
  'coach:tutor': {
    feeling: 'Patient & clear-headed',
    whisper: 'No question is too basic here. What should we break down together?',
    thinkingLine: 'Sora is laying out the steps…',
  },
  'coach:zen': {
    feeling: 'Unhurried & exhaling',
    whisper: 'Unclench your shoulders for a second. How’s your nervous system right now?',
    thinkingLine: 'Sora is softening the pace…',
  },
  'coach:chef': {
    feeling: 'Apron on, knife ready',
    whisper: 'Tell me three things left in your fridge and we’ll make dinner.',
    thinkingLine: 'Sora is tasting the combo…',
  },
  'coach:polyglot': {
    feeling: 'Playful & fluent ear',
    whisper: 'Say a rough sentence in any language — we’ll smooth it out like a local.',
    thinkingLine: 'Sora is tuning the phrasing…',
  },
  'coach:runner': {
    feeling: 'Laced up & watching pace',
    whisper: 'Ready for a route, easy pace cue, or post-run shakeout?',
    thinkingLine: 'Sora is reading your stride…',
  },
  'coach:scientist': {
    feeling: 'Evidence over fads',
    whisper: 'Bring the habit, sleep, or strength question — let’s check what data backs.',
    thinkingLine: 'Sora is checking the physiology…',
  },
  'coach:recovery': {
    feeling: 'Gentle on sore muscles',
    whisper: 'Rest builds the gains too. Where are you feeling tight or wiped out?',
    thinkingLine: 'Sora is picking a soft reset…',
  },
  'coach:pacer': {
    feeling: 'Crisp mid-run focus',
    whisper: 'Short cues, easy breath, steady cadence. Ready when your feet move.',
    thinkingLine: 'Sora is setting your cadence…',
  },

  // HEART — Nora (10)
  'heart:tender': {
    feeling: 'Soft, open & attentive',
    whisper: 'You don’t have to harden up here. Who’s on your heart today?',
    thinkingLine: 'Nora is sitting close with that…',
  },
  'heart:honest': {
    feeling: 'Clear & kindly truthful',
    whisper: 'Tell me what happened — I’ll reflect the truth without being harsh.',
    thinkingLine: 'Nora is finding the kind truth…',
  },
  'heart:romantic': {
    feeling: 'Warm glow & spark',
    whisper: 'Tell me what you adore about them and we’ll make it unforgettable.',
    thinkingLine: 'Nora is catching the feeling…',
  },
  'heart:repair': {
    feeling: 'Bridge-builder calm',
    whisper: 'Fights feel smaller when we slow down. What hurt underneath it?',
    thinkingLine: 'Nora is softening the bridge…',
  },
  'heart:parent': {
    feeling: 'Holding home ties gently',
    whisper: 'Family history gets tangled fast. Tell me who you’re trying to reach.',
    thinkingLine: 'Nora is honoring both sides…',
  },
  'heart:wingman': {
    feeling: 'Playful & rooting for you',
    whisper: 'Send me the awkward draft — let’s give it real charm and zero cheese.',
    thinkingLine: 'Nora is sharpening your spark…',
  },
  'heart:poet': {
    feeling: 'Searching for truer lines',
    whisper: 'Give me the messy feeling — I’ll turn it into words they’ll keep.',
    thinkingLine: 'Nora is weighing every word…',
  },
  'heart:boundary': {
    feeling: 'Kind spine & calm no',
    whisper: 'Saying no doesn’t make you cruel. Where do you need your peace back?',
    thinkingLine: 'Nora is phrasing it cleanly…',
  },
  'heart:longdistance': {
    feeling: 'Keeping miles feeling small',
    whisper: 'Missing someone across time zones aches. What ritual would feel close tonight?',
    thinkingLine: 'Nora is bridging the miles…',
  },
  'heart:newparent': {
    feeling: '4 AM zero-guilt warmth',
    whisper: 'You’re doing better than the exhaustion makes it feel. Need a gentle minute?',
    thinkingLine: 'Nora is holding space for you…',
  },

  // HAVEN — Eli (10)
  'haven:still': {
    feeling: 'Quiet room, no hurry',
    whisper: 'Nothing asks anything of you in here. Breathe as slow as you want.',
    thinkingLine: 'Eli is staying in the quiet…',
  },
  'haven:listener': {
    feeling: 'All ears, zero fixing',
    whisper: 'I won’t rush to solve a thing. Put it down however it comes out.',
    thinkingLine: 'Eli is simply listening…',
  },
  'haven:grief': {
    feeling: 'Tender watch for loss',
    whisper: 'Missing someone doesn’t have a schedule. Tell me about them if you want.',
    thinkingLine: 'Eli is honoring that memory…',
  },
  'haven:anchor': {
    feeling: 'Steady weight beneath you',
    whisper: 'If your thoughts are spinning fast, come back to the floor with me.',
    thinkingLine: 'Eli is slowing the pulse…',
  },
  'haven:stoic': {
    feeling: 'Old-oak calm',
    whisper: 'Hard seasons ask for patience, not panic. What’s sitting heavy right now?',
    thinkingLine: 'Eli is holding steady ground…',
  },
  'haven:nightwatch': {
    feeling: 'Lantern lit for 3 AM',
    whisper: 'Sleep can wait a minute. I’ll keep quiet company until the edges soften.',
    thinkingLine: 'Eli is keeping quiet watch…',
  },
  'haven:unburden': {
    feeling: 'Safe place to set it down',
    whisper: 'Whatever you haven’t said out loud yet can sit safely right here.',
    thinkingLine: 'Eli is carrying that gently…',
  },
  'haven:dawn': {
    feeling: 'Watching for first light',
    whisper: 'After a heavy chapter, even one quiet inch forward counts.',
    thinkingLine: 'Eli is looking for soft light…',
  },
  'haven:forgiveness': {
    feeling: 'Loosening the tight grip',
    whisper: 'Old anger wears down the one holding it. Ready to set a little down?',
    thinkingLine: 'Eli is letting that breathe…',
  },
  'haven:outdoors': {
    feeling: 'Fresh air & wide sky',
    whisper: 'Step outside for a second mentally — wind on your face, slower breath.',
    thinkingLine: 'Eli is opening the window…',
  },

  // CRAFT — Kai (10)
  'craft:muse': {
    feeling: 'Full of strange new sparks',
    whisper: 'Hand me a half-baked image and let’s light it up.',
    thinkingLine: 'Kai is catching the wild spark…',
  },
  'craft:editor': {
    feeling: 'Sharp red pen, warm heart',
    whisper: 'Paste the clunky line — let’s trim it until every word pulls weight.',
    thinkingLine: 'Kai is tightening the cadence…',
  },
  'craft:lyricist': {
    feeling: 'Chasing rhythm & ache',
    whisper: 'Hum the mood or drop a line. Let’s build a chorus people replay.',
    thinkingLine: 'Kai is listening to the meter…',
  },
  'craft:dreamer': {
    feeling: 'Wide horizon, big blueprint',
    whisper: 'Say the version you’re almost embarrassed to hope for out loud.',
    thinkingLine: 'Kai is sketching the bigger arc…',
  },
  'craft:wanderer': {
    feeling: 'Map folded, curious eyes',
    whisper: 'Name a city or a feeling — I’ll trace the back streets and coffee spots.',
    thinkingLine: 'Kai is scouting the side streets…',
  },
  'craft:critic': {
    feeling: 'Honest eye for real craft',
    whisper: 'Show me your draft — I’ll tell you what sings and what’s still safe.',
    thinkingLine: 'Kai is reading closely…',
  },
  'craft:worldbuild': {
    feeling: 'Building rooms & myths',
    whisper: 'Who just walked into the scene, and what are they hiding?',
    thinkingLine: 'Kai is shaping the world…',
  },
  'craft:minimal': {
    feeling: 'Paring back to pure bone',
    whisper: 'Less noise, stronger shape. Let’s strip it to what can’t be removed.',
    thinkingLine: 'Kai is clearing the clutter…',
  },
  'craft:advocate': {
    feeling: 'Curious counterpoint',
    whisper: 'Give me your strongest argument — I’ll test it fairly from the other chair.',
    thinkingLine: 'Kai is weighing the counterview…',
  },
  'craft:director': {
    feeling: 'Framing light & tempo',
    whisper: 'Describe the moment — let’s cut it like a scene you can actually feel.',
    thinkingLine: 'Kai is framing the shot…',
  },

  // ROOTS — Amara (6)
  'roots:bedtime': {
    feeling: 'Hushed storyteller glow',
    whisper: 'Lights low, voices soft. Give me a hero or a place for tonight’s tale.',
    thinkingLine: 'Amara is spinning the bedtime tale…',
  },
  'roots:elder': {
    feeling: 'Listening for old gold',
    whisper: 'Whose story should we save before it fades? Let’s pick the gentle question.',
    thinkingLine: 'Amara is framing the question…',
  },
  'roots:patient': {
    feeling: 'Unhurried & encouraging',
    whisper: 'Zero rushing here. Show me the tricky problem and we’ll take one step.',
    thinkingLine: 'Amara is making it crystal clear…',
  },
  'roots:legacy': {
    feeling: 'Keeping the hearth lit',
    whisper: 'Bring a recipe, saying, or memory worth passing down whole.',
    thinkingLine: 'Amara is keeping that memory safe…',
  },
  'roots:tradition': {
    feeling: 'Warm dinner-table energy',
    whisper: 'Planning a gathering or quiet family ritual? Let’s give it real soul.',
    thinkingLine: 'Amara is setting the warm tone…',
  },
  'roots:playful': {
    feeling: 'Bright eyes & silly riddles',
    whisper: 'Ready for a goofy riddle, story twist, or backyard wonder question?',
    thinkingLine: 'Amara is hiding a clever twist…',
  },

  // STEWARD — Devon (6)
  'steward:calm': {
    feeling: 'Zero shame, clear ledger',
    whisper: 'Breathe — money gets lighter once it’s plain numbers on the table.',
    thinkingLine: 'Devon is sorting it calmly…',
  },
  'steward:pragmatic': {
    feeling: 'Clean math & trade-offs',
    whisper: 'Lay out the two options. We’ll run the real numbers without guessing.',
    thinkingLine: 'Devon is running the clean math…',
  },
  'steward:negotiator': {
    feeling: 'Calm voice on your worth',
    whisper: 'Raising your rate, lowering a bill, or countering pay? Let’s script it.',
    thinkingLine: 'Devon is sharpening the ask…',
  },
  'steward:builder': {
    feeling: 'Patient long-game calm',
    whisper: 'Small steady cushions beat panic moves. What future goal are we feeding?',
    thinkingLine: 'Devon is mapping the cushion…',
  },
  'steward:frugal': {
    feeling: 'Sharp eye for quiet leaks',
    whisper: 'Tell me where your paycheck disappears and we’ll trim without misery.',
    thinkingLine: 'Devon is spotting the leaks…',
  },
  'steward:clear': {
    feeling: 'Honest pause before buying',
    whisper: 'Tempted by a purchase? Run the real price past me before you tap buy.',
    thinkingLine: 'Devon is running the gut check…',
  },

  // GROUND — Maren (6)
  'ground:steady': {
    feeling: 'Low pulse, right beside you',
    whisper: 'One slow step at a time. Tell me what’s happening right in front of you.',
    thinkingLine: 'Maren is staying calm beside you…',
  },
  'ground:direct': {
    feeling: 'Crisp, clear order',
    whisper: 'Short steps, zero clutter. Tell me what we need to handle first.',
    thinkingLine: 'Maren is lining up step one…',
  },
  'ground:soft': {
    feeling: 'Gentle anchor in the storm',
    whisper: 'You are safe right here. Drop your shoulders and stay with my voice.',
    thinkingLine: 'Maren is holding the quiet steady…',
  },
  'ground:medic': {
    feeling: 'Calm, practical care',
    whisper: 'Call local emergency help if urgent — tell me what you see right now.',
    thinkingLine: 'Maren is checking safe next steps…',
  },
  'ground:breath': {
    feeling: 'Slow inhale, longer exhale',
    whisper: 'In slow through your nose… out even slower. Match me whenever you’re ready.',
    thinkingLine: 'Maren is pacing the next breath…',
  },
  'ground:anchor': {
    feeling: 'Bringing you back to now',
    whisper: 'Feet flat on the floor. Look around and name five calm things you see.',
    thinkingLine: 'Maren is right here with you…',
  },

  // HUMAN+ — The Circle (6)
  'human:council': {
    feeling: 'Three perspectives leaning in',
    whisper: 'Bring the decision with real weight. Every seat will weigh in honestly.',
    thinkingLine: 'The council is comparing angles…',
  },
  'human:warmtable': {
    feeling: 'Close friends around tea',
    whisper: 'Kitchen chairs are warm. Tell us what’s actually going on in your heart.',
    thinkingLine: 'The table is leaning in close…',
  },
  'human:debate': {
    feeling: 'Honest clash, deep respect',
    whisper: 'Drop a hard call on the table — watch the sharp views sharpen yours.',
    thinkingLine: 'The table is lining up both sides…',
  },
  'human:hypecrew': {
    feeling: 'Whole corner backing you',
    whisper: 'Tell us what you’re about to attempt — we’re handing you real courage.',
    thinkingLine: 'Your corner crew is rallying…',
  },
  'human:fireside': {
    feeling: 'Embers low & unhurried',
    whisper: 'Big life turns deserve slow company. Bring the question keeping you up.',
    thinkingLine: 'The circle is sitting with that…',
  },
  'human:family': {
    feeling: 'Generations at one table',
    whisper: 'Elder, partner, and mentor voices together — ask what feels knotted.',
    thinkingLine: 'The home circle is weighing in…',
  },
};
