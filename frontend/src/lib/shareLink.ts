/**
 * Share a program without any server: the code is compressed into the link itself
 * (#/code/python?code=z.<base64url>). Anyone who opens the link gets the code in their editor.
 */
function toB64url(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(text: string): Uint8Array {
  const b64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

const canCompress = () => typeof CompressionStream !== "undefined";

/** Code -> short text for a link. "z." = compressed, "u." = plain (old browsers). */
export async function packCode(code: string): Promise<string> {
  const raw = new TextEncoder().encode(code);
  if (canCompress()) return "z." + toB64url(await pipe(raw, new CompressionStream("deflate-raw")));
  return "u." + toB64url(raw);
}

/** Text from a link -> code. Returns null if the link is broken. */
export async function unpackCode(packed: string): Promise<string | null> {
  try {
    const [kind, data] = [packed.slice(0, 2), packed.slice(2)];
    let bytes = fromB64url(data);
    if (kind === "z.") bytes = await pipe(bytes, new DecompressionStream("deflate-raw"));
    else if (kind !== "u.") return null;
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return text.length <= 100_000 ? text : null;
  } catch {
    return null;
  }
}

export async function shareLink(lang: string, code: string): Promise<string> {
  return `${location.origin}${location.pathname}#/code/${lang}?code=${await packCode(code)}`;
}
