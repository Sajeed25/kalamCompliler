import type { Example } from "./types";

// Java examples. Class names: any name works (the public class decides the file name),
// but "Main" is what most online compilers and exams use.
export const JAVA_EXAMPLES: Example[] = [
  // ------------------------------------------------------------ Level 1
  {
    id: "hello",
    level: 1,
    title: { en: "Hello World", te: "హలో వరల్డ్", hi: "हैलो वर्ल्ड", ur: "ہیلو ورلڈ" },
    about: { en: "Your first Java program.", te: "మీ మొదటి Java ప్రోగ్రామ్.", hi: "आपका पहला Java प्रोग्राम।", ur: "آپ کا پہلا Java پروگرام۔" },
    code: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
        System.out.println("I am learning Java ☕");
    }
}
`,
  },
  {
    id: "name_age",
    level: 1,
    input: true,
    title: { en: "My name and age", te: "నా పేరు, వయస్సు", hi: "मेरा नाम और उम्र", ur: "میرا نام اور عمر" },
    about: { en: "Read your name and age with Scanner.", te: "Scanner తో పేరు, వయస్సు చదవండి.", hi: "Scanner से नाम और उम्र पढ़ो।", ur: "Scanner سے نام اور عمر پڑھیں۔" },
    code: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        System.out.print("What is your name? ");
        String name = sc.nextLine();
        System.out.print("How old are you? ");
        int age = sc.nextInt();

        System.out.println("Hello, " + name + "!");
        System.out.println("Next year you will be " + (age + 1) + " 🎂");
    }
}
`,
  },
  {
    id: "maths",
    level: 1,
    title: { en: "Maths magic", te: "లెక్కల మ్యాజిక్", hi: "गणित का जादू", ur: "حساب کا جادو" },
    about: { en: "Add, subtract, multiply and divide.", te: "కూడిక, తీసివేత, గుణకారం, భాగహారం.", hi: "जोड़, घटाव, गुणा और भाग।", ur: "جمع، تفریق، ضرب اور تقسیم۔" },
    code: `public class Main {
    public static void main(String[] args) {
        int a = 12, b = 5;
        System.out.println("a + b = " + (a + b));
        System.out.println("a - b = " + (a - b));
        System.out.println("a * b = " + (a * b));
        System.out.println("a / b = " + (a / b) + "   (whole number)");
        System.out.println("a / b = " + ((double) a / b) + " (with decimals)");
        System.out.println("a % b = " + (a % b) + "   (remainder)");
    }
}
`,
  },
  {
    id: "sum_two",
    level: 1,
    input: true,
    title: { en: "Add two numbers", te: "రెండు సంఖ్యల కూడిక", hi: "दो संख्याओं का जोड़", ur: "دو نمبروں کا جمع" },
    about: { en: "Type two numbers and see their sum.", te: "రెండు సంఖ్యలు టైప్ చేసి మొత్తం చూడండి.", hi: "दो संख्याएँ लिखो और उनका जोड़ देखो।", ur: "دو نمبر لکھیں اور ان کا جمع دیکھیں۔" },
    code: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("First number: ");
        int a = sc.nextInt();
        System.out.print("Second number: ");
        int b = sc.nextInt();
        int sum = a + b;
        System.out.println(a + " + " + b + " = " + sum);
    }
}
`,
  },
  {
    id: "repeat_hello",
    level: 1,
    title: { en: "Say it 5 times", te: "5 సార్లు చెప్పు", hi: "5 बार बोलो", ur: "5 بار کہیں" },
    about: { en: "A for loop repeats things for you.", te: "for లూప్ పనిని మళ్ళీ మళ్ళీ చేస్తుంది.", hi: "for लूप काम को बार-बार करता है।", ur: "for لوپ آپ کے لیے کام دہراتا ہے۔" },
    code: `public class Main {
    public static void main(String[] args) {
        for (int i = 1; i <= 5; i++) {
            System.out.println(i + ": I love coding! ❤️");
        }
        System.out.println("Done!");
    }
}
`,
  },
  // ------------------------------------------------------------ Level 2
  {
    id: "even_odd",
    level: 2,
    input: true,
    title: { en: "Even or odd?", te: "సరి సంఖ్యా? బేసి సంఖ్యా?", hi: "सम या विषम?", ur: "جفت یا طاق؟" },
    about: { en: "Check if a number is even or odd with if-else.", te: "if-else తో సంఖ్య సరి లేదా బేసి అని చూడండి.", hi: "if-else से देखो संख्या सम है या विषम।", ur: "if-else سے دیکھیں نمبر جفت ہے یا طاق۔" },
    code: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("Type a number: ");
        int n = sc.nextInt();
        if (n % 2 == 0) {
            System.out.println(n + " is even ✌️");
        } else {
            System.out.println(n + " is odd ☝️");
        }
    }
}
`,
  },
  {
    id: "calculator",
    level: 2,
    input: true,
    title: { en: "Simple calculator", te: "సాధారణ కాలిక్యులేటర్", hi: "सरल कैलकुलेटर", ur: "سادہ کیلکولیٹر" },
    about: { en: "Choose + - * / with a switch.", te: "switch తో + - * / ఎంచుకోండి.", hi: "switch से + - * / चुनो।", ur: "switch سے + - * / چنیں۔" },
    code: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("First number: ");
        double a = sc.nextDouble();
        System.out.print("Operator (+ - * /): ");
        char op = sc.next().charAt(0);
        System.out.print("Second number: ");
        double b = sc.nextDouble();

        switch (op) {
            case '+': System.out.println("Answer: " + (a + b)); break;
            case '-': System.out.println("Answer: " + (a - b)); break;
            case '*': System.out.println("Answer: " + (a * b)); break;
            case '/':
                if (b == 0) System.out.println("Can't divide by zero!");
                else System.out.println("Answer: " + (a / b));
                break;
            default: System.out.println("I don't know that operator.");
        }
    }
}
`,
  },
  {
    id: "table",
    level: 2,
    input: true,
    title: { en: "Multiplication table", te: "ఎక్కాల పట్టిక", hi: "पहाड़ा (गुणा तालिका)", ur: "پہاڑا" },
    about: { en: "Print the table of any number.", te: "ఏ సంఖ్య ఎక్కమైనా ముద్రించండి.", hi: "किसी भी संख्या का पहाड़ा छापो।", ur: "کسی بھی نمبر کا پہاڑا لکھیں۔" },
    code: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("Which table? ");
        int n = sc.nextInt();
        for (int i = 1; i <= 10; i++) {
            System.out.printf("%d x %2d = %3d%n", n, i, n * i);
        }
    }
}
`,
  },
  {
    id: "temperature",
    level: 2,
    input: true,
    title: { en: "Temperature converter", te: "ఉష్ణోగ్రత మార్పిడి", hi: "तापमान बदलने वाला", ur: "درجۂ حرارت بدلنے والا" },
    about: { en: "Change Celsius into Fahrenheit.", te: "సెల్సియస్‌ను ఫారెన్‌హీట్‌గా మార్చండి.", hi: "सेल्सियस को फ़ारेनहाइट में बदलो।", ur: "سیلسیس کو فارن ہائیٹ میں بدلیں۔" },
    code: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("Temperature in Celsius: ");
        double c = sc.nextDouble();
        double f = c * 9 / 5 + 32;
        System.out.printf("%.1f °C = %.1f °F%n", c, f);
        if (f > 100) System.out.println("That's hot! 🔥");
    }
}
`,
  },
  {
    id: "stars",
    level: 2,
    title: { en: "Star patterns", te: "నక్షత్రాల నమూనాలు", hi: "तारों के पैटर्न", ur: "ستاروں کے نمونے" },
    about: { en: "Nested loops draw a triangle and a pyramid.", te: "నెస్టెడ్ లూప్‌లు త్రిభుజం, పిరమిడ్ గీస్తాయి.", hi: "नेस्टेड लूप त्रिभुज और पिरामिड बनाते हैं।", ur: "نیسٹڈ لوپ مثلث اور اہرام بناتے ہیں۔" },
    code: `public class Main {
    public static void main(String[] args) {
        int rows = 5;
        // Triangle
        for (int i = 1; i <= rows; i++) {
            for (int j = 1; j <= i; j++) System.out.print("* ");
            System.out.println();
        }
        System.out.println();
        // Pyramid
        for (int i = 1; i <= rows; i++) {
            System.out.print(" ".repeat(rows - i));
            System.out.println("*".repeat(2 * i - 1));
        }
    }
}
`,
  },
  {
    id: "guess",
    level: 2,
    input: true,
    title: { en: "Guess the number game", te: "సంఖ్య ఊహించే ఆట", hi: "संख्या बूझो खेल", ur: "نمبر بوجھو کھیل" },
    about: { en: "The computer thinks of a number. Can you guess it?", te: "కంప్యూటర్ ఒక సంఖ్య అనుకుంటుంది. మీరు ఊహించగలరా?", hi: "कंप्यूटर एक संख्या सोचता है। क्या आप बूझ सकते हो?", ur: "کمپیوٹر ایک نمبر سوچتا ہے۔ کیا آپ بوجھ سکتے ہیں؟" },
    code: `import java.util.Random;
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int secret = new Random().nextInt(20) + 1;   // 1 to 20
        int tries = 0;
        System.out.println("I'm thinking of a number from 1 to 20 🤔");
        while (true) {
            System.out.print("Your guess: ");
            int guess = sc.nextInt();
            tries++;
            if (guess < secret) System.out.println("Too small! ⬆️");
            else if (guess > secret) System.out.println("Too big! ⬇️");
            else {
                System.out.println("Correct! 🎉 You took " + tries + " tries.");
                break;
            }
        }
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
    code: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("Type three numbers: ");
        int a = sc.nextInt(), b = sc.nextInt(), c = sc.nextInt();
        int largest;
        if (a >= b && a >= c) largest = a;
        else if (b >= c) largest = b;
        else largest = c;
        System.out.println("The largest is " + largest);
        System.out.println("(Math.max agrees: " + Math.max(a, Math.max(b, c)) + ")");
    }
}
`,
  },
  // ------------------------------------------------------------ Level 3
  {
    id: "factorial",
    level: 3,
    input: true,
    title: { en: "Factorial with a method", te: "మెథడ్‌తో ఫాక్టోరియల్", hi: "मेथड से फ़ैक्टोरियल", ur: "میتھڈ سے فیکٹوریل" },
    about: { en: "Write your own method, loop and recursion.", te: "మీ సొంత మెథడ్, లూప్, రికర్షన్ రాయండి.", hi: "अपना मेथड, लूप और रिकर्शन लिखो।", ur: "اپنا میتھڈ، لوپ اور ریکرشن لکھیں۔" },
    code: `import java.util.Scanner;

public class Main {
    // With a loop
    static long factorial(int n) {
        long result = 1;
        for (int i = 2; i <= n; i++) result *= i;
        return result;
    }

    // The same with recursion: the method calls itself
    static long factorialRec(int n) {
        if (n <= 1) return 1;
        return n * factorialRec(n - 1);
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("Number (0-20): ");
        int n = sc.nextInt();
        System.out.println(n + "! = " + factorial(n));
        System.out.println("Recursion says: " + factorialRec(n));
    }
}
`,
  },
  {
    id: "prime",
    level: 3,
    input: true,
    title: { en: "Is it prime?", te: "ఇది ప్రధాన సంఖ్యా?", hi: "क्या यह अभाज्य है?", ur: "کیا یہ مفرد عدد ہے؟" },
    about: { en: "A boolean method checks for prime numbers.", te: "boolean మెథడ్ ప్రధాన సంఖ్యలను చూస్తుంది.", hi: "boolean मेथड अभाज्य संख्याएँ जाँचता है।", ur: "boolean میتھڈ مفرد اعداد جانچتا ہے۔" },
    code: `import java.util.Scanner;

public class Main {
    static boolean isPrime(int n) {
        if (n < 2) return false;
        for (int i = 2; i * i <= n; i++) {
            if (n % i == 0) return false;
        }
        return true;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("Type a number: ");
        int n = sc.nextInt();
        System.out.println(n + (isPrime(n) ? " is prime ✅" : " is not prime ❌"));

        System.out.print("Primes up to 50: ");
        for (int i = 2; i <= 50; i++) if (isPrime(i)) System.out.print(i + " ");
        System.out.println();
    }
}
`,
  },
  {
    id: "array_marks",
    level: 3,
    input: true,
    title: { en: "Marks with an array", te: "అరేతో మార్కులు", hi: "ऐरे से अंक", ur: "ارے سے نمبر" },
    about: { en: "Store marks in an array: total, average, highest.", te: "మార్కులను అరేలో ఉంచండి: మొత్తం, సగటు, అత్యధికం.", hi: "अंक ऐरे में रखो: योग, औसत, सबसे ज़्यादा।", ur: "نمبر ارے میں رکھیں: کل، اوسط، سب سے زیادہ۔" },
    code: `import java.util.Arrays;
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String[] subjects = {"English", "Maths", "Science", "Computers"};
        int[] marks = new int[subjects.length];

        for (int i = 0; i < subjects.length; i++) {
            System.out.print(subjects[i] + " marks: ");
            marks[i] = sc.nextInt();
        }

        int total = 0, best = 0;
        for (int i = 0; i < marks.length; i++) {
            total += marks[i];
            if (marks[i] > marks[best]) best = i;
        }
        System.out.println("Marks: " + Arrays.toString(marks));
        System.out.println("Total: " + total);
        System.out.printf("Average: %.2f%n", (double) total / marks.length);
        System.out.println("Best subject: " + subjects[best] + " 🏆");
    }
}
`,
  },
  {
    id: "fibonacci",
    level: 3,
    title: { en: "Fibonacci numbers", te: "ఫిబొనాచి సంఖ్యలు", hi: "फ़िबोनाची संख्याएँ", ur: "فبوناچی اعداد" },
    about: { en: "Each number is the sum of the two before it.", te: "ప్రతి సంఖ్య ముందున్న రెండింటి మొత్తం.", hi: "हर संख्या पिछली दो का जोड़ है।", ur: "ہر نمبر پچھلے دو کا جمع ہے۔" },
    code: `public class Main {
    public static void main(String[] args) {
        long a = 0, b = 1;
        System.out.print("First 15 Fibonacci numbers: ");
        for (int i = 0; i < 15; i++) {
            System.out.print(a + " ");
            long next = a + b;
            a = b;
            b = next;
        }
        System.out.println();
    }
}
`,
  },
  {
    id: "string_fun",
    level: 3,
    input: true,
    title: { en: "Fun with Strings", te: "స్ట్రింగ్‌లతో సరదా", hi: "स्ट्रिंग के साथ मज़ा", ur: "سٹرنگ کے ساتھ مزہ" },
    about: { en: "Reverse a word, count vowels, check palindromes.", te: "పదాన్ని తిప్పండి, అచ్చులు లెక్కించండి, పాలిండ్రోమ్ చూడండి.", hi: "शब्द उल्टा करो, स्वर गिनो, पैलिंड्रोम जाँचो।", ur: "لفظ الٹا کریں، حروفِ علت گنیں، پیلنڈروم جانچیں۔" },
    code: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("Type a word: ");
        String word = sc.next();

        String reversed = new StringBuilder(word).reverse().toString();
        int vowels = 0;
        for (char ch : word.toLowerCase().toCharArray()) {
            if ("aeiou".indexOf(ch) >= 0) vowels++;
        }

        System.out.println("Length: " + word.length());
        System.out.println("UPPER: " + word.toUpperCase());
        System.out.println("Reversed: " + reversed);
        System.out.println("Vowels: " + vowels);
        if (word.equalsIgnoreCase(reversed)) System.out.println("It's a palindrome! 🔁");
        else System.out.println("Not a palindrome.");
    }
}
`,
  },
  {
    id: "robot_class",
    level: 3,
    title: { en: "My first class: Robot", te: "నా మొదటి క్లాస్: రోబో", hi: "मेरी पहली क्लास: रोबोट", ur: "میری پہلی کلاس: روبوٹ" },
    about: { en: "Objects with fields, a constructor and methods.", te: "ఫీల్డ్‌లు, కన్‌స్ట్రక్టర్, మెథడ్‌లతో ఆబ్జెక్ట్‌లు.", hi: "फ़ील्ड, कंस्ट्रक्टर और मेथड वाले ऑब्जेक्ट।", ur: "فیلڈز، کنسٹرکٹر اور میتھڈز والے آبجیکٹ۔" },
    code: `class Robot {
    String name;
    int battery;

    Robot(String name) {          // constructor: runs when a robot is made
        this.name = name;
        this.battery = 100;
    }

    void walk(int steps) {
        battery -= steps * 2;
        System.out.println(name + " walked " + steps + " steps. Battery: " + battery + "%");
    }

    void charge() {
        battery = 100;
        System.out.println(name + " is fully charged ⚡");
    }
}

public class Main {
    public static void main(String[] args) {
        Robot r1 = new Robot("Kalam-1");
        Robot r2 = new Robot("Kalam-2");
        r1.walk(10);
        r2.walk(25);
        r2.charge();
        System.out.println(r1.name + " has " + r1.battery + "% left 🤖");
    }
}
`,
  },
  {
    id: "special_numbers",
    level: 3,
    input: true,
    title: { en: "Special numbers", te: "ప్రత్యేక సంఖ్యలు", hi: "विशेष संख्याएँ", ur: "خاص اعداد" },
    about: { en: "Armstrong, Buzz and digit-sum numbers (school exam favourites).", te: "ఆర్మ్‌స్ట్రాంగ్, బజ్, అంకెల మొత్తం (పరీక్షల్లో ఇష్టమైనవి).", hi: "आर्मस्ट्रांग, बज़ और अंकों का योग (परीक्षा के पसंदीदा)।", ur: "آرمسٹرانگ، بز اور ہندسوں کا جمع (امتحان کے پسندیدہ)۔" },
    code: `import java.util.Scanner;

public class Main {
    static int digitSum(int n) {
        int sum = 0;
        while (n > 0) {
            sum += n % 10;   // last digit
            n /= 10;         // remove last digit
        }
        return sum;
    }

    static boolean isArmstrong(int n) {
        int digits = String.valueOf(n).length();
        int sum = 0;
        for (int t = n; t > 0; t /= 10) sum += (int) Math.pow(t % 10, digits);
        return sum == n;
    }

    static boolean isBuzz(int n) {
        return n % 7 == 0 || n % 10 == 7;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        System.out.print("Type a number: ");
        int n = sc.nextInt();
        System.out.println("Sum of digits: " + digitSum(n));
        System.out.println("Armstrong number? " + isArmstrong(n));
        System.out.println("Buzz number? " + isBuzz(n));
    }
}
`,
  },
  {
    id: "bubble_sort",
    level: 3,
    title: { en: "Bubble sort", te: "బబుల్ సార్ట్", hi: "बबल सॉर्ट", ur: "ببل سارٹ" },
    about: { en: "Sort an array step by step, then search it.", te: "అరేను దశలవారీగా క్రమబద్ధీకరించి, వెతకండి.", hi: "ऐरे को कदम-दर-कदम क्रम में लगाओ, फिर खोजो।", ur: "ارے کو قدم بہ قدم ترتیب دیں، پھر تلاش کریں۔" },
    code: `import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        int[] a = {64, 25, 12, 22, 11, 90};
        System.out.println("Before: " + Arrays.toString(a));

        for (int pass = 0; pass < a.length - 1; pass++) {
            for (int i = 0; i < a.length - 1 - pass; i++) {
                if (a[i] > a[i + 1]) {          // swap the pair
                    int temp = a[i];
                    a[i] = a[i + 1];
                    a[i + 1] = temp;
                }
            }
            System.out.println("Pass " + (pass + 1) + ": " + Arrays.toString(a));
        }

        // Binary search works on a sorted array
        int find = 22, low = 0, high = a.length - 1, at = -1;
        while (low <= high) {
            int mid = (low + high) / 2;
            if (a[mid] == find) { at = mid; break; }
            if (a[mid] < find) low = mid + 1; else high = mid - 1;
        }
        System.out.println(find + " found at position " + at);
    }
}
`,
  },
  {
    id: "shopping_list",
    level: 3,
    input: true,
    title: { en: "Shopping list (ArrayList)", te: "షాపింగ్ జాబితా (ArrayList)", hi: "ख़रीदारी सूची (ArrayList)", ur: "خریداری کی فہرست (ArrayList)" },
    about: { en: "A list that grows: add items until you type done.", te: "పెరిగే జాబితా: done టైప్ చేసే వరకు జోడించండి.", hi: "बढ़ने वाली सूची: done लिखने तक चीज़ें जोड़ो।", ur: "بڑھنے والی فہرست: done لکھنے تک چیزیں شامل کریں۔" },
    code: `import java.util.ArrayList;
import java.util.Collections;
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        ArrayList<String> items = new ArrayList<>();
        System.out.println("Type items to buy. Type done to finish.");
        while (true) {
            System.out.print("Item: ");
            String item = sc.nextLine().trim();
            if (item.equalsIgnoreCase("done")) break;
            if (!item.isEmpty()) items.add(item);
        }
        Collections.sort(items);
        System.out.println("You need " + items.size() + " items:");
        for (int i = 0; i < items.size(); i++) {
            System.out.println((i + 1) + ". " + items.get(i));
        }
    }
}
`,
  },
];
