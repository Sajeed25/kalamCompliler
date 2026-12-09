import type { LangId } from "../languages";
import type { Localized } from "../examples/types";

/**
 * Self-checking challenges: the student writes a program, presses "Check", and the program
 * runs in their browser against test inputs. No server needed.
 *
 * Add a challenge: give it a new id (never rename one: progress uses it), tests whose
 * `expected` output the `solution` really prints (src/learn/challenges.test.ts runs every
 * solution with python3 / gcc / g++ when they are installed), and texts in English
 * (other languages fall back to English).
 */
export interface ChallengeTest {
  input: string;
  expected: string;
}

export interface Challenge {
  id: string;
  lang: LangId;
  level: 1 | 2 | 3;
  emoji: string;
  title: Localized;
  task: Localized;
  hint: Localized;
  starter: string;
  /** The first two tests are shown to the student; the rest are secret. */
  tests: ChallengeTest[];
  /** Shown after a few tries ("Show me one way"). */
  solution: string;
  /** CBSE Computer Science chapter it practises, if any. */
  cbse?: string;
}

export const SHOWN_TESTS = 2;

export const CHALLENGES: Challenge[] = [
  {
    id: "py-greet",
    lang: "python",
    level: 1,
    emoji: "👋",
    title: { en: "Say hello", te: "హలో చెప్పండి", hi: "नमस्ते कहो", ur: "ہیلو کہیں" },
    task: {
      en: "Read a name and print Hello, NAME! (for Asha: Hello, Asha!)",
      te: "ఒక పేరు చదివి Hello, NAME! ముద్రించండి (Asha కి: Hello, Asha!)",
      hi: "एक नाम पढ़ो और Hello, NAME! छापो (Asha के लिए: Hello, Asha!)",
      ur: "ایک نام پڑھیں اور Hello, NAME! چھاپیں (Asha کے لیے: Hello, Asha!)",
    },
    hint: {
      en: 'Join text with +:  print("Hello, " + name + "!")',
      te: 'పాఠాన్ని + తో కలపండి:  print("Hello, " + name + "!")',
      hi: 'टेक्स्ट को + से जोड़ो:  print("Hello, " + name + "!")',
      ur: 'متن کو + سے جوڑیں:  print("Hello, " + name + "!")',
    },
    starter: 'name = input("What is your name? ")\n# print the greeting here\n',
    tests: [
      { input: "Asha", expected: "Hello, Asha!" },
      { input: "Ravi", expected: "Hello, Ravi!" },
      { input: "Kalam", expected: "Hello, Kalam!" },
    ],
    solution: 'name = input("What is your name? ")\nprint("Hello, " + name + "!")\n',
    cbse: "basics",
  },
  {
    id: "py-add",
    lang: "python",
    level: 1,
    emoji: "➕",
    title: { en: "Add two numbers", te: "రెండు సంఖ్యలు కలపండి", hi: "दो संख्याएँ जोड़ो", ur: "دو عدد جمع کریں" },
    task: {
      en: "Read two whole numbers (one per line) and print their sum.",
      te: "రెండు పూర్ణ సంఖ్యలు (ఒక్కో పంక్తిలో ఒకటి) చదివి వాటి మొత్తం ముద్రించండి.",
      hi: "दो पूर्ण संख्याएँ (हर पंक्ति में एक) पढ़ो और उनका जोड़ छापो।",
      ur: "دو مکمل عدد (ہر سطر میں ایک) پڑھیں اور ان کا مجموعہ چھاپیں۔",
    },
    hint: {
      en: "input() gives text. Use int(input()) to get a number.",
      te: "input() పాఠం ఇస్తుంది. సంఖ్య కోసం int(input()) వాడండి.",
      hi: "input() टेक्स्ट देता है। संख्या के लिए int(input()) लिखो।",
      ur: "input() متن دیتا ہے۔ عدد کے لیے int(input()) لکھیں۔",
    },
    starter: "a = int(input())\n# read the second number and print the sum\n",
    tests: [
      { input: "2\n3", expected: "5" },
      { input: "10\n-4", expected: "6" },
      { input: "1000\n2345", expected: "3345" },
      { input: "0\n0", expected: "0" },
    ],
    solution: "a = int(input())\nb = int(input())\nprint(a + b)\n",
    cbse: "basics",
  },
  {
    id: "py-even-odd",
    lang: "python",
    level: 1,
    emoji: "⚖️",
    title: { en: "Even or odd?", te: "సరి లేదా బేసి?", hi: "सम या विषम?", ur: "جفت یا طاق؟" },
    task: {
      en: "Read a number. Print Even if it is even, otherwise print Odd.",
      te: "ఒక సంఖ్య చదవండి. సరి అయితే Even, లేకపోతే Odd ముద్రించండి.",
      hi: "एक संख्या पढ़ो। सम हो तो Even, नहीं तो Odd छापो।",
      ur: "ایک عدد پڑھیں۔ جفت ہو تو Even، ورنہ Odd چھاپیں۔",
    },
    hint: {
      en: "n % 2 is the remainder after dividing by 2. Even numbers give 0.",
      te: "n % 2 అంటే 2 తో భాగించిన శేషం. సరి సంఖ్యలకు 0 వస్తుంది.",
      hi: "n % 2 यानी 2 से भाग देने पर शेषफल। सम संख्याओं में 0 आता है।",
      ur: "n % 2 یعنی 2 سے تقسیم کا باقی۔ جفت عدد پر 0 آتا ہے۔",
    },
    starter: "n = int(input())\n",
    tests: [
      { input: "4", expected: "Even" },
      { input: "7", expected: "Odd" },
      { input: "0", expected: "Even" },
      { input: "-3", expected: "Odd" },
    ],
    solution: 'n = int(input())\nif n % 2 == 0:\n    print("Even")\nelse:\n    print("Odd")\n',
    cbse: "flow",
  },
  {
    id: "py-table",
    lang: "python",
    level: 1,
    emoji: "✖️",
    title: { en: "Times table", te: "ఎక్కాలు", hi: "पहाड़ा", ur: "پہاڑا" },
    task: {
      en: "Read n and print its table from 1 to 10, like: 5 x 1 = 5",
      te: "n చదివి 1 నుండి 10 వరకు ఎక్కం ముద్రించండి, ఇలా: 5 x 1 = 5",
      hi: "n पढ़ो और 1 से 10 तक उसका पहाड़ा छापो, ऐसे: 5 x 1 = 5",
      ur: "n پڑھیں اور 1 سے 10 تک اس کا پہاڑا چھاپیں، ایسے: 5 x 1 = 5",
    },
    hint: {
      en: 'Use for i in range(1, 11): and print(n, "x", i, "=", n * i)',
      te: 'for i in range(1, 11): మరియు print(n, "x", i, "=", n * i) వాడండి',
      hi: 'for i in range(1, 11): और print(n, "x", i, "=", n * i) लिखो',
      ur: 'for i in range(1, 11): اور print(n, "x", i, "=", n * i) لکھیں',
    },
    starter: "n = int(input())\n",
    tests: [
      { input: "5", expected: Array.from({ length: 10 }, (_, i) => `5 x ${i + 1} = ${5 * (i + 1)}`).join("\n") },
      { input: "2", expected: Array.from({ length: 10 }, (_, i) => `2 x ${i + 1} = ${2 * (i + 1)}`).join("\n") },
      { input: "13", expected: Array.from({ length: 10 }, (_, i) => `13 x ${i + 1} = ${13 * (i + 1)}`).join("\n") },
    ],
    solution: 'n = int(input())\nfor i in range(1, 11):\n    print(n, "x", i, "=", n * i)\n',
    cbse: "flow",
  },
  {
    id: "py-largest",
    lang: "python",
    level: 1,
    emoji: "🏔️",
    title: { en: "Biggest of three", te: "మూడింటిలో పెద్దది", hi: "तीन में सबसे बड़ा", ur: "تین میں سب سے بڑا" },
    task: {
      en: "Read three numbers (one per line) and print the biggest.",
      te: "మూడు సంఖ్యలు (ఒక్కో పంక్తిలో) చదివి అతి పెద్దది ముద్రించండి.",
      hi: "तीन संख्याएँ (हर पंक्ति में एक) पढ़ो और सबसे बड़ी छापो।",
      ur: "تین عدد (ہر سطر میں ایک) پڑھیں اور سب سے بڑا چھاپیں۔",
    },
    hint: {
      en: "Compare with if / elif / else, or try max(a, b, c).",
      te: "if / elif / else తో పోల్చండి, లేదా max(a, b, c) ప్రయత్నించండి.",
      hi: "if / elif / else से तुलना करो, या max(a, b, c) आज़माओ।",
      ur: "if / elif / else سے موازنہ کریں، یا max(a, b, c) آزمائیں۔",
    },
    starter: "a = int(input())\nb = int(input())\nc = int(input())\n",
    tests: [
      { input: "3\n9\n4", expected: "9" },
      { input: "12\n5\n7", expected: "12" },
      { input: "-1\n-8\n-3", expected: "-1" },
      { input: "6\n6\n6", expected: "6" },
    ],
    solution: "a = int(input())\nb = int(input())\nc = int(input())\nprint(max(a, b, c))\n",
    cbse: "flow",
  },
  {
    id: "py-grade",
    lang: "python",
    level: 2,
    emoji: "📝",
    title: { en: "Marks to grade", te: "మార్కుల నుండి గ్రేడ్", hi: "अंक से ग्रेड", ur: "نمبروں سے گریڈ" },
    task: {
      en: "Read marks (0-100). Print A for 90+, B for 75+, C for 50+, else Fail.",
      te: "మార్కులు (0-100) చదవండి. 90+ కి A, 75+ కి B, 50+ కి C, లేకపోతే Fail ముద్రించండి.",
      hi: "अंक (0-100) पढ़ो। 90+ पर A, 75+ पर B, 50+ पर C, नहीं तो Fail छापो।",
      ur: "نمبر (0-100) پڑھیں۔ 90+ پر A، 75+ پر B، 50+ پر C، ورنہ Fail چھاپیں۔",
    },
    hint: {
      en: "Check the biggest limit first: if m >= 90 ... elif m >= 75 ...",
      te: "ముందు పెద్ద హద్దు చూడండి: if m >= 90 ... elif m >= 75 ...",
      hi: "पहले सबसे बड़ी सीमा जाँचो: if m >= 90 ... elif m >= 75 ...",
      ur: "پہلے سب سے بڑی حد دیکھیں: if m >= 90 ... elif m >= 75 ...",
    },
    starter: "m = int(input())\n",
    tests: [
      { input: "95", expected: "A" },
      { input: "60", expected: "C" },
      { input: "75", expected: "B" },
      { input: "49", expected: "Fail" },
      { input: "90", expected: "A" },
      { input: "50", expected: "C" },
    ],
    solution: 'm = int(input())\nif m >= 90:\n    print("A")\nelif m >= 75:\n    print("B")\nelif m >= 50:\n    print("C")\nelse:\n    print("Fail")\n',
    cbse: "flow",
  },
  {
    id: "py-reverse",
    lang: "python",
    level: 2,
    emoji: "🔄",
    title: { en: "Word backwards", te: "పదాన్ని వెనక్కి", hi: "उल्टा शब्द", ur: "الٹا لفظ" },
    task: {
      en: "Read a word and print it backwards (kalam → malak).",
      te: "ఒక పదం చదివి దాన్ని వెనక్కి ముద్రించండి (kalam → malak).",
      hi: "एक शब्द पढ़ो और उसे उल्टा छापो (kalam → malak)।",
      ur: "ایک لفظ پڑھیں اور اسے الٹا چھاپیں (kalam → malak)۔",
    },
    hint: {
      en: "A slice with step -1 reverses: word[::-1]",
      te: "-1 అడుగుతో స్లైస్ తిరగేస్తుంది: word[::-1]",
      hi: "-1 कदम वाला स्लाइस उल्टा करता है: word[::-1]",
      ur: "-1 قدم والا سلائس الٹا کرتا ہے: word[::-1]",
    },
    starter: "word = input()\n",
    tests: [
      { input: "kalam", expected: "malak" },
      { input: "python", expected: "nohtyp" },
      { input: "a", expected: "a" },
      { input: "Robokalam", expected: "malakoboR" },
    ],
    solution: "word = input()\nprint(word[::-1])\n",
    cbse: "strings",
  },
  {
    id: "py-vowels",
    lang: "python",
    level: 2,
    emoji: "🔤",
    title: { en: "Count the vowels", te: "అచ్చులను లెక్కించండి", hi: "स्वर गिनो", ur: "حروفِ علت گنیں" },
    task: {
      en: "Read a line of text and print how many vowels (a e i o u, small or capital) it has.",
      te: "ఒక పంక్తి చదివి అందులో ఎన్ని అచ్చులు (a e i o u, చిన్న లేదా పెద్ద) ఉన్నాయో ముద్రించండి.",
      hi: "एक पंक्ति पढ़ो और छापो कि उसमें कितने स्वर (a e i o u, छोटे या बड़े) हैं।",
      ur: "ایک سطر پڑھیں اور چھاپیں کہ اس میں کتنے حروفِ علت (a e i o u، چھوٹے یا بڑے) ہیں۔",
    },
    hint: {
      en: 'Loop over text.lower() and check: if ch in "aeiou":',
      te: 'text.lower() పై లూప్ చేసి చూడండి: if ch in "aeiou":',
      hi: 'text.lower() पर लूप चलाओ और जाँचो: if ch in "aeiou":',
      ur: 'text.lower() پر لوپ چلائیں اور دیکھیں: if ch in "aeiou":',
    },
    starter: "text = input()\ncount = 0\n",
    tests: [
      { input: "Hello World", expected: "3" },
      { input: "Robokalam", expected: "4" },
      { input: "rhythm", expected: "0" },
      { input: "AEIOU aeiou", expected: "10" },
    ],
    solution: 'text = input()\ncount = 0\nfor ch in text.lower():\n    if ch in "aeiou":\n        count += 1\nprint(count)\n',
    cbse: "strings",
  },
  {
    id: "py-palindrome",
    lang: "python",
    level: 2,
    emoji: "🪞",
    title: { en: "Palindrome check", te: "పాలిండ్రోమ్ తనిఖీ", hi: "पैलिंड्रोम जाँच", ur: "پیلنڈروم جانچ" },
    task: {
      en: "Read a word. Print Yes if it reads the same backwards (madam), else No. Ignore capitals.",
      te: "ఒక పదం చదవండి. వెనక్కి చదివినా అదే అయితే (madam) Yes, లేకపోతే No. పెద్ద అక్షరాలను పట్టించుకోవద్దు.",
      hi: "एक शब्द पढ़ो। उल्टा पढ़ने पर भी वही हो (madam) तो Yes, नहीं तो No। बड़े-छोटे अक्षर का फ़र्क मत देखो।",
      ur: "ایک لفظ پڑھیں۔ الٹا پڑھنے پر بھی وہی ہو (madam) تو Yes، ورنہ No۔ بڑے چھوٹے حروف کا فرق نہ دیکھیں۔",
    },
    hint: {
      en: "Make it small first: w = input().lower(), then compare w with w[::-1]",
      te: "ముందు చిన్న అక్షరాలు చేయండి: w = input().lower(), తర్వాత w ను w[::-1] తో పోల్చండి",
      hi: "पहले छोटा करो: w = input().lower(), फिर w की तुलना w[::-1] से करो",
      ur: "پہلے چھوٹا کریں: w = input().lower()، پھر w کا موازنہ w[::-1] سے کریں",
    },
    starter: "w = input()\n",
    tests: [
      { input: "madam", expected: "Yes" },
      { input: "python", expected: "No" },
      { input: "Racecar", expected: "Yes" },
      { input: "ab", expected: "No" },
    ],
    solution: 'w = input().lower()\nif w == w[::-1]:\n    print("Yes")\nelse:\n    print("No")\n',
    cbse: "strings",
  },
  {
    id: "py-sum-list",
    lang: "python",
    level: 2,
    emoji: "🧮",
    title: { en: "Sum and average", te: "మొత్తం, సగటు", hi: "जोड़ और औसत", ur: "مجموعہ اور اوسط" },
    task: {
      en: "Read numbers on one line (like 4 8 6). Print the sum, then the average with 2 decimals.",
      te: "ఒకే పంక్తిలో సంఖ్యలు (4 8 6 లాగా) చదవండి. మొత్తం, తర్వాత 2 దశాంశాలతో సగటు ముద్రించండి.",
      hi: "एक पंक्ति में संख्याएँ (जैसे 4 8 6) पढ़ो। जोड़ छापो, फिर 2 दशमलव तक औसत।",
      ur: "ایک سطر میں عدد (جیسے 4 8 6) پڑھیں۔ مجموعہ چھاپیں، پھر 2 اعشاریہ تک اوسط۔",
    },
    hint: {
      en: 'nums = [int(x) for x in input().split()]  then  print(f"{avg:.2f}")',
      te: 'nums = [int(x) for x in input().split()]  తర్వాత  print(f"{avg:.2f}")',
      hi: 'nums = [int(x) for x in input().split()]  फिर  print(f"{avg:.2f}")',
      ur: 'nums = [int(x) for x in input().split()]  پھر  print(f"{avg:.2f}")',
    },
    starter: "nums = input().split()\n",
    tests: [
      { input: "4 8 6", expected: "18\n6.00" },
      { input: "1 2", expected: "3\n1.50" },
      { input: "10", expected: "10\n10.00" },
      { input: "5 5 5 6", expected: "21\n5.25" },
    ],
    solution: 'nums = [int(x) for x in input().split()]\ntotal = sum(nums)\nprint(total)\nprint(f"{total / len(nums):.2f}")\n',
    cbse: "lists",
  },
  {
    id: "py-factorial",
    lang: "python",
    level: 2,
    emoji: "❗",
    title: { en: "Factorial", te: "ఫాక్టోరియల్", hi: "क्रमगुणित (फैक्टोरियल)", ur: "فیکٹوریل" },
    task: {
      en: "Read n and print n! (5! = 1×2×3×4×5 = 120). 0! is 1.",
      te: "n చదివి n! ముద్రించండి (5! = 1×2×3×4×5 = 120). 0! అంటే 1.",
      hi: "n पढ़ो और n! छापो (5! = 1×2×3×4×5 = 120)। 0! होता है 1।",
      ur: "n پڑھیں اور n! چھاپیں (5! = 1×2×3×4×5 = 120)۔ 0! ہوتا ہے 1۔",
    },
    hint: {
      en: "Start with f = 1 and multiply by every number from 1 to n.",
      te: "f = 1 తో మొదలుపెట్టి 1 నుండి n వరకు ప్రతి సంఖ్యతో గుణించండి.",
      hi: "f = 1 से शुरू करो और 1 से n तक हर संख्या से गुणा करो।",
      ur: "f = 1 سے شروع کریں اور 1 سے n تک ہر عدد سے ضرب دیں۔",
    },
    starter: "n = int(input())\nf = 1\n",
    tests: [
      { input: "5", expected: "120" },
      { input: "1", expected: "1" },
      { input: "0", expected: "1" },
      { input: "10", expected: "3628800" },
    ],
    solution: "n = int(input())\nf = 1\nfor i in range(1, n + 1):\n    f *= i\nprint(f)\n",
    cbse: "flow",
  },
  {
    id: "py-prime",
    lang: "python",
    level: 3,
    emoji: "🔍",
    title: { en: "Is it prime?", te: "ప్రధాన సంఖ్యా?", hi: "क्या यह अभाज्य है?", ur: "کیا یہ مفرد ہے؟" },
    task: {
      en: "Read n (1 or more). Print Prime if only 1 and n divide it, else Not prime. (1 is Not prime.)",
      te: "n (1 లేదా ఎక్కువ) చదవండి. 1, n మాత్రమే భాగిస్తే Prime, లేకపోతే Not prime. (1 అంటే Not prime.)",
      hi: "n (1 या ज़्यादा) पढ़ो। सिर्फ़ 1 और n से भाग जाए तो Prime, नहीं तो Not prime। (1 है Not prime।)",
      ur: "n (1 یا زیادہ) پڑھیں۔ صرف 1 اور n سے تقسیم ہو تو Prime، ورنہ Not prime۔ (1 ہے Not prime۔)",
    },
    hint: {
      en: "Try every d from 2 to n-1: if n % d == 0, it is not prime.",
      te: "2 నుండి n-1 వరకు ప్రతి d చూడండి: n % d == 0 అయితే ప్రధానం కాదు.",
      hi: "2 से n-1 तक हर d आज़माओ: n % d == 0 हो तो अभाज्य नहीं।",
      ur: "2 سے n-1 تک ہر d آزمائیں: n % d == 0 ہو تو مفرد نہیں۔",
    },
    starter: "n = int(input())\n",
    tests: [
      { input: "7", expected: "Prime" },
      { input: "12", expected: "Not prime" },
      { input: "1", expected: "Not prime" },
      { input: "2", expected: "Prime" },
      { input: "97", expected: "Prime" },
      { input: "91", expected: "Not prime" },
    ],
    solution:
      'n = int(input())\nprime = n > 1\nfor d in range(2, n):\n    if n % d == 0:\n        prime = False\n        break\nprint("Prime" if prime else "Not prime")\n',
    cbse: "flow",
  },
  {
    id: "py-fibonacci",
    lang: "python",
    level: 3,
    emoji: "🐚",
    title: { en: "Fibonacci numbers", te: "ఫిబొనాచ్చి సంఖ్యలు", hi: "फ़िबोनाची संख्याएँ", ur: "فیبوناچی اعداد" },
    task: {
      en: "Read n and print the first n Fibonacci numbers on one line: 0 1 1 2 3 5 ...",
      te: "n చదివి మొదటి n ఫిబొనాచ్చి సంఖ్యలను ఒకే పంక్తిలో ముద్రించండి: 0 1 1 2 3 5 ...",
      hi: "n पढ़ो और पहली n फ़िबोनाची संख्याएँ एक पंक्ति में छापो: 0 1 1 2 3 5 ...",
      ur: "n پڑھیں اور پہلے n فیبوناچی اعداد ایک سطر میں چھاپیں: 0 1 1 2 3 5 ...",
    },
    hint: {
      en: 'Keep two numbers a, b = 0, 1. Each step: print(a, end=" ") then a, b = b, a + b',
      te: 'రెండు సంఖ్యలు a, b = 0, 1 ఉంచండి. ప్రతి అడుగు: print(a, end=" ") తర్వాత a, b = b, a + b',
      hi: 'दो संख्याएँ a, b = 0, 1 रखो। हर कदम: print(a, end=" ") फिर a, b = b, a + b',
      ur: 'دو عدد a, b = 0, 1 رکھیں۔ ہر قدم: print(a, end=" ") پھر a, b = b, a + b',
    },
    starter: "n = int(input())\na, b = 0, 1\n",
    tests: [
      { input: "6", expected: "0 1 1 2 3 5" },
      { input: "1", expected: "0" },
      { input: "10", expected: "0 1 1 2 3 5 8 13 21 34" },
    ],
    solution: 'n = int(input())\na, b = 0, 1\nfor i in range(n):\n    print(a, end=" ")\n    a, b = b, a + b\nprint()\n',
    cbse: "flow",
  },
  {
    id: "py-word-count",
    lang: "python",
    level: 3,
    emoji: "📖",
    title: { en: "Word counter", te: "పదాల లెక్కింపు", hi: "शब्द गिनती", ur: "الفاظ کی گنتی" },
    task: {
      en: "Read a line of words. For each different word (in the order first seen) print: word count",
      te: "పదాల పంక్తి చదవండి. ప్రతి వేర్వేరు పదానికి (మొదట కనిపించిన క్రమంలో) ముద్రించండి: పదం లెక్క",
      hi: "शब्दों की पंक्ति पढ़ो। हर अलग शब्द के लिए (पहली बार दिखने के क्रम में) छापो: शब्द गिनती",
      ur: "الفاظ کی سطر پڑھیں۔ ہر الگ لفظ کے لیے (پہلی بار دکھنے کی ترتیب میں) چھاپیں: لفظ گنتی",
    },
    hint: {
      en: "Use a dictionary: counts[w] = counts.get(w, 0) + 1, then loop over counts.items()",
      te: "డిక్షనరీ వాడండి: counts[w] = counts.get(w, 0) + 1, తర్వాత counts.items() పై లూప్",
      hi: "डिक्शनरी लो: counts[w] = counts.get(w, 0) + 1, फिर counts.items() पर लूप",
      ur: "ڈکشنری لیں: counts[w] = counts.get(w, 0) + 1، پھر counts.items() پر لوپ",
    },
    starter: "words = input().split()\ncounts = {}\n",
    tests: [
      { input: "the cat and the dog", expected: "the 2\ncat 1\nand 1\ndog 1" },
      { input: "a a a", expected: "a 3" },
      { input: "red blue red green blue red", expected: "red 3\nblue 2\ngreen 1" },
    ],
    solution: "words = input().split()\ncounts = {}\nfor w in words:\n    counts[w] = counts.get(w, 0) + 1\nfor w, c in counts.items():\n    print(w, c)\n",
    cbse: "dictionaries",
  },
  {
    id: "py-function-area",
    lang: "python",
    level: 3,
    emoji: "📐",
    title: { en: "Write a function", te: "ఫంక్షన్ రాయండి", hi: "फ़ंक्शन लिखो", ur: "فنکشن لکھیں" },
    task: {
      en: "Write def area(l, b) that returns l * b. Read l and b (one per line) and print area(l, b).",
      te: "l * b తిరిగి ఇచ్చే def area(l, b) రాయండి. l, b (ఒక్కో పంక్తిలో) చదివి area(l, b) ముద్రించండి.",
      hi: "def area(l, b) लिखो जो l * b लौटाए। l और b (हर पंक्ति में एक) पढ़ो और area(l, b) छापो।",
      ur: "def area(l, b) لکھیں جو l * b لوٹائے۔ l اور b (ہر سطر میں ایک) پڑھیں اور area(l, b) چھاپیں۔",
    },
    hint: {
      en: "def area(l, b):\n    return l * b",
      te: "def area(l, b):\n    return l * b",
      hi: "def area(l, b):\n    return l * b",
      ur: "def area(l, b):\n    return l * b",
    },
    starter: "def area(l, b):\n    # return the area\n    pass\n\nl = int(input())\nb = int(input())\nprint(area(l, b))\n",
    tests: [
      { input: "4\n5", expected: "20" },
      { input: "7\n3", expected: "21" },
      { input: "1\n1", expected: "1" },
      { input: "12\n0", expected: "0" },
    ],
    solution: "def area(l, b):\n    return l * b\n\nl = int(input())\nb = int(input())\nprint(area(l, b))\n",
    cbse: "functions",
  },
  {
    id: "c-sum",
    lang: "c",
    level: 1,
    emoji: "➕",
    title: { en: "Add two numbers in C", te: "C లో రెండు సంఖ్యలు కలపండి", hi: "C में दो संख्याएँ जोड़ो", ur: "C میں دو عدد جمع کریں" },
    task: {
      en: "Read two whole numbers with scanf and print their sum.",
      te: "scanf తో రెండు పూర్ణ సంఖ్యలు చదివి మొత్తం ముద్రించండి.",
      hi: "scanf से दो पूर्ण संख्याएँ पढ़ो और जोड़ छापो।",
      ur: "scanf سے دو مکمل عدد پڑھیں اور مجموعہ چھاپیں۔",
    },
    hint: {
      en: 'scanf("%d %d", &a, &b);  then  printf("%d\\n", a + b);',
      te: 'scanf("%d %d", &a, &b);  తర్వాత  printf("%d\\n", a + b);',
      hi: 'scanf("%d %d", &a, &b);  फिर  printf("%d\\n", a + b);',
      ur: 'scanf("%d %d", &a, &b);  پھر  printf("%d\\n", a + b);',
    },
    starter: "#include <stdio.h>\n\nint main(void) {\n    int a, b;\n    \n    return 0;\n}\n",
    tests: [
      { input: "2 3", expected: "5" },
      { input: "10\n-4", expected: "6" },
      { input: "1000 2345", expected: "3345" },
    ],
    solution: '#include <stdio.h>\n\nint main(void) {\n    int a, b;\n    scanf("%d %d", &a, &b);\n    printf("%d\\n", a + b);\n    return 0;\n}\n',
  },
  {
    id: "c-square",
    lang: "c",
    level: 2,
    emoji: "🟦",
    title: { en: "Star square", te: "నక్షత్రాల చతురస్రం", hi: "तारों का वर्ग", ur: "ستاروں کا مربع" },
    task: {
      en: "Read n and print n lines, each with n stars (*).",
      te: "n చదివి n పంక్తులు ముద్రించండి, ప్రతి దానిలో n నక్షత్రాలు (*).",
      hi: "n पढ़ो और n पंक्तियाँ छापो, हर एक में n तारे (*)।",
      ur: "n پڑھیں اور n سطریں چھاپیں، ہر ایک میں n ستارے (*)۔",
    },
    hint: {
      en: 'Two loops: the outer one for lines, the inner one prints "*". After the inner loop: printf("\\n");',
      te: 'రెండు లూప్‌లు: బయటిది పంక్తుల కోసం, లోపలిది "*" ముద్రిస్తుంది. లోపలి లూప్ తర్వాత: printf("\\n");',
      hi: 'दो लूप: बाहरी पंक्तियों के लिए, अंदर वाला "*" छापे। अंदर वाले लूप के बाद: printf("\\n");',
      ur: 'دو لوپ: باہر والا سطروں کے لیے، اندر والا "*" چھاپے۔ اندر والے لوپ کے بعد: printf("\\n");',
    },
    starter: '#include <stdio.h>\n\nint main(void) {\n    int n;\n    scanf("%d", &n);\n    \n    return 0;\n}\n',
    tests: [
      { input: "3", expected: "***\n***\n***" },
      { input: "1", expected: "*" },
      { input: "5", expected: "*****\n*****\n*****\n*****\n*****" },
    ],
    solution:
      '#include <stdio.h>\n\nint main(void) {\n    int n;\n    scanf("%d", &n);\n    for (int i = 0; i < n; i++) {\n        for (int j = 0; j < n; j++) printf("*");\n        printf("\\n");\n    }\n    return 0;\n}\n',
  },
  {
    id: "c-max",
    lang: "c",
    level: 3,
    emoji: "🏆",
    title: { en: "Largest in an array", te: "శ్రేణిలో అతి పెద్దది", hi: "ऐरे में सबसे बड़ा", ur: "ایرے میں سب سے بڑا" },
    task: {
      en: "Read n, then n numbers. Print the largest.",
      te: "n, తర్వాత n సంఖ్యలు చదవండి. అతి పెద్దది ముద్రించండి.",
      hi: "n पढ़ो, फिर n संख्याएँ। सबसे बड़ी छापो।",
      ur: "n پڑھیں، پھر n عدد۔ سب سے بڑا چھاپیں۔",
    },
    hint: {
      en: "Keep max = the first number; for each next number, if it is bigger, update max.",
      te: "max = మొదటి సంఖ్య; తర్వాతి ప్రతి సంఖ్య పెద్దది అయితే max మార్చండి.",
      hi: "max = पहली संख्या रखो; अगली हर संख्या बड़ी हो तो max बदलो।",
      ur: "max = پہلا عدد رکھیں؛ اگلا ہر عدد بڑا ہو تو max بدلیں۔",
    },
    starter: '#include <stdio.h>\n\nint main(void) {\n    int n, x, max;\n    scanf("%d", &n);\n    \n    return 0;\n}\n',
    tests: [
      { input: "5\n3 9 2 7 4", expected: "9" },
      { input: "3\n-5 -2 -9", expected: "-2" },
      { input: "1\n42", expected: "42" },
      { input: "4\n8 8 1 8", expected: "8" },
    ],
    solution:
      '#include <stdio.h>\n\nint main(void) {\n    int n, x, max;\n    scanf("%d", &n);\n    scanf("%d", &max);\n    for (int i = 1; i < n; i++) {\n        scanf("%d", &x);\n        if (x > max) max = x;\n    }\n    printf("%d\\n", max);\n    return 0;\n}\n',
  },
  {
    id: "cpp-area",
    lang: "cpp",
    level: 1,
    emoji: "📏",
    title: { en: "Rectangle area in C++", te: "C++ లో దీర్ఘచతురస్ర వైశాల్యం", hi: "C++ में आयत का क्षेत्रफल", ur: "C++ میں مستطیل کا رقبہ" },
    task: {
      en: "Read length and breadth with cin. Print the area.",
      te: "cin తో పొడవు, వెడల్పు చదవండి. వైశాల్యం ముద్రించండి.",
      hi: "cin से लंबाई और चौड़ाई पढ़ो। क्षेत्रफल छापो।",
      ur: "cin سے لمبائی اور چوڑائی پڑھیں۔ رقبہ چھاپیں۔",
    },
    hint: {
      en: "cin >> l >> b;  then  cout << l * b << endl;",
      te: "cin >> l >> b;  తర్వాత  cout << l * b << endl;",
      hi: "cin >> l >> b;  फिर  cout << l * b << endl;",
      ur: "cin >> l >> b;  پھر  cout << l * b << endl;",
    },
    starter: "#include <iostream>\nusing namespace std;\n\nint main() {\n    int l, b;\n    \n    return 0;\n}\n",
    tests: [
      { input: "4 5", expected: "20" },
      { input: "7 3", expected: "21" },
      { input: "100 100", expected: "10000" },
    ],
    solution: "#include <iostream>\nusing namespace std;\n\nint main() {\n    int l, b;\n    cin >> l >> b;\n    cout << l * b << endl;\n    return 0;\n}\n",
  },
  {
    id: "cpp-digits",
    lang: "cpp",
    level: 2,
    emoji: "🔢",
    title: { en: "Count the digits", te: "అంకెలను లెక్కించండి", hi: "अंक गिनो", ur: "ہندسے گنیں" },
    task: {
      en: "Read a positive number and print how many digits it has (2026 → 4).",
      te: "ఒక ధన సంఖ్య చదివి దానిలో ఎన్ని అంకెలు ఉన్నాయో ముద్రించండి (2026 → 4).",
      hi: "एक धनात्मक संख्या पढ़ो और छापो उसमें कितने अंक हैं (2026 → 4)।",
      ur: "ایک مثبت عدد پڑھیں اور چھاپیں اس میں کتنے ہندسے ہیں (2026 → 4)۔",
    },
    hint: {
      en: "Divide by 10 again and again (n = n / 10) and count until n is 0.",
      te: "మళ్లీ మళ్లీ 10 తో భాగించి (n = n / 10) n సున్నా అయ్యేవరకు లెక్కించండి.",
      hi: "बार-बार 10 से भाग दो (n = n / 10) और n के 0 होने तक गिनो।",
      ur: "بار بار 10 سے تقسیم کریں (n = n / 10) اور n کے 0 ہونے تک گنیں۔",
    },
    starter: "#include <iostream>\nusing namespace std;\n\nint main() {\n    long long n;\n    cin >> n;\n    int count = 0;\n    \n    return 0;\n}\n",
    tests: [
      { input: "2026", expected: "4" },
      { input: "7", expected: "1" },
      { input: "1000000", expected: "7" },
      { input: "99", expected: "2" },
    ],
    solution:
      "#include <iostream>\nusing namespace std;\n\nint main() {\n    long long n;\n    cin >> n;\n    int count = 0;\n    do {\n        count++;\n        n = n / 10;\n    } while (n > 0);\n    cout << count << endl;\n    return 0;\n}\n",
  },
  {
    id: "cpp-swap",
    lang: "cpp",
    level: 2,
    emoji: "🔁",
    title: { en: "Swap two numbers", te: "రెండు సంఖ్యలను మార్చండి", hi: "दो संख्याएँ अदला-बदली करो", ur: "دو عدد کی ادلا بدلی" },
    task: {
      en: "Read a and b. Swap them using a third variable, then print a and b with a space between.",
      te: "a, b చదవండి. మూడో చరరాశి వాడి మార్చి, మధ్యలో ఖాళీతో a, b ముద్రించండి.",
      hi: "a और b पढ़ो। तीसरे वेरिएबल से अदला-बदली करो, फिर बीच में स्पेस देकर a और b छापो।",
      ur: "a اور b پڑھیں۔ تیسرے متغیر سے ادلا بدلی کریں، پھر درمیان میں اسپیس دے کر a اور b چھاپیں۔",
    },
    hint: {
      en: 'int t = a; a = b; b = t;  then  cout << a << " " << b;',
      te: 'int t = a; a = b; b = t;  తర్వాత  cout << a << " " << b;',
      hi: 'int t = a; a = b; b = t;  फिर  cout << a << " " << b;',
      ur: 'int t = a; a = b; b = t;  پھر  cout << a << " " << b;',
    },
    starter: "#include <iostream>\nusing namespace std;\n\nint main() {\n    int a, b;\n    cin >> a >> b;\n    \n    return 0;\n}\n",
    tests: [
      { input: "3 8", expected: "8 3" },
      { input: "-1 5", expected: "5 -1" },
      { input: "7 7", expected: "7 7" },
    ],
    solution:
      '#include <iostream>\nusing namespace std;\n\nint main() {\n    int a, b;\n    cin >> a >> b;\n    int t = a;\n    a = b;\n    b = t;\n    cout << a << " " << b << endl;\n    return 0;\n}\n',
  },
  // ------------------------------------------------------------ Java
  {
    id: "java-greet",
    lang: "java",
    level: 1,
    emoji: "☕",
    title: { en: "Say hello in Java", te: "Java లో హలో చెప్పండి", hi: "Java में नमस्ते कहो", ur: "Java میں ہیلو کہیں" },
    task: {
      en: "Read a name with Scanner and print Hello, NAME! (for Asha: Hello, Asha!)",
      te: "Scanner తో ఒక పేరు చదివి Hello, NAME! ముద్రించండి (Asha కి: Hello, Asha!)",
      hi: "Scanner से एक नाम पढ़ो और Hello, NAME! छापो (Asha के लिए: Hello, Asha!)",
      ur: "Scanner سے ایک نام پڑھیں اور Hello, NAME! چھاپیں (Asha کے لیے: Hello, Asha!)",
    },
    hint: {
      en: 'String name = sc.nextLine();  then  System.out.println("Hello, " + name + "!");',
      te: 'String name = sc.nextLine();  తర్వాత  System.out.println("Hello, " + name + "!");',
      hi: 'String name = sc.nextLine();  फिर  System.out.println("Hello, " + name + "!");',
      ur: 'String name = sc.nextLine();  پھر  System.out.println("Hello, " + name + "!");',
    },
    starter: "import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        \n    }\n}\n",
    tests: [
      { input: "Asha", expected: "Hello, Asha!" },
      { input: "Ravi", expected: "Hello, Ravi!" },
      { input: "Kalam", expected: "Hello, Kalam!" },
      { input: "Sai Teja", expected: "Hello, Sai Teja!" },
    ],
    solution:
      'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String name = sc.nextLine();\n        System.out.println("Hello, " + name + "!");\n    }\n}\n',
  },
  {
    id: "java-even-sum",
    lang: "java",
    level: 2,
    emoji: "➕",
    title: { en: "Add the even numbers", te: "సరి సంఖ్యలను కూడండి", hi: "सम संख्याएँ जोड़ो", ur: "جفت اعداد جمع کریں" },
    task: {
      en: "Read n and print the sum of all even numbers from 1 to n (for 10: 2+4+6+8+10 = 30).",
      te: "n చదివి 1 నుండి n వరకు ఉన్న సరి సంఖ్యల మొత్తం ముద్రించండి (10 కి: 2+4+6+8+10 = 30).",
      hi: "n पढ़ो और 1 से n तक की सभी सम संख्याओं का योग छापो (10 के लिए: 2+4+6+8+10 = 30)।",
      ur: "n پڑھیں اور 1 سے n تک تمام جفت اعداد کا جمع چھاپیں (10 کے لیے: 2+4+6+8+10 = 30)۔",
    },
    hint: {
      en: "Use a for loop and if (i % 2 == 0) sum += i;",
      te: "for లూప్, if (i % 2 == 0) sum += i; వాడండి.",
      hi: "for लूप और if (i % 2 == 0) sum += i; इस्तेमाल करो।",
      ur: "for لوپ اور if (i % 2 == 0) sum += i; استعمال کریں۔",
    },
    starter: "import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        int sum = 0;\n        \n        System.out.println(sum);\n    }\n}\n",
    tests: [
      { input: "10", expected: "30" },
      { input: "5", expected: "6" },
      { input: "1", expected: "0" },
      { input: "100", expected: "2550" },
    ],
    solution:
      "import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        int sum = 0;\n        for (int i = 1; i <= n; i++) {\n            if (i % 2 == 0) sum += i;\n        }\n        System.out.println(sum);\n    }\n}\n",
  },
  {
    id: "java-reverse",
    lang: "java",
    level: 2,
    emoji: "🔄",
    title: { en: "Reverse a number", te: "సంఖ్యను తిప్పండి", hi: "संख्या उलटो", ur: "عدد الٹا کریں" },
    task: {
      en: "Read a positive number and print it backwards (1234 → 4321).",
      te: "ఒక ధన సంఖ్య చదివి దాన్ని తిప్పి ముద్రించండి (1234 → 4321).",
      hi: "एक धनात्मक संख्या पढ़ो और उसे उल्टा छापो (1234 → 4321)।",
      ur: "ایک مثبت عدد پڑھیں اور اسے الٹا چھاپیں (1234 → 4321)۔",
    },
    hint: {
      en: "Take the last digit with n % 10, add it to rev * 10, then n = n / 10.",
      te: "n % 10 తో చివరి అంకె తీసి rev * 10 కి కలపండి, తర్వాత n = n / 10.",
      hi: "n % 10 से आख़िरी अंक लो, उसे rev * 10 में जोड़ो, फिर n = n / 10।",
      ur: "n % 10 سے آخری ہندسہ لیں، اسے rev * 10 میں جوڑیں، پھر n = n / 10۔",
    },
    starter: "import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        int rev = 0;\n        \n        System.out.println(rev);\n    }\n}\n",
    tests: [
      { input: "1234", expected: "4321" },
      { input: "7", expected: "7" },
      { input: "120", expected: "21" },
      { input: "90817", expected: "71809" },
    ],
    solution:
      "import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        int rev = 0;\n        while (n > 0) {\n            rev = rev * 10 + n % 10;\n            n = n / 10;\n        }\n        System.out.println(rev);\n    }\n}\n",
  },
  {
    id: "java-vowels",
    lang: "java",
    level: 3,
    emoji: "🔤",
    title: { en: "Count the vowels", te: "అచ్చులను లెక్కించండి", hi: "स्वर गिनो", ur: "حروفِ علت گنیں" },
    task: {
      en: "Read a line of text and print how many vowels (a e i o u, small or capital) it has.",
      te: "ఒక వాక్యం చదివి దానిలో ఎన్ని అచ్చులు (a e i o u, చిన్నవి లేదా పెద్దవి) ఉన్నాయో ముద్రించండి.",
      hi: "एक पंक्ति पढ़ो और छापो उसमें कितने स्वर (a e i o u, छोटे या बड़े) हैं।",
      ur: "ایک سطر پڑھیں اور چھاپیں اس میں کتنے حروفِ علت (a e i o u، چھوٹے یا بڑے) ہیں۔",
    },
    hint: {
      en: 'Loop over line.toLowerCase() with charAt(i) and check "aeiou".indexOf(ch) >= 0.',
      te: 'line.toLowerCase() పై charAt(i) తో లూప్ చేసి "aeiou".indexOf(ch) >= 0 చూడండి.',
      hi: 'line.toLowerCase() पर charAt(i) से लूप करो और "aeiou".indexOf(ch) >= 0 जाँचो।',
      ur: 'line.toLowerCase() پر charAt(i) سے لوپ کریں اور "aeiou".indexOf(ch) >= 0 جانچیں۔',
    },
    starter: "import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String line = sc.nextLine();\n        int count = 0;\n        \n        System.out.println(count);\n    }\n}\n",
    tests: [
      { input: "Hello World", expected: "3" },
      { input: "Robokalam", expected: "4" },
      { input: "rhythm", expected: "0" },
      { input: "AEIOU aeiou", expected: "10" },
    ],
    solution:
      'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String line = sc.nextLine().toLowerCase();\n        int count = 0;\n        for (int i = 0; i < line.length(); i++) {\n            if ("aeiou".indexOf(line.charAt(i)) >= 0) count++;\n        }\n        System.out.println(count);\n    }\n}\n',
  },
  {
    id: "js-hello",
    lang: "javascript",
    level: 1,
    emoji: "✨",
    title: { en: "Say hello in JavaScript", te: "JavaScript లో హలో చెప్పండి", hi: "JavaScript में नमस्ते कहो", ur: "JavaScript میں ہیلو کہیں" },
    task: {
      en: "Read a name with prompt() and print Hello, NAME! (for Asha: Hello, Asha!)",
      te: "prompt() తో ఒక పేరు చదివి Hello, NAME! ముద్రించండి (Asha కి: Hello, Asha!)",
      hi: "prompt() से एक नाम पढ़ो और Hello, NAME! छापो (Asha के लिए: Hello, Asha!)",
      ur: "prompt() سے ایک نام پڑھیں اور Hello, NAME! چھاپیں (Asha کے لیے: Hello, Asha!)",
    },
    hint: {
      en: 'let name = prompt();  then  console.log("Hello, " + name + "!");',
      te: 'let name = prompt();  తర్వాత  console.log("Hello, " + name + "!");',
      hi: 'let name = prompt();  फिर  console.log("Hello, " + name + "!");',
      ur: 'let name = prompt();  پھر  console.log("Hello, " + name + "!");',
    },
    starter: "// Read a name and greet it\n",
    tests: [
      { input: "Asha", expected: "Hello, Asha!" },
      { input: "Ravi", expected: "Hello, Ravi!" },
      { input: "Kalam", expected: "Hello, Kalam!" },
      { input: "Sai Teja", expected: "Hello, Sai Teja!" },
    ],
    solution: 'let name = prompt();\nconsole.log("Hello, " + name + "!");\n',
  },
  {
    id: "js-max",
    lang: "javascript",
    level: 2,
    emoji: "🏆",
    title: { en: "Find the biggest", te: "అతి పెద్దది కనుగొనండి", hi: "सबसे बड़ा ढूँढो", ur: "سب سے بڑا تلاش کریں" },
    task: {
      en: "Read numbers separated by spaces on one line and print the biggest one (for 4 9 2: 9).",
      te: "ఒకే లైన్‌లో ఖాళీలతో వేరు చేసిన సంఖ్యలు చదివి అతి పెద్దది ముద్రించండి (4 9 2 కి: 9).",
      hi: "एक लाइन में स्पेस से अलग की गई संख्याएँ पढ़ो और सबसे बड़ी छापो (4 9 2 के लिए: 9)।",
      ur: "ایک سطر میں اسپیس سے الگ اعداد پڑھیں اور سب سے بڑا چھاپیں (4 9 2 کے لیے: 9)۔",
    },
    hint: {
      en: 'prompt().split(" ").map(Number) gives an array; then use Math.max(...nums).',
      te: 'prompt().split(" ").map(Number) ఒక అరే ఇస్తుంది; తర్వాత Math.max(...nums) వాడండి.',
      hi: 'prompt().split(" ").map(Number) एक ऐरे देता है; फिर Math.max(...nums) लगाओ।',
      ur: 'prompt().split(" ").map(Number) ایک ایرے دیتا ہے؛ پھر Math.max(...nums) لگائیں۔',
    },
    starter: 'let nums = prompt().split(" ").map(Number);\n\n',
    tests: [
      { input: "4 9 2", expected: "9" },
      { input: "-5 -2 -9", expected: "-2" },
      { input: "7", expected: "7" },
      { input: "10 30 20 30", expected: "30" },
    ],
    solution: 'let nums = prompt().split(" ").map(Number);\nconsole.log(Math.max(...nums));\n',
  },
  {
    id: "js-palindrome",
    lang: "javascript",
    level: 3,
    emoji: "🪞",
    title: { en: "Same both ways?", te: "రెండు వైపులా ఒకటేనా?", hi: "दोनों तरफ़ से एक जैसा?", ur: "دونوں طرف سے ایک جیسا؟" },
    task: {
      en: "Read a word and print yes if it reads the same backwards (madam, Level), otherwise no. Ignore capital letters.",
      te: "ఒక పదం చదివి, వెనుక నుండి చదివినా అదే అయితే (madam, Level) yes, లేకపోతే no ముద్రించండి. పెద్ద అక్షరాలను పట్టించుకోవద్దు.",
      hi: "एक शब्द पढ़ो और अगर वह उल्टा पढ़ने पर भी वही हो (madam, Level) तो yes, नहीं तो no छापो। बड़े अक्षरों को अनदेखा करो।",
      ur: "ایک لفظ پڑھیں اور اگر وہ الٹا پڑھنے پر بھی وہی ہو (madam، Level) تو yes، ورنہ no چھاپیں۔ بڑے حروف کو نظر انداز کریں۔",
    },
    hint: {
      en: 'word.toLowerCase().split("").reverse().join("") gives the word backwards.',
      te: 'word.toLowerCase().split("").reverse().join("") పదాన్ని తిప్పి ఇస్తుంది.',
      hi: 'word.toLowerCase().split("").reverse().join("") शब्द को उल्टा देता है।',
      ur: 'word.toLowerCase().split("").reverse().join("") لفظ کو الٹا دیتا ہے۔',
    },
    starter: "let word = prompt();\n\n",
    tests: [
      { input: "madam", expected: "yes" },
      { input: "robot", expected: "no" },
      { input: "Level", expected: "yes" },
      { input: "ab", expected: "no" },
      { input: "a", expected: "yes" },
    ],
    solution:
      'let word = prompt().toLowerCase();\nlet back = word.split("").reverse().join("");\nconsole.log(word === back ? "yes" : "no");\n',
  },
];

export function findChallenge(id: string | null | undefined): Challenge | null {
  return CHALLENGES.find((c) => c.id === id) ?? null;
}
