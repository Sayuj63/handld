"use client";

import { BlockStack, Button, Card, Page, Text } from "@shopify/polaris";

/**
 * Route error boundary — previously any runtime error showed Next's raw
 * default screen inside the app shell (MASTER-AUDIT D5).
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Page narrowWidth title="Something went wrong">
      <Card>
        <BlockStack gap="300">
          <Text as="p" variant="bodyMd" tone="subdued">
            An unexpected error occurred. Nothing was lost — try again, and if
            it keeps happening, let us know what you were doing.
          </Text>
          {error.digest && (
            <Text as="p" variant="bodySm" tone="subdued">
              Reference: {error.digest}
            </Text>
          )}
          <BlockStack inlineAlign="start">
            <Button variant="primary" onClick={reset}>
              Try again
            </Button>
          </BlockStack>
        </BlockStack>
      </Card>
    </Page>
  );
}
