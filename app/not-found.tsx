"use client";

import { BlockStack, Button, Card, Page, Text } from "@shopify/polaris";

/** Friendly 404 instead of Next's raw default screen (MASTER-AUDIT D5). */
export default function NotFound() {
  return (
    <Page narrowWidth title="Page not found">
      <Card>
        <BlockStack gap="300">
          <Text as="p" variant="bodyMd" tone="subdued">
            The page you were looking for does not exist or may have been moved.
          </Text>
          <BlockStack inlineAlign="start">
            <Button variant="primary" url="/">Back to handld</Button>
          </BlockStack>
        </BlockStack>
      </Card>
    </Page>
  );
}
