"use client";

import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { startTransition, useEffect, useOptimistic, useRef, useState, type ReactNode } from "react";
import { FormMessage, StageDot, buttonStyles } from "@/components/ui";
import { formatDay, localToday } from "@/lib/format";
import { STAGES, STAGE_LABELS, isStage, type Stage } from "@/lib/stages";
import { moveAction } from "../actions";
import { moveCard, type BoardState, type Card } from "./move-card";

const NOT_SAVED = "The move could not be saved. Check your connection and try again.";

const moveButtonId = (id: string) => `move-${id}`;

// The library's spoken instructions are about dragging with the keyboard. Here every card has a "Move" button instead.
const silent = {
  announcements: {
    onDragStart: () => undefined,
    onDragOver: () => undefined,
    onDragEnd: () => undefined,
    onDragCancel: () => undefined,
  },
};

/**
 * Applications in a column per stage. Cards can be dragged with a mouse or,
 * after a long press, a finger. The "Move" button of a card does the same from
 * the keyboard or with single taps.
 */
export function Board(saved: BoardState) {
  const [{ cards, counts }, showMove] = useOptimistic(saved, moveCard);
  const [message, setMessage] = useState<{ error?: string; status?: string }>({});
  const [dragged, setDragged] = useState<Card | null>(null);
  const [choosing, setChoosing] = useState<Card | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const focusNext = useRef<string | null>(null);

  const sensors = useSensors(
    // The distance and the delay leave clicks, taps and scrolling alone.
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );

  useEffect(() => {
    // A card that changes columns is a new element, so the focus has to be put back on it.
    if (!focusNext.current) return;
    document.getElementById(moveButtonId(focusNext.current))?.focus();
    focusNext.current = null;
  }, [cards]);

  function move(card: Card, stage: Stage, keepFocus = false) {
    if (card.stage === stage) return;
    const today = localToday();
    setMessage({});
    startTransition(async () => {
      if (keepFocus) focusNext.current = card.id;
      showMove({ id: card.id, stage, today });
      let error: string | undefined;
      try {
        error = await moveAction(card.id, stage, today);
      } catch (e) {
        // Signed out in the meantime: let the redirect happen.
        unstable_rethrow(e);
        error = NOT_SAVED;
      }
      startTransition(() => {
        if (error && keepFocus) focusNext.current = card.id;
        setMessage(error ? { error } : { status: `${card.role} moved to ${STAGE_LABELS[stage]}.` });
      });
    });
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    setDragged(null);
    const card = cards.find((c) => c.id === active.id);
    if (card && isStage(over?.id)) move(card, over.id);
  }

  function choose(card: Card) {
    setChoosing(card);
    dialog.current?.showModal();
  }

  return (
    <div data-wide>
      <p role="status" className="sr-only">
        {message.status}
      </p>
      <div className={message.error && "mb-4"}>
        <FormMessage>{message.error}</FormMessage>
      </div>
      <DndContext
        id="board"
        sensors={sensors}
        collisionDetection={pointerWithin}
        accessibility={silent}
        onDragStart={({ active }) => setDragged(cards.find((c) => c.id === active.id) ?? null)}
        onDragCancel={() => setDragged(null)}
        onDragEnd={onDragEnd}
      >
        {/* relative: keeps the visually hidden texts of the cards inside the part that scrolls. */}
        <div role="region" aria-label="Board" tabIndex={0} className="relative flex gap-3 overflow-x-auto pb-3">
          {STAGES.map((stage) => (
            <Column key={stage} stage={stage} count={counts[stage]}>
              {cards
                .filter((card) => card.stage === stage)
                .map((card) => (
                  <DraggableCard key={card.id} card={card} onMove={() => choose(card)} />
                ))}
            </Column>
          ))}
        </div>
        {/* No drop animation: it would fly back to the old column while the card is already in the new one. */}
        <DragOverlay dropAnimation={null}>
          {dragged && (
            <div className="rounded-lg border border-accent bg-surface p-3 text-sm shadow-lg">
              <CardText card={dragged} title={dragged.role} />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <dialog
        ref={dialog}
        aria-labelledby="move-title"
        className="m-auto w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-surface p-5 text-fg backdrop:bg-black/50"
      >
        <h2 id="move-title" className="font-semibold wrap-anywhere">
          Move {choosing?.role} to
        </h2>
        <ul className="mt-3 space-y-1">
          {STAGES.map((stage) => (
            <li key={stage}>
              <button
                type="button"
                disabled={stage === choosing?.stage}
                className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm enabled:hover:bg-surface-2 disabled:text-muted"
                onClick={() => {
                  dialog.current?.close();
                  if (choosing) move(choosing, stage, true);
                }}
              >
                <StageDot stage={stage} />
                {STAGE_LABELS[stage]}
                {stage === choosing?.stage && " (current)"}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className={`${buttonStyles.secondary} mt-3 w-full`} onClick={() => dialog.current?.close()}>
          Cancel
        </button>
      </dialog>
    </div>
  );
}

function Column({ stage, count, children }: { stage: Stage; count: number; children: ReactNode[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const hidden = count - children.length;
  return (
    <section
      ref={setNodeRef}
      aria-labelledby={`stage-${stage}`}
      className={`flex min-h-64 w-60 shrink-0 flex-col rounded-xl border p-2 ${isOver ? "border-accent bg-surface-2" : "border-border bg-surface-2/50"}`}
    >
      <h2 id={`stage-${stage}`} className="flex items-center gap-2 px-1 pb-2 text-sm font-semibold">
        <StageDot stage={stage} />
        {STAGE_LABELS[stage]} <span className="font-normal text-muted">{count}</span>
      </h2>
      <ul aria-labelledby={`stage-${stage}`} className="space-y-2">
        {children}
      </ul>
      {hidden > 0 && (
        <Link href={`/applications?stage=${stage}`} className="mt-2 px-1 py-2 text-sm underline">
          Show all {count} in the list
        </Link>
      )}
    </section>
  );
}

function DraggableCard({ card, onMove }: { card: Card; onMove: () => void }) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: card.id });
  return (
    <li
      ref={setNodeRef}
      {...listeners}
      className={`relative cursor-grab touch-manipulation rounded-lg border border-border bg-surface p-3 text-sm select-none [-webkit-touch-callout:none] hover:border-field ${isDragging ? "opacity-40" : ""}`}
    >
      <CardText
        card={card}
        title={
          // The link covers the whole card.
          <Link href={`/applications/${card.id}?from=board`} draggable={false} className="after:absolute after:inset-0">
            {card.role}
          </Link>
        }
      />
      <button
        id={moveButtonId(card.id)}
        type="button"
        aria-haspopup="dialog"
        className="relative mt-2 inline-flex min-h-8 items-center rounded-md border border-field px-2.5 hover:bg-surface-2"
        onClick={onMove}
      >
        Move<span className="sr-only"> {card.role}</span>
      </button>
    </li>
  );
}

function CardText({ card, title }: { card: Card; title: ReactNode }) {
  const details = [card.location, card.appliedOn && `Applied ${formatDay(card.appliedOn)}`].filter(Boolean);
  return (
    <>
      <p className="font-medium wrap-anywhere">{title}</p>
      <p className="wrap-anywhere">{card.company}</p>
      {details.length > 0 && <p className="mt-1 text-muted wrap-anywhere">{details.join(" · ")}</p>}
    </>
  );
}
