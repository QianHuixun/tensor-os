
const baseUrl =
  process.env.NEXT_PUBLIC_BASE_URL ??
  `http://localhost:${process.env.PORT ?? 3000}`;


export function getBaseUrl(): string {
  return baseUrl;
}