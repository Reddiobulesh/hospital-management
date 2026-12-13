import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function staleHtmlProxyGuard() {
  return {
    name: 'stale-html-proxy-guard',
    configureServer(server) {
      // Handle long-lived /api/events SSE stream directly so normal client closes/reloads
      // never trigger Vite http-proxy's ECONNRESET stack traces.
      server.middlewares.use('/api/events', (req, res) => {
        const upstreamReq = http.request(
          {
            hostname: '127.0.0.1',
            port: 5000,
            path: req.originalUrl || '/api/events',
            method: req.method || 'GET',
            headers: {
              ...req.headers,
              host: '127.0.0.1:5000',
            },
          },
          (upstreamRes) => {
            res.writeHead(upstreamRes.statusCode || 200, upstreamRes.headers)
            upstreamRes.pipe(res)
            upstreamRes.on('error', () => {
              if (!res.writableEnded) res.end()
            })
          }
        )

        const cleanup = () => {
          upstreamReq.destroy()
        }
        req.on('close', cleanup)
        res.on('close', cleanup)
        upstreamReq.on('error', () => {
          if (!res.headersSent) {
            res.writeHead(200, {
              'Content-Type': 'text/event-stream',
              'Cache-Control': 'no-cache',
              Connection: 'keep-alive',
            })
            res.write('retry: 3000\n\n')
          }
          if (!res.writableEnded) res.end()
        })
        upstreamReq.end()
      })

      server.middlewares.use(async (req, res, next) => {
        if (req.url === '/favicon.ico') {
          const logoPath = path.resolve(__dirname, 'public/hospital-logo.jpg')
          if (fs.existsSync(logoPath)) {
            res.statusCode = 200
            res.setHeader('Content-Type', 'image/jpeg')
            res.setHeader('Cache-Control', 'no-store')
            fs.createReadStream(logoPath).pipe(res)
            return
          }
        }
        if (req.url && req.url.includes('html-proxy')) {
          try {
            const indexPath = path.resolve(__dirname, 'index.html')
            const rawHtml = fs.readFileSync(indexPath, 'utf-8')
            const transformed = await server.transformIndexHtml('/', rawHtml)
            if (!transformed.includes('html-proxy')) {
              res.statusCode = 200
              res.setHeader('Content-Type', 'application/javascript')
              res.end('export default {};\n')
              return
            }
          } catch {
            // Fall through to Vite default handler
          }
        }
        next()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [staleHtmlProxyGuard(), react()],
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  server: {
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        timeout: 0,
        proxyTimeout: 0,
        configure: (proxy) => {
          proxy.on('error', (err) => {
            if (err.code === 'ECONNRESET' || err.code === 'ECONNREFUSED') {
              return
            }
            console.error('[vite proxy]', err.message)
          })
        },
      },
    },
  },
})
