import { describe, expect, it } from "vitest";
import type { Profile } from "@/lib/generated/Profile";
import { EMPTY_PROFILE } from "@/components/match/profile-store";
import {
  activeSlot,
  addProfile,
  cleanName,
  MAX_PROFILES,
  newBook,
  parseBook,
  removeProfile,
  renameProfile,
  switchTo,
  uniqueName,
  updateActive,
} from "./profiles";

const sql: Profile = { ...EMPTY_PROFILE, skills: ["SQL"], industries: ["data-science"] };
const law: Profile = { ...EMPTY_PROFILE, industries: ["big-law"] };

describe("parseBook", () => {
  it("falls back to one empty slot for anything that is not a book", () => {
    for (const bad of [null, undefined, 3, "x", [], {}, { profiles: "no" }, { profiles: [] }]) {
      const book = parseBook(bad);
      expect(book.profiles).toHaveLength(1);
      expect(book.activeId).toBe("p1");
    }
  });

  it("keeps valid slots, repairs names and sanitises the profiles", () => {
    const book = parseBook({
      version: 1,
      activeId: "p2",
      profiles: [
        { id: "p1", name: "  Datos \n ", profile: sql },
        { id: "p2", name: 7, profile: { skills: ["x", 1], remote: "weird", industries: ["nope"] } },
        { id: "p2", name: "duplicate id", profile: sql },
        { id: "zz", name: "bad id", profile: sql },
      ],
    });
    expect(book.profiles.map((p) => p.name)).toEqual(["Datos", "Perfil 2"]);
    expect(book.activeId).toBe("p2");
    expect(book.profiles[1]?.profile).toEqual(EMPTY_PROFILE);
  });

  it("caps at three slots and repairs an unknown activeId", () => {
    const profiles = ["p1", "p2", "p3", "p1"].map((id) => ({ id, name: id, profile: sql }));
    const book = parseBook({ activeId: "nope", profiles });
    expect(book.profiles).toHaveLength(MAX_PROFILES);
    expect(book.activeId).toBe("p1");
  });
});

describe("book operations", () => {
  it("adds up to three profiles, activates the new one, and refuses a fourth", () => {
    let book = newBook(sql);
    book = addProfile(book, "Derecho", law)!;
    expect(book.activeId).toBe("p2");
    expect(activeSlot(book).profile).toEqual(law);
    book = addProfile(book, "", EMPTY_PROFILE)!;
    expect(book.profiles.map((p) => p.name)).toEqual(["Perfil 1", "Derecho", "Perfil 3"]);
    expect(addProfile(book, "Otro", sql)).toBeNull();
  });

  it("remembers edits in the active slot only, and switching does not mix slots", () => {
    let book = addProfile(newBook(sql), "Derecho", law)!;
    book = updateActive(book, { ...law, roles: ["asociado"] });
    book = switchTo(book, "p1");
    expect(activeSlot(book).profile).toEqual(sql);
    expect(book.profiles[1]?.profile.roles).toEqual(["asociado"]);
    expect(switchTo(book, "p9")).toBe(book);
  });

  it("renames with unique, clean names and ignores empty ones", () => {
    let book = addProfile(newBook(sql), "Derecho", law)!;
    book = renameProfile(book, "p2", "  perfil 1 ");
    expect(book.profiles[1]?.name).toBe("perfil 1 (2)");
    expect(renameProfile(book, "p2", "   ")).toBe(book);
    expect(cleanName("a".repeat(80))).toHaveLength(30);
    expect(uniqueName(book, "Derecho", "p9")).toBe("Derecho");
  });

  it("removes a slot, moves the active one, and keeps the last", () => {
    let book = addProfile(newBook(sql), "Derecho", law)!;
    book = removeProfile(book, "p2");
    expect(book.profiles.map((p) => p.id)).toEqual(["p1"]);
    expect(book.activeId).toBe("p1");
    expect(removeProfile(book, "p1")).toBe(book);
  });

  it("reuses a freed id", () => {
    let book = addProfile(addProfile(newBook(sql), "B", law)!, "C", law)!;
    book = removeProfile(book, "p2");
    book = addProfile(book, "D", sql)!;
    expect(book.profiles.map((p) => p.id)).toEqual(["p1", "p3", "p2"]);
  });
});
