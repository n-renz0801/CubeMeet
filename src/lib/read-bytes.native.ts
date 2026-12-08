import { File } from "expo-file-system";

// Android and iOS version: reads a local file. Storage uploads from React Native need the raw
// bytes, not a Blob made from a file address. Web uses read-bytes.ts instead.
export async function readBytes(uri: string): Promise<ArrayBuffer> {
  return new File(uri).arrayBuffer();
}
