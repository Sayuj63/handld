"use client";

// Client because Polaris components require the browser React runtime.
import { Page, Spinner } from "@shopify/polaris";

/** Segment-level loading skeleton for all authenticated pages. */
export default function AppLoading() {
  return (
    <Page>
      <div style={{ display: "grid", placeItems: "center", padding: "48px 0" }}>
        <Spinner accessibilityLabel="Loading" />
      </div>
    </Page>
  );
}
