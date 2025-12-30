'use client'

import { useEffect, useRef, useState } from 'react'

const GRID_SIZE = 20
const CELL_SIZE = 30
const CANVAS_WIDTH = GRID_SIZE * CELL_SIZE
const CANVAS_HEIGHT = GRID_SIZE * CELL_SIZE
const GAME_DURATION = 120 // 2 minutes in seconds

// Maze layout: 0 = path, 1 = wall
const MAZE = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,1],
  [1,0,1,1,1,0,1,1,0,1,1,0,1,1,0,1,1,1,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,1,1,0,1,0,1,1,1,1,0,1,0,1,1,1,0,1],
  [1,0,0,0,0,0,1,0,0,1,1,0,0,1,0,0,0,0,0,1],
  [1,1,1,1,1,0,1,1,0,1,1,0,1,1,0,1,1,1,1,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,1,1,0,1,0,1,1,1,1,0,1,0,1,1,1,0,1],
  [1,0,0,0,1,0,1,0,0,0,0,0,0,1,0,1,0,0,0,1],
  [1,1,1,0,1,0,1,0,1,1,1,1,0,1,0,1,0,1,1,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,1,1,0,1,1,1,0,0,1,1,1,0,1,1,1,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,1,1,0,1,0,1,1,1,1,0,1,0,1,1,1,0,1],
  [1,0,0,0,1,0,1,0,0,1,1,0,0,1,0,1,0,0,0,1],
  [1,1,1,0,1,0,1,1,0,1,1,0,1,1,0,1,0,1,1,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,1,1,1,1,0,1,1,1,1,0,1,1,1,1,1,0,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
]

interface Position {
  x: number
  y: number
}

interface Cat {
  x: number
  y: number
  direction: 'up' | 'down' | 'left' | 'right'
  speed: number
}

export default function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [gameState, setGameState] = useState<'start' | 'playing' | 'win' | 'lose'>('start')
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION)
  const [score, setScore] = useState(0)
  const [level, setLevel] = useState(1)

  // Game entities
  const waymoRef = useRef<Position>({ x: 1, y: 1 })
  const directionRef = useRef<'up' | 'down' | 'left' | 'right'>('right')
  const catsRef = useRef<Cat[]>([])
  const passengersRef = useRef<Position[]>([])

  // Check if position is a path (not a wall)
  const isPath = (x: number, y: number): boolean => {
    const gridX = Math.round(x)
    const gridY = Math.round(y)
    if (gridX < 0 || gridX >= GRID_SIZE || gridY < 0 || gridY >= GRID_SIZE) return false
    return MAZE[gridY][gridX] === 0
  }

  // Initialize game
  const initGame = () => {
    // Reset Waymo position
    waymoRef.current = { x: 1, y: 1 }
    directionRef.current = 'right'

    // Create passengers on all path cells
    const passengers: Position[] = []
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        if (MAZE[y][x] === 0 && !(x === 1 && y === 1)) {
          passengers.push({ x, y })
        }
      }
    }
    passengersRef.current = passengers

    // Create cats with patrol routes
    catsRef.current = createCats(level)

    setScore(0)
    setTimeLeft(GAME_DURATION)
    setGameState('playing')
  }

  const createCats = (level: number): Cat[] => {
    // Base speed increases with level (slightly slower than Waymo)
    const baseSpeed = 0.06 + (level * 0.01)

    // 4 cats starting in different positions
    const cats: Cat[] = [
      {
        x: 10,
        y: 9,
        direction: 'right' as const,
        speed: baseSpeed,
      },
      {
        x: 8,
        y: 9,
        direction: 'up' as const,
        speed: baseSpeed,
      },
      {
        x: 11,
        y: 11,
        direction: 'down' as const,
        speed: baseSpeed * 0.95,
      },
      {
        x: 9,
        y: 11,
        direction: 'left' as const,
        speed: baseSpeed * 0.9,
      },
    ]

    return cats
  }

  // Game loop
  useEffect(() => {
    if (gameState !== 'playing') return

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId: number
    let lastTime = 0

    const gameLoop = (timestamp: number) => {
      const deltaTime = timestamp - lastTime
      lastTime = timestamp

      // Clear canvas
      ctx.fillStyle = '#000000'
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

      // Draw maze
      drawMaze(ctx)

      // Draw passengers
      drawPassengers(ctx)

      // Update and draw cats
      updateCats(deltaTime)
      drawCats(ctx)

      // Update and draw Waymo
      updateWaymo(deltaTime)
      drawWaymo(ctx)

      // Check collisions
      checkCollisions()

      animationFrameId = requestAnimationFrame(gameLoop)
    }

    animationFrameId = requestAnimationFrame(gameLoop)

    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [gameState])

  // Timer
  useEffect(() => {
    if (gameState !== 'playing') return

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Check if all passengers collected
          if (passengersRef.current.length === 0) {
            setGameState('win')
          } else {
            setGameState('lose')
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [gameState])

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'playing') return

      switch (e.key) {
        case 'ArrowUp':
          directionRef.current = 'up'
          e.preventDefault()
          break
        case 'ArrowDown':
          directionRef.current = 'down'
          e.preventDefault()
          break
        case 'ArrowLeft':
          directionRef.current = 'left'
          e.preventDefault()
          break
        case 'ArrowRight':
          directionRef.current = 'right'
          e.preventDefault()
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [gameState])

  const drawMaze = (ctx: CanvasRenderingContext2D) => {
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        if (MAZE[y][x] === 1) {
          // Draw wall
          ctx.fillStyle = '#0055FF'
          ctx.strokeStyle = '#0088FF'
          ctx.lineWidth = 2
          ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE)
          ctx.strokeRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE)
        }
      }
    }
  }

  const drawWaymo = (ctx: CanvasRenderingContext2D) => {
    const waymo = waymoRef.current
    const centerX = waymo.x * CELL_SIZE + CELL_SIZE / 2
    const centerY = waymo.y * CELL_SIZE + CELL_SIZE / 2
    const size = CELL_SIZE - 8

    // Draw car body (white/light gray)
    ctx.fillStyle = '#E8E8E8'
    ctx.beginPath()
    ctx.roundRect(
      waymo.x * CELL_SIZE + 4,
      waymo.y * CELL_SIZE + 4,
      size,
      size,
      4
    )
    ctx.fill()

    // Draw windshield (darker blue-tinted)
    ctx.fillStyle = '#4A5568'
    ctx.beginPath()
    ctx.arc(centerX, centerY - 2, 6, 0, Math.PI * 2)
    ctx.fill()

    // Draw lidar sensor dome on top (black/dark gray)
    ctx.fillStyle = '#2D3748'
    ctx.beginPath()
    ctx.arc(centerX, centerY - 8, 4, 0, Math.PI * 2)
    ctx.fill()

    // Draw small blue accent (sensor indicator)
    ctx.fillStyle = '#00BFFF'
    ctx.beginPath()
    ctx.arc(centerX, centerY - 8, 2, 0, Math.PI * 2)
    ctx.fill()

    // Draw wheels (black circles)
    ctx.fillStyle = '#1A202C'
    // Front left wheel
    ctx.beginPath()
    ctx.arc(centerX - 6, centerY + 6, 2, 0, Math.PI * 2)
    ctx.fill()
    // Front right wheel
    ctx.beginPath()
    ctx.arc(centerX + 6, centerY + 6, 2, 0, Math.PI * 2)
    ctx.fill()
  }

  const drawCats = (ctx: CanvasRenderingContext2D) => {
    catsRef.current.forEach((cat) => {
      const centerX = cat.x * CELL_SIZE + CELL_SIZE / 2
      const centerY = cat.y * CELL_SIZE + CELL_SIZE / 2

      // Draw cat emoji
      ctx.font = `${CELL_SIZE - 4}px Arial`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('🐱', centerX, centerY)
    })
  }

  const drawPassengers = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#FFFF00'
    passengersRef.current.forEach((passenger) => {
      const centerX = passenger.x * CELL_SIZE + CELL_SIZE / 2
      const centerY = passenger.y * CELL_SIZE + CELL_SIZE / 2

      ctx.beginPath()
      ctx.arc(centerX, centerY, 4, 0, Math.PI * 2)
      ctx.fill()
    })
  }

  const updateWaymo = (deltaTime: number) => {
    const waymo = waymoRef.current
    const direction = directionRef.current
    const speed = 0.08

    let newX = waymo.x
    let newY = waymo.y

    switch (direction) {
      case 'up':
        newY = waymo.y - speed
        break
      case 'down':
        newY = waymo.y + speed
        break
      case 'left':
        newX = waymo.x - speed
        break
      case 'right':
        newX = waymo.x + speed
        break
    }

    // Only move if new position is a path
    if (isPath(newX, newY)) {
      waymoRef.current = { x: newX, y: newY }
    }
  }

  const updateCats = (deltaTime: number) => {
    const waymo = waymoRef.current

    catsRef.current.forEach((cat) => {
      // Calculate next position
      let nextX = cat.x
      let nextY = cat.y

      if (cat.direction === 'up') nextY -= cat.speed
      else if (cat.direction === 'down') nextY += cat.speed
      else if (cat.direction === 'left') nextX -= cat.speed
      else if (cat.direction === 'right') nextX += cat.speed

      // If blocked, pick new direction
      if (!isPath(nextX, nextY)) {
        const gridX = Math.round(cat.x)
        const gridY = Math.round(cat.y)

        // Get all possible directions
        const allDirs: ('up' | 'down' | 'left' | 'right')[] = []
        if (isPath(gridX, gridY - 1)) allDirs.push('up')
        if (isPath(gridX, gridY + 1)) allDirs.push('down')
        if (isPath(gridX - 1, gridY)) allDirs.push('left')
        if (isPath(gridX + 1, gridY)) allDirs.push('right')

        if (allDirs.length > 0) {
          // 75% chance to move toward player, 25% random
          if (Math.random() < 0.75 && allDirs.length > 1) {
            // Choose direction closer to player
            const dx = waymo.x - gridX
            const dy = waymo.y - gridY

            let bestDir = allDirs[0]
            let bestScore = -Infinity

            allDirs.forEach(dir => {
              let score = 0
              if (dir === 'up' && dy < 0) score = -dy
              else if (dir === 'down' && dy > 0) score = dy
              else if (dir === 'left' && dx < 0) score = -dx
              else if (dir === 'right' && dx > 0) score = dx

              if (score > bestScore) {
                bestScore = score
                bestDir = dir
              }
            })

            cat.direction = bestDir
          } else {
            // Random direction
            cat.direction = allDirs[Math.floor(Math.random() * allDirs.length)]
          }

          // Snap to grid when changing direction
          cat.x = gridX
          cat.y = gridY

          // Recalculate next position
          nextX = cat.x
          nextY = cat.y
          if (cat.direction === 'up') nextY -= cat.speed
          else if (cat.direction === 'down') nextY += cat.speed
          else if (cat.direction === 'left') nextX -= cat.speed
          else if (cat.direction === 'right') nextX += cat.speed
        }
      }

      // Move
      if (isPath(nextX, nextY)) {
        cat.x = nextX
        cat.y = nextY
      }
    })
  }

  const checkCollisions = () => {
    const waymo = waymoRef.current

    // Check cat collisions
    for (const cat of catsRef.current) {
      const distance = Math.sqrt(
        Math.pow(waymo.x - cat.x, 2) + Math.pow(waymo.y - cat.y, 2)
      )
      if (distance < 0.7) {
        setGameState('lose')
        return
      }
    }

    // Check passenger collection
    const waymoGridX = Math.round(waymo.x)
    const waymoGridY = Math.round(waymo.y)

    passengersRef.current = passengersRef.current.filter((passenger) => {
      if (passenger.x === waymoGridX && passenger.y === waymoGridY) {
        setScore((prev) => prev + 10)
        return false // Remove passenger
      }
      return true
    })

    // Check win condition
    if (passengersRef.current.length === 0 && timeLeft > 0) {
      setGameState('win')
    }
  }

  const handleNextLevel = () => {
    setLevel((prev) => prev + 1)
    initGame()
  }

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Game Stats */}
      <div className="flex gap-8 text-xl font-mono">
        <div className="text-cyan-400">
          Level: <span className="text-white">{level}</span>
        </div>
        <div className="text-cyan-400">
          Time: <span className="text-white">{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</span>
        </div>
        <div className="text-cyan-400">
          Score: <span className="text-white">{score}</span>
        </div>
        <div className="text-yellow-400">
          Passengers: <span className="text-white">{passengersRef.current.length}</span>
        </div>
      </div>

      {/* Game Canvas */}
      <div className="relative border-4 border-cyan-500 shadow-lg shadow-cyan-500/50">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="block"
        />

        {/* Overlays */}
        {gameState === 'start' && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-4">
            <h2 className="text-4xl font-bold text-cyan-400">Ready?</h2>
            <p className="text-white text-center max-w-md px-4">
              Use arrow keys to navigate the maze. Collect all passengers while dodging cats!
            </p>
            <button
              onClick={initGame}
              className="px-8 py-3 bg-cyan-500 hover:bg-cyan-600 text-black font-bold rounded text-xl"
            >
              START GAME
            </button>
          </div>
        )}

        {gameState === 'win' && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-4">
            <h2 className="text-4xl font-bold text-green-400">LEVEL COMPLETE!</h2>
            <p className="text-white text-2xl">Score: {score}</p>
            {level < 3 ? (
              <button
                onClick={handleNextLevel}
                className="px-8 py-3 bg-green-500 hover:bg-green-600 text-black font-bold rounded text-xl"
              >
                NEXT LEVEL
              </button>
            ) : (
              <div className="flex flex-col gap-4 items-center">
                <p className="text-yellow-400 text-xl">🎉 YOU WIN! 🎉</p>
                <button
                  onClick={() => {
                    setLevel(1)
                    initGame()
                  }}
                  className="px-8 py-3 bg-cyan-500 hover:bg-cyan-600 text-black font-bold rounded text-xl"
                >
                  PLAY AGAIN
                </button>
              </div>
            )}
          </div>
        )}

        {gameState === 'lose' && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-4">
            <h2 className="text-4xl font-bold text-red-400">GAME OVER!</h2>
            <p className="text-white text-xl">
              {passengersRef.current.length > 0 ? 'Hit a cat! 🐱' : 'Time\'s up!'}
            </p>
            <p className="text-white text-2xl">Final Score: {score}</p>
            <button
              onClick={() => {
                setLevel(1)
                initGame()
              }}
              className="px-8 py-3 bg-red-500 hover:bg-red-600 text-black font-bold rounded text-xl"
            >
              TRY AGAIN
            </button>
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="text-center text-gray-400 text-sm max-w-md">
        <p>🎮 Use ARROW KEYS to navigate the maze</p>
        <p>⭐ Collect all yellow passengers</p>
        <p>🐱 Dodge the cat emojis!</p>
        <p>⏱️ Survive 2 minutes per level</p>
      </div>
    </div>
  )
}
