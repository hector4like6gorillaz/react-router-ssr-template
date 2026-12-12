import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// server/config -> server -> project root
const projectRoot = path.resolve(__dirname, '../..')

const clientBuildPath = path.join(projectRoot, 'build', 'client')

const serverBuildPath = path.join(projectRoot, 'build', 'server', 'index.js')

const assetsBuildPath = path.join(clientBuildPath, 'assets')

export { projectRoot, clientBuildPath, serverBuildPath, assetsBuildPath }
