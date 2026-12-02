"use client";

import { useState } from "react";
import {
  Banner,
  BlockStack,
  Box,
  Button,
  Card,
  InlineStack,
  Link,
  Page,
  Text,
  TextField,
} from "@shopify/polaris";

import { authClient } from "@/lib/auth-client";

/**
 * Request a password-reset email. Always shows a generic success message so
 * the endpoint cannot be used to enumerate registered addresses.
 */
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError(null);
    setLoading(true);
    try {
      const redirectTo = `${window.location.origin}/reset-password`;
      // better-auth 1.6 renamed forgetPassword -> requestPasswordReset.
      const res = await authClient.requestPasswordReset({ email, redirectTo });
      if (res.error) {
        setError(res.error.message ?? "Couldn't start the reset");
        return;
      }
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't start the reset");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Page narrowWidth>
      <Box paddingBlockStart="400">
        <BlockStack gap="400">
          <BlockStack gap="100" inlineAlign="center">
            <Text as="h1" variant="heading2xl" alignment="center">
              Forgot your password?
            </Text>
          </BlockStack>

          <Card>
            <BlockStack gap="400">
              {error && <Banner tone="critical">{error}</Banner>}
              {sent ? (
                <>
                  <Banner tone="success" title="Check your inbox">
                    If an account exists for {email}, a reset link is on its way.
                    It expires in 1 hour.
                  </Banner>
                  <InlineStack align="center">
                    <Link url="/sign-in">Back to sign in</Link>
                  </InlineStack>
                </>
              ) : (
                <>
                  <Text as="p" variant="bodyMd" tone="subdued">
                    Enter the email you signed up with and we will send you a
                    secure link to choose a new password.
                  </Text>
                  <TextField
                    label="Email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={setEmail}
                    placeholder="you@yourstore.com"
                  />
                  <Button
                    variant="primary"
                    size="large"
                    fullWidth
                    loading={loading}
                    disabled={!email.trim()}
                    onClick={onSubmit}
                  >
                    Send reset link
                  </Button>
                  <InlineStack align="center">
                    <Link url="/sign-in">Back to sign in</Link>
                  </InlineStack>
                </>
              )}
            </BlockStack>
          </Card>
        </BlockStack>
      </Box>
    </Page>
  );
}
