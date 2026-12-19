export interface MediaDto {
  id: number;
  name: string;
  url: string;
  mime?: string;
  ext?: string;
  sizeKb?: number;
  width?: number | null;
  height?: number | null;
  thumbnailUrl?: string;
}
