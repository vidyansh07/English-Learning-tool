import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { CLIENTS } from "./data";
import { WaitingRoom } from "./WaitingRoom";

export const metadata: Metadata = { title: "Practice clients" };

export default function Page() {
  return (
    <>
      <PageHead title="The waiting room" back={{ href: "/talk", label: "Talk" }}>{CLIENTS.length} clients want to speak with you. We invented all of them for practice, so nothing you say here can cost you a real one.</PageHead>
      <WaitingRoom clients={CLIENTS} />
    </>
  );
}
