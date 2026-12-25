"use client";
import { StoryReader, useStoryVoice } from "@/components/games/memory/StoryReader";
import type { Story } from "@/content/schema";

export function Reader({ story }: { story: Pick<Story, "paragraphs" | "vocab"> }) {
  return <StoryReader story={story} voice={useStoryVoice(story)} />;
}
