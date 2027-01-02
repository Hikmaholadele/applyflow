import type { Metadata } from "next";
import { STAGES } from "@/lib/stages";
import { countByStage, listBoard } from "@/server/applications";
import { requireUser } from "@/server/auth";
import { ApplicationsHeader, NoApplications } from "../header";
import { Board } from "./board";

export const metadata: Metadata = { title: "Board" };

export default async function BoardPage() {
  const user = await requireUser();
  const [cards, counts] = await Promise.all([listBoard(user.id), countByStage(user.id)]);
  return (
    <>
      <ApplicationsHeader view="board" />
      {STAGES.every((stage) => counts[stage] === 0) ? <NoApplications /> : <Board cards={cards} counts={counts} />}
    </>
  );
}
