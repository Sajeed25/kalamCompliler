import type { Localized } from "../examples/types";

/**
 * "What will this print?" quizzes, grouped by CBSE Computer Science (083) chapter.
 * Each option is the exact output; `answer` is the index of the right one.
 * src/learn/challenges.test.ts runs every Python snippet with python3 (when installed)
 * and checks that the right option really is what it prints.
 */
export interface QuizQuestion {
  id: string;
  code: string;
  options: string[];
  answer: number;
  explain: Localized;
}

export interface QuizChapter {
  id: string;
  emoji: string;
  cls: 11 | 12;
  title: Localized;
  questions: QuizQuestion[];
}

export const QUIZ_CHAPTERS: QuizChapter[] = [
  {
    id: "basics",
    emoji: "🌱",
    cls: 11,
    title: { en: "Python basics", te: "పైథాన్ ప్రాథమికాలు", hi: "पाइथन की बुनियाद", ur: "پائتھن کی بنیاد" },
    questions: [
      {
        id: "basics-1",
        code: 'print(3 + 4 * 2)',
        options: ["14", "11", "24", "3 + 4 * 2"],
        answer: 1,
        explain: {
          en: "Multiplication happens before addition: 4 * 2 = 8, then 3 + 8 = 11.",
          te: "కూడిక కంటే ముందు గుణకారం: 4 * 2 = 8, తర్వాత 3 + 8 = 11.",
          hi: "जोड़ से पहले गुणा होता है: 4 * 2 = 8, फिर 3 + 8 = 11।",
          ur: "جمع سے پہلے ضرب ہوتی ہے: 4 * 2 = 8، پھر 3 + 8 = 11۔",
        },
      },
      {
        id: "basics-2",
        code: 'print(7 // 2, 7 % 2)',
        options: ["3.5 1", "3 1", "3 0", "4 1"],
        answer: 1,
        explain: {
          en: "// gives the whole part of the division (3) and % gives the remainder (1).",
          te: "// భాగఫలంలో పూర్ణ భాగం (3), % శేషం (1) ఇస్తుంది.",
          hi: "// भागफल का पूरा हिस्सा (3) देता है और % शेषफल (1)।",
          ur: "// تقسیم کا پورا حصہ (3) دیتا ہے اور % باقی (1)۔",
        },
      },
      {
        id: "basics-3",
        code: 'x = 5\nx = x + 2\nprint(x * 2)',
        options: ["10", "12", "14", "x * 2"],
        answer: 2,
        explain: {
          en: "x becomes 7, and 7 * 2 is 14.",
          te: "x విలువ 7 అవుతుంది, 7 * 2 = 14.",
          hi: "x बन जाता है 7, और 7 * 2 = 14।",
          ur: "x بن جاتا ہے 7، اور 7 * 2 = 14۔",
        },
      },
      {
        id: "basics-4",
        code: 'print("5" + "3")',
        options: ["8", "53", "5 3", "Error"],
        answer: 1,
        explain: {
          en: "These are text (strings), so + joins them: \"53\".",
          te: "ఇవి పాఠం (స్ట్రింగ్‌లు), కాబట్టి + వాటిని కలుపుతుంది: \"53\".",
          hi: "ये टेक्स्ट (स्ट्रिंग) हैं, इसलिए + इन्हें जोड़ देता है: \"53\"।",
          ur: "یہ متن (اسٹرنگ) ہیں، اس لیے + انہیں جوڑ دیتا ہے: \"53\"۔",
        },
      },
      {
        id: "basics-5",
        code: 'print(2 ** 3, 10 / 4)',
        options: ["6 2.5", "8 2", "8 2.5", "9 2.5"],
        answer: 2,
        explain: {
          en: "** is power: 2 × 2 × 2 = 8. / always gives a decimal: 2.5.",
          te: "** ఘాతం: 2 × 2 × 2 = 8. / ఎప్పుడూ దశాంశం ఇస్తుంది: 2.5.",
          hi: "** घात है: 2 × 2 × 2 = 8। / हमेशा दशमलव देता है: 2.5।",
          ur: "** قوت ہے: 2 × 2 × 2 = 8۔ / ہمیشہ اعشاریہ دیتا ہے: 2.5۔",
        },
      },
    ],
  },
  {
    id: "flow",
    emoji: "🔀",
    cls: 11,
    title: { en: "if and loops", te: "if మరియు లూప్‌లు", hi: "if और लूप", ur: "if اور لوپ" },
    questions: [
      {
        id: "flow-1",
        code: 'n = 15\nif n > 10:\n    print("big")\nelse:\n    print("small")',
        options: ["big", "small", "big\nsmall", "Nothing"],
        answer: 0,
        explain: {
          en: "15 > 10 is True, so only the if part runs.",
          te: "15 > 10 నిజం, కాబట్టి if భాగం మాత్రమే నడుస్తుంది.",
          hi: "15 > 10 सच है, इसलिए सिर्फ़ if वाला हिस्सा चलता है।",
          ur: "15 > 10 درست ہے، اس لیے صرف if والا حصہ چلتا ہے۔",
        },
      },
      {
        id: "flow-2",
        code: 'for i in range(3):\n    print(i)',
        options: ["1\n2\n3", "0\n1\n2", "0\n1\n2\n3", "3"],
        answer: 1,
        explain: {
          en: "range(3) counts 0, 1, 2 — it starts at 0 and stops before 3.",
          te: "range(3) 0, 1, 2 లెక్కిస్తుంది — 0 నుండి మొదలై 3 కి ముందు ఆగుతుంది.",
          hi: "range(3) गिनता है 0, 1, 2 — 0 से शुरू होकर 3 से पहले रुकता है।",
          ur: "range(3) گنتا ہے 0، 1، 2 — 0 سے شروع ہو کر 3 سے پہلے رکتا ہے۔",
        },
      },
      {
        id: "flow-3",
        code: 'total = 0\nfor i in range(1, 5):\n    total += i\nprint(total)',
        options: ["10", "15", "4", "5"],
        answer: 0,
        explain: {
          en: "range(1, 5) is 1, 2, 3, 4 and 1 + 2 + 3 + 4 = 10.",
          te: "range(1, 5) అంటే 1, 2, 3, 4; 1 + 2 + 3 + 4 = 10.",
          hi: "range(1, 5) है 1, 2, 3, 4 और 1 + 2 + 3 + 4 = 10।",
          ur: "range(1, 5) ہے 1، 2، 3، 4 اور 1 + 2 + 3 + 4 = 10۔",
        },
      },
      {
        id: "flow-4",
        code: 'n = 1\nwhile n < 20:\n    n = n * 3\nprint(n)',
        options: ["9", "18", "27", "20"],
        answer: 2,
        explain: {
          en: "n goes 1 → 3 → 9 → 27. 27 is not < 20, so the loop stops.",
          te: "n విలువ 1 → 3 → 9 → 27. 27 < 20 కాదు, కాబట్టి లూప్ ఆగుతుంది.",
          hi: "n चलता है 1 → 3 → 9 → 27। 27 < 20 नहीं है, इसलिए लूप रुकता है।",
          ur: "n چلتا ہے 1 → 3 → 9 → 27۔ 27 < 20 نہیں، اس لیے لوپ رکتا ہے۔",
        },
      },
      {
        id: "flow-5",
        code: 'for i in range(1, 10):\n    if i == 4:\n        break\n    print(i, end=" ")',
        options: ["1 2 3 4", "1 2 3", "4", "1 2 3 5 6 7 8 9"],
        answer: 1,
        explain: {
          en: "break leaves the loop as soon as i is 4, before printing it.",
          te: "i = 4 కాగానే break లూప్ నుండి బయటకు వస్తుంది, ముద్రించక ముందే.",
          hi: "i के 4 होते ही break लूप से बाहर निकल जाता है, छापने से पहले।",
          ur: "i کے 4 ہوتے ہی break لوپ سے باہر نکل جاتا ہے، چھاپنے سے پہلے۔",
        },
      },
    ],
  },
  {
    id: "strings",
    emoji: "🔤",
    cls: 11,
    title: { en: "Strings", te: "స్ట్రింగ్‌లు", hi: "स्ट्रिंग", ur: "اسٹرنگ" },
    questions: [
      {
        id: "strings-1",
        code: 's = "PYTHON"\nprint(s[0], s[-1])',
        options: ["P N", "P O", "Y N", "N P"],
        answer: 0,
        explain: {
          en: "s[0] is the first letter, s[-1] is the last one.",
          te: "s[0] మొదటి అక్షరం, s[-1] చివరి అక్షరం.",
          hi: "s[0] पहला अक्षर है, s[-1] आख़िरी।",
          ur: "s[0] پہلا حرف ہے، s[-1] آخری۔",
        },
      },
      {
        id: "strings-2",
        code: 's = "computer"\nprint(s[1:4])',
        options: ["comp", "omp", "ompu", "com"],
        answer: 1,
        explain: {
          en: "A slice [1:4] takes positions 1, 2 and 3 (not 4): o, m, p.",
          te: "[1:4] స్లైస్ 1, 2, 3 స్థానాలు తీసుకుంటుంది (4 కాదు): o, m, p.",
          hi: "[1:4] स्लाइस स्थान 1, 2 और 3 लेता है (4 नहीं): o, m, p।",
          ur: "[1:4] سلائس مقام 1، 2 اور 3 لیتا ہے (4 نہیں): o، m، p۔",
        },
      },
      {
        id: "strings-3",
        code: 'print("ha" * 3)',
        options: ["ha3", "ha ha ha", "hahaha", "Error"],
        answer: 2,
        explain: {
          en: "Text * 3 repeats it three times with nothing in between.",
          te: "పాఠం * 3 దాన్ని మధ్యలో ఏమీ లేకుండా మూడుసార్లు పునరావృతం చేస్తుంది.",
          hi: "टेक्स्ट * 3 उसे बिना किसी खाली जगह के तीन बार दोहराता है।",
          ur: "متن * 3 اسے بغیر خالی جگہ کے تین بار دہراتا ہے۔",
        },
      },
      {
        id: "strings-4",
        code: 's = "Hello World"\nprint(len(s), s.upper())',
        options: ["10 HELLO WORLD", "11 HELLO WORLD", "11 Hello World", "2 HELLO WORLD"],
        answer: 1,
        explain: {
          en: "len counts every character, including the space: 11.",
          te: "len ఖాళీతో సహా ప్రతి అక్షరాన్ని లెక్కిస్తుంది: 11.",
          hi: "len स्पेस समेत हर अक्षर गिनता है: 11।",
          ur: "len اسپیس سمیت ہر حرف گنتا ہے: 11۔",
        },
      },
    ],
  },
  {
    id: "lists",
    emoji: "📋",
    cls: 11,
    title: { en: "Lists", te: "లిస్ట్‌లు", hi: "लिस्ट", ur: "لسٹ" },
    questions: [
      {
        id: "lists-1",
        code: 'a = [10, 20, 30]\na.append(40)\nprint(len(a), a[-1])',
        options: ["3 30", "4 40", "4 10", "40 4"],
        answer: 1,
        explain: {
          en: "append adds 40 at the end, so there are 4 items and the last is 40.",
          te: "append 40 ను చివరలో చేరుస్తుంది: 4 అంశాలు, చివరిది 40.",
          hi: "append 40 को अंत में जोड़ता है, तो 4 चीज़ें हैं और आख़िरी 40 है।",
          ur: "append 40 کو آخر میں جوڑتا ہے، تو 4 چیزیں ہیں اور آخری 40 ہے۔",
        },
      },
      {
        id: "lists-2",
        code: 'a = [3, 1, 2]\na.sort()\nprint(a)',
        options: ["[3, 1, 2]", "[1, 2, 3]", "[3, 2, 1]", "None"],
        answer: 1,
        explain: {
          en: "sort() puts the list in order from small to big.",
          te: "sort() లిస్ట్‌ను చిన్న నుండి పెద్ద క్రమంలో పెడుతుంది.",
          hi: "sort() लिस्ट को छोटे से बड़े क्रम में लगाता है।",
          ur: "sort() لسٹ کو چھوٹے سے بڑے ترتیب میں لگاتا ہے۔",
        },
      },
      {
        id: "lists-3",
        code: 'a = [1, 2, 3, 4, 5]\nprint(a[::2])',
        options: ["[1, 2]", "[2, 4]", "[1, 3, 5]", "[1, 2, 3, 4, 5]"],
        answer: 2,
        explain: {
          en: "Step 2 takes every second item, starting from the first.",
          te: "అడుగు 2 మొదటిదాని నుండి ప్రతి రెండో అంశాన్ని తీసుకుంటుంది.",
          hi: "कदम 2 पहले से शुरू करके हर दूसरी चीज़ लेता है।",
          ur: "قدم 2 پہلی سے شروع کر کے ہر دوسری چیز لیتا ہے۔",
        },
      },
      {
        id: "lists-4",
        code: 'a = [1, 2]\nb = a\nb.append(3)\nprint(a)',
        options: ["[1, 2]", "[1, 2, 3]", "[3]", "Error"],
        answer: 1,
        explain: {
          en: "b = a doesn't copy: a and b are the same list, so a changes too.",
          te: "b = a కాపీ చేయదు: a, b ఒకే లిస్ట్, కాబట్టి a కూడా మారుతుంది.",
          hi: "b = a कॉपी नहीं बनाता: a और b एक ही लिस्ट हैं, इसलिए a भी बदलती है।",
          ur: "b = a کاپی نہیں بناتا: a اور b ایک ہی لسٹ ہیں، اس لیے a بھی بدلتی ہے۔",
        },
      },
    ],
  },
  {
    id: "tuples-dicts",
    emoji: "📚",
    cls: 11,
    title: { en: "Tuples and dictionaries", te: "టపుల్‌లు, డిక్షనరీలు", hi: "टपल और डिक्शनरी", ur: "ٹپل اور ڈکشنری" },
    questions: [
      {
        id: "td-1",
        code: 't = (4, 5, 6)\nprint(t[1] + t[2])',
        options: ["9", "11", "56", "15"],
        answer: 1,
        explain: {
          en: "t[1] is 5 and t[2] is 6 (counting starts at 0): 5 + 6 = 11.",
          te: "t[1] = 5, t[2] = 6 (లెక్క 0 నుండి): 5 + 6 = 11.",
          hi: "t[1] है 5 और t[2] है 6 (गिनती 0 से): 5 + 6 = 11।",
          ur: "t[1] ہے 5 اور t[2] ہے 6 (گنتی 0 سے): 5 + 6 = 11۔",
        },
      },
      {
        id: "td-2",
        code: 'marks = {"Asha": 90, "Ravi": 75}\nmarks["Ravi"] = 80\nprint(marks["Ravi"], len(marks))',
        options: ["75 2", "80 2", "80 3", "155 2"],
        answer: 1,
        explain: {
          en: "Giving an existing key a new value replaces it; there are still 2 keys.",
          te: "ఉన్న కీ కి కొత్త విలువ ఇస్తే పాతది మారుతుంది; ఇంకా 2 కీలే.",
          hi: "मौजूद key को नई वैल्यू देने से पुरानी बदल जाती है; key अब भी 2 हैं।",
          ur: "موجود key کو نئی ویلیو دینے سے پرانی بدل جاتی ہے؛ key اب بھی 2 ہیں۔",
        },
      },
      {
        id: "td-3",
        code: 'd = {"a": 1, "b": 2}\nprint(d.get("c", 0))',
        options: ["None", "0", "Error", "c"],
        answer: 1,
        explain: {
          en: 'get gives the second value (0) when the key "c" is not there.',
          te: '"c" కీ లేనప్పుడు get రెండో విలువ (0) ఇస్తుంది.',
          hi: 'key "c" न हो तो get दूसरी वैल्यू (0) देता है।',
          ur: 'key "c" نہ ہو تو get دوسری ویلیو (0) دیتا ہے۔',
        },
      },
    ],
  },
  {
    id: "functions",
    emoji: "🧩",
    cls: 12,
    title: { en: "Functions", te: "ఫంక్షన్‌లు", hi: "फ़ंक्शन", ur: "فنکشن" },
    questions: [
      {
        id: "functions-1",
        code: 'def double(x):\n    return x * 2\n\nprint(double(double(3)))',
        options: ["6", "12", "9", "double(6)"],
        answer: 1,
        explain: {
          en: "The inside call gives 6, and doubling 6 gives 12.",
          te: "లోపలి పిలుపు 6 ఇస్తుంది, 6 ను రెట్టింపు చేస్తే 12.",
          hi: "अंदर वाली कॉल 6 देती है, और 6 का दोगुना 12 है।",
          ur: "اندر والی کال 6 دیتی ہے، اور 6 کا دگنا 12 ہے۔",
        },
      },
      {
        id: "functions-2",
        code: 'def greet(name="friend"):\n    print("Hi", name)\n\ngreet()\ngreet("Asha")',
        options: ["Hi\nHi Asha", "Hi friend\nHi Asha", "Hi Asha\nHi Asha", "Error"],
        answer: 1,
        explain: {
          en: "With no argument the default value \"friend\" is used.",
          te: "ఆర్గ్యుమెంట్ ఇవ్వకపోతే డిఫాల్ట్ విలువ \"friend\" వాడబడుతుంది.",
          hi: "बिना आर्ग्युमेंट के डिफ़ॉल्ट वैल्यू \"friend\" लगती है।",
          ur: "بغیر آرگیومنٹ کے ڈیفالٹ ویلیو \"friend\" لگتی ہے۔",
        },
      },
      {
        id: "functions-3",
        code: 'x = 10\ndef change():\n    x = 99\n\nchange()\nprint(x)',
        options: ["99", "10", "Error", "None"],
        answer: 1,
        explain: {
          en: "The x inside the function is a new local variable; the outside x stays 10.",
          te: "ఫంక్షన్ లోపలి x కొత్త లోకల్ చరరాశి; బయటి x 10 గానే ఉంటుంది.",
          hi: "फ़ंक्शन के अंदर वाला x नया लोकल वेरिएबल है; बाहर वाला x 10 ही रहता है।",
          ur: "فنکشن کے اندر والا x نیا لوکل متغیر ہے؛ باہر والا x 10 ہی رہتا ہے۔",
        },
      },
      {
        id: "functions-4",
        code: 'def f(n):\n    if n == 0:\n        return 0\n    return n + f(n - 1)\n\nprint(f(4))',
        options: ["4", "10", "24", "0"],
        answer: 1,
        explain: {
          en: "f calls itself: 4 + 3 + 2 + 1 + 0 = 10. This is recursion.",
          te: "f తనను తానే పిలుస్తుంది: 4 + 3 + 2 + 1 + 0 = 10. దీన్ని రికర్షన్ అంటారు.",
          hi: "f ख़ुद को बुलाता है: 4 + 3 + 2 + 1 + 0 = 10। इसे रिकर्शन कहते हैं।",
          ur: "f خود کو بلاتا ہے: 4 + 3 + 2 + 1 + 0 = 10۔ اسے ریکرشن کہتے ہیں۔",
        },
      },
    ],
  },
];

export function findChapter(id: string | null | undefined): QuizChapter | null {
  return QUIZ_CHAPTERS.find((c) => c.id === id) ?? null;
}

export const QUIZ_TOTAL = QUIZ_CHAPTERS.reduce((n, c) => n + c.questions.length, 0);
