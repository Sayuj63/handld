"use client";

import { BlockStack, Button, Card, Page, Text } from "@shopify/polaris";
import { useRouter } from "next/navigation";

import { signOut } from "@/lib/auth-client";

/**
 * Shown to signed-in users who belong to no organization (open signup,
 * pending invite, or revoked membership). Previously these users hit an
 * infinite spinner on /dashboard and a permanently-disabled Submit on
 * /dashboard/new with no explanation (MASTER-AUDIT P0-4).
 */
export function NoOrgState() {
  const router = useRouter();

  async function doSignOut() {
    await signOut();
    router.push("/sign-in");
    router.refresh();
  }

  return (
    <Page narrowWidth>
      <Card>
        <BlockStack gap="300" inlineAlign="center">
          <Text as="h2" variant="headingLg" alignment="center">
            You are not part of an organization yet
          </Text>
          <Text as="p" variant="bodyMd" tone="subdued" alignment="center">
            handld tracks change requests per client organization. Ask your
            agency to send you an invitation email, then open that link to join.
          </Text>
          <Button onClick={doSignOut}>Sign out</Button>
        </BlockStack>
      </Card>
    </Page>
  );
}
