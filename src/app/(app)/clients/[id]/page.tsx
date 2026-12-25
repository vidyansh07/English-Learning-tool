import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CLIENTS } from "../data";
import { ClientPage } from "./ClientPage";

export const dynamicParams = false;
export const generateStaticParams = () => CLIENTS.map((c) => ({ id: c.persona.id }));
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `${CLIENTS.find((c) => c.persona.id === id)?.persona.name ?? "Client"}, practice client` };
}
export default async function Page({ params }: Props) {
  const { id } = await params, i = CLIENTS.findIndex((c) => c.persona.id === id);
  if (i < 0) notFound();
  const next = CLIENTS[(i + 1) % CLIENTS.length]!.persona;
  return <ClientPage client={CLIENTS[i]!} next={{ id: next.id, name: next.name, animal: next.animal }} />;
}
