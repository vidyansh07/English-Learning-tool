import { Empty, LinkButton } from "@/components/ui";
export default function NotFound() {
  return <Empty title="There is no lesson with this name" action={<LinkButton href="/path">Open the path</LinkButton>}>The link may be old, or a letter is missing.</Empty>;
}
