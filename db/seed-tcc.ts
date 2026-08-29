/**
 * Seed script — The Curated Collective demo data.
 *
 * Idempotent: re-running only inserts rows that don't already exist. Safe to
 * run multiple times. Cleans nothing.
 *
 *   npx tsx db/seed-tcc.ts
 *
 * Populates a realistic mix of change requests (submitted → completed) plus
 * comments and image attachments so the client dashboard looks lived-in for
 * a demo screenshot.
 */
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";

import { db } from "../lib/db";
import {
  attachments,
  auditLogs,
  changeRequests,
  comments,
  member,
  organization,
  user,
} from "./schema";

const ORG_SLUG = "the-curated-collective";
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000);
const daysAgo = (d: number) => hoursAgo(d * 24);

type Req = {
  id: string;
  title: string;
  description: string;
  type: "bug" | "content" | "design" | "new_feature" | "other";
  priority: "low" | "medium" | "high" | "urgent";
  status:
    | "submitted"
    | "acknowledged"
    | "in_progress"
    | "in_review"
    | "completed"
    | "on_hold"
    | "rejected";
  createdDaysAgo: number;
  updatedHoursAgo?: number;
  targetSection?: string;
  referenceUrl?: string;
  comments?: { author: "team" | "client"; body: string; hoursAgo: number }[];
  attachments?: { fileName: string; fileUrl: string; fileType: string; fileSize: number }[];
};

const REQUESTS: Req[] = [
  {
    id: "tcc-req-01",
    title: "Update homepage hero video for the Diwali drop",
    description:
      "Please swap the current hero video with the new Diwali campaign film (attached). Keep the overlay copy the same for now — we may A/B test that next week.",
    type: "content",
    priority: "high",
    status: "in_progress",
    createdDaysAgo: 3,
    updatedHoursAgo: 6,
    targetSection: "Homepage hero",
    referenceUrl: "https://thecuratedcollective.in",
    comments: [
      { author: "team", body: "Got it — cutting the video down to 12s for the hero loop and pushing to staging by EOD.", hoursAgo: 20 },
      { author: "client", body: "Perfect, thank you! Also please make sure it loops seamlessly on Safari.", hoursAgo: 12 },
      { author: "team", body: "Confirmed loop on Safari 17. Preview link coming your way in ~2h.", hoursAgo: 6 },
    ],
    attachments: [
      {
        fileName: "diwali-hero-final.mp4",
        fileUrl: "https://images.unsplash.com/photo-1607083206869-4c7672e72a8a?w=1600",
        fileType: "video/mp4",
        fileSize: 8_421_337,
      },
      {
        fileName: "hero-poster-frame.jpg",
        fileUrl: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=1600",
        fileType: "image/jpeg",
        fileSize: 342_991,
      },
    ],
  },
  {
    id: "tcc-req-02",
    title: "Add 'Diwali Gift Guide' collection to homepage",
    description:
      "New curated collection for the festive season. Should sit between 'New Arrivals' and 'This Week's Obsession'. 8 SKUs, mixed price points, same card style as the rest of the home page.",
    type: "new_feature",
    priority: "urgent",
    status: "in_progress",
    createdDaysAgo: 4,
    updatedHoursAgo: 3,
    targetSection: "Homepage",
    comments: [
      { author: "client", body: "Sharing the SKU list in the attachment. Flag anything that's low-stock.", hoursAgo: 72 },
      { author: "team", body: "Two SKUs are down to <5 units — pinging you the list to confirm swaps.", hoursAgo: 48 },
    ],
    attachments: [
      {
        fileName: "diwali-gift-guide-skus.pdf",
        fileUrl: "https://images.unsplash.com/photo-1445205170230-053b83016050?w=1200",
        fileType: "application/pdf",
        fileSize: 128_842,
      },
    ],
  },
  {
    id: "tcc-req-03",
    title: "Cart drawer overlaps announcement bar on mobile Safari",
    description:
      "Reproduced on iPhone 14, iOS 17.4. The cart drawer opens under the announcement bar so users can't tap the close button. See screenshot.",
    type: "bug",
    priority: "high",
    status: "in_review",
    createdDaysAgo: 2,
    updatedHoursAgo: 4,
    targetSection: "Cart drawer",
    comments: [
      { author: "team", body: "Fix pushed to staging — z-index on the drawer bumped to 60 and safe-area inset added. Please verify on your device.", hoursAgo: 4 },
    ],
    attachments: [
      {
        fileName: "cart-overlap-iphone14.png",
        fileUrl: "https://images.unsplash.com/photo-1512499617640-c74ae3a79d37?w=1200",
        fileType: "image/png",
        fileSize: 512_034,
      },
    ],
  },
  {
    id: "tcc-req-04",
    title: "Swap hero promo code from 'SHIPPING' to 'DIWALI15'",
    description:
      "New festive promo. Free shipping code stays live in the footer but the hero banner should show 'USE CODE DIWALI15 FOR 15% OFF' until Nov 5.",
    type: "content",
    priority: "medium",
    status: "completed",
    createdDaysAgo: 8,
    updatedHoursAgo: 24 * 6,
    targetSection: "Announcement bar",
    comments: [
      { author: "team", body: "Live on production. Auto-reverts to SHIPPING code on Nov 6 via a scheduled Shopify script.", hoursAgo: 24 * 6 },
    ],
  },
  {
    id: "tcc-req-05",
    title: "Refresh product card typography (Bricolage Grotesque)",
    description:
      "Switch product name & price to Bricolage Grotesque per new brand guidelines. Keep body copy in Inter. Applies to PLP, PDP related products, and cart line items.",
    type: "design",
    priority: "medium",
    status: "completed",
    createdDaysAgo: 12,
    updatedHoursAgo: 24 * 10,
    targetSection: "Product cards (global)",
    attachments: [
      {
        fileName: "typography-guidelines-v2.pdf",
        fileUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200",
        fileType: "application/pdf",
        fileSize: 921_004,
      },
      {
        fileName: "before-after-cards.jpg",
        fileUrl: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1600",
        fileType: "image/jpeg",
        fileSize: 728_112,
      },
    ],
    comments: [
      { author: "team", body: "Rolled out across all templates. Cart line item spacing tightened up too for consistency.", hoursAgo: 24 * 10 },
    ],
  },
  {
    id: "tcc-req-06",
    title: "Add size guide drawer to every dress product page",
    description:
      "Collapsible size guide beneath the size selector. Should pull from a single metaobject so we can edit it in one place. Content in the attachment.",
    type: "new_feature",
    priority: "medium",
    status: "in_progress",
    createdDaysAgo: 5,
    updatedHoursAgo: 18,
    targetSection: "Product page — dresses",
    comments: [
      { author: "team", body: "Metaobject schema in place. Wiring up the drawer component tomorrow.", hoursAgo: 24 },
    ],
    attachments: [
      {
        fileName: "tcc-size-chart-womens.pdf",
        fileUrl: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200",
        fileType: "application/pdf",
        fileSize: 214_770,
      },
    ],
  },
  {
    id: "tcc-req-07",
    title: "Wire Klaviyo newsletter popup — 15s delay, once per session",
    description:
      "The popup should fire after 15 seconds on any page, only once per browser session, and offer the WELCOME10 code on successful signup. Connect to our 'Site Signups' Klaviyo list.",
    type: "new_feature",
    priority: "high",
    status: "acknowledged",
    createdDaysAgo: 1,
    updatedHoursAgo: 10,
    targetSection: "Global",
    comments: [
      { author: "team", body: "Confirmed. Kicking off with the design mock this afternoon, targeting Wed for staging.", hoursAgo: 10 },
    ],
  },
  {
    id: "tcc-req-08",
    title: "Testimonials carousel stutters on iPhone",
    description:
      "Autoplay feels choppy on the testimonials section on iPhone 13/14. Desktop is smooth. Might be the transition easing.",
    type: "bug",
    priority: "low",
    status: "on_hold",
    createdDaysAgo: 9,
    updatedHoursAgo: 24 * 4,
    targetSection: "Testimonials",
    comments: [
      { author: "team", body: "Parked while we prioritise the Diwali launch. Will pick up post-Nov 5.", hoursAgo: 24 * 4 },
    ],
  },
  {
    id: "tcc-req-09",
    title: "Refresh 'This Week's Obsession' — 4 new picks",
    description:
      "Rotate in these 4 SKUs for the coming week: Zerbini Emerald Set, Aara Ivory Co-ord, Noor Silk Dress, Rue Denim Jacket. Keep the current layout.",
    type: "content",
    priority: "high",
    status: "in_review",
    createdDaysAgo: 2,
    updatedHoursAgo: 8,
    targetSection: "Homepage — This Week's Obsession",
    comments: [
      { author: "team", body: "Staged. Please review the crop on the Noor Silk shot — happy to swap for a landscape hero if you'd prefer.", hoursAgo: 8 },
    ],
    attachments: [
      {
        fileName: "obsession-picks-preview.jpg",
        fileUrl: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1600",
        fileType: "image/jpeg",
        fileSize: 1_204_552,
      },
    ],
  },
  {
    id: "tcc-req-10",
    title: "Rewrite 'Our Philosophy' page copy",
    description:
      "New copy attached. Also swap the header image with the mood board shot from the last brand shoot.",
    type: "content",
    priority: "low",
    status: "completed",
    createdDaysAgo: 15,
    updatedHoursAgo: 24 * 12,
    targetSection: "Our Philosophy page",
    comments: [
      { author: "team", body: "Live. Meta description updated to match the new opening line for SEO.", hoursAgo: 24 * 12 },
    ],
    attachments: [
      {
        fileName: "philosophy-copy-final.docx",
        fileUrl: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1200",
        fileType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        fileSize: 42_310,
      },
    ],
  },
  {
    id: "tcc-req-11",
    title: "New 'For Him' landing page — layout & copy",
    description:
      "Draft a new landing page for the 'For Him' category. Same card grid as women's but with a different hero and a curator's note. Copy to follow.",
    type: "new_feature",
    priority: "medium",
    status: "submitted",
    createdDaysAgo: 0,
    updatedHoursAgo: 3,
    targetSection: "For Him landing",
  },
  {
    id: "tcc-req-12",
    title: "Add Instagram Reels grid to footer",
    description:
      "A 4-column grid of our latest Reels above the footer newsletter block. Tapping opens Instagram in a new tab.",
    type: "new_feature",
    priority: "low",
    status: "acknowledged",
    createdDaysAgo: 1,
    updatedHoursAgo: 20,
    targetSection: "Footer",
  },
  {
    id: "tcc-req-13",
    title: "Broken product image — Zerbini Emerald Set PDP",
    description:
      "The 3rd product image on the Zerbini Emerald Set PDP is loading as a broken thumbnail. Others load fine. Reproduced on Chrome + Safari.",
    type: "bug",
    priority: "urgent",
    status: "completed",
    createdDaysAgo: 6,
    updatedHoursAgo: 24 * 3,
    targetSection: "PDP — Zerbini Emerald Set",
    referenceUrl: "https://thecuratedcollective.in",
    comments: [
      { author: "team", body: "Image was mislinked in the Shopify media library. Reuploaded and confirmed live.", hoursAgo: 24 * 3 },
    ],
    attachments: [
      {
        fileName: "broken-thumb-repro.png",
        fileUrl: "https://images.unsplash.com/photo-1591348278863-a8fb3887e2aa?w=1200",
        fileType: "image/png",
        fileSize: 288_003,
      },
    ],
  },
];

async function main() {
  console.log("Seeding The Curated Collective demo data…\n");

  const [org] = await db.select().from(organization).where(eq(organization.slug, ORG_SLUG)).limit(1);
  if (!org) {
    console.error(`Org '${ORG_SLUG}' not found. Create it first.`);
    process.exit(1);
  }

  // Pick the first owner/admin of the org as the "team" side; also the fallback creator.
  const members = await db
    .select({ userId: member.userId, role: member.role, email: user.email })
    .from(member)
    .innerJoin(user, eq(member.userId, user.id))
    .where(eq(member.organizationId, org.id));

  if (!members.length) {
    console.error("Org has no members. Add at least one member before seeding.");
    process.exit(1);
  }

  // Team member = anyone with sayuj@swytch.studio if present, else the first member.
  // Client member = any other member, else fall back to the same user.
  const teamUserId =
    members.find((m) => m.email === "sayuj@swytch.studio")?.userId ??
    members.find((m) => m.role === "admin")?.userId ??
    members[0].userId;
  const clientUserId =
    members.find((m) => m.userId !== teamUserId)?.userId ?? teamUserId;

  console.log(`Org:    ${org.name} (${org.id})`);
  console.log(`Team:   ${members.find((m) => m.userId === teamUserId)?.email}`);
  console.log(`Client: ${members.find((m) => m.userId === clientUserId)?.email}\n`);

  let inserted = 0;
  let skipped = 0;

  for (const r of REQUESTS) {
    const existing = await db
      .select({ id: changeRequests.id })
      .from(changeRequests)
      .where(and(eq(changeRequests.id, r.id), eq(changeRequests.orgId, org.id)))
      .limit(1);
    if (existing[0]) {
      skipped++;
      continue;
    }

    const createdAt = daysAgo(r.createdDaysAgo);
    const updatedAt = r.updatedHoursAgo ? hoursAgo(r.updatedHoursAgo) : createdAt;
    const completedAt = r.status === "completed" ? updatedAt : null;
    const assignedTo = r.status === "submitted" ? null : teamUserId;

    await db.insert(changeRequests).values({
      id: r.id,
      orgId: org.id,
      storeId: null,
      createdBy: clientUserId,
      assignedTo,
      title: r.title,
      description: r.description,
      type: r.type,
      priority: r.priority,
      status: r.status,
      referenceUrl: r.referenceUrl ?? null,
      targetSection: r.targetSection ?? null,
      createdAt,
      updatedAt,
      completedAt,
    });

    await db.insert(auditLogs).values({
      id: randomUUID(),
      orgId: org.id,
      actorUserId: clientUserId,
      action: "request.create",
      entityType: "request",
      entityId: r.id,
      metadata: { title: r.title },
      createdAt,
    });

    if (r.comments?.length) {
      for (const c of r.comments) {
        await db.insert(comments).values({
          id: randomUUID(),
          changeRequestId: r.id,
          userId: c.author === "team" ? teamUserId : clientUserId,
          body: c.body,
          createdAt: hoursAgo(c.hoursAgo),
        });
      }
    }

    if (r.attachments?.length) {
      for (const a of r.attachments) {
        await db.insert(attachments).values({
          id: randomUUID(),
          changeRequestId: r.id,
          commentId: null,
          fileUrl: a.fileUrl,
          fileName: a.fileName,
          fileType: a.fileType,
          fileSize: a.fileSize,
          uploadedBy: clientUserId,
          createdAt,
        });
      }
    }

    inserted++;
    console.log(`  + ${r.id.padEnd(12)} [${r.status.padEnd(12)}] ${r.title}`);
  }

  console.log(`\nDone. Inserted ${inserted}, skipped ${skipped} (already existed).`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
