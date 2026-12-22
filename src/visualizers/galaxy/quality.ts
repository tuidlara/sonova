import { RenderBudget as SharedBudget } from '../shared/RenderBudget.ts'
import { galaxy } from './config.ts'

export class RenderBudget extends SharedBudget {
  constructor() { super(galaxy.quality) }
}
