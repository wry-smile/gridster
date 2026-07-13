export interface CommonGridStyle {
  [key: string]: string
}

export interface CommonGridCachedStyle {
  width: number
  height: number
  style: CommonGridStyle
}

export type GridColumnCachedStyle = CommonGridCachedStyle & {
  dirType: string
  left: number
  leftMargin: number
  useTransformPositioning: boolean
}

export type GridRowCachedStyle = CommonGridCachedStyle & {
  top: number
  topMargin: number
  useTransformPositioning: boolean
}
