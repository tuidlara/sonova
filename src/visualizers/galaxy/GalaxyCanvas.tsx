import type { AudioLevels } from '../../audio/audioTypes'
import SceneCanvas from '../shared/SceneCanvas'
import { galaxy } from './config'
import Galaxy from './Galaxy'

type Props = {
  readLevels: () => AudioLevels
  onReady: () => void
  onFailure: () => void
}

export default function GalaxyCanvas({ readLevels, onReady, onFailure }: Props) {
  return (
    <SceneCanvas fov={galaxy.camera.fov} onFailure={onFailure}>
      <Galaxy readLevels={readLevels} onReady={onReady} />
    </SceneCanvas>
  )
}
