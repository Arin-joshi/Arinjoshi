import PageLink from "@/components/site/PageLink";

export default function NotFound() {
  return (
    <main className="stop">
      <h1 className="page-title">Wrong side up</h1>
      <p className="lead">There&apos;s no page at this address. It may have moved, or the link has a typo.</p>
      <PageLink className="btn" href="/">
        Go to the portfolio
      </PageLink>
    </main>
  );
}
