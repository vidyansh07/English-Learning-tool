import type { Metadata } from "next";
import { ArticleChecker } from "@/components/library/ArticleChecker";
import { LibrarySearch } from "@/components/library/LibrarySearch";
import { Pile } from "@/components/library/Pile";
import { Saved } from "@/components/library/Saved";
import s from "@/components/library/library.module.css";

export const metadata: Metadata = { title: "Library", description: "Look up any word, rule, blueprint, phrase or piece of jargon, in English or Hindi." };

export default function LibraryPage() {
  return (
    <div className="stack">
      <h1>Library</h1>
      <LibrarySearch><div className={s.hub}><Pile /><div className={s.side}><Saved /><ArticleChecker /></div></div></LibrarySearch>
    </div>
  );
}
