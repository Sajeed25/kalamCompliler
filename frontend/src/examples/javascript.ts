import type { Example } from "./types";

/**
 * JavaScript examples. They run in the browser like a script; console.log prints and
 * prompt("Question?") waits for the student to type an answer (it always gives text).
 */
export const JS_EXAMPLES: Example[] = [
  // ------------------------------------------------------------------ level 1
  {
    id: "hello",
    level: 1,
    title: { en: "Hello World", te: "హలో వరల్డ్", hi: "हैलो वर्ल्ड", ur: "ہیلو ورلڈ" },
    about: { en: "Your first JavaScript program.", te: "మీ మొదటి JavaScript ప్రోగ్రామ్.", hi: "आपका पहला JavaScript प्रोग्राम।", ur: "آپ کا پہلا JavaScript پروگرام۔" },
    code: `console.log("Hello, World!");
console.log("I am learning JavaScript ✨");
`,
  },
  {
    id: "name_age",
    level: 1,
    input: true,
    title: { en: "My name and age", te: "నా పేరు మరియు వయస్సు", hi: "मेरा नाम और उम्र", ur: "میرا نام اور عمر" },
    about: { en: "Ask questions with prompt() and use the answers.", te: "prompt() తో ప్రశ్నలు అడిగి, జవాబులు వాడండి.", hi: "prompt() से सवाल पूछो और जवाब इस्तेमाल करो।", ur: "prompt() سے سوال پوچھیں اور جواب استعمال کریں۔" },
    code: `let name = prompt("What is your name?");
let age = Number(prompt("How old are you?"));

console.log("Hello, " + name + "! 👋");
console.log("Next year you will be " + (age + 1) + ".");
`,
  },
  {
    id: "maths",
    level: 1,
    title: { en: "Maths magic", te: "గణిత మ్యాజిక్", hi: "गणित का जादू", ur: "ریاضی کا جادو" },
    about: { en: "Add, subtract, multiply and divide.", te: "కూడిక, తీసివేత, గుణకారం, భాగహారం.", hi: "जोड़, घटाना, गुणा और भाग।", ur: "جمع، تفریق، ضرب اور تقسیم۔" },
    code: `let a = 17;
let b = 5;

console.log("a + b =", a + b);
console.log("a - b =", a - b);
console.log("a * b =", a * b);
console.log("a / b =", a / b);
console.log("remainder:", a % b);
console.log("a to the power 2:", a ** 2);
console.log("round 3.7:", Math.round(3.7));
`,
  },
  {
    id: "sum_two",
    level: 1,
    input: true,
    title: { en: "Add two numbers", te: "రెండు సంఖ్యలు కూడండి", hi: "दो संख्याएँ जोड़ो", ur: "دو نمبر جمع کریں" },
    about: { en: "prompt() gives text: Number() turns it into a number.", te: "prompt() పాఠం ఇస్తుంది: Number() దాన్ని సంఖ్యగా మారుస్తుంది.", hi: "prompt() टेक्स्ट देता है: Number() उसे संख्या बनाता है।", ur: "prompt() متن دیتا ہے: Number() اسے نمبر بناتا ہے۔" },
    code: `let first = Number(prompt("First number:"));
let second = Number(prompt("Second number:"));

// Without Number(), "2" + "3" would be "23"!
console.log("Sum:", first + second);
`,
  },
  {
    id: "repeat_hello",
    level: 1,
    title: { en: "Say it 5 times", te: "5 సార్లు చెప్పండి", hi: "5 बार बोलो", ur: "5 بار بولیں" },
    about: { en: "A for loop repeats things for you.", te: "for లూప్ పనులను మీ కోసం మళ్లీ మళ్లీ చేస్తుంది.", hi: "for लूप काम को बार-बार करता है।", ur: "for لوپ کام کو بار بار کرتا ہے۔" },
    code: `for (let i = 1; i <= 5; i++) {
  console.log(i + ". Hello! 😊");
}
console.log("Done!");
`,
  },
  // ------------------------------------------------------------------ level 2
  {
    id: "even_odd",
    level: 2,
    input: true,
    title: { en: "Even or odd?", te: "సరి లేదా బేసి?", hi: "सम या विषम?", ur: "جفت یا طاق؟" },
    about: { en: "Check a number with if and else.", te: "if, else తో సంఖ్యను చూడండి.", hi: "if और else से संख्या जाँचो।", ur: "if اور else سے نمبر جانچیں۔" },
    code: `let n = Number(prompt("Type a number:"));

if (n % 2 === 0) {
  console.log(n + " is even ✅");
} else {
  console.log(n + " is odd 🎲");
}
`,
  },
  {
    id: "calculator",
    level: 2,
    input: true,
    title: { en: "Simple calculator", te: "సాధారణ కాలిక్యులేటర్", hi: "साधारण कैलकुलेटर", ur: "سادہ کیلکولیٹر" },
    about: { en: "Choose + - * / with a switch.", te: "switch తో + - * / ఎంచుకోండి.", hi: "switch से + - * / चुनो।", ur: "switch سے + - * / چنیں۔" },
    code: `let a = Number(prompt("First number:"));
let op = prompt("Sign (+ - * /):");
let b = Number(prompt("Second number:"));

switch (op) {
  case "+":
    console.log(a + b);
    break;
  case "-":
    console.log(a - b);
    break;
  case "*":
    console.log(a * b);
    break;
  case "/":
    console.log(b === 0 ? "Can't divide by zero!" : a / b);
    break;
  default:
    console.log("I don't know the sign " + op);
}
`,
  },
  {
    id: "table",
    level: 2,
    input: true,
    title: { en: "Multiplication table", te: "గుణకార పట్టిక", hi: "पहाड़ा", ur: "پہاڑا" },
    about: { en: "Print the table of any number.", te: "ఏ సంఖ్య పట్టికైనా ప్రింట్ చేయండి.", hi: "किसी भी संख्या का पहाड़ा छापो।", ur: "کسی بھی نمبر کا پہاڑا لکھیں۔" },
    code: `let n = Number(prompt("Table of which number?"));

for (let i = 1; i <= 10; i++) {
  console.log(\`\${n} x \${i} = \${n * i}\`);
}
`,
  },
  {
    id: "temperature",
    level: 2,
    input: true,
    title: { en: "Temperature converter", te: "ఉష్ణోగ్రత మార్పిడి", hi: "तापमान बदलो", ur: "درجہ حرارت بدلیں" },
    about: { en: "Change Celsius into Fahrenheit.", te: "సెల్సియస్‌ను ఫారెన్‌హీట్‌గా మార్చండి.", hi: "सेल्सियस को फ़ारेनहाइट में बदलो।", ur: "سیلسیس کو فارن ہائیٹ میں بدلیں۔" },
    code: `let c = Number(prompt("Temperature in °C:"));
let f = c * 9 / 5 + 32;

console.log(c + " °C = " + f.toFixed(1) + " °F");
if (c >= 35) console.log("Hot day! Drink water 💧");
`,
  },
  {
    id: "stars",
    level: 2,
    title: { en: "Star patterns", te: "నక్షత్రాల నమూనాలు", hi: "तारों के पैटर्न", ur: "ستاروں کے نمونے" },
    about: { en: "repeat() and loops draw a triangle and a pyramid.", te: "repeat() మరియు లూప్‌లు త్రిభుజం, పిరమిడ్ గీస్తాయి.", hi: "repeat() और लूप त्रिभुज और पिरामिड बनाते हैं।", ur: "repeat() اور لوپ مثلث اور اہرام بناتے ہیں۔" },
    code: `let rows = 5;

for (let i = 1; i <= rows; i++) {
  console.log("*".repeat(i));
}
console.log();
for (let i = 1; i <= rows; i++) {
  console.log(" ".repeat(rows - i) + "*".repeat(2 * i - 1));
}
`,
  },
  {
    id: "guess",
    level: 2,
    input: true,
    title: { en: "Guess the number game", te: "సంఖ్య ఊహించే ఆట", hi: "संख्या बूझो खेल", ur: "نمبر بوجھو کھیل" },
    about: { en: "The computer thinks of a number. Can you guess it?", te: "కంప్యూటర్ ఒక సంఖ్య అనుకుంటుంది. మీరు ఊహించగలరా?", hi: "कंप्यूटर एक संख्या सोचता है। क्या आप बूझ सकते हो?", ur: "کمپیوٹر ایک نمبر سوچتا ہے۔ کیا آپ بوجھ سکتے ہیں؟" },
    code: `let secret = Math.floor(Math.random() * 20) + 1; // 1 to 20
let tries = 0;
console.log("I'm thinking of a number from 1 to 20 🤔");

while (true) {
  let guess = Number(prompt("Your guess:"));
  tries++;
  if (guess < secret) console.log("Too small! ⬆️");
  else if (guess > secret) console.log("Too big! ⬇️");
  else {
    console.log("Correct! 🎉 You took " + tries + " tries.");
    break;
  }
}
`,
  },
  {
    id: "largest",
    level: 2,
    input: true,
    title: { en: "Largest of three", te: "మూడింటిలో పెద్దది", hi: "तीनों में सबसे बड़ा", ur: "تینوں میں سب سے بڑا" },
    about: { en: "Compare numbers with if, else if and &&.", te: "if, else if, && తో సంఖ్యలను పోల్చండి.", hi: "if, else if और && से संख्याओं की तुलना करो।", ur: "if، else if اور && سے نمبروں کا موازنہ کریں۔" },
    code: `let a = Number(prompt("First:"));
let b = Number(prompt("Second:"));
let c = Number(prompt("Third:"));

if (a >= b && a >= c) console.log("Largest:", a);
else if (b >= a && b >= c) console.log("Largest:", b);
else console.log("Largest:", c);

console.log("Math.max says:", Math.max(a, b, c));
`,
  },
  // ------------------------------------------------------------------ level 3
  {
    id: "factorial",
    level: 3,
    input: true,
    title: { en: "Factorial with a function", te: "ఫంక్షన్‌తో ఫాక్టోరియల్", hi: "फ़ंक्शन से फ़ैक्टोरियल", ur: "فنکشن سے فیکٹوریل" },
    about: { en: "Write your own function, with a loop and with recursion.", te: "మీ సొంత ఫంక్షన్ రాయండి: లూప్‌తో, రికర్షన్‌తో.", hi: "अपना फ़ंक्शन लिखो: लूप से और रिकर्शन से।", ur: "اپنا فنکشن لکھیں: لوپ سے اور ریکرژن سے۔" },
    code: `function factorial(n) {
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

const factorialAgain = (n) => (n <= 1 ? 1 : n * factorialAgain(n - 1));

let n = Number(prompt("Factorial of:"));
console.log(n + "! =", factorial(n));
console.log("Recursion agrees:", factorialAgain(n));
`,
  },
  {
    id: "prime",
    level: 3,
    input: true,
    title: { en: "Is it prime?", te: "ఇది ప్రధాన సంఖ్యా?", hi: "क्या यह अभाज्य है?", ur: "کیا یہ مفرد ہے؟" },
    about: { en: "A function that answers true or false.", te: "true లేదా false జవాబిచ్చే ఫంక్షన్.", hi: "एक फ़ंक्शन जो true या false बताता है।", ur: "ایک فنکشن جو true یا false بتاتا ہے۔" },
    code: `function isPrime(n) {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) {
    if (n % d === 0) return false;
  }
  return true;
}

let n = Number(prompt("Type a number:"));
console.log(n + (isPrime(n) ? " is prime ⭐" : " is not prime"));

let primes = [];
for (let i = 2; i <= 30; i++) if (isPrime(i)) primes.push(i);
console.log("Primes up to 30:", primes);
`,
  },
  {
    id: "array_marks",
    level: 3,
    title: { en: "Marks with an array", te: "అరేతో మార్కులు", hi: "ऐरे में अंक", ur: "ایرے میں نمبر" },
    about: { en: "Total, average and highest with reduce, filter and Math.max.", te: "reduce, filter, Math.max తో మొత్తం, సగటు, అత్యధికం.", hi: "reduce, filter और Math.max से कुल, औसत और सबसे ज़्यादा।", ur: "reduce، filter اور Math.max سے کل، اوسط اور سب سے زیادہ۔" },
    code: `let marks = [78, 92, 65, 88, 99];

let total = marks.reduce((sum, m) => sum + m, 0);
let average = total / marks.length;

console.log("Marks:", marks);
console.log("Total:", total);
console.log("Average:", average.toFixed(2));
console.log("Highest:", Math.max(...marks));
console.log("90 and above:", marks.filter((m) => m >= 90));
console.log("Sorted:", [...marks].sort((a, b) => a - b));
`,
  },
  {
    id: "fibonacci",
    level: 3,
    title: { en: "Fibonacci numbers", te: "ఫిబొనాచీ సంఖ్యలు", hi: "फ़िबोनाची संख्याएँ", ur: "فبوناچی نمبر" },
    about: { en: "Each number is the sum of the two before it.", te: "ప్రతి సంఖ్య దాని ముందున్న రెండింటి మొత్తం.", hi: "हर संख्या पिछली दो का जोड़ है।", ur: "ہر نمبر پچھلے دو کا مجموعہ ہے۔" },
    code: `let a = 0;
let b = 1;
let list = [];

for (let i = 0; i < 12; i++) {
  list.push(a);
  [a, b] = [b, a + b];
}
console.log(list.join(", "));
`,
  },
  {
    id: "string_fun",
    level: 3,
    input: true,
    title: { en: "Fun with strings", te: "స్ట్రింగ్‌లతో సరదా", hi: "स्ट्रिंग के साथ मज़ा", ur: "سٹرنگز کے ساتھ مزہ" },
    about: { en: "Reverse a word, count vowels, check palindromes.", te: "పదాన్ని తిప్పండి, అచ్చులు లెక్కించండి, పాలిండ్రోమ్ చూడండి.", hi: "शब्द उल्टा करो, स्वर गिनो, पैलिंड्रोम जाँचो।", ur: "لفظ الٹا کریں، حروفِ علت گنیں، پیلنڈروم جانچیں۔" },
    code: `let word = prompt("Type a word:");

let reversed = word.split("").reverse().join("");
let vowels = [...word.toLowerCase()].filter((ch) => "aeiou".includes(ch)).length;

console.log("Upper case:", word.toUpperCase());
console.log("Reversed:", reversed);
console.log("Letters:", word.length, "Vowels:", vowels);
console.log(word.toLowerCase() === reversed.toLowerCase() ? "Palindrome! 🔁" : "Not a palindrome");
`,
  },
  {
    id: "robot_class",
    level: 3,
    title: { en: "My first class: Robot", te: "నా మొదటి క్లాస్: రోబో", hi: "मेरी पहली क्लास: रोबोट", ur: "میری پہلی کلاس: روبوٹ" },
    about: { en: "Objects with properties, a constructor and methods.", te: "ప్రాపర్టీలు, కన్‌స్ట్రక్టర్, మెథడ్‌లతో ఆబ్జెక్ట్‌లు.", hi: "प्रॉपर्टी, कंस्ट्रक्टर और मेथड वाले ऑब्जेक्ट।", ur: "پراپرٹیز، کنسٹرکٹر اور میتھڈز والے آبجیکٹ۔" },
    code: `class Robot {
  constructor(name) {   // runs when a robot is made
    this.name = name;
    this.battery = 100;
  }

  move(steps) {
    this.battery -= steps * 5;
    console.log(\`\${this.name} moved \${steps} steps. Battery: \${this.battery}%\`);
  }

  sayHello() {
    console.log("Beep boop! I am " + this.name + " 🤖");
  }
}

let kalam = new Robot("Kalam");
kalam.sayHello();
kalam.move(3);
kalam.move(4);
console.log(kalam);
`,
  },
  {
    id: "objects",
    level: 3,
    title: { en: "Report card object", te: "రిపోర్ట్ కార్డ్ ఆబ్జెక్ట్", hi: "रिपोर्ट कार्ड ऑब्जेक्ट", ur: "رپورٹ کارڈ آبجیکٹ" },
    about: { en: "Keep facts together in an object and loop over them.", te: "వివరాలను ఒక ఆబ్జెక్ట్‌లో ఉంచి, వాటిపై లూప్ చేయండి.", hi: "जानकारी को एक ऑब्जेक्ट में रखो और उन पर लूप चलाओ।", ur: "معلومات کو ایک آبجیکٹ میں رکھیں اور ان پر لوپ چلائیں۔" },
    code: `let student = {
  name: "Asha",
  grade: 7,
  marks: { maths: 95, science: 88, english: 91 },
};

console.log(student.name + " is in grade " + student.grade);
for (let subject in student.marks) {
  console.log(" -", subject, ":", student.marks[subject]);
}
let best = Object.entries(student.marks).sort((a, b) => b[1] - a[1])[0];
console.log("Best subject:", best[0]);
console.log(JSON.stringify(student));
`,
  },
  {
    id: "bubble_sort",
    level: 3,
    title: { en: "Bubble sort", te: "బబుల్ సార్ట్", hi: "बबल सॉर्ट", ur: "ببل سارٹ" },
    about: { en: "Sort an array step by step, then search it.", te: "అరేను దశలవారీగా సార్ట్ చేసి, తర్వాత వెతకండి.", hi: "ऐरे को कदम-दर-कदम सॉर्ट करो, फिर उसमें खोजो।", ur: "ایرے کو قدم بہ قدم ترتیب دیں، پھر اس میں تلاش کریں۔" },
    code: `let nums = [64, 25, 12, 22, 11];
console.log("Before:", nums);

for (let pass = 0; pass < nums.length - 1; pass++) {
  for (let i = 0; i < nums.length - 1 - pass; i++) {
    if (nums[i] > nums[i + 1]) {
      [nums[i], nums[i + 1]] = [nums[i + 1], nums[i]];   // swap
    }
  }
  console.log("Pass " + (pass + 1) + ":", nums);
}

console.log("22 is at position", nums.indexOf(22));
`,
  },
  {
    id: "shopping_list",
    level: 3,
    input: true,
    title: { en: "Shopping list", te: "షాపింగ్ జాబితా", hi: "ख़रीदारी की सूची", ur: "خریداری کی فہرست" },
    about: { en: "An array that grows: add items until you type done.", te: "పెరిగే అరే: done అని టైప్ చేసే వరకు వస్తువులు జోడించండి.", hi: "बढ़ने वाला ऐरे: done टाइप करने तक चीज़ें जोड़ो।", ur: "بڑھنے والا ایرے: done ٹائپ کرنے تک چیزیں شامل کریں۔" },
    code: `let list = [];

while (true) {
  let item = prompt("Add an item (or type done):");
  if (item === null || item.toLowerCase() === "done") break;
  if (item.trim() !== "") list.push(item.trim());
}

console.log("You need " + list.length + " things:");
list.forEach((item, i) => console.log(i + 1 + ". " + item));
`,
  },
];
