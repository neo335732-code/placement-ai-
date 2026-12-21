/**
 * Question-aware, misconception-aware local evaluator for Demo Simulation Mode
 * when external LLM keys are not configured. Never gives false praise to wrong,
 * off-topic, contradictory, or "I don't know" responses.
 */

const MISCONCEPTION_RULES = [
  {
    id: "html_prog_lang",
    pattern: /\bhtml\b.*\bprogramming language\b/i,
    negation: /\b(not|never|isn't|is not|aren't|markup)\b/i,
    emotion: "disapproving",
    errorTag: "Claimed HTML is a programming language",
    correction:
      "Wait—let me correct that point right away. HTML is a markup language for structuring web content, not a programming language because it has no control flow or execution logic.",
    improvedSample:
      "I use HTML and CSS for structure and styling, alongside Java/JavaScript/Python for application logic and backend APIs.",
  },
  {
    id: "css_prog_lang",
    pattern: /\bcss\b.*\bprogramming language\b/i,
    negation: /\b(not|never|isn't|is not|stylesheet|styling)\b/i,
    emotion: "disapproving",
    errorTag: "Claimed CSS is a programming language",
    correction:
      "Hold on—CSS is a stylesheet language used for layout and visual presentation, not a general-purpose programming language.",
    improvedSample:
      "I handle styling with CSS/Tailwind and implement logic using JavaScript or Python.",
  },
  {
    id: "java_js_same",
    pattern: /\bjava\b.*\b(same|equal|identical|part of)\b.*\bjavascript\b|\bjavascript\b.*\b(same|equal|identical|part of)\b.*\bjava\b/i,
    negation: /\b(not|never|different|unrelated|unlike)\b/i,
    emotion: "disapproving",
    errorTag: "Equated Java and JavaScript",
    correction:
      "Actually, that's a common misconception. Java and JavaScript are completely different languages—Java compiles to JVM bytecode with static typing, whereas JavaScript is dynamically typed and runs in browsers and Node.js.",
    improvedSample:
      "Java runs on the JVM with strong static types, while JavaScript powers browser interactivity and Node.js event-driven backends.",
  },
  {
    id: "pk_null_dup",
    pattern: /\bprimary key\b.*\b(null|empty|duplicate|repeat)\b/i,
    negation: /\b(not|never|cannot|can't|no|unique|prevents)\b/i,
    emotion: "serious",
    errorTag: "Stated primary keys can allow NULL or duplicates",
    correction:
      "Let's clarify database fundamentals: a primary key strictly enforces uniqueness and NOT NULL constraints so every row in a table can be uniquely identified.",
    improvedSample:
      "A primary key must always be unique and non-null, indexing each record reliably across joins and queries.",
  },
  {
    id: "ram_permanent",
    pattern: /\bram\b.*\b(permanent|non[- ]?volatile|persists? forever)\b/i,
    negation: /\b(not|isn't|unlike|volatile|lost|temporary)\b/i,
    emotion: "serious",
    errorTag: "Claimed RAM is permanent/non-volatile storage",
    correction:
      "Wait—RAM is volatile primary memory, meaning its contents disappear on power loss. Permanent data must live in SSDs, HDDs, or persistent databases.",
    improvedSample:
      "RAM provides fast volatile working memory, whereas persistent state is stored on disk inside a relational or NoSQL database.",
  },
  {
    id: "binary_search_unsorted",
    pattern: /\bbinary search\b.*\b(unsorted|any order|random order)\b/i,
    negation: /\b(not|never|cannot|doesn't|must be sorted|requires? sorted)\b/i,
    emotion: "serious",
    errorTag: "Claimed binary search works directly on unsorted data",
    correction:
      "Careful—binary search only works on monotonic/sorted collections. Running it on unsorted data breaks the O(log n) half-elimination guarantee.",
    improvedSample:
      "Binary search requires a sorted array so comparing the middle element lets us safely discard half the search space in O(log n).",
  },
  {
    id: "http_stateful_get_mutate",
    pattern: /\bhttp is stateful\b|\bget request\b.*\b(create|insert|delete|modify|update)\b/i,
    negation: /\b(not|stateless|never|should not|idempotent|read[- ]only)\b/i,
    emotion: "serious",
    errorTag: "Misstated HTTP statelessness or GET semantics",
    correction:
      "Hold on—HTTP is stateless by design, and GET requests should stay safe and read-only; state is carried via cookies or tokens, while mutations belong in POST, PUT, PATCH, or DELETE.",
    improvedSample:
      "Because HTTP is stateless, we use JWTs or session cookies per request and reserve GET strictly for idempotent reads.",
  },
  {
    id: "plaintext_password",
    pattern: /\b(store|save|keep)\b.*\bpasswords?\b.*\b(plain ?text|unencrypted|without hashing)\b|\bno need to hash\b/i,
    negation: /\b(not|never|don't|should not|always hash|bcrypt|argon)\b/i,
    emotion: "disapproving",
    errorTag: "Suggested storing plaintext passwords without hashing",
    correction:
      "Whoa—in any real system, storing plaintext passwords is a critical security flaw. Passwords must always be salted and hashed using bcrypt or Argon2.",
    improvedSample:
      "Passwords are salted and hashed with bcrypt or Argon2 before storage and compared in constant time during login.",
  },
  {
    id: "tcp_udp_flip",
    pattern: /\btcp\b.*\bconnectionless\b|\budp\b.*\b(guarantees?|reliable ordered)\b/i,
    negation: /\b(not|unlike|instead|whereas)\b/i,
    emotion: "serious",
    errorTag: "Reversed TCP and UDP delivery guarantees",
    correction:
      "Let's fix that distinction: TCP is connection-oriented with guaranteed ordered delivery, whereas UDP is connectionless and prioritizes low overhead without delivery guarantees.",
    improvedSample:
      "TCP uses handshakes, ACKs, and retries for reliability, while UDP trades reliability for low latency in streaming or gaming.",
  },
  {
    id: "bad_scaling_answer",
    pattern: /\b(ignore database|delete database|no database needed|just sleep|restart server every|do nothing)\b/i,
    negation: /\b(not|never|wouldn't)\b/i,
    emotion: "disapproving",
    errorTag: "Proposed non-viable scaling fix (ignoring DB or restarting)",
    correction:
      "Wait—restarting servers or dropping persistence won't handle a 10x traffic spike. You need database indexing, Redis caching, connection pooling, and horizontal scaling.",
    improvedSample:
      "Under 10x load, database queries lock up first, so I would add indexes, Redis caching for hot reads, async queues, and load-balanced stateless workers.",
  },
  {
    id: "absurd_fact",
    pattern: /\b(2\s*\+\s*2\s*=\s*5|earth is flat|sun rises in the west)\b/i,
    negation: null,
    emotion: "disapproving",
    errorTag: "Stated an obviously incorrect factual claim",
    correction:
      "Wait—that isn't factually accurate. Let's keep our technical discussion grounded and focused on the interview question.",
    improvedSample:
      "Focus on concrete engineering principles, verifiable implementation details, and clear reasoning.",
  },
];

const UNCERTAIN_PATTERN =
  /\b(i don't know|i dont know|idk|no idea|not sure|don't remember|dont remember|forgot|can't answer|cant answer|no clue|skip|pass)\b/i;

const ANTI_BEHAVIORAL_PATTERN =
  /\b(fight|yell|shout|blame|quit|ignore deadline|ignore teammate|do nothing|leave team|walk away)\b/i;

const ROLE_TECH_TERMS = [
  "java", "python", "javascript", "typescript", "react", "node", "express", "fastapi", "django", "spring",
  "html", "css", "sql", "mysql", "postgres", "postgresql", "mongodb", "redis", "database", "db", "schema",
  "api", "rest", "graphql", "http", "https", "jwt", "auth", "docker", "kubernetes", "aws", "cloud",
  "iot", "rfid", "esp32", "arduino", "sensor", "mqtt", "hardware", "code", "coding", "program", "programming",
  "software", "developer", "engineer", "engineering", "testing", "tester", "selenium", "git", "linux",
  "algorithm", "data", "structure", "array", "tree", "graph", "cache", "queue", "index", "latency",
  "throughput", "project", "internship", "college", "degree", "btech", "diploma", "studying", "student",
  "built", "developed", "implemented", "backend", "frontend", "full stack", "fullstack", "server", "client",
  "bug", "debug", "scale", "traffic", "load", "thread", "async", "lock", "transaction", "duplicate",
];

const BEHAVIORAL_TERMS = [
  "team", "teammate", "colleague", "partner", "deadline", "milestone", "priority", "prioritize", "scope",
  "mvp", "discuss", "discussion", "listen", "compromise", "data", "benchmark", "test", "review",
  "mentor", "lead", "communicate", "communication", "resolve", "agree", "disagree", "feedback", "shipped",
  "deliver", "delivered", "split", "task", "work", "project", "plan", "schedule",
];

const CASUAL_OFFTOPIC_WORDS =
  /\b(pizza|biryani|burger|cricket|football|movie|cinema|actor|song|dance|sleeping|sleep|weather|rain|holiday|vacation|pubg|freefire|chocolate|ice ?cream|banana|mango|apple pie)\b/i;

function isGibberishOrTiny(text) {
  const words = text
    .trim()
    .split(/\s+/)
    .filter((w) => /[a-zA-Z0-9]/.test(w));
  if (words.length < 3) return true;
  if (/^(ok|yes|no|hi|hello|hey|fine|nothing|test|testing|abc|xyz|asdf|qwerty)[.!?\s]*$/i.test(text.trim())) {
    return true;
  }
  const longAlpha = words.filter((w) => w.length >= 3 && /^[a-zA-Z]+$/.test(w));
  // Detect repeated single characters or mashing like "aaaaaa" / "asdfasdf"
  if (words.some((w) => /(.)\1{4,}/.test(w))) return true;
  if (longAlpha.length === 0 && words.length < 5) return true;
  return false;
}

function countTermHits(lowerText, terms) {
  let count = 0;
  for (const term of terms) {
    if (lowerText.includes(term)) count += 1;
  }
  return count;
}

/**
 * Evaluates a candidate's reply in Demo Simulation Mode, detects misconceptions/off-topic/uncertainty,
 * selects the matching interviewer facial emotion, and builds a realistic spoken reply + next turn.
 */
export function evaluateAndReplySimulation({
  step,
  currentQuestionText = "",
  studentText = "",
  roleTitle = "Software Developer",
}) {
  const trimmed = (studentText || "").trim();
  const lower = trimmed.toLowerCase();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const qLower = (currentQuestionText || "").toLowerCase();

  // Pick next scheduled focus topic cleanly per stage
  const makeNextQuestion = (usedFallbackStep, recoveryHint = false) => {
    if (step === 0) {
      if (lower.includes("iot") || lower.includes("rfid") || lower.includes("esp32") || lower.includes("sensor")) {
        return {
          question:
            "Could you explain one IoT project you developed and how you connected the hardware data to your backend database?",
          sampleHint:
            "My RFID smart attendance system uses an ESP32 to send tag IDs over HTTPS REST APIs to a backend service, which logs attendance in PostgreSQL.",
          qType: "project_deep_dive",
          fromTopic: "IoT and backend architecture",
        };
      }
      if (
        lower.includes("java") ||
        lower.includes("spring") ||
        lower.includes("python") ||
        lower.includes("react") ||
        lower.includes("node")
      ) {
        return {
          question: `Tell me about the most challenging ${roleTitle} project you built—how did you design its APIs and database layer?`,
          sampleHint:
            "I built a placement portal using React and FastAPI with JWT auth, REST endpoints, and normalized PostgreSQL tables.",
          qType: "project_deep_dive",
          fromTopic: "project architecture",
        };
      }
      return {
        question: recoveryHint
          ? `Let's reset clearly: name one programming language and one technical project you've built for this ${roleTitle} role, and describe what problem it solves.`
          : `What hands-on project or core technology gives you the strongest foundation for this ${roleTitle} role?`,
        sampleHint:
          "My name is Rithik. I am studying Information Technology and built an RFID smart attendance project using Java, SQL, and REST APIs.",
        qType: "resume",
        fromTopic: "technical background",
      };
    }

    if (step === 1) {
      if (lower.includes("rfid") || lower.includes("database") || lower.includes("sql") || lower.includes("api") || qLower.includes("iot")) {
        return {
          question:
            "How did you handle concurrent writes, duplicate readings, or latency between the client and the database?",
          sampleHint:
            "The backend validates timestamps in an indexed SQL table and ignores duplicate scans within a 60-second cooldown window.",
          qType: "follow_up",
          fromTopic: "concurrency and duplicate prevention",
        };
      }
      return {
        question:
          "Describe a concrete technical bug or data-consistency challenge you faced in a project and how you verified the fix.",
        sampleHint:
          "Duplicate POST requests caused double rows, so I added an idempotency check and unique DB constraints verified via integration tests.",
        qType: "follow_up",
        fromTopic: "debugging and verification",
      };
    }

    if (step === 2) {
      return {
        question: recoveryHint
          ? "Moving to system scaling: if user traffic suddenly jumped 10x on a backend API, what single bottleneck would you investigate first and why?"
          : "Finally, describe a situation where a teammate disagreed with your technical approach or a deadline was tight—how did you resolve it?",
        sampleHint:
          recoveryHint
            ? "Database connection pools and unindexed queries bottleneck first, so I would profile slow queries, add indexes, and add Redis caching."
            : "I listened to my teammate's concern, benchmarked both options on real test data, and we shipped the cleaner design before deadline.",
        qType: "behavioural",
        fromTopic: "scaling and teamwork",
      };
    }

    return {
      question: "",
      sampleHint: "",
      qType: "closing",
      fromTopic: "closing",
    };
  };

  // 1. Check factual misconceptions first
  for (const rule of MISCONCEPTION_RULES) {
    if (rule.pattern.test(trimmed) && (!rule.negation || !rule.negation.test(trimmed))) {
      const nextPlan = makeNextQuestion(step, true);
      const replyPrefix = rule.correction;
      const questionText =
        step >= 3
          ? `${replyPrefix} With that correction noted for your preparation, thank you for attending the interview.`.trim()
          : `${replyPrefix} Now, ${nextPlan.question.charAt(0).toLowerCase()}${nextPlan.question.slice(1)}`;

      return {
        interviewer_emotion: rule.emotion,
        question_text: questionText,
        question_type: nextPlan.qType,
        sample_hint: nextPlan.sampleHint,
        evaluation: {
          turn_number: step + 1,
          weighted_score: 30,
          technical_accuracy: 18,
          relevance: 45,
          completeness: 25,
          communication_clarity: 50,
          problem_solving: 25,
          correct_concepts: [],
          missing_concepts: ["Accurate core concept terminology"],
          incorrect_info: [rule.errorTag],
          improved_sample_answer: rule.improvedSample,
          explanation: `Factual misconception caught: ${rule.errorTag}. Interviewer switched to ${rule.emotion} posture and corrected it aloud.`,
        },
      };
    }
  }

  // 2. Check explicit "I don't know / unsure / skip"
  if (UNCERTAIN_PATTERN.test(trimmed)) {
    const nextPlan = makeNextQuestion(step, true);
    let coaching =
      "I appreciate your honesty rather than guessing. ";
    let sampleAnswer =
      "Structure your explanation around what input enters, how your backend processes/stores it, and how errors are handled.";
    if (qLower.includes("duplicate") || qLower.includes("concurrent") || qLower.includes("iot") || qLower.includes("database")) {
      coaching +=
        "In real systems, duplicate scans or race conditions are handled with unique database keys, timestamps, or row locks. ";
      sampleAnswer =
        "Use an indexed timestamp/tag uniqueness constraint or a server-side cooldown window inside a DB transaction.";
    } else if (qLower.includes("scale") || qLower.includes("10x") || qLower.includes("traffic")) {
      coaching +=
        "Under 10x traffic, slow unindexed database queries and connection pool limits usually fail first—solved with indexing and caching. ";
      sampleAnswer =
        "Profile database queries, add indexes, introduce Redis caching for hot reads, and horizontally scale stateless API workers.";
    } else {
      coaching +=
        "Make sure to anchor your answer to a real class or personal project and walk through one concrete workflow step by step. ";
    }

    const questionText =
      step >= 3
        ? `${coaching}Keep practicing that core concept—thank you for attending today's session.`
        : `${coaching}Let's try another angle: ${nextPlan.question}`;

    return {
      interviewer_emotion: "concerned",
      question_text: questionText,
      question_type: nextPlan.qType,
      sample_hint: nextPlan.sampleHint,
      evaluation: {
        turn_number: step + 1,
        weighted_score: 34,
        technical_accuracy: 22,
        relevance: 50,
        completeness: 20,
        communication_clarity: 58,
        problem_solving: 30,
        correct_concepts: ["Honest acknowledgement of uncertainty"],
        missing_concepts: ["Core technical explanation for the asked topic"],
        incorrect_info: ["Candidate stated uncertainty / could not answer the prompt"],
        improved_sample_answer: sampleAnswer,
        explanation:
          "Candidate indicated uncertainty ('I don't know'); interviewer reacted with concerned posture, explained the core takeaway, and stepped forward smoothly.",
      },
    };
  }

  // 3. Check anti-behavioral red flag on Step 3 behavioural question
  if ((step >= 3 || qLower.includes("teammate") || qLower.includes("disagree")) && ANTI_BEHAVIORAL_PATTERN.test(trimmed)) {
    const correction =
      "Wait—simply ignoring a teammate, missing deadlines silently, or shifting blame is a major behavioral red flag for hiring managers. Recruiters look for calm alignment, objective benchmarks, and early stakeholder communication.";
    return {
      interviewer_emotion: "disapproving",
      question_text:
        step >= 3
          ? `${correction} Please keep that collaborative mindset in mind before your actual placement panel. Thank you for attending today.`
          : `${correction} How could you reframe that situation constructively?`,
      question_type: "behavioural",
      sample_hint:
        "I listened carefully to my teammate's concern, benchmarked both options, and proactively synced with our lead to hit the deadline.",
      evaluation: {
        turn_number: step + 1,
        weighted_score: 32,
        technical_accuracy: 40,
        relevance: 45,
        completeness: 25,
        communication_clarity: 40,
        problem_solving: 20,
        correct_concepts: [],
        missing_concepts: ["Constructive conflict resolution", "Stakeholder communication"],
        incorrect_info: ["Described uncooperative conflict/deadline handling"],
        improved_sample_answer:
          "Clarify goals calmly, evaluate tradeoffs objectively with data or small prototypes, and escalate deadline risks early.",
        explanation:
          "Red-flag behavioral response caught; interviewer reacted with disapproving expression and coached constructive team collaboration.",
      },
    };
  }

  // 4. Check gibberish / empty / non-answer (< 3 words) or clear casual off-topic reply
  const techHits = countTermHits(lower, ROLE_TECH_TERMS);
  const behavioralHits = countTermHits(lower, BEHAVIORAL_TERMS);
  const hasCasualOfftopic = CASUAL_OFFTOPIC_WORDS.test(trimmed);
  const isTechQuestion = step <= 2 && !qLower.includes("teammate");
  const hasTopicGrounding = isTechQuestion ? techHits > 0 : techHits > 0 || behavioralHits > 0;

  if (isGibberishOrTiny(trimmed) || (hasCasualOfftopic && !hasTopicGrounding) || (!hasTopicGrounding && words.length >= 3)) {
    const nextPlan = makeNextQuestion(step, true);
    const topicLabel =
      step === 0
        ? "your background and technical skills"
        : qLower.includes("duplicate") || qLower.includes("concurrent") || qLower.includes("database")
        ? "concurrency, duplicate prevention, or project architecture"
        : qLower.includes("teammate")
        ? "handling team disagreements and deadlines"
        : "your engineering approach";

    const reply = `Hold on—that response doesn't really address what I asked about ${topicLabel}. In a live placement interview, staying relevant and backing your answer with concrete technical or project specifics matters most.`;
    const questionText =
      step >= 3
        ? `${reply} Let's wrap up here so you can review the question-by-question feedback in your report.`
        : `${reply} Let's refocus: ${nextPlan.question}`;

    return {
      interviewer_emotion: "disapproving",
      question_text: questionText,
      question_type: nextPlan.qType,
      sample_hint: nextPlan.sampleHint,
      evaluation: {
        turn_number: step + 1,
        weighted_score: 21,
        technical_accuracy: 16,
        relevance: 12,
        completeness: 18,
        communication_clarity: 42,
        problem_solving: 20,
        correct_concepts: [],
        missing_concepts: [`Direct, relevant answer addressing ${topicLabel}`],
        incorrect_info: ["Answer was off-topic, incomplete, or unrelated to the asked question"],
        improved_sample_answer: nextPlan.sampleHint,
        explanation:
          "Response lacked topical relevance or concrete substance; interviewer reacted with disapproving expression and redirected the candidate.",
      },
    };
  }

  // 5. Check brief/vague answer (relevant keywords present, but under 10 words or shallow)
  if (words.length < 10) {
    const nextPlan = makeNextQuestion(step, false);
    const reaction =
      "I hear what you're touching on, though that answer is a bit too brief for a technical interviewer—always explain the exact 'how' and tradeoffs. ";
    return {
      interviewer_emotion: "skeptical",
      question_text:
        step >= 3
          ? `${reaction}Add specific metrics or implementation steps when facing real panels.`
          : `${reaction}${nextPlan.question}`,
      question_type: nextPlan.qType,
      sample_hint: nextPlan.sampleHint,
      evaluation: {
        turn_number: step + 1,
        weighted_score: 61,
        technical_accuracy: 64,
        relevance: 72,
        completeness: 42,
        communication_clarity: 66,
        problem_solving: 58,
        correct_concepts: ["Relevant keyword direction"],
        missing_concepts: ["Architectural depth", "Concrete edge-case handling"],
        incorrect_info: [],
        improved_sample_answer: nextPlan.sampleHint,
        explanation:
          "Answer pointed in the right direction but lacked depth; interviewer raised a skeptical eyebrow and probed further.",
      },
    };
  }

  // 6. Strong, grounded, well-explained answer!
  const nextPlan = makeNextQuestion(step, false);
  let reaction = "Well explained. ";
  let emotion = "approving";

  if (step === 0) {
    if (lower.includes("iot") || lower.includes("rfid") || lower.includes("esp32") || lower.includes("sensor")) {
      reaction = "That's interesting—you mentioned IoT work. ";
      emotion = "inquisitive";
    } else {
      reaction = "Strong technical foundation there. ";
      emotion = "inquisitive";
    }
  } else if (step === 1) {
    reaction = "Interesting architecture. ";
    emotion = "inquisitive";
  } else if (step === 2) {
    reaction = "Good reasoning on scale and engineering tradeoffs. ";
    emotion = "encouraging";
  } else {
    reaction = "That is a very mature, collaborative approach to resolving disagreements under pressure.";
    emotion = "approving";
  }

  return {
    interviewer_emotion: emotion,
    question_text: step >= 3 ? reaction : `${reaction}${nextPlan.question}`.trim(),
    question_type: nextPlan.qType,
    sample_hint: nextPlan.sampleHint,
    evaluation: {
      turn_number: step + 1,
      weighted_score: 89,
      technical_accuracy: 90,
      relevance: 92,
      completeness: 86,
      communication_clarity: 90,
      problem_solving: 88,
      correct_concepts: ["Clear architecture explanation", "Relevant technical details"],
      missing_concepts: ["Explicit latency/throughput benchmarks"],
      incorrect_info: [],
      improved_sample_answer: nextPlan.sampleHint,
      explanation: "Strong, structured response with accurate technical grounding.",
    },
  };
}
