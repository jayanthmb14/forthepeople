/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Sends the browser only the message namespaces one part of the site needs.
//
// Every page used to serialise the whole dictionary (~400 KB, more in Hindi
// and Kannada) into its HTML and RSC payload, which made each page 0.6–1 MB
// and drove Vercel's ISR-write and transfer charges. A scope inside another
// one (a topic inside its district inside the site) sends only what the scopes
// around it have not sent; MoreMessages joins them. The lists are generated from
// the import graph (scripts/gen-client-namespaces.mjs) and a test fails when
// they are stale.
import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import { getMessages } from "next-intl/server";
import { CLIENT_NAMESPACES, type MessageScope } from "./client-namespaces";
import MoreMessages from "./MoreMessages";

export function pickNamespaces(messages: Record<string, unknown>, names: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const n of names) if (n in messages) out[n] = messages[n];
  return out;
}

export default async function ScopedMessages({
  scope,
  locale,
  children,
}: {
  scope: MessageScope;
  locale: string;
  children: React.ReactNode;
}) {
  const all = (await getMessages({ locale })) as Record<string, unknown>;
  const messages = pickNamespaces(all, CLIENT_NAMESPACES[scope]) as AbstractIntlMessages;
  if (scope !== "root") return <MoreMessages messages={messages}>{children}</MoreMessages>;
  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Kolkata">
      {children}
    </NextIntlClientProvider>
  );
}
