export function SetupScreen({ missing }: { missing: string[] }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Connect your Firebase project</h1>
      <p className="mt-2 text-muted">
        Copy <code>.env.example</code> to <code>.env.local</code>, fill in the values below, then
        restart <code>npm run dev</code>.
      </p>
      <ul className="card mt-6 divide-y divide-line">
        {missing.map((key) => (
          <li key={key} className="px-4 py-3 font-mono text-sm">
            {key}
          </li>
        ))}
      </ul>
    </main>
  );
}
