export interface WallInput {
  name: string
  width: number
  gap: number
}

export interface Placement {
  id: number
  title: string
  imageId: string | null
  width: number
}

export interface Wall extends WallInput {
  id: string
  placements: Placement[]
}
