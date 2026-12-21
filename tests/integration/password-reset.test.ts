// Linki do resetu hasła na prawdziwym Postgresie (DATABASE_URL musi wskazywać bazę testową).
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { consumeResetToken, findValidResetToken, hashResetToken, issueResetToken, RESET_MAX_PER_HOUR, RESET_TOKEN_TTL_MS } from "@/lib/password-reset";

const run = process.env.DATABASE_URL?.includes("test") ? describe : describe.skip;
const DOMAIN = "@pwreset.test";

run("reset hasła (baza)", () => {
  let userId: string;
  beforeEach(async () => {
    await db.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    userId = (await db.user.create({ data: { email: `ania${DOMAIN}`, name: "Ania", passwordHash: "stary" } })).id;
  });
  afterAll(async () => {
    await db.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    await db.$disconnect();
  });

  it("w bazie zostaje tylko skrót tokenu", async () => {
    const token = (await issueResetToken(userId))!;
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const rows = await db.passwordResetToken.findMany({ where: { userId } });
    expect(rows).toHaveLength(1);
    expect(rows[0].tokenHash).toBe(hashResetToken(token));
    expect(rows[0].tokenHash).not.toContain(token);
  });

  it("token ustawia hasło, podbija wersję sesji i działa tylko raz", async () => {
    const token = (await issueResetToken(userId))!;
    const other = (await issueResetToken(userId))!;
    expect(await findValidResetToken(token)).not.toBeNull();
    const user = await consumeResetToken(token, "nowy");
    expect(user).toMatchObject({ id: userId, sessionVersion: 1 });
    expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).passwordHash).toBe("nowy");
    expect(await consumeResetToken(token, "jeszcze-inny")).toBeNull();
    expect(await findValidResetToken(token)).toBeNull();
    // pozostałe linki tego konta też przestają działać
    expect(await findValidResetToken(other)).toBeNull();
  });

  it("przeterminowany token nie działa", async () => {
    const past = new Date(Date.now() - RESET_TOKEN_TTL_MS - 1000);
    const token = (await issueResetToken(userId, past))!;
    expect(await findValidResetToken(token)).toBeNull();
    expect(await consumeResetToken(token, "nowy")).toBeNull();
  });

  it("nieznany lub pusty token nie działa", async () => {
    expect(await findValidResetToken("")).toBeNull();
    expect(await findValidResetToken("nie-ma-takiego")).toBeNull();
    expect(await findValidResetToken("x".repeat(500))).toBeNull();
  });

  it(`najwyżej ${RESET_MAX_PER_HOUR} linki na godzinę`, async () => {
    for (let i = 0; i < RESET_MAX_PER_HOUR; i++) expect(await issueResetToken(userId)).not.toBeNull();
    expect(await issueResetToken(userId)).toBeNull();
  });

  it("dwa równoległe użycia tego samego linku: wygrywa jedno", async () => {
    const token = (await issueResetToken(userId))!;
    const results = await Promise.all([consumeResetToken(token, "a"), consumeResetToken(token, "b")]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).sessionVersion).toBe(1);
  });
});
