export type SceneId = 'front' | 'aerial'

export type Scene = {
  id: SceneId
  label: string
}

/** Available camera views of the project, in display order. */
export const scenes: readonly Scene[] = [
  { id: 'front', label: 'Frontal' },
  { id: 'aerial', label: 'Aérea' },
]
