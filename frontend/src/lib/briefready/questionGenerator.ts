import type {
  ClientQuestion,
  DecisionEvaluation,
  DecisionKey,
  VagueTermFlag,
} from "@/types";

const MAX_QUESTIONS = 5;

function formatStyleTerms(vagueFlags: VagueTermFlag[]): string[] {
  const terms: string[] = [];
  const seen = new Set<string>();
  for (const f of vagueFlags) {
    if (f.category === "style") {
      const low = f.term.toLowerCase();
      if (!seen.has(low)) {
        seen.add(low);
        terms.push(low);
      }
    }
  }
  return terms.slice(0, 3);
}

function humanJoin(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export function generateQuestions(
  originalRequest: string,
  decisions: DecisionEvaluation[],
  vagueFlags: VagueTermFlag[]
): ClientQuestion[] {
  const byKey = new Map<DecisionKey, DecisionEvaluation>(
    decisions.map((d) => [d.decision, d])
  );
  const candidates: Array<{ rank: number; q: ClientQuestion }> = [];
  const lowerReq = originalRequest.toLowerCase();

  const add = (
    rank: number,
    decision: DecisionKey,
    question: string,
    reason: string,
    targets: "missing" | "unclear"
  ) => {
    candidates.push({
      rank,
      q: {
        id: `q-${candidates.length + 1}`,
        priority: 0,
        decision,
        question,
        reason,
        targets_status: targets,
      },
    });
  };

  // 1. CONTENT (Text vs Images)
  const content = byKey.get("content")!;
  if (content.sub_parts) {
    const textPart = content.sub_parts.find((sp) => sp.sub_part === "text")!;
    const imgPart = content.sub_parts.find((sp) => sp.sub_part === "images")!;

    if (textPart.status !== "confirmed" && imgPart.status === "confirmed") {
      let q: string;
      if (/\bmenu\b/.test(lowerReq)) {
        q = "Who will write the page text and provide the menu items and prices?";
      } else if (/\b(products?|catalog|catalogue|shop|store)\b/.test(lowerReq)) {
        q = "Who will write the page text, product descriptions, and prices?";
      } else {
        q = "Who will write and provide all the page text and descriptions?";
      }
      add(
        10,
        "content",
        q,
        "Images/media are confirmed, but written text/copy is still unresolved.",
        textPart.status === "missing" ? "missing" : "unclear"
      );
    } else if (imgPart.status !== "confirmed" && textPart.status === "confirmed") {
      add(
        12,
        "content",
        "Who will provide the photos, logo, and any other images for the project?",
        "Written text is confirmed, but images/media ownership is unresolved.",
        imgPart.status === "missing" ? "missing" : "unclear"
      );
    } else if (textPart.status !== "confirmed" && imgPart.status !== "confirmed") {
      const target =
        textPart.status === "missing" && imgPart.status === "missing"
          ? "missing"
          : "unclear";
      add(
        11,
        "content",
        "Who will provide the page text and images (such as photos and your logo), and when will they be ready?",
        "Neither text/copy nor visual asset ownership is confirmed.",
        target
      );
    }
  }

  // 2. PAGES (P1)
  const pages = byKey.get("pages")!;
  if (pages.status === "missing") {
    add(
      8,
      "pages",
      "Which exact pages or screens do you need included (for example: Home, About, Services, Contact)?",
      "No specific pages were confirmed in the request.",
      "missing"
    );
  } else if (pages.status === "unclear" && pages.confirmed_points.length === 0) {
    add(
      18,
      "pages",
      "Can you confirm the exact list of pages or screens you want included?",
      "Page scope was mentioned vaguely or conditionally.",
      "unclear"
    );
  }

  // 3. FEATURES (P2)
  const features = byKey.get("features")!;
  if (features.status === "missing") {
    add(
      9,
      "features",
      "What key actions should visitors be able to do on the site (for example: fill a contact form, book appointments, or pay online)?",
      "No specific features or user actions were confirmed.",
      "missing"
    );
  } else if (features.status === "unclear" && features.confirmed_points.length === 0) {
    add(
      19,
      "features",
      "Which features are must-haves for launch versus optional for a later phase?",
      "Feature wording contains uncertainty or open-ended scope.",
      "unclear"
    );
  }

  // 4. DEADLINE (P4)
  const deadline = byKey.get("deadline")!;
  if (deadline.status === "missing") {
    add(
      20,
      "deadline",
      "What exact date would you like the project to go live, and is that date fixed?",
      "No launch deadline was provided.",
      "missing"
    );
  } else if (deadline.status === "unclear") {
    add(
      20,
      "deadline",
      "What exact date must the website be live, and is that date fixed?",
      "The requested timeline uses urgent or conditional wording rather than a firm date.",
      "unclear"
    );
  }

  // 5. DEFINITION OF DONE (P5)
  const dod = byKey.get("definition_of_done")!;
  if (dod.status !== "confirmed") {
    add(
      25,
      "definition_of_done",
      "What must be working for you to consider the project finished, and who gives final approval?",
      "Acceptance criteria and sign-off authority are not confirmed.",
      dod.status === "missing" ? "missing" : "unclear"
    );
  }

  // 6. LOOK AND FEEL
  const look = byKey.get("look_and_feel")!;
  const styleTerms = formatStyleTerms(vagueFlags);
  if (look.status === "unclear" && styleTerms.length > 0) {
    const joined = humanJoin(styleTerms);
    add(
      30,
      "look_and_feel",
      `Can you share two websites you like to explain what ${joined} mean to you?`,
      `Subjective style term(s) (${joined}) need concrete visual references.`,
      "unclear"
    );
  } else if (look.status === "missing") {
    add(
      55,
      "look_and_feel",
      "Do you have brand colours, a style guide, or two reference websites whose look you like?",
      "No visual direction or references were shared.",
      "missing"
    );
  }

  // 7. HOSTING & HANDOVER
  const hosting = byKey.get("hosting_and_handover")!;
  if (hosting.status !== "confirmed") {
    add(
      35,
      "hosting_and_handover",
      "Do you already have a domain and hosting?",
      "Domain, hosting, and handover ownership are not yet confirmed.",
      hosting.status === "missing" ? "missing" : "unclear"
    );
  }

  // 8. BUDGET
  const budget = byKey.get("budget")!;
  if (budget.status !== "confirmed") {
    add(
      budget.status === "unclear" ? 45 : 50,
      "budget",
      "What budget range have you allocated for this project?",
      "No concrete budget figure or range was confirmed.",
      budget.status === "missing" ? "missing" : "unclear"
    );
  }

  // 9. PROJECT GOAL
  const goal = byKey.get("project_goal")!;
  if (goal.status !== "confirmed") {
    add(
      60,
      "project_goal",
      "What is the main outcome you want this project to achieve for your business?",
      "No explicit business objective was confirmed.",
      goal.status === "missing" ? "missing" : "unclear"
    );
  }

  candidates.sort((a, b) => a.rank - b.rank);
  return candidates.slice(0, MAX_QUESTIONS).map((item, idx) => ({
    ...item.q,
    id: `q-${idx + 1}`,
    priority: idx + 1,
  }));
}
