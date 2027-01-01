import type { Stage } from "@/lib/stages";

export interface Card {
  id: string;
  role: string;
  company: string;
  stage: Stage;
  location: string | null;
  appliedOn: string | null;
}

export interface BoardState {
  /** The most recently changed first. */
  cards: Card[];
  /** All applications of each stage, including those without a card. */
  counts: Record<Stage, number>;
}

export interface Move {
  id: string;
  stage: Stage;
  today: string;
}

/** What the board will look like once the server has saved the move: the same rules as `moveApplication`. */
export function moveCard(state: BoardState, { id, stage, today }: Move): BoardState {
  const card = state.cards.find((c) => c.id === id);
  if (!card || card.stage === stage) return state;
  const moved = { ...card, stage, appliedOn: card.appliedOn ?? (stage === "applied" ? today : null) };
  return {
    cards: [moved, ...state.cards.filter((c) => c !== card)],
    counts: { ...state.counts, [card.stage]: state.counts[card.stage] - 1, [stage]: state.counts[stage] + 1 },
  };
}
