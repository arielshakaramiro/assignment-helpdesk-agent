export type Source = { faq_id: string; category: string; question: string; score: number };
export type Ticket = {
  ticket_id: string; employee_name: string; category: string;
  subject: string; status: string; last_update: string;
};
export type Faq = { faq_id: string; category: string; question: string; answer: string };
export type Step =
  | { step: "router"; intent: Intent; method: "rules" | "llm"; ms: number }
  | { step: "retrieval"; method: "faiss" | "tfidf"; ms: number; sources: Source[]; threshold?: number }
  | { step: "generation"; provider: string; model: string; ms: number }
  | { step: "tool"; name: string; args: { ticket_id: string | null }; result: Ticket | null; ms: number };
export type Intent = "faq" | "ticket_status" | "unknown";
export type ChatResult = {
  status: "success" | "not_found" | "no_answer" | "error";
  intent: Intent; answer: string; mode: "llm" | "offline" | "fallback";
  trace: Step[]; ms: number;
};
export type EvalResults = {
  routing: { total: number; correct: number; misses: { query: string; expected: string; got: string }[] };
  retrieval: {
    in_scope: number; hit_at_1: number; hit_at_3: number; answered_correctly: number;
    out_of_scope: number; refused: number; misses: { query: string; expected: string; got: string }[];
  };
};
