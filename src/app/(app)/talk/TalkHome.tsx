"use client";
import { Skeleton } from "@/components/ui";
import { useReady } from "@/store/store";
import { LastTalks } from "./LastTalks";
import { Doors, Posters } from "./Backstage";
import { StageNow } from "./StageNow";
import s from "./talk-home.module.css";

export function TalkHome() {
  const ready = useReady();
  return (
    <div className={s.home}>
      <h1 className="sr">Talk</h1>
      {ready ? <StageNow /> : <Skeleton h={620} />}
      <section><h2 className={s.head}>Speaking games</h2><Posters /></section>
      <section><h2 className={s.head}>Practise the real thing</h2><Doors /></section>
      <section>{ready ? <LastTalks /> : <Skeleton h={260} />}</section>
    </div>
  );
}
