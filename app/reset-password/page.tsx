"use client";

import { Suspense, useState } from "react";
import { Banner, BlockStack, Box, Button, Card, InlineStack, Link, Page, Spinner, Text } from "@shopify/polaris";
import { useSearchParams } from "next/navigation";

import { PasswordField } from "@/components/password-field";
import { authClient } from "@/lib/auth-client";

function ResetInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const mismatch = confirm.length > 0 && password !== confirm;
  const tooShort = password.length > 0 && password.length < 8;
  const canSubmit = Boolean(token) && password.length >= 8 && password === confirm && !loading;

  async function onSubmit() {
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.resetPassword({ newPassword: password, token });
      if (res.error) {
        setError(res.error.message ?? "Couldn't reset the password — the link may have expired.");
        return;
      }
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't reset the password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Page narrowWidth>
      <Box paddingBlockStart="400">
        <BlockStack gap="400">
          <Text as="h1" variant="heading2xl" alignment="center">
            Choose a new password
          </Text>

          <Card>
            <BlockStack gap="400">
              {error && <Banner tone="critical">{error}</Banner>}
              {done ? (
                <>
                  <Banner tone="success" title="Password updated">
                    Your password has been changed. Sign in with your new password.
                  </Banner>
                  <InlineStack align="center">
                    <Link url="/sign-in">Go to sign in</Link>
                  </InlineStack>
                </>
              ) : !token ? (
                <>
                  <Banner tone="warning" title="Missing reset token">
                    This page needs to be opened from the reset link in your email.
                  </Banner>
                  <InlineStack align="center">
                    <Link url="/forgot-password">Request a new link</Link>
                  </InlineStack>
                </>
              ) : (
                <>
                  <PasswordField
                    label="New password"
                    value={password}
                    onChange={setPassword}
                    autoComplete="new-password"
                    helpText="At least 8 characters."
                  />
                  {tooShort && (
                    <Text as="p" variant="bodySm" tone="critical">
                      Password must be at least 8 characters.
                    </Text>
                  )}
                  <PasswordField
                    label="Confirm new password"
                    value={confirm}
                    onChange={setConfirm}
                    autoComplete="new-password"
                  />
                  {mismatch && (
                    <Text as="p" variant="bodySm" tone="critical">
                      Passwords do not match.
                    </Text>
                  )}
                  <Button
                    variant="primary"
                    size="large"
                    fullWidth
                    loading={loading}
                    disabled={!canSubmit}
                    onClick={onSubmit}
                  >
                    Update password
                  </Button>
                </>
              )}
            </BlockStack>
          </Card>
        </BlockStack>
      </Box>
    </Page>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <Page narrowWidth>
          <Spinner accessibilityLabel="Loading" />
        </Page>
      }
    >
      <ResetInner />
    </Suspense>
  );
}
