// Web version: a picked or saved picture has a blob: or data: address that fetch can read.
// Android and iOS use read-bytes.native.ts instead.
export async function readBytes(uri: string): Promise<ArrayBuffer> {
  const response = await fetch(uri);
  return response.arrayBuffer();
}
