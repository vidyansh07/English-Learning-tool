import type { Metadata } from "next";
import { Empty, LinkButton } from "@/components/ui";
export const metadata: Metadata = { title: "Offline" };
export default function Page() { return <><h1 className="sr">Offline</h1><Empty title="This page is not saved on your device yet" action={<LinkButton href="/">Go to Today</LinkButton>}>Connect to the internet once to open it. Games, your path and the daily mix work offline.</Empty></>; }
