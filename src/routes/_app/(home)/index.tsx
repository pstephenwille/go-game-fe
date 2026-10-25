import { createFileRoute } from '@tanstack/react-router'
import init, { greet } from 'hello-world-wasm'
import { useEffect } from 'react';

export const Route = createFileRoute('/_app/(home)/')({ component: Home })

function Home() {
  useEffect(() => {
      init().then(data=> greet())
  }, []);

  return (
    <div className="p-8">
      <h1 className="text-4xl font-bold">Welcome to TanStack Start</h1>
      <p className="mt-4 text-lg">
        Edit <code>src/routes/index.tsx</code> to get started.
      </p>
    </div>
  )
}``