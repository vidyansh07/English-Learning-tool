import { beforeEach, describe, expect, it, vi } from "vitest";

/** A tiny Supabase stand-in: one table, optimistic updates, the same call shapes sync.ts uses. */
interface Row { user_id: string; data: unknown; rev: number }
const cloud = { rows: new Map<string, Row>(), user: "u1", beforeWrite: null as null | (() => void), fail: null as null | { message: string }, writes: 0 };
const copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: { getSession: async () => ({ data: { session: cloud.user ? { access_token: "t", user: { id: cloud.user, email: `${cloud.user}@test` } } : null } }), onAuthStateChange: () => ({}), signOut: async () => ({}) },
    from: () => ({
      select: () => ({ eq: (_: string, id: string) => ({ maybeSingle: async () => (cloud.fail ? { data: null, error: cloud.fail } : { data: cloud.rows.has(id) ? copy(cloud.rows.get(id)!) : null, error: null }) }) }),
      insert: async (r: Row) => { cloud.beforeWrite?.(); if (cloud.rows.has(r.user_id)) return { error: { code: "23505", message: "duplicate" } }; cloud.rows.set(r.user_id, copy(r)); cloud.writes++; return { error: null }; },
      update: (r: Partial<Row>) => ({ eq: (_a: string, id: string) => ({ eq: (_b: string, rev: number) => ({ select: async () => { cloud.beforeWrite?.(); const cur = cloud.rows.get(id)!; if (cur.rev !== rev) return { data: [], error: null }; cloud.rows.set(id, copy({ ...cur, ...r } as Row)); cloud.writes++; return { data: [{ rev: r.rev }], error: null }; } }) }) }),
    }),
  }),
}));

async function device(name: string) {
  const disk = new Map<string, string>();
  const storage = { getItem: (k: string) => disk.get(k) ?? null, setItem: (k: string, v: string) => void disk.set(k, v), removeItem: (k: string) => void disk.delete(k) };
  const on = () => vi.stubGlobal("localStorage", storage);
  on();
  vi.resetModules();
  const { useStore } = await import("@/store/store");
  const sync = await import("@/lib/sync");
  const { initialState } = await import("@/store/state");
  useStore.setState({ ...initialState(1, name), ready: true });
  const ex = (card: string) => ({ id: card, card, kind: "gap" as const, skill: "articles" as const, tag: "t", tagLabel: "T", level: 2, prompt: "", before: "", after: "", options: ["a", "an"], answer: "a" });
  return {
    answer: (card: string) => { on(); useStore.getState().answer(ex(card), { score: 1, ms: 1000 }, { game: "daily" }); },
    sync: async () => { on(); await sync.syncNow(); },
    cards: () => Object.keys(useStore.getState().cards).sort(),
    status: () => sync.useSync.getState(),
    resolve: async (c: "join" | "replace") => { on(); await sync.resolveOwner(c); },
  };
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://db.test"); vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
  vi.stubGlobal("navigator", { onLine: true });
  Object.assign(cloud, { rows: new Map(), user: "u1", beforeWrite: null, fail: null, writes: 0 });
});

describe("finding the public key", () => {
  it.each([["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", true], ["NEXT_PUBLIC_SUPABASE_ANON_KEY", true], ["SOMETHING_ELSE", false]])("%s → %s", async (name, works) => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", ""); vi.stubEnv(name, "public-key");
    vi.resetModules();
    expect((await import("@/lib/sync")).syncAvailable).toBe(works);
    vi.unstubAllEnvs();
  });
});

describe("sync between devices", () => {
  it("carries work both ways", async () => {
    const phone = await device("phone"), laptop = await device("laptop");
    phone.answer("a"); laptop.answer("b");
    await phone.sync(); await laptop.sync(); await phone.sync();
    expect(phone.cards()).toEqual(["a", "b"]);
    expect(laptop.cards()).toEqual(["a", "b"]);
    expect(phone.status().state).toBe("synced");
  });
  it("does not write when nothing changed", async () => {
    const phone = await device("phone");
    phone.answer("a");
    await phone.sync(); await phone.sync(); await phone.sync();
    expect(cloud.writes).toBe(1);
  });
  it("loses nothing when another device saves in the same second", async () => {
    const phone = await device("phone"), laptop = await device("laptop");
    phone.answer("a"); await phone.sync();
    laptop.answer("b"); await laptop.sync();
    phone.answer("c");
    // Between the phone's read and its write, the laptop's row moves on.
    cloud.beforeWrite = () => { cloud.beforeWrite = null; const r = cloud.rows.get("u1")!; const d = copy(r.data) as { cards: Record<string, unknown> }; d.cards.fromLaptop = { ...(d.cards.b as object) }; cloud.rows.set("u1", { ...r, data: d, rev: r.rev + 1 }); };
    await phone.sync();
    expect(phone.cards()).toEqual(["a", "b", "c", "fromLaptop"]);
    expect(Object.keys((cloud.rows.get("u1")!.data as { cards: object }).cards).sort()).toEqual(["a", "b", "c", "fromLaptop"]);
  });
  it("never mixes two people without asking", async () => {
    const shared = await device("shared");
    shared.answer("mine"); await shared.sync();
    cloud.user = "u2"; cloud.rows.set("u2", { user_id: "u2", rev: 1, data: { ...(copy(cloud.rows.get("u1")!.data) as object), cards: { theirs: { due: 1, s: 1, d: 1, reps: 1, lapses: 0, state: 1, steps: 0, last: 1 } } } });
    await shared.sync();
    expect(shared.status().state).toBe("other-account");
    expect(shared.cards()).toEqual(["mine"]);
    await shared.resolve("replace");
    expect(shared.cards()).toEqual(["theirs"]);
  });
  it("keeps local work and explains the problem when the table is missing", async () => {
    const phone = await device("phone");
    phone.answer("a");
    cloud.fail = { message: 'relation "public.progress" does not exist' };
    await phone.sync();
    expect(phone.status()).toMatchObject({ state: "error" });
    expect(phone.status().error).toMatch(/schema\.sql/);
    expect(phone.cards()).toEqual(["a"]);
  });
  it("will not overwrite an online copy it cannot read", async () => {
    const phone = await device("phone");
    phone.answer("a");
    cloud.rows.set("u1", { user_id: "u1", rev: 4, data: { v: 99 } });
    await phone.sync();
    expect(phone.status().state).toBe("error");
    expect(cloud.rows.get("u1")!.rev).toBe(4);
  });
});
