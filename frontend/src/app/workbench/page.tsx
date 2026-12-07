import React, { Suspense } from "react";
import { SqlWorkbenchClient } from "@/components/workbench/SqlWorkbenchClient";

export default function WorkbenchPage() {
  return (
    <Suspense
      fallback={
        <div className="editorial-panel p-8 text-center text-sm font-semibold text-roast-muted">
          Preparing SQL Workbench &amp; CodeMirror editor…
        </div>
      }
    >
      <SqlWorkbenchClient />
    </Suspense>
  );
}
