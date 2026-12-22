import type { SceneProps } from '../shared/VisualInput'
import SceneCanvas from '../shared/SceneCanvas'
import { galaxy } from './config'
import Galaxy from './Galaxy'

type Props = SceneProps & { onFailure: () => void }

export default function GalaxyCanvas({ onFailure, ...props }: Props) {
  return (
    <SceneCanvas fov={galaxy.camera.fov} onFailure={onFailure}>
      <Galaxy {...props} />
    </SceneCanvas>
  )
}
