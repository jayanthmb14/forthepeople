/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

"use client";
// ═══════════════════════════════════════════════════════════
// ForThePeople.in — Module-level Error Boundary
// Wraps any district module page to catch render errors.
// "Try again" clears the error, so React draws the children again.
// ═══════════════════════════════════════════════════════════
import { useTranslations } from "next-intl";
import React from "react";
import { RefreshCw, TriangleAlert } from "lucide-react";
import { IconChip, ToolbarButton } from "@/components/district/ui";

interface Props {
  children: React.ReactNode;
  moduleName?: string;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export default class ModuleErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Log to console; in production you could send to Sentry / Vercel analytics
    console.error(`[ModuleErrorBoundary] ${this.props.moduleName ?? "module"} crashed:`, error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <ModuleErrorFallback
        moduleName={this.props.moduleName}
        onRetry={() => this.setState({ hasError: false, errorMessage: "" })}
      />
    );
  }
}

/** The fallback card, as a function component so it can use translations. */
function ModuleErrorFallback({ moduleName, onRetry }: { moduleName?: string; onRetry: () => void }) {
  const t = useTranslations("errors");
  const tk = useTranslations("kit");
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="ftp-card ftp-hue-amber"
      style={{ margin: 24, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <IconChip icon={TriangleAlert} />
        <div>
          <p className="ftp-title">{moduleName ? t("sectionFailed", { name: moduleName }) : t("sectionFailedGeneric")}</p>
          <p className="ftp-body" style={{ color: "var(--ftp-text-2)", marginTop: 2 }}>
            {t("sectionFailedBody")}
          </p>
        </div>
      </div>
      <div>
        <ToolbarButton icon={RefreshCw} onClick={onRetry}>
          {tk("tryAgain")}
        </ToolbarButton>
      </div>
    </div>
  );
}
