from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models import (
    CodingProblem,
    JobRole,
    PlacementCampaign,
    QuestionBankItem,
    User,
)


SEED_ROLES = [
    {
        "slug": "full-stack-developer",
        "title": "Full Stack Developer",
        "category": "Software Engineering",
        "description": "Design and build scalable end-to-end web systems spanning React/TypeScript UIs, REST/GraphQL APIs, relational databases, caching, and cloud deployments.",
        "required_skills": ["React", "TypeScript", "Node.js", "Python", "FastAPI", "PostgreSQL", "Docker", "System Design"],
    },
    {
        "slug": "frontend-developer",
        "title": "Frontend Developer",
        "category": "UI & Web Engineering",
        "description": "Craft high-FPS responsive interfaces, state management architectures, WebGL/motion interactions, accessibility, and Core Web Vitals optimization.",
        "required_skills": ["React", "JavaScript", "TypeScript", "Tailwind CSS", "HTML5/CSS3", "Three.js", "Performance"],
    },
    {
        "slug": "backend-developer",
        "title": "Backend Developer",
        "category": "Distributed Systems",
        "description": "Architect resilient APIs, authentication, database schemas, query optimization, message queues, and observability.",
        "required_skills": ["Python", "FastAPI", "PostgreSQL", "Redis", "REST API", "Authentication", "Microservices"],
    },
    {
        "slug": "java-developer",
        "title": "Java Developer",
        "category": "Enterprise Engineering",
        "description": "Develop high-reliability enterprise services with Core Java, JVM internals, Spring Boot, Hibernate/JPA, and multithreading.",
        "required_skills": ["Java", "Spring Boot", "OOP", "Collections", "Multithreading", "SQL", "REST API"],
    },
    {
        "slug": "python-developer",
        "title": "Python Developer",
        "category": "Application & Automation",
        "description": "Build fast APIs, data pipelines, async services, and clean testable Python applications.",
        "required_skills": ["Python", "FastAPI", "Django", "SQLAlchemy", "AsyncIO", "Pytest", "Data Structures"],
    },
    {
        "slug": "ai-ml-engineer",
        "title": "AI/ML Engineer",
        "category": "Artificial Intelligence",
        "description": "Train, fine-tune, evaluate, and deploy machine learning models, LLM RAG pipelines, and intelligent inference systems.",
        "required_skills": ["Python", "PyTorch", "Scikit-Learn", "NLP", "LLMs", "Vector Databases", "Linear Algebra"],
    },
    {
        "slug": "data-analyst",
        "title": "Data Analyst",
        "category": "Analytics & BI",
        "description": "Transform raw datasets into executive KPIs through SQL, statistical modeling, Python pandas, and visual storytelling.",
        "required_skills": ["SQL", "Python", "Pandas", "Power BI", "Statistics", "Data Visualization", "Excel"],
    },
    {
        "slug": "iot-engineer",
        "title": "IoT Engineer",
        "category": "Embedded & Edge Systems",
        "description": "Engineer microcontroller firmware, MQTT/BLE telemetry pipelines, edge analytics, and real-time hardware-cloud integration.",
        "required_skills": ["C", "ESP32", "MQTT", "Embedded Systems", "Python", "RTOS", "Sensors"],
    },
    {
        "slug": "software-tester",
        "title": "Software Tester",
        "category": "Quality Engineering",
        "description": "Guarantee product quality via automated end-to-end suites, API contract validation, CI test gates, and defect triage.",
        "required_skills": ["Selenium", "Playwright", "Pytest", "API Testing", "Java", "Python", "CI/CD"],
    },
    {
        "slug": "cloud-engineer",
        "title": "Cloud Engineer",
        "category": "Cloud & DevOps",
        "description": "Automate cloud infrastructure, containers, CI/CD pipelines, IAM least-privilege policies, and production monitoring.",
        "required_skills": ["AWS", "Docker", "Kubernetes", "Terraform", "Linux", "CI/CD", "Networking"],
    },
]

SEED_QUESTIONS = [
    ("REST vs GraphQL Tradeoffs", "When would you choose REST over GraphQL in a production web application, and how do you handle N+1 queries?", "Technical", "full-stack-developer", "General", "medium", ["HTTP caching", "Over-fetching", "DataLoader", "Schema coupling"], "REST excels at resource caching and simple CRUD via HTTP semantics, whereas GraphQL reduces round trips for complex nested client graphs. N+1 is solved via DataLoader batching."),
    ("React Reconciliation & Memoization", "Explain how React's Virtual DOM reconciliation works and when useMemo/useCallback actually improve performance.", "Technical", "frontend-developer", "ZOHO", "medium", ["Fiber tree", "Key stability", "Referential equality", "Profiling before optimizing"], "React diffs Fiber nodes using element type and keys. Memoization only pays off when preserving referential equality prevents expensive child re-renders."),
    ("Database Indexing & Query Plans", "How does a B-Tree index speed up PostgreSQL queries, and when can an index hurt write throughput?", "Technical", "backend-developer", "General", "medium", ["B-Tree height", "Composite index order", "Write amplification", "EXPLAIN ANALYZE"], "B-Trees enable O(log N) lookups and range scans, while each INSERT/UPDATE/DELETE must maintain index pages."),
    ("JVM Memory & Garbage Collection", "Describe Heap generations in the JVM and how G1GC minimizes stop-the-world pauses.", "Technical", "java-developer", "TCS", "medium", ["Eden/Survivor/Old", "Region-based collection", "Evacuation pauses", "Memory leaks"], "G1GC partitions the heap into equal regions and collects regions with the highest garbage ratio first to stay within pause-time goals."),
    ("Python GIL & Async Concurrency", "What is Python's Global Interpreter Lock, and how do asyncio and multiprocessing solve I/O vs CPU-bound workloads?", "Technical", "python-developer", "INFOSYS", "medium", ["GIL mutex", "Event loop cooperative multitasking", "Process isolation", "CPU vs I/O bound"], "asyncio multiplexes I/O on a single thread while multiprocessing bypasses the GIL across OS processes for CPU-heavy tasks."),
    ("Bias-Variance & Overfitting", "How do you diagnose high bias vs high variance in an ML pipeline, and what interventions address each?", "Technical", "ai-ml-engineer", "ACCENTURE", "medium", ["Learning curves", "Regularization", "Feature engineering", "Cross-validation"], "High bias shows poor train & val error (increase capacity/features); high variance shows a wide train-val gap (regularize, gather data, prune)."),
    ("SQL Window Functions", "Explain the difference between ROW_NUMBER(), RANK(), and DENSE_RANK() with a top-N-per-department example.", "Technical", "data-analyst", "COGNIZANT", "easy", ["PARTITION BY", "Tie handling", "CTE filtering"], "ROW_NUMBER assigns unique sequence numbers; RANK leaves gaps after ties; DENSE_RANK does not skip ranks."),
    ("MQTT QoS Levels in IoT", "Compare MQTT QoS 0, 1, and 2 in bandwidth-constrained ESP32 telemetry systems.", "Technical", "iot-engineer", "WIPRO", "medium", ["At most once", "At least once PUBACK", "Exactly once 4-way handshake", "Battery tradeoff"], "QoS 0 is fire-and-forget; QoS 1 guarantees delivery with potential duplicates; QoS 2 ensures exactly-once at higher latency/memory cost."),
    ("Test Pyramid & Flaky Tests", "How do you structure an automated testing pyramid and eliminate flaky end-to-end Playwright tests?", "Technical", "software-tester", "CAPGEMINI", "easy", ["Unit/Integration/E2E ratio", "Deterministic fixtures", "Auto-waiting vs sleeps"], "Keep fast unit tests as the base, contract/integration tests in the middle, and stabilize E2E tests via network isolation and explicit locators."),
    ("Docker Multi-Stage Builds & Kubernetes Readiness", "Why use multi-stage Dockerfiles, and how do liveness vs readiness probes differ in Kubernetes?", "Technical", "cloud-engineer", "ACCENTURE", "medium", ["Image size & attack surface", "Traffic routing vs container restart"], "Multi-stage builds drop build toolchains from final images; readiness removes pods from service endpoints while liveness restarts wedged containers."),
    ("Tell Me About a Failure & Recovery", "Describe a time a project or deployment broke close to a deadline. How did you diagnose, communicate, and prevent recurrence?", "Behavioural", "full-stack-developer", "General", "medium", ["STAR framework", "Root cause analysis", "Ownership", "Preventative guardrail"], "Structure with Situation, Task, Action (debugging + transparent communication), and Result (fix + automated check)."),
    ("Why Our Company & Career Trajectory", "What draws you to our engineering culture, and where do you aim to contribute in your first 90 days?", "HR", "full-stack-developer", "TCS", "easy", ["Company research", "Role alignment", "Learning mindset", "90-day impact"], "Connect your hands-on projects and engineering principles to the company's technology footprint and team needs."),
    ("Aptitude: Time, Speed & Relative Motion", "Two trains of lengths 140m and 160m travel in opposite directions at 54 km/h and 36 km/h. In how many seconds do they cross completely?", "Aptitude", "full-stack-developer", "TCS", "easy", ["Relative speed addition", "km/h to m/s conversion (5/18)", "Combined length 300m"], "Combined speed = 90 km/h = 25 m/s. Total distance = 300m. Time = 300 / 25 = 12 seconds."),
    ("Zoho Round 2 Pattern: Subarray Sum", "Given an integer array and target K, explain an O(N) algorithm to count subarrays whose sum equals K.", "Technical", "full-stack-developer", "ZOHO", "hard", ["Prefix sum", "HashMap frequency", "Negative numbers handling"], "Maintain running prefix sum and a map of prefix_sum counts; add freq[prefix_sum - K] at each step in O(N) time and space."),
    ("Infosys HR: Relocation & Upskilling", "Are you comfortable adapting to new technology stacks or relocating across delivery centers based on project demand?", "HR", "java-developer", "INFOSYS", "easy", ["Flexibility", "Continuous learning", "Team commitment"], "Express openness anchored in a genuine track record of picking up unfamiliar stacks quickly."),
    ("Wipro Technical: ACID Properties", "Explain Atomicity, Consistency, Isolation, and Durability with a banking transfer failure scenario.", "Technical", "backend-developer", "WIPRO", "easy", ["Rollback on crash", "Write-Ahead Log", "Isolation anomalies"], "WAL guarantees durability and atomicity; isolation locks or MVCC prevent dirty/phantom reads between concurrent transfers."),
    ("Cognizant Technical: OOP Polymorphism", "Differentiate compile-time method overloading from runtime method overriding with virtual dispatch.", "Technical", "java-developer", "COGNIZANT", "easy", ["Static vs dynamic binding", "vtable", "Covariant return types"], "Overloading resolves by signature at compile time; overriding resolves by actual runtime instance type."),
    ("Capgemini System Basics: HTTPS TLS Handshake", "Walk through what happens during an HTTPS TLS 1.3 handshake before the first HTTP byte is sent.", "Technical", "cloud-engineer", "CAPGEMINI", "medium", ["Asymmetric key exchange", "X.509 certificate verification", "Symmetric session key"], "Client and server negotiate ciphers, verify certificates, derive ephemeral Diffie-Hellman session keys, and encrypt subsequent HTTP traffic."),
]

SEED_CODING_PROBLEMS = [
    {
        "slug": "two-sum-indices",
        "title": "Two Sum Indices",
        "difficulty": "easy",
        "topic": "Arrays & Hashing",
        "company_tags": ["TCS", "ZOHO", "INFOSYS"],
        "description": "Read integer `n`, followed by `n` space-separated integers `nums`, and an integer `target` on the next line. Print the two 0-based indices `i j` (`i < j`) such that `nums[i] + nums[j] == target`.",
        "examples": [
            {"input": "4\n2 7 11 15\n9", "output": "0 1", "explanation": "nums[0] + nums[1] = 2 + 7 = 9."},
            {"input": "3\n3 2 4\n6", "output": "1 2", "explanation": "nums[1] + nums[2] = 2 + 4 = 6."},
        ],
        "constraints": ["2 <= n <= 10^5", "Exactly one valid pair exists", "Aim for O(n) time complexity"],
        "starter_code": {
            "python": "import sys\n\ndef solve():\n    data = sys.stdin.read().split()\n    if not data:\n        return\n    n = int(data[0])\n    nums = list(map(int, data[1:1+n]))\n    target = int(data[1+n])\n    seen = {}\n    for i, x in enumerate(nums):\n        if target - x in seen:\n            print(seen[target - x], i)\n            return\n        seen[x] = i\n\nsolve()\n",
            "javascript": "const fs = require('fs');\nconst data = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nif (data.length) {\n  const n = data[0];\n  const nums = data.slice(1, 1 + n);\n  const target = data[1 + n];\n  const seen = new Map();\n  for (let i = 0; i < n; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) {\n      console.log(seen.get(need) + ' ' + i);\n      break;\n    }\n    seen.set(nums[i], i);\n  }\n}\n",
            "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();\n        int target = sc.nextInt();\n        Map<Integer, Integer> seen = new HashMap<>();\n        for (int i = 0; i < n; i++) {\n            int need = target - nums[i];\n            if (seen.containsKey(need)) {\n                System.out.println(seen.get(need) + \" \" + i);\n                return;\n            }\n            seen.put(nums[i], i);\n        }\n    }\n}\n",
            "c": "#include <stdio.h>\n\nint main() {\n    int n;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    int nums[10005];\n    for (int i = 0; i < n; i++) scanf(\"%d\", &nums[i]);\n    int target;\n    scanf(\"%d\", &target);\n    for (int i = 0; i < n; i++) {\n        for (int j = i + 1; j < n; j++) {\n            if (nums[i] + nums[j] == target) {\n                printf(\"%d %d\\n\", i, j);\n                return 0;\n            }\n        }\n    }\n    return 0;\n}\n",
        },
        "test_cases": [
            {"input": "4\n2 7 11 15\n9", "expected_output": "0 1", "is_hidden": False},
            {"input": "3\n3 2 4\n6", "expected_output": "1 2", "is_hidden": False},
            {"input": "2\n3 3\n6", "expected_output": "0 1", "is_hidden": True},
        ],
    },
    {
        "slug": "valid-balanced-brackets",
        "title": "Valid Balanced Brackets",
        "difficulty": "easy",
        "topic": "Stacks & Strings",
        "company_tags": ["ZOHO", "WIPRO", "CAPGEMINI"],
        "description": "Given a single string `s` containing only `()[]{}`, print `VALID` if brackets close in the correct order and nesting, otherwise print `INVALID`.",
        "examples": [
            {"input": "{[()]}", "output": "VALID", "explanation": "All brackets properly nested."},
            {"input": "([)]", "output": "INVALID", "explanation": "Closing order mismatch."},
        ],
        "constraints": ["1 <= len(s) <= 10^4"],
        "starter_code": {
            "python": "import sys\ns = sys.stdin.read().strip()\npairs = {')': '(', ']': '[', '}': '{'}\nstack = []\nok = True\nfor ch in s:\n    if ch in '([{':\n        stack.append(ch)\n    elif not stack or stack.pop() != pairs.get(ch):\n        ok = False\n        break\nprint('VALID' if ok and not stack else 'INVALID')\n",
            "javascript": "const fs = require('fs');\nconst s = fs.readFileSync(0, 'utf8').trim();\nconst pairs = { ')': '(', ']': '[', '}': '{' };\nconst stack = [];\nlet ok = true;\nfor (const ch of s) {\n  if ('([{'.includes(ch)) stack.push(ch);\n  else if (!stack.length || stack.pop() !== pairs[ch]) { ok = false; break; }\n}\nconsole.log(ok && !stack.length ? 'VALID' : 'INVALID');\n",
            "java": "import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String s = sc.hasNext() ? sc.next() : \"\";\n        Deque<Character> st = new ArrayDeque<>();\n        boolean ok = true;\n        for (char ch : s.toCharArray()) {\n            if (ch == '(' || ch == '[' || ch == '{') st.push(ch);\n            else {\n                if (st.isEmpty()) { ok = false; break; }\n                char top = st.pop();\n                if ((ch == ')' && top != '(') || (ch == ']' && top != '[') || (ch == '}' && top != '{')) { ok = false; break; }\n            }\n        }\n        System.out.println((ok && st.isEmpty()) ? \"VALID\" : \"INVALID\");\n    }\n}\n",
            "c": "#include <stdio.h>\n#include <string.h>\nint main() {\n    char s[10005], st[10005];\n    if (scanf(\"%10000s\", s) != 1) return 0;\n    int top = -1, ok = 1;\n    for (int i = 0; s[i]; i++) {\n        char c = s[i];\n        if (c=='('||c=='['||c=='{') st[++top] = c;\n        else {\n            if (top < 0) { ok = 0; break; }\n            char p = st[top--];\n            if ((c==')'&&p!='(')||(c==']'&&p!='[')||(c=='}'&&p!='{')) { ok = 0; break; }\n        }\n    }\n    printf(\"%s\\n\", (ok && top == -1) ? \"VALID\" : \"INVALID\");\n    return 0;\n}\n",
        },
        "test_cases": [
            {"input": "{[()]}", "expected_output": "VALID", "is_hidden": False},
            {"input": "([)]", "expected_output": "INVALID", "is_hidden": False},
            {"input": "((()))[]{}", "expected_output": "VALID", "is_hidden": True},
        ],
    },
    {
        "slug": "maximum-subarray-kadane",
        "title": "Maximum Subarray Sum (Kadane)",
        "difficulty": "medium",
        "topic": "Dynamic Programming & Arrays",
        "company_tags": ["ZOHO", "ACCENTURE", "COGNIZANT"],
        "description": "Read integer `n` and `n` space-separated integers (may include negative values). Print the maximum sum of any contiguous non-empty subarray.",
        "examples": [
            {"input": "9\n-2 1 -3 4 -1 2 1 -5 4", "output": "6", "explanation": "Subarray [4, -1, 2, 1] gives 6."},
        ],
        "constraints": ["1 <= n <= 10^5", "O(n) time and O(1) space expected"],
        "starter_code": {
            "python": "import sys\ndata = list(map(int, sys.stdin.read().split()))\nif data:\n    n, nums = data[0], data[1:1+data[0]]\n    best = cur = nums[0]\n    for x in nums[1:]:\n        cur = max(x, cur + x)\n        best = max(best, cur)\n    print(best)\n",
            "javascript": "const fs = require('fs');\nconst d = fs.readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\nif (d.length) {\n  const nums = d.slice(1, 1 + d[0]);\n  let best = nums[0], cur = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    cur = Math.max(nums[i], cur + nums[i]);\n    best = Math.max(best, cur);\n  }\n  console.log(best);\n}\n",
            "java": "import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        long best = Long.MIN_VALUE, cur = 0;\n        for (int i = 0; i < n; i++) {\n            long x = sc.nextLong();\n            cur = (i == 0) ? x : Math.max(x, cur + x);\n            best = Math.max(best, cur);\n        }\n        System.out.println(best);\n    }\n}\n",
            "c": "#include <stdio.h>\nint main() {\n    int n; if (scanf(\"%d\", &n) != 1) return 0;\n    long long x, cur = 0, best = 0;\n    for (int i = 0; i < n; i++) {\n        scanf(\"%lld\", &x);\n        if (i == 0) { cur = best = x; }\n        else { cur = (x > cur + x) ? x : (cur + x); if (cur > best) best = cur; }\n    }\n    printf(\"%lld\\n\", best);\n    return 0;\n}\n",
        },
        "test_cases": [
            {"input": "9\n-2 1 -3 4 -1 2 1 -5 4", "expected_output": "6", "is_hidden": False},
            {"input": "4\n-5 -2 -9 -3", "expected_output": "-2", "is_hidden": True},
        ],
    },
]


def seed_initial_data(db: Session) -> None:
    if db.query(JobRole).count() == 0:
        for role_data in SEED_ROLES:
            db.add(JobRole(**role_data, is_custom=False))

    if db.query(QuestionBankItem).count() == 0:
        for title, qtext, cat, role_slug, comp, diff, concepts, sample in SEED_QUESTIONS:
            db.add(
                QuestionBankItem(
                    title=title,
                    question_text=qtext,
                    category=cat,
                    role_slug=role_slug,
                    company_tag=comp,
                    difficulty=diff,
                    key_concepts=concepts,
                    sample_answer=sample,
                    is_ai_generated=True,
                )
            )

    if db.query(CodingProblem).count() == 0:
        for prob in SEED_CODING_PROBLEMS:
            db.add(CodingProblem(**prob))

    if db.query(User).count() == 0:
        student = User(
            email="student@srit.edu",
            password_hash=hash_password("Student@123"),
            full_name="Aarav Karthik",
            role="student",
            college_name="SRIT Campus",
            department="Computer Science & Engineering",
            graduation_year=2027,
            cgpa=8.65,
            target_roles=["Full Stack Developer", "AI/ML Engineer"],
            bio="Final-year CSE student building full-stack React + FastAPI platforms and IoT telemetry systems.",
        )
        officer = User(
            email="officer@srit.edu",
            password_hash=hash_password("Officer@123"),
            full_name="Dr. Meenakshi Sundaram",
            role="officer",
            college_name="SRIT Campus",
            department="Training & Placement Cell",
            graduation_year=2027,
            cgpa=9.0,
        )
        admin = User(
            email="admin@srit.edu",
            password_hash=hash_password("Admin@123"),
            full_name="Platform Administrator",
            role="admin",
            college_name="SRIT Campus",
            department="System Operations",
            graduation_year=2027,
            cgpa=9.0,
        )
        db.add_all([student, officer, admin])
        db.flush()

        db.add(
            PlacementCampaign(
                title="2027 Placement Readiness Sprint — Full Stack & DSA",
                description="Campus-wide mock interview and coding benchmark ahead of Phase 1 placement drives.",
                target_department="Computer Science & Engineering",
                target_role="Full Stack Developer",
                company_focus="TCS / ZOHO / INFOSYS",
                created_by_id=officer.id,
            )
        )

    db.commit()
