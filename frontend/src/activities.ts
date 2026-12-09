import type { LangId } from "./languages";
import type { Localized } from "./examples/types";

/**
 * Activities on the home page: a ready-made program plus a small challenge to try.
 * Each one opens an example from src/examples (by id) — add an activity by adding an
 * object here that points at an existing example.
 */
export interface Activity {
  id: string;
  emoji: string;
  lang: LangId;
  exampleId: string;
  level: 1 | 2 | 3;
  title: Localized;
  challenge: Localized;
}

export const ACTIVITIES: Activity[] = [
  {
    id: "turtle-star",
    emoji: "🐢",
    lang: "python",
    exampleId: "turtle_star",
    level: 1,
    title: { en: "Draw a golden star", te: "బంగారు నక్షత్రం గీయండి", hi: "सुनहरा तारा बनाओ", ur: "سنہرا ستارہ بنائیں" },
    challenge: {
      en: 'Change "gold" to "skyblue". Can you make the star bigger?',
      te: '"gold" ను "skyblue" గా మార్చండి. నక్షత్రాన్ని పెద్దది చేయగలరా?',
      hi: '"gold" को "skyblue" में बदलो। क्या तुम तारे को बड़ा बना सकते हो?',
      ur: "\"gold\" کو \"skyblue\" میں بدلیں۔ کیا آپ ستارہ بڑا بنا سکتے ہیں؟",
    },
  },
  {
    id: "turtle-flower",
    emoji: "🌸",
    lang: "python",
    exampleId: "turtle_flower",
    level: 2,
    title: { en: "Colour flower", te: "రంగుల పువ్వు", hi: "रंगीन फूल", ur: "رنگین پھول" },
    challenge: {
      en: 'Add "pink" to the colours list. How does the flower change?',
      te: 'రంగుల జాబితాలో "pink" చేర్చండి. పువ్వు ఎలా మారుతుంది?',
      hi: 'रंगों की लिस्ट में "pink" जोड़ो। फूल कैसे बदलता है?',
      ur: "رنگوں کی فہرست میں \"pink\" شامل کریں۔ پھول کیسے بدلتا ہے؟",
    },
  },
  {
    id: "guess-game",
    emoji: "🎮",
    lang: "python",
    exampleId: "guess",
    level: 2,
    title: { en: "Make a guessing game", te: "ఊహించే ఆట చేయండి", hi: "बूझने वाला खेल बनाओ", ur: "بوجھنے والا کھیل بنائیں" },
    challenge: {
      en: "Make it harder: pick a secret number from 1 to 100.",
      te: "కష్టతరం చేయండి: 1 నుండి 100 వరకు రహస్య సంఖ్య ఎంచుకోండి.",
      hi: "इसे मुश्किल बनाओ: 1 से 100 तक गुप्त संख्या चुनो।",
      ur: "اسے مشکل بنائیں: 1 سے 100 تک خفیہ نمبر چنیں۔",
    },
  },
  {
    id: "star-patterns",
    emoji: "⭐",
    lang: "python",
    exampleId: "stars",
    level: 2,
    title: { en: "Star patterns", te: "నక్షత్రాల నమూనాలు", hi: "तारों के पैटर्न", ur: "ستاروں کے نمونے" },
    challenge: {
      en: "Make the pyramid 8 rows tall.",
      te: "పిరమిడ్‌ను 8 వరుసల ఎత్తు చేయండి.",
      hi: "पिरामिड को 8 पंक्तियों जितना ऊँचा बनाओ।",
      ur: "اہرام کو 8 قطاروں جتنا اونچا بنائیں۔",
    },
  },
  {
    id: "countdown",
    emoji: "🚀",
    lang: "python",
    exampleId: "countdown",
    level: 2,
    title: { en: "Rocket launch", te: "రాకెట్ ప్రయోగం", hi: "रॉकेट लॉन्च", ur: "راکٹ لانچ" },
    challenge: {
      en: "Count down from 20, and print 🌍 after lift off.",
      te: "20 నుండి లెక్కించి, ప్రయోగం తర్వాత 🌍 ముద్రించండి.",
      hi: "20 से उलटी गिनती करो, और लॉन्च के बाद 🌍 छापो।",
      ur: "20 سے الٹی گنتی کریں، اور لانچ کے بعد 🌍 لکھیں۔",
    },
  },
  {
    id: "times-table",
    emoji: "✖️",
    lang: "c",
    exampleId: "table",
    level: 2,
    title: { en: "Times tables in C", te: "C లో ఎక్కాలు", hi: "C में पहाड़े", ur: "C میں پہاڑے" },
    challenge: {
      en: "Print the table up to × 20 instead of × 10.",
      te: "× 10 కాకుండా × 20 వరకు ఎక్కం ముద్రించండి.",
      hi: "× 10 की जगह × 20 तक पहाड़ा छापो।",
      ur: "× 10 کی جگہ × 20 تک پہاڑا لکھیں۔",
    },
  },
  {
    id: "robot-grid",
    emoji: "🤖",
    lang: "c",
    exampleId: "robot_path",
    level: 3,
    title: { en: "Drive a robot", te: "రోబోను నడపండి", hi: "रोबोट चलाओ", ur: "روبوٹ چلائیں" },
    challenge: {
      en: "Change the moves so the robot reaches the bottom-right corner.",
      te: "రోబో కుడి కింది మూలకు చేరేలా కదలికలను మార్చండి.",
      hi: "चालें बदलो ताकि रोबोट नीचे दाएँ कोने तक पहुँचे।",
      ur: "چالیں بدلیں تاکہ روبوٹ نیچے دائیں کونے تک پہنچے۔",
    },
  },
  {
    id: "calculator",
    emoji: "🧮",
    lang: "cpp",
    exampleId: "calculator",
    level: 2,
    title: { en: "Build a calculator", te: "కాలిక్యులేటర్ తయారు చేయండి", hi: "कैलकुलेटर बनाओ", ur: "کیلکولیٹر بنائیں" },
    challenge: {
      en: "Add a new sign: ^ to multiply a number by itself.",
      te: "కొత్త గుర్తు చేర్చండి: ఒక సంఖ్యను దానితోనే గుణించడానికి ^.",
      hi: "नया चिह्न जोड़ो: किसी संख्या को खुद से गुणा करने के लिए ^।",
      ur: "نیا نشان شامل کریں: کسی نمبر کو خود سے ضرب دینے کے لیے ^۔",
    },
  },
  {
    id: "java-robot",
    emoji: "☕",
    lang: "java",
    exampleId: "robot_class",
    level: 3,
    title: { en: "Build a robot in Java", te: "Java లో రోబో తయారు చేయండి", hi: "Java में रोबोट बनाओ", ur: "Java میں روبوٹ بنائیں" },
    challenge: {
      en: "Make a second robot and add a method that charges its battery back to 100.",
      te: "రెండో రోబో తయారు చేసి, దాని బ్యాటరీని మళ్లీ 100 కి ఛార్జ్ చేసే మెథడ్ జోడించండి.",
      hi: "दूसरा रोबोट बनाओ और एक मेथड जोड़ो जो उसकी बैटरी फिर से 100 कर दे।",
      ur: "دوسرا روبوٹ بنائیں اور ایک میتھڈ شامل کریں جو اس کی بیٹری دوبارہ 100 کر دے۔",
    },
  },
  {
    id: "js-guess",
    emoji: "✨",
    lang: "javascript",
    exampleId: "guess",
    level: 2,
    title: { en: "A guessing game in JavaScript", te: "JavaScript లో ఊహించే ఆట", hi: "JavaScript में बूझो खेल", ur: "JavaScript میں بوجھو کھیل" },
    challenge: {
      en: "Change the game to numbers from 1 to 50, and say “So close!” when the guess is only 1 away.",
      te: "ఆటను 1 నుండి 50 వరకు సంఖ్యలకు మార్చి, ఊహ 1 దూరంలో ఉన్నప్పుడు “So close!” అని చెప్పండి.",
      hi: "खेल को 1 से 50 तक की संख्याओं के लिए बदलो, और अंदाज़ा सिर्फ़ 1 दूर हो तो “So close!” कहो।",
      ur: "کھیل کو 1 سے 50 تک کے نمبروں کے لیے بدلیں، اور اندازہ صرف 1 دور ہو تو “So close!” کہیں۔",
    },
  },
];

export function findActivity(id: string | null | undefined): Activity | undefined {
  return ACTIVITIES.find((a) => a.id === id);
}
