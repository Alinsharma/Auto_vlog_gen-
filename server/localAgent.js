import { normalizeVlog } from "./normalize.js";
import { speakBeat, spokenIntro } from "./spoken.js";

const CHAPTERS = {
  food: [
    { title: "The walk in", beats: ["arrive", "scan", "rain"] },
    { title: "The order", beats: ["order", "wait", "cookChat"] },
    { title: "The plates", beats: ["firstBite", "secondPlate", "drink", "spice"] },
    { title: "The stall", beats: ["craft", "crowd", "leftover"] },
    { title: "Walking home", beats: ["verdict", "lastCall", "nextNight", "walkOff"] },
  ],
  travel: [
    { title: "Look at this", beats: ["firstFrame", "dawn", "gettingThere"] },
    { title: "The way in", beats: ["mapCheck", "bus", "shortcut", "snack"] },
    { title: "The place", beats: ["localDetail", "weather", "crowdStreet", "temple"] },
    { title: "The people", beats: ["people", "peakPlace", "journal"] },
    { title: "Leaving", beats: ["lookBack", "leaving"] },
  ],
  howto: [
    { title: "What we’re making", beats: ["goal", "unbox", "plan"] },
    { title: "The work", beats: ["tools", "keyStep", "messyMiddle", "dust"] },
    { title: "The trap", beats: ["mistake", "cables", "boot"] },
    { title: "Does it work", beats: ["software", "test", "heat", "compare"] },
    { title: "Would I do it again", beats: ["label", "keep"] },
  ],
  day: [
    { title: "Morning", beats: ["wake", "commute"] },
    { title: "Out in the world", beats: ["errand", "message", "unexpected", "shop"] },
    { title: "The work", beats: ["workBeat", "friend", "meal"] },
    { title: "The light changes", beats: ["pause", "detour", "sunset", "night"] },
    { title: "That’s the day", beats: ["pack", "pillow"] },
  ],
  fitness: [
    { title: "Why this session", beats: ["whyToday", "playlist", "warmup"] },
    { title: "The work", beats: ["formCheck", "hardSet", "breath"] },
    { title: "The wall", beats: ["wall", "breakthrough", "log"] },
    { title: "Put it down", beats: ["stretch", "cooldown", "fuel"] },
    { title: "Walk out", beats: ["walkout", "tomorrow"] },
  ],
  story: [
    { title: "Already happening", beats: ["open", "research", "whyCare"] },
    { title: "First try", beats: ["attempt", "doubt", "friction"] },
    { title: "New plan", beats: ["help", "aside", "reset", "turn"] },
    { title: "It lands", beats: ["witness", "quiet", "payoff"] },
    { title: "That’s as far as I got", beats: ["publish", "land"] },
  ],
};

const TONE_VOICE = {
  casual: "talk like a friend on a voice note",
  educational: "clear and useful, still human",
  cinematic: "sensory, fewer words, more picture",
  energetic: "fast, punchy, present tense",
  professional: "direct, no fluff, still spoken",
  humorous: "dry, specific, never try-hard",
  inspirational: "honest, not preachy",
  storytelling: "what happened, in order",
};

function hashString(value) {
  let hash = 0;
  const text = String(value);
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function pick(seed, list) {
  return list[seed % list.length];
}

function classify(topic) {
  const t = topic.toLowerCase();
  if (/(food|cook|bake|cafe|coffee|recipe|eat|ramen|sushi|street food|kitchen|restaurant|dinner|lunch|breakfast|sourdough|baking)/.test(t)) {
    return "food";
  }
  if (/(trek|travel|trip|tour|city|beach|mountain|monsoon|hike|temple|market|tokyo|paris|goa|ghats|street)/.test(t)) {
    return "travel";
  }
  if (/(build|how to|guide|setup|install|budget|pc|tutorial|learn|coding|edit|camera)/.test(t)) {
    return "howto";
  }
  if (/(gym|workout|run|fitness|yoga|lift|training)/.test(t)) return "fitness";
  if (/(day in|morning|routine|sunday|night|vlog with)/.test(t)) return "day";
  return "story";
}

function pickTone(tone) {
  const key = String(tone || "casual").toLowerCase().replace(/\s+/g, "");
  if (TONE_VOICE[key]) return key;
  if (key.includes("fun") || key.includes("humor")) return "humorous";
  if (key.includes("cine")) return "cinematic";
  if (key.includes("teach") || key.includes("educat")) return "educational";
  if (key.includes("energy") || key.includes("hype")) return "energetic";
  if (key.includes("pro")) return "professional";
  if (key.includes("inspire")) return "inspirational";
  if (key.includes("story")) return "storytelling";
  return "casual";
}

function subject(topic) {
  return topic
    .replace(/^(building|making|visiting|exploring|trying|learning|filming)\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function shortNoun(topic) {
  let text = subject(topic);
  text = text.replace(/\s+after\s+(midnight|dark|hours|work).*$/i, "");
  text = text.replace(/\s+on a budget$/i, "");
  const place = text.match(/^(.*?)\s+(?:in|on|at|near)\s+((?:the\s+)?[^,]+)$/i);
  if (place && classify(topic) === "travel" && place[2].split(/\s+/).length <= 6) {
    return place[2];
  }
  const words = text.split(/\s+/);
  if (words.length > 5) return words.slice(0, 4).join(" ");
  return text;
}

function expandBeats(kind, count) {
  return CHAPTERS[kind] || CHAPTERS.story;
}

function durationPerScene(totalDuration, count) {
  const minutes = Number(String(totalDuration).replace(/[^\d.]/g, "")) || 10;
  return Math.max(90, Math.round((minutes * 60) / Math.max(count, 1)));
}

function weaveNote(text, note, index) {
  if (!note || index !== 1) return text;
  return `${text} ${note}.`;
}

function scenesFor(kind, ctx) {
  const { topic, noun, audience, tone, seed } = ctx;
  const who = audience.toLowerCase();

  const packs = {
    food: {
      arrive: {
        title: pick(seed, ["Heat before the sign", "You smell it first", "Still open"]),
        description: `Arrive on the street. Don’t greet the camera. Let steam, oil, and night noise introduce ${noun}.`,
        voiceOver: pick(seed, [
          `It's late and the street is still cooking. I followed the smell, not the reviews.`,
          `You hear the grill before you see it. That's how I found this stall.`,
        ]),
        visual: "Handheld walk-up, neon or stall light, steam in the backlight, no talking-head yet.",
        transition: "J-cut: keep the sizzle under the next shot",
      },
      scan: {
        title: "Who’s still working",
        description: `Pan the stall, the cook, the people who actually came out for this. ${who} should feel the room, not a tour.`,
        voiceOver: `Look at who is still here. That's the real review.`,
        visual: "Portraits, hands, tickets, condiment bottles, a queue that doesn't care about the camera.",
        transition: "Cut on a gesture — ladle, flip, pass a plate",
      },
      order: {
        title: "Order like a local",
        description: "Order something specific. No ‘one of everything’ montage unless it earns it.",
        voiceOver: pick(seed + 1, [
          `I didn't ask what was popular. I asked what they still had fire for.`,
          `If you hesitate, you get the tourist plate. I pointed and nodded.`,
        ]),
        visual: "Over-the-shoulder order, money or UPI, the cook's nod, the ticket.",
        transition: "Match cut from ticket to plate landing",
      },
      firstBite: {
        title: "First bite, no speech",
        description: "Hold the first bite. Reaction is the line. Talk after you swallow.",
        voiceOver: `Okay. That's why people wait. Hot, a little messy, better than the photos.`,
        visual: "Tight on food, then eyes, then a second bite. Let a laugh or silence play.",
        transition: "Hard cut to the cook's rhythm",
      },
      craft: {
        title: "The hands know",
        description: `Watch the process that makes ${noun} good — heat, timing, one repeated move.`,
        voiceOver: `This is the part recipes miss. It's not the ingredients. It's the timing of the hands.`,
        visual: "Inserts: knife, flame, toss, wipe, plate. Minimal cuts.",
        transition: "L-cut, VO continues over plating",
      },
      verdict: {
        title: "Would I come back",
        description: `A clear, personal verdict for ${who}. One reason yes, one limit.`,
        voiceOver: `I'd come back for this plate. I wouldn't come back for the wait unless it tasted like this.`,
        visual: "Clean hero shot of the dish, then a wider of the stall emptying.",
        transition: "Cut to walking away",
      },
      walkOff: {
        title: "Street going quiet",
        description: "Leave on leftover sound. Don't recap the menu.",
        voiceOver: `That's the last stall I'll think about on the way home. You can keep the rest of the night.`,
        visual: "Wide of the street, steam thinning, footsteps. Hold 3 seconds after the line.",
        transition: "Hold, then fade",
      },
      drink: {
        title: "Something to drink",
        description: "The drink that belongs with the plate — can, tea, beer, barley water.",
        voiceOver: `The food's the headline. This is what makes it a night instead of a bite.`,
        visual: "Condensation, a pour, a clink on the counter.",
        transition: "Cut back to the stall",
      },
      crowd: {
        title: "The 1am regulars",
        description: "Faces in the queue. Nobody performing for the camera.",
        voiceOver: `These people didn't come for content. They came because they were hungry and this was still open.`,
        visual: "Queue, phones in pockets, a laugh between strangers.",
        transition: "Cut to the cook",
      },
      cookChat: {
        title: "One sentence from the cook",
        description: "Ask one real question. Keep the answer even if it's short.",
        voiceOver: `I asked how long they've been on this corner. The answer was longer than the menu.`,
        visual: "Cook talking while working. Subtitles if the audio is noisy.",
        transition: "Cut on a plate leaving the window",
      },
      lastCall: {
        title: "They're packing up",
        description: "Shutters, scraped grill, last tickets.",
        voiceOver: `When they start packing, you stop asking for one more thing. You say thanks and you go.`,
        visual: "Grill cooling, lights clicking off, a broom.",
        transition: "Walk away",
      },
    },
    travel: {
      firstFrame: {
        title: pick(seed, ["Don't speak yet", "This is the place", "Before the caption"]),
        description: `Open on one image that could only be ${noun}. No greeting.`,
        voiceOver: `Listen to this for a second. This is ${noun} before anyone explains it.`,
        visual: "Slow push-in on a signature wide. Ambient sound only for the first beat.",
        transition: "J-cut footsteps into the next shot",
      },
      gettingThere: {
        title: "The unpretty way in",
        description: "Show transport, weather, effort. The vlog earns the pretty shot.",
        voiceOver: `Getting here was not cinematic. It was bags, delays, and a path that looked wrong until it didn't.`,
        visual: "Vehicle window, boots, ticket, a wrong turn, then the reveal.",
        transition: "Smash to the location wide",
      },
      localDetail: {
        title: "A detail you'd miss",
        description: "One object, sound, or habit that proves you were actually there.",
        voiceOver: `Everyone films the view. This little thing is how I'll remember it.`,
        visual: "Macro/insert, then pull back to where it lives in the scene.",
        transition: "Cut on sound",
      },
      weather: {
        title: "The day changes",
        description: "Let weather or light shift the mood of the trip.",
        voiceOver: `The plan was a look. The day had other ideas. That's when it got interesting.`,
        visual: "Same framing, different light. Rain, haze, or late sun.",
        transition: "Dissolve through light",
      },
      people: {
        title: "Someone who belongs here",
        description: `A brief human beat — vendor, guide, stranger — so ${noun} isn't empty landscape.`,
        voiceOver: `I didn't get a big interview. I got a look, a sentence, and a way of doing things I don't have at home.`,
        visual: "Respectful portraits, hands at work, no gotcha filming.",
        transition: "Hard cut to the place they pointed you toward",
      },
      peakPlace: {
        title: "The reason you came",
        description: `The hero location of ${topic}. Let it play. Don't talk over the whole thing.`,
        voiceOver: `This is the frame I wanted. I'll shut up and let you stand here with me.`,
        visual: "Stable wide, then a slow pan. One close detail. Hold.",
        transition: "Quiet cut to leaving",
      },
      leaving: {
        title: "Leave before you're ready",
        description: "End on departure, not a summary of the itinerary.",
        voiceOver: `I always leave a little too soon. That's how I know I'll come back.`,
        visual: "Looking back once, then the road. Sound of the place under the last line.",
        transition: "Hold, then fade",
      },
      mapCheck: {
        title: "The map is lying",
        description: "Wrong pin, extra climb, a local pointing the other way.",
        voiceOver: `The map said we were there. The path disagreed.`,
        visual: "Phone map, a fork in the trail, a decision.",
        transition: "Cut to the better path",
      },
      snack: {
        title: "Eat standing up",
        description: "A roadside bite that isn't the 'destination meal'.",
        voiceOver: `This wasn't on the list. It was better than the list.`,
        visual: "Paper wrapping, a shared bite, a view while chewing.",
        transition: "Wipe hands, keep walking",
      },
      shortcut: {
        title: "The longer shortcut",
        description: "A supposed shortcut that becomes a scene.",
        voiceOver: `Someone said this was faster. It wasn't. I'm not mad.`,
        visual: "Narrow path, ducking branches, a laugh.",
        transition: "Burst out into the open",
      },
      lookBack: {
        title: "One look back",
        description: "The place from the exit.",
        voiceOver: `Take one look back. That's the photo that isn't a photo.`,
        visual: "Over-the-shoulder of the location shrinking.",
        transition: "Continue walking",
      },
    },
    howto: {
      goal: {
        title: pick(seed, ["What we're actually making", "The real target", "Start with the finish"]),
        description: `Show the finished goal of ${topic} in one shot, then cut to the empty desk/parts.`,
        voiceOver: `This is the finish line. Not a flex build. A machine that does the job without punishing your wallet.`,
        visual: "Hero of the result, then smash to unopened parts or a blank setup.",
        transition: "Match cut to the parts laid out",
      },
      plan: {
        title: "Where the money goes",
        description: `For ${who}: spend vs save. Three buckets, no spreadsheet lecture.`,
        voiceOver: `Budget isn't 'cheapest everything.' Spend on what you'll feel. Save on what you won't look at again.`,
        visual: "Parts or tools grouped on a table. Simple on-screen labels: spend / save / skip.",
        transition: "Cut to hands opening the first box",
      },
      keyStep: {
        title: "The step that matters",
        description: "One procedure done slowly and correctly.",
        voiceOver: `If you rush this, you get to do it twice. Watch the orientation, then click it home.`,
        visual: "Over-the-shoulder, inserts of connectors, no fast jump-cuts on the critical move.",
        transition: "Cut on the click/lock sound",
      },
      messyMiddle: {
        title: "It looks worse before it works",
        description: "Cables, dust, confusion. Keep rolling.",
        voiceOver: `This is the ugly middle. Every clean 'after' photo skipped this on purpose.`,
        visual: "Wide of the mess, then problem-solving close-ups.",
        transition: "Jump cut the waiting, keep the mistakes",
      },
      mistake: {
        title: "The usual trap",
        description: `Name the mistake ${who} will make. Show wrong, then right, same angle.`,
        voiceOver: `Don't force it. If it doesn't sit, you have the wrong orientation — not a strength problem.`,
        visual: "Wrong vs right, identical framing. Circle the difference on screen if needed.",
        transition: "Hard cut to power-on",
      },
      test: {
        title: "First real test",
        description: "Power on, boot, a real workload — game, export, or benchmark you care about.",
        voiceOver: `Pretty fans don't count. This is the test: does it feel fast in the thing I actually do?`,
        visual: "Screen on, numbers or gameplay, a honest reaction.",
        transition: "L-cut reaction into the wrap",
      },
      keep: {
        title: "Would I buy this again",
        description: "One keep, one change. A next step ${who} can do today.",
        voiceOver: `I'd buy this path again. Next time I'd only change one thing — and that's your homework.`,
        visual: "Finished setup in use, then a single text card: the one next step.",
        transition: "Hold, then fade",
      },
      cables: {
        title: "Make it breathe",
        description: "Cable routing and airflow. Ugly but this is what keeps it cool.",
        voiceOver: `Pretty fans mean nothing if the board is choking. Give the air a path.`,
        visual: "Side panel off, cables tied, intake/exhaust shown with a hand wave.",
        transition: "Panel back on",
      },
      boot: {
        title: "First boot",
        description: "Power button, POST, the long wait, BIOS or desktop.",
        voiceOver: `This is the held breath. If it posts, we did the hard part.`,
        visual: "Finger on the button, lights, screen coming up. Don't cut the wait too much.",
        transition: "Cut to a real workload",
      },
      compare: {
        title: "Before vs after",
        description: "Old machine or old workflow vs this one, same task.",
        voiceOver: `Same file. Same game. Feel the difference, don't quote a chart.`,
        visual: "Split or back-to-back of the same action.",
        transition: "Back to the desk",
      },
      label: {
        title: "Write it down",
        description: "Parts list, prices, one note for future you.",
        voiceOver: `If you don't write what you bought, you'll lie to yourself next time.`,
        visual: "Notebook or notes app, a circled price, a checkmark.",
        transition: "Cut to the finished machine",
      },
    },
    day: {
      wake: {
        title: "Before the day performs",
        description: "Morning without a fake routine speech.",
        voiceOver: `No five-step morning. Just getting the day on its feet.`,
        visual: "Light through a window, kettle, phone face-down, getting dressed.",
        transition: "Cut on a door close",
      },
      errand: {
        title: "Out in the world",
        description: `A real errand tied to ${noun}.`,
        voiceOver: `This is the unglamorous bit. It's still the vlog, because it's still the day.`,
        visual: "Street, shop, bag, small talk.",
        transition: "Jump cuts through the errand",
      },
      unexpected: {
        title: "That wasn't on the list",
        description: "A small surprise that becomes the story.",
        voiceOver: `Didn't plan this. That's usually the part worth keeping.`,
        visual: "A detour, a person, a stall, a weather change.",
        transition: "Hard cut",
      },
      workBeat: {
        title: "The actual work",
        description: "Show work, not 'grind' quotes.",
        voiceOver: `Here's the part I came to do. I'll talk after it looks like something.`,
        visual: "Hands, screen, or craft. Time-lapse only if it stays readable.",
        transition: "Cut to a pause",
      },
      pause: {
        title: "Sit with it",
        description: "Food, a bench, a window. A breath.",
        voiceOver: `If the whole day is clips, you never were there. Thirty seconds of sitting.`,
        visual: "Static shot, real ambient, a sip or a look around.",
        transition: "J-cut evening sound",
      },
      night: {
        title: "The day gets softer",
        description: "Evening version of the same places or a new room.",
        voiceOver: `Night makes the same street feel like a different city.`,
        visual: "Warmer light, slower walk, fewer cuts.",
        transition: "Fade through black one beat",
      },
      pillow: {
        title: "That's the day",
        description: "End at home. No recap list.",
        voiceOver: `That's the day. Not a highlight reel. A real one.`,
        visual: "Lights down, phone on the table, hold.",
        transition: "Hold, then fade",
      },
      message: {
        title: "A text that changes the plan",
        description: "Phone buzz. A yes, a no, a detour.",
        voiceOver: `Plans are a suggestion. This text just proved it.`,
        visual: "Lock screen, a reply, grabbing keys.",
        transition: "Out the door",
      },
      meal: {
        title: "Eat something real",
        description: "A meal that isn't aesthetic plating.",
        voiceOver: `Lunch was not content. It was food. That's allowed.`,
        visual: "Table, eating, a window, maybe a conversation.",
        transition: "Back to the day",
      },
      detour: {
        title: "Five extra minutes",
        description: "A shop, a dog, a street that looked interesting.",
        voiceOver: `I had five minutes. I used all of them badly, on purpose.`,
        visual: "Slow walk, looking, one purchase or none.",
        transition: "Check the time, keep going",
      },
      pack: {
        title: "Put the day away",
        description: "Bag emptied, clothes off the chair, tomorrow's one item set out.",
        voiceOver: `If I leave it in a pile, tomorrow starts already behind.`,
        visual: "Tidy a small surface. That's enough.",
        transition: "Lights lower",
      },
    },
    fitness: {
      whyToday: {
        title: "Why this session",
        description: `A concrete reason ${who} can copy — not 'no excuses.'`,
        voiceOver: `I'm not here to perform discipline. I'm here to get this session done.`,
        visual: "Bag, shoes, the gym or road. Direct to camera, short.",
        transition: "Cut to warmup",
      },
      warmup: {
        title: "Don't skip this",
        description: "Warmup that looks real.",
        voiceOver: `If I skip this, I pay for it on the third set. So I don't skip this.`,
        visual: "Movement, timer, no music montage yet.",
        transition: "Cut on first working set",
      },
      hardSet: {
        title: "Working weight",
        description: "The hard part of the session.",
        voiceOver: `This is the set. Form first. Ego second. Maybe never.`,
        visual: "Side angle for form, close-up of effort, no speed ramping.",
        transition: "Rest. Let them breathe.",
      },
      wall: {
        title: "The ugly rep",
        description: "A miss, a grind, a doubt.",
        voiceOver: `That's the one I wanted to cut. It's also the honest one.`,
        visual: "Keep the failed or ugly rep. No cover-up.",
        transition: "Hard cut to trying again",
      },
      breakthrough: {
        title: "One clean win",
        description: "A single good lift/run split that proves the session.",
        voiceOver: `There. That's the rep I came for.`,
        visual: "Best angle, lockout or finish, a small reaction.",
        transition: "Cut to cooldown",
      },
      cooldown: {
        title: "Put it down clean",
        description: "Cooldown, water, notes.",
        voiceOver: `The session isn't over until you can walk out without lying to yourself about what happened.`,
        visual: "Stretch, log the numbers, bag packed.",
        transition: "Walk out",
      },
      tomorrow: {
        title: "Leave it in the room",
        description: "A next-session note for ${who}.",
        voiceOver: `Tomorrow we repeat the part that worked. That's the whole program.`,
        visual: "Exit, daylight, one line on screen.",
        transition: "Hold, then fade",
      },
      breath: {
        title: "Reset between sets",
        description: "Breath, water, no phone scroll.",
        voiceOver: `The set isn't over until your breathing is back. Then we go again.`,
        visual: "Sit on the bench, clock, no talking.",
        transition: "Stand up",
      },
      log: {
        title: "Write the numbers",
        description: "Log weight, reps, or pace. Honest numbers.",
        voiceOver: `If you don't log it, it was a vibe. I want a record.`,
        visual: "Notes app or paper. One circled number.",
        transition: "Bag zip",
      },
      walkout: {
        title: "Walk it off",
        description: "The walk home or to the gate.",
        voiceOver: `This walk is part of the session. Don't skip it in the edit.`,
        visual: "Outside light, slower pace, city or lot.",
        transition: "Door",
      },
      fuel: {
        title: "Eat after",
        description: "A real meal or shake. Not a brand read.",
        voiceOver: `Training without food is just getting tired. Eat.`,
        visual: "Kitchen or stall, first bite after the session.",
        transition: "Done",
      },
    },
    story: {
      open: {
        title: pick(seed, ["Start in the middle", "No greeting", "Already happening"]),
        description: `Open on action already underway around ${noun}.`,
        voiceOver: `I wasn't going to film this. Then it got too specific to ignore.`,
        visual: "In medias res. Hands, place, sound. Face later.",
        transition: "J-cut into context",
      },
      whyCare: {
        title: "Why this, why now",
        description: `One sentence of stakes for ${who}.`,
        voiceOver: `If you've been circling this, this is what it looks like when someone just starts.`,
        visual: "To camera, then a detail that proves the stakes.",
        transition: "Cut to the attempt",
      },
      attempt: {
        title: "First try",
        description: "Do the thing. Keep the clumsiness.",
        voiceOver: `Round one is always uglier than the thumbnail.`,
        visual: "Process coverage, missed timing, keep rolling.",
        transition: "Cut on the mistake",
      },
      friction: {
        title: "What gets in the way",
        description: "A real obstacle — time, skill, weather, people, gear.",
        voiceOver: `This is the part that makes ${noun} a story instead of a pose.`,
        visual: "Problem in frame. Sit with it.",
        transition: "Hard cut to a decision",
      },
      turn: {
        title: "Change the approach",
        description: "A different tactic, not a motivational speech.",
        voiceOver: `Fine. New plan. Smaller, slower, actually doable.`,
        visual: "Reset the workspace or route. Second attempt.",
        transition: "Match cut to the improved version",
      },
      payoff: {
        title: "It lands",
        description: `The result of ${topic} — modest and real.`,
        voiceOver: `Not perfect. Real. That's the version I'd actually post.`,
        visual: "Hero of the result, held long enough to believe.",
        transition: "Quiet cut to the close",
      },
      land: {
        title: "Leave the door open",
        description: "A human close, not a recap.",
        voiceOver: `That's as far as I got today. If you're in, start smaller than you think.`,
        visual: "Pack up, last look, end card with one ask.",
        transition: "Hold, then fade",
      },
      aside: {
        title: "A note to camera",
        description: "One honest aside, then back to the work.",
        voiceOver: `Quick note: I don't have this figured out. I'm just not quitting on this take.`,
        visual: "Closer portrait, then back to the hands.",
        transition: "Cut back to process",
      },
      reset: {
        title: "Clear the table",
        description: "Physically reset the space before the next try.",
        voiceOver: `If the space is chaos, my brain is chaos. Thirty seconds. Then we go again.`,
        visual: "Tidying, a clean patch of table, a breath.",
        transition: "Second attempt",
      },
      witness: {
        title: "Someone else sees it",
        description: "A friend, stranger, or comment from off-camera.",
        voiceOver: `I needed someone else to look at this. Not for praise. For a second pair of eyes.`,
        visual: "Two-shot, a pointing hand, a nod.",
        transition: "Back to solo work",
      },
      quiet: {
        title: "No music for a minute",
        description: "Let the work sound exist.",
        voiceOver: `I'm going to stop talking. Watch.`,
        visual: "Process with only real sound. 8–12 seconds.",
        transition: "VO returns",
      },
    },
  };

  const fallback = packs.story;
  return { ...fallback, ...(packs[kind] || {}) };
}

function makeTitle(kind, topic, noun, tone, seed) {
  const banks = {
    food: [`${noun}`, `Still cooking`, `A plate worth the wait`, `Late, hot, worth it`],
    travel: [`${noun}`, `Getting there`, `The long way to ${noun}`, `One day in it`],
    howto: [`${noun}, done properly`, `Build it once`, `No wasted spend`, topic],
    day: [`A real day`, topic, `Not a highlight reel`],
    fitness: [`The session`, `Show up and lift`, topic],
    story: [topic, `What happened`, `Just start`],
  };
  const toneTwist = {
    humorous: [`I was not prepared`, `This got out of hand`],
    cinematic: [`Quiet version`, `Look first`],
    educational: [`Make this make sense`, `The useful cut`],
    energetic: [`Do it now`, `No warm-up`],
    professional: [`Field notes`, `How it actually works`],
  };
  const list = [...(banks[kind] || banks.story), ...(toneTwist[tone] || [])];
  const chosen = pick(seed, list);
  if (chosen.length < 18 && chosen.toLowerCase() !== topic.toLowerCase()) {
    return `${chosen} — ${noun}`;
  }
  return chosen;
}

function makeHook(kind, topic, noun, tone, seed) {
  const hooks = {
    food: [
      `The stall was still open. That's the whole review.`,
      `I didn't find ${noun}. I followed the smell.`,
    ],
    travel: [
      `Don't talk yet. Look at this.`,
      `${noun} is prettier after you earn the walk in.`,
    ],
    howto: [
      `You don't need more parts. You need a plan for the money.`,
      `If ${noun} feels expensive, you're probably spending in the wrong order.`,
    ],
    day: [`This is the day as it happened. Not the version with a soundtrack.`],
    fitness: [`One honest session. No transformation speech.`],
    story: [
      `I almost didn't film ${noun}. That's usually the sign I should.`,
      `This was supposed to be small. It wasn't.`,
    ],
  };
  if (tone === "humorous") {
    return pick(seed, [
      `I told myself I would be normal about this. That lasted four minutes.`,
      `A serious plan, immediately destroyed.`,
    ]);
  }
  if (tone === "energetic") return `We're already in it. ${noun} doesn't wait for an intro.`;
  return pick(seed, hooks[kind] || hooks.story);
}

function makeIntro(kind, noun, audience, tone) {
  const who = audience.toLowerCase();
  if (tone === "educational") {
    return `For ${who}: what to do, what to skip, and one thing to try after you watch.`;
  }
  if (kind === "howto") {
    return `A straight path: where the money goes, the step people rush, the usual mistake, then a real test.`;
  }
  if (kind === "food") {
    return `The stall, the order, the first bite, and whether ${noun} is worth going back for.`;
  }
  if (kind === "travel") {
    return `Getting to ${noun} the unpretty way, then the frame that made the walk worth it.`;
  }
  return `Shot for ${who}. ${tone[0].toUpperCase() + tone.slice(1)} tone. No tour-guide voice.`;
}

function makeCta(kind, topic, tone) {
  if (kind === "howto") {
    return `If you actually try this, try the one step you always skip — then tell me where it broke. I read that. Subscribe if you want the next full walkthrough, not another ten-second flex.`;
  }
  if (kind === "food") {
    return `If you've got a stall I should eat at, drop it. I actually go. Subscribe if you want the long version of the next night, not a trailer.`;
  }
  if (tone === "humorous") {
    return `Subscribe if you also learned the hard way. Comment the worse version of this. I'll read it on the next one.`;
  }
  return `If you want the next full vlog, tell me the topic. I read comments like they're assignments. Subscribe if you like the long cut.`;
}

function makeEnding(kind, noun) {
  const map = {
    food: `That's the last plate I'll think about tonight. ${noun} doesn't need a recap. It needs you to go while it's still open.`,
    travel: `Left a little too soon. That's how I know ${noun} worked. I'll be back when I can stay longer.`,
    howto: `It works. That's the whole point of a long vlog on this. Not a personality. A machine you can use tomorrow.`,
    day: `That's the day. I kept the boring parts on purpose. That's why it feels like a real vlog.`,
    fitness: `Session's done. Leave it in the room. Eat. Repeat the part that worked.`,
    story: `That's as far as I got. Your move. Start smaller than the video you thought you had to make.`,
  };
  return map[kind] || `That's ${noun} from the inside. Thanks for staying for the middle.`;
}

export function generateLocalVlog(input) {
  const topic = (input.topic || "this day").trim();
  const noun = shortNoun(topic) || topic;
  const audience = (input.audience || "viewers").trim();
  const tone = pickTone(input.tone);
  const kind = classify(topic);
  const chapters = CHAPTERS[kind] || CHAPTERS.story;
  const seconds = durationPerScene(input.duration, chapters.length);
  const seed = hashString(`${topic}|${tone}|${input.duration}|${input.preferences || ""}|${input.language || ""}`);
  const note = (input.preferences || "").trim();
  const scenes = chapters.map((chapter, index) => {
    const voiceOver = chapter.beats
      .map((beat, beatIndex) =>
        speakBeat(beat, {
          topic,
          noun,
          audience,
          note: index === 1 && beatIndex === 0 ? note : "",
        })
      )
      .join("\n\n");
    return {
      id: `scene-${index + 1}`,
      title: chapter.title,
      description: "",
      voiceOver,
      visualSuggestion: "",
      transition: "",
      durationSeconds: seconds,
    };
  });

  return normalizeVlog(
    {
      title: makeTitle(kind, topic, noun, tone, seed),
      hook: makeHook(kind, topic, noun, tone, seed),
      introduction: spokenIntro(kind, noun, audience, tone),
      scenes,
      cta: makeCta(kind, topic, tone),
      ending: makeEnding(kind, noun),
      language: input.language || "English",
      _source: "local-agent",
    },
    input
  );
}
