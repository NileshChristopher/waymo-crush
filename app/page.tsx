'use client'

import Game from '@/components/Game'

export default function Home() {
  return (
    <main className="min-h-screen bg-black flex flex-col items-center justify-center p-8">
      <div className="text-center mb-8">
        <h1 className="text-6xl font-bold mb-4 neon-text">
          WAYMO CRUSH
        </h1>
        <p className="text-xl text-cyan-400">
          Dodge the cats. Collect passengers. Survive 2 minutes.
        </p>
      </div>
      <Game />
    </main>
  )
}
