import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { db } from "../lib/db";
import { organization, member, user, changeRequests } from "../db/schema";
import { eq } from "drizzle-orm";

async function main() {
  const orgs = await db.select().from(organization);
  console.log("ORGS:");
  for (const o of orgs) {
    console.log(`  ${o.slug} — ${o.name} (${o.id})`);
    const members = await db
      .select({ userId: member.userId, role: member.role, email: user.email, name: user.name })
      .from(member)
      .innerJoin(user, eq(member.userId, user.id))
      .where(eq(member.organizationId, o.id));
    for (const m of members) console.log(`      · ${m.role}: ${m.name} <${m.email}>`);
    const reqs = await db.select().from(changeRequests).where(eq(changeRequests.orgId, o.id));
    console.log(`      requests: ${reqs.length}`);
  }
  process.exit(0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
