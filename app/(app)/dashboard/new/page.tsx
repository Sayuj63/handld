"use client";

import { Suspense, useEffect, useState } from "react";
import { Page, Spinner } from "@shopify/polaris";
import { useSearchParams } from "next/navigation";

import { NoOrgState } from "@/components/no-org-state";
import { RequestForm } from "@/components/request-form";
import { api } from "@/lib/api-client";
import type { OrgLite } from "@/lib/types";

function NewRequestInner() {
  const searchParams = useSearchParams();
  const [orgs, setOrgs] = useState<OrgLite[] | null>(null);

  useEffect(() => {
    api<{ orgs: OrgLite[] }>("/api/orgs")
      .then((res) => setOrgs(res.orgs))
      .catch(() => setOrgs([]));
  }, []);

  if (!orgs) {
    return (
      <Page title="New request">
        <Spinner accessibilityLabel="Loading" />
      </Page>
    );
  }

  // Previously: org-less users saw a form whose Submit was permanently
  // disabled with no explanation of why.
  if (orgs.length === 0) {
    return <NoOrgState />;
  }

  return (
    <Page
      title="New change request"
      subtitle="One form — screenshots, references and all. We will take it from here."
      narrowWidth
    >
      <RequestForm orgs={orgs} initialOrgId={searchParams.get("orgId") ?? undefined} />
    </Page>
  );
}

export default function NewRequestPage() {
  return (
    // useSearchParams requires a Suspense boundary for static prerendering.
    <Suspense
      fallback={
        <Page title="New request">
          <Spinner accessibilityLabel="Loading" />
        </Page>
      }
    >
      <NewRequestInner />
    </Suspense>
  );
}
