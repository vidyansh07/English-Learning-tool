/** What a boss client says. Short, in character, never an insult: a tough client is direct, not cruel. */
import type { Persona } from "@/content/schema";

export type ClientMood = Persona["mood"];
export interface Lines { open: string; right: string[]; wrong: string[]; late: string[]; win: string; lose: string }
export const LINES: Record<ClientMood, Lines> = {
  friendly: {
    open: "Thanks for coming in. I have a few questions, if that's all right.",
    right: ["Oh, that's very clear. Thank you.", "Lovely. My team would understand that.", "Good, I can picture it now.", "That's exactly what I wanted to know.", "You explain things well."],
    wrong: ["Sorry, I lost you there.", "Hmm. Could you put that another way?", "I'm not sure my team would follow that.", "Let me think about that one."],
    late: ["Take a breath. We'll come back to it.", "No rush, but I do need an answer."],
    win: "I feel good about this. Let's start next Monday.",
    lose: "Thank you for your time. I need something clearer before I say yes.",
  },
  busy: {
    open: "I've got ten minutes, mate. Go.",
    right: ["Good. Next.", "Right, got it.", "Short and clear. I like that.", "Yep. Makes sense.", "That's all I needed."],
    wrong: ["You lost me.", "Say it simpler.", "No time for that. What's the point?", "Hang on, that's not right."],
    late: ["Too slow, mate. Keep moving.", "I've got another call waiting."],
    win: "You didn't waste a minute. Send me the invoice.",
    lose: "I have to run. Call me when you can say it in one line.",
  },
  sceptical: {
    open: "I've heard a lot of promises this year. Convince me.",
    right: ["That's fair.", "Hm. I can't argue with that.", "A precise answer. Good.", "All right. I believe that part.", "You've done your homework."],
    wrong: ["That doesn't add up for me.", "I'd want to see proof of that.", "Are you sure about that?", "I'm writing that down with a question mark."],
    late: ["Silence is an answer too.", "I'll note that you weren't sure."],
    win: "I came here to say no. You changed my mind.",
    lose: "I'm not convinced yet. Come back with clearer answers.",
  },
  confused: {
    open: "I should tell you, I'm not good with computers. Please go slowly.",
    right: ["Oh! Now I get it.", "So it's like my shop. That helps.", "That I can explain to my wife.", "Good. No strange words.", "I followed every word."],
    wrong: ["I nodded, but I didn't understand.", "Is that good or bad?", "Sorry, what does that mean?", "Now I'm mixed up again."],
    late: ["Take your time. I'm slow too.", "Shall we try the next one?"],
    win: "For the first time, I understand what I'm buying. Yes, please.",
    lose: "I'm still a bit lost. Let's talk again when I've had time to think.",
  },
  "price-focused": {
    open: "Everybody has a price, my friend. Show me why yours is worth it.",
    right: ["Okay, okay. That's worth something.", "Good answer. Expensive, but good.", "You stayed calm. I respect that.", "Now you're talking numbers.", "My brother-in-law couldn't answer that."],
    wrong: ["For that answer, I want a discount.", "The guy down the road says it better.", "Hmm. My wallet just closed.", "That one costs you."],
    late: ["You went quiet. So the price can move?", "Time is money, my friend."],
    win: "Full price. Don't tell anybody I said yes so fast.",
    lose: "Not today, my friend. Bring me better reasons, not a better price.",
  },
  technical: {
    open: "I'll ask exact questions. Please give me exact answers.",
    right: ["Correct.", "Precise. Thank you.", "Good. No buzzwords.", "That matches what I expected.", "You know your own product."],
    wrong: ["That's not quite accurate.", "Vague. Which one is it?", "I'd check that again.", "That would fail a review."],
    late: ["\"I don't know\" is also a fine answer.", "Let's log that one as open."],
    win: "Clear, exact and honest. Let's build it together.",
    lose: "Too many open points for now. Fix them and book another call.",
  },
  nervous: {
    open: "I'm a bit worried about all of this. Can you help me feel sure?",
    right: ["Oh, good. That's a relief.", "Thank you, that makes me calmer.", "I can tell my families that.", "Okay. That sounds safe.", "I feel better about it now."],
    wrong: ["Now I'm worried again.", "Is that really safe?", "I'm not sure I can repeat that to the board.", "That's what I was afraid of."],
    late: ["Should I be worried that you stopped?", "It's fine. Let's try another question."],
    win: "I came in worried and I'm leaving calm. Let's go ahead.",
    lose: "I need to feel safer before I sign. Can we talk again?",
  },
  chatty: {
    open: "Great to meet you! I talk a lot, so stop me if you need to. First thing…",
    right: ["Ha! Love it.", "Yes! That's what I tell my members.", "Mate, you're good at this.", "Say that again, I want to steal it.", "Beautiful. Where were we?"],
    wrong: ["Wait, what? You lost me, and I never stop listening.", "Hmm, that one didn't land.", "Nah, try me on another one.", "My mate would ask you to repeat that."],
    late: ["You left a gap, so I nearly told you a story.", "Quick, before I start talking again!"],
    win: "You kept me on track and that's not easy. I'm in!",
    lose: "Good chat, but I still don't know what I'd be buying. Next time!",
  },
};

/** Each unit has its own client. The titles on the path describe these people. */
const UNIT_CLIENT: Record<string, string> = {
  hello: "p-liam-oconnor", "small-words": "p-mei-zhao", "listen-first": "p-aisha-rahman", explain: "p-bec-morrison", features: "p-dev-malhotra", "simple-tech": "p-tom-whitfield",
  "better-words": "p-chloe-bennett", money: "p-nikos-pappas", doubt: "p-mei-zhao", social: "p-sione-tupou", close: "p-grace-tran", vision: "p-ingrid-larsen",
};
const RANK_CLIENT = ["", "p-liam-oconnor", "p-bec-morrison", "p-nikos-pappas", "p-samira-haddad", "p-ingrid-larsen"];
export function chooseClient(all: Persona[], by: { unit?: string; rank?: number; beaten?: Record<string, number> }): Persona | undefined {
  const id = by.unit ? UNIT_CLIENT[by.unit] : by.rank ? RANK_CLIENT[by.rank] : undefined;
  const found = all.find((p) => p.id === id);
  if (found || by.unit || by.rank) return found ?? all[0];
  // Free play: somebody you have not won over yet, easy ones first.
  const fresh = all.filter((p) => !(`client-${p.id}` in (by.beaten ?? {}))).sort((a, b) => a.difficulty - b.difficulty);
  return fresh[0] ?? all[Math.floor(Math.random() * all.length)];
}
