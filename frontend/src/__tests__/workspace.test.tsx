import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import type { AnalyzeResponse } from "@/types";

const MOCK_RESPONSE: AnalyzeResponse = {
  original_request:
    "Hi! We need a modern website for our bakery in Vashi. Home, Menu and Contact pages. Customers should be able to order on WhatsApp. We will send the photos. Need it ASAP, before Diwali if possible. Please keep it simple.",
  processing_mode: "rules_only",
  ai_status: {
    available: false,
    provider: "nvidia_nim",
    model: "nvidia/nemotron-3.5-lightning-30b-a3b",
    used_fallback: true,
    fallback_reason: "NVIDIA_API_KEY is not configured on the backend.",
    retry_count: 0,
  },
  privacy_notice: "Running in local Rules-Only mode — no external AI call.",
  prompt_injection_warning: false,
  prompt_injection_note: null,
  extracted_points: [],
  verification_results: [
    {
      point_index: 0,
      decision: "pages",
      sub_part: null,
      statement: "Home page",
      quote: "Home",
      suggested_interpretation: "",
      quote_verified: true,
      quote_start: 53,
      quote_end: 57,
      matched_quote_text: "Home",
      numbers_verified: true,
      dates_verified: true,
      assumption_check_passed: true,
      prompt_injection_detected: false,
      has_vague_or_conditional_language: false,
      vague_terms_found: [],
      unsupported_tokens: [],
      rejection_reason: null,
      status: "confirmed",
      evidence_note: "Verified verbatim quote.",
      retried: false,
    },
    {
      point_index: 1,
      decision: "deadline",
      sub_part: null,
      statement: "Before Diwali if possible",
      quote: "before Diwali if possible",
      suggested_interpretation: "",
      quote_verified: true,
      quote_start: 162,
      quote_end: 187,
      matched_quote_text: "before Diwali if possible",
      numbers_verified: true,
      dates_verified: true,
      assumption_check_passed: true,
      prompt_injection_detected: false,
      has_vague_or_conditional_language: true,
      vague_terms_found: ["if possible"],
      unsupported_tokens: [],
      rejection_reason: null,
      status: "unclear",
      evidence_note: "Conditional phrasing needs clarification.",
      retried: false,
    },
  ],
  confirmed_points: [],
  unclear_points: [],
  missing_decisions: ["definition_of_done", "hosting_and_handover", "budget"],
  decisions: [
    {
      decision: "pages",
      label: "Pages",
      priority: 1,
      is_priority_five: true,
      status: "confirmed",
      confirmed_points: ["Home page", "Menu page", "Contact page"],
      unclear_points: [],
      evidence_quotes: ["Home", "Menu", "Contact"],
      missing_note: null,
      sub_parts: null,
    },
    {
      decision: "content",
      label: "Content",
      priority: 3,
      is_priority_five: true,
      status: "unclear",
      confirmed_points: ["We will send the photos"],
      unclear_points: [],
      evidence_quotes: ["We will send the photos"],
      missing_note: "Missing content detail: Text & Copy.",
      sub_parts: [
        {
          sub_part: "text",
          label: "Text & Copy",
          status: "missing",
          confirmed_statements: [],
          unclear_statements: [],
          evidence_quotes: [],
          missing_note: "Who writes the page text is missing.",
        },
        {
          sub_part: "images",
          label: "Images & Media",
          status: "confirmed",
          confirmed_statements: ["We will send the photos"],
          unclear_statements: [],
          evidence_quotes: ["We will send the photos"],
          missing_note: null,
        },
      ],
    },
  ],
  vague_term_flags: [],
  highlights: [
    {
      start: 53,
      end: 57,
      text: "Home",
      status: "confirmed",
      decision: "pages",
      label: "Pages",
      reason: "Verified verbatim quote.",
    },
    {
      start: 162,
      end: 187,
      text: "before Diwali if possible",
      status: "unclear",
      decision: "deadline",
      label: "Deadline",
      reason: "Conditional phrasing needs clarification.",
    },
  ],
  brief: {
    project_overview: {
      key: "project_overview",
      label: "Project Overview",
      decision: "project_goal",
      status: "confirmed",
      value: "Website for our bakery in Vashi",
      supporting_quotes: ["website for our bakery in Vashi"],
      unclear_notes: [],
      is_edited: false,
      source: "client_confirmed",
    },
    confirmed_pages: {
      key: "confirmed_pages",
      label: "Confirmed Pages",
      decision: "pages",
      status: "confirmed",
      value: "Home page; Menu page; Contact page",
      supporting_quotes: ["Home", "Menu", "Contact"],
      unclear_notes: [],
      is_edited: false,
      source: "client_confirmed",
    },
    confirmed_features: {
      key: "confirmed_features",
      label: "Confirmed Features",
      decision: "features",
      status: "confirmed",
      value: "WhatsApp ordering",
      supporting_quotes: ["order on WhatsApp"],
      unclear_notes: [],
      is_edited: false,
      source: "client_confirmed",
    },
    content_requirements: {
      key: "content_requirements",
      label: "Content Requirements",
      decision: "content",
      status: "unclear",
      value: "Text & Copy: To be confirmed | Images & Media: We will send the photos",
      supporting_quotes: ["We will send the photos"],
      unclear_notes: ["Who writes the page text is missing."],
      is_edited: false,
      source: "client_confirmed",
    },
    project_goal: {
      key: "project_goal",
      label: "Project Goal",
      decision: "project_goal",
      status: "confirmed",
      value: "Website for our bakery in Vashi",
      supporting_quotes: ["website for our bakery in Vashi"],
      unclear_notes: [],
      is_edited: false,
      source: "client_confirmed",
    },
    design_direction: {
      key: "design_direction",
      label: "Design Direction",
      decision: "look_and_feel",
      status: "unclear",
      value: "To be confirmed",
      supporting_quotes: ["modern website"],
      unclear_notes: ["Modern website"],
      is_edited: false,
      source: "to_be_confirmed",
    },
    deadline: {
      key: "deadline",
      label: "Deadline",
      decision: "deadline",
      status: "unclear",
      value: "To be confirmed",
      supporting_quotes: ["before Diwali if possible"],
      unclear_notes: ["Before Diwali if possible"],
      is_edited: false,
      source: "to_be_confirmed",
    },
    definition_of_completion: {
      key: "definition_of_completion",
      label: "Definition of Completion",
      decision: "definition_of_done",
      status: "missing",
      value: "To be confirmed",
      supporting_quotes: [],
      unclear_notes: [],
      is_edited: false,
      source: "to_be_confirmed",
    },
    hosting_and_handover: {
      key: "hosting_and_handover",
      label: "Hosting and Handover",
      decision: "hosting_and_handover",
      status: "missing",
      value: "To be confirmed",
      supporting_quotes: [],
      unclear_notes: [],
      is_edited: false,
      source: "to_be_confirmed",
    },
    budget: {
      key: "budget",
      label: "Budget",
      decision: "budget",
      status: "missing",
      value: "To be confirmed",
      supporting_quotes: [],
      unclear_notes: [],
      is_edited: false,
      source: "to_be_confirmed",
    },
    fields: [],
  },
  deliverables_checklist: [
    {
      id: "del-1",
      label: "Home page",
      decision: "pages",
      quote: "Home",
      source_status: "confirmed",
    },
  ],
  client_questions: [
    {
      id: "q-1",
      priority: 1,
      decision: "content",
      question: "Who will write the page text and provide the menu items and prices?",
      reason: "Images are confirmed, text is missing.",
      targets_status: "missing",
    },
    {
      id: "q-2",
      priority: 2,
      decision: "deadline",
      question: "What exact date must the website be live, and is that date fixed?",
      reason: "Timeline wording is conditional.",
      targets_status: "unclear",
    },
  ],
  summary_counts: {
    confirmed_points: 5,
    unclear_points: 3,
    rejected_points: 0,
    confirmed_decisions: 3,
    unclear_decisions: 3,
    missing_decisions: 3,
  },
};
MOCK_RESPONSE.brief.fields = [
  MOCK_RESPONSE.brief.project_overview,
  MOCK_RESPONSE.brief.confirmed_pages,
  MOCK_RESPONSE.brief.confirmed_features,
  MOCK_RESPONSE.brief.content_requirements,
  MOCK_RESPONSE.brief.project_goal,
  MOCK_RESPONSE.brief.design_direction,
  MOCK_RESPONSE.brief.deadline,
  MOCK_RESPONSE.brief.definition_of_completion,
  MOCK_RESPONSE.brief.hosting_and_handover,
  MOCK_RESPONSE.brief.budget,
];

describe("BriefReady workspace", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: vi.fn().mockResolvedValue(undefined),
        readText: vi.fn().mockResolvedValue(MOCK_RESPONSE.original_request),
      },
      configurable: true,
    });
  });

  it("renders empty state, analyzes a request, allows editing with 'Edited by you' badge, and shows checklist & questions", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/api/health")) {
        return new Response(
          JSON.stringify({
            status: "ok",
            ai_configured: false,
            mode: "rules_only",
            model: "gemini-3.5-flash-lite",
            version: "1.0.0",
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify(MOCK_RESPONSE), { status: 200 });
    });

    const user = userEvent.setup();
    const writeTextSpy = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue(undefined);
    render(<HomePage />);

    // Heading & sidebar navigation
    expect(
      screen.getByText(/Let's clarify your next project\./i)
    ).toBeInTheDocument();
    expect(screen.getByText("Current Workspace")).toBeInTheDocument();
    expect(screen.getByText("How It Works")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();

    const textarea = screen.getByLabelText(/Client project request/i);
    await user.type(textarea, "Bakery website");
    await user.click(screen.getByRole("button", { name: /Analyse Request/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Editable Project Brief/i })
      ).toBeInTheDocument();
    });

    // Summary cards visible
    expect(screen.getByText("CONFIRMED")).toBeInTheDocument();
    expect(screen.getByText("UNCLEAR")).toBeInTheDocument();
    expect(screen.getByText("MISSING")).toBeInTheDocument();

    // Rules-only indicator visible
    expect(screen.getAllByText(/Rules-only mode/i).length).toBeGreaterThan(0);

    // Highlighted request renders confirmed & unclear phrases
    expect(screen.getByText("before Diwali if possible")).toBeInTheDocument();

    // Content sub-parts (Text & Copy, Images & Media) visible inside expanded decision card
    expect(screen.getByText("Text & Copy")).toBeInTheDocument();
    expect(screen.getByText("Images & Media")).toBeInTheDocument();

    // Deliverables section inside spec document & expanded Pages decision card
    expect(screen.getAllByText("Home page").length).toBeGreaterThanOrEqual(2);

    // Client questions displayed
    expect(
      screen.getByText(/Who will write the page text and provide the menu items and prices/i)
    ).toBeInTheDocument();

    // Edit the Deadline field and verify "Edited by you" marker appears
    const editButtons = screen.getAllByRole("button", { name: /^Edit$/i });
    await user.click(editButtons[5]); // Deadline field (Project Overview, Project Goal, Pages, Features, Content, Deadline)
    const editor = screen.getByLabelText(/Edit Deadline/i);
    await user.clear(editor);
    await user.type(editor, "15 November 2026 (client confirmed on call)");
    await user.click(screen.getByRole("button", { name: /Save edit/i }));

    expect(screen.getByText("Edited by you")).toBeInTheDocument();
    expect(
      screen.getByText("15 November 2026 (client confirmed on call)")
    ).toBeInTheDocument();

    // Copy All triggers clipboard & toast notification
    await user.click(screen.getByRole("button", { name: /Copy All/i }));
    expect(writeTextSpy).toHaveBeenCalled();
    expect(
      screen.getByText(/All 2 client questions copied to clipboard/i)
    ).toBeInTheDocument();

    // Sidebar navigation switches views cleanly
    await user.click(screen.getByRole("button", { name: /How It Works/i }));
    expect(
      screen.getByText(/AI suggests\. Evidence determines what is confirmed\./i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Settings/i }));
    expect(screen.getByText("Backend API Connection")).toBeInTheDocument();
  }, 15000);

  it("shows an error alert when the backend fails", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/api/health")) {
        return new Response(
          JSON.stringify({
            status: "ok",
            ai_configured: false,
            mode: "rules_only",
            model: "nvidia/nemotron-3.5-lightning-30b-a3b",
            version: "2.1.0",
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({ detail: "Rate limit exceeded. Please wait a moment." }),
        { status: 429 }
      );
    });

    const user = userEvent.setup();
    const writeTextSpy = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue(undefined);
    render(<HomePage />);
    await user.type(
      screen.getByLabelText(/Client project request/i),
      "Build a website"
    );
    await user.click(screen.getByRole("button", { name: /Analyse request/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
    expect(
      screen.getByText(/Rate limit exceeded/i)
    ).toBeInTheDocument();
  });
});
