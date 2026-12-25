import { Empty, LinkButton } from "@/components/ui";
export default function NotFound() {
  return <Empty title="There is no game with this name" action={<LinkButton href="/play">See all games</LinkButton>}>The link may be old, or a letter is missing.</Empty>;
}
