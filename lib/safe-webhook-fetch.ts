import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import https from "node:https";

function isPrivateIpv4(address: string): boolean {
  const octets = address.split(".").map(Number);
  if (octets.length !== 4 || octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return true;
  const [a, b] = octets;
  return a === 0 || a === 10 || a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 0 || b === 2 || b === 168)) ||
    (a === 198 && (b === 18 || b === 19 || b === 51)) ||
    (a === 203 && b === 0) || a >= 224;
}

function isPrivateIp(address: string): boolean {
  const version = isIP(address);
  if (version === 4) return isPrivateIpv4(address);
  if (version !== 6) return true;
  const normalized = address.toLowerCase();
  if (normalized.startsWith("::ffff:")) {
    const mapped = normalized.slice(7);
    return isIP(mapped) === 4 ? isPrivateIpv4(mapped) : true;
  }
  if (normalized.startsWith("64:ff9b:") || normalized.startsWith("2002:")) return true;
  return normalized === "::" || normalized === "::1" || normalized.startsWith("fc") ||
    normalized.startsWith("fd") || /^fe[89ab]/.test(normalized) || normalized.startsWith("ff");
}

async function resolvePublicHttpsUrl(rawUrl: string): Promise<{ url: URL; addresses: Array<{ address: string; family: number }> }> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("Callback URL is invalid");
  }
  if (url.protocol !== "https:" || url.username || url.password || !url.hostname) {
    throw new Error("Callback URL must use HTTPS and cannot contain credentials");
  }
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(hostname)
    ? [{ address: hostname, family: isIP(hostname) }]
    : await lookup(hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(({ address }) => isPrivateIp(address))) {
    throw new Error("Callback URL must resolve only to public IP addresses");
  }
  return { url, addresses };
}

export async function assertPublicHttpsUrl(rawUrl: string): Promise<URL> {
  return (await resolvePublicHttpsUrl(rawUrl)).url;
}

function requestPinnedHttps(
  url: URL,
  address: { address: string; family: number },
  init: RequestInit
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const headers = Object.fromEntries(new Headers(init.headers).entries());
    const request = https.request(url, {
      method: init.method || "GET",
      headers,
      signal: init.signal || undefined,
      lookup: (_hostname, options: any, callback: any) => {
        if (options?.all) callback(null, [address]);
        else callback(null, address.address, address.family);
      },
    }, (response) => {
      const chunks: Buffer[] = [];
      let size = 0;
      response.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > 64 * 1024) {
          request.destroy(new Error("Callback response exceeded 64 KB"));
          return;
        }
        chunks.push(chunk);
      });
      response.on("end", () => {
        const responseHeaders = new Headers();
        for (let index = 0; index < response.rawHeaders.length; index += 2) {
          responseHeaders.append(response.rawHeaders[index], response.rawHeaders[index + 1]);
        }
        resolve(new Response(Buffer.concat(chunks), {
          status: response.statusCode || 502,
          headers: responseHeaders,
        }));
      });
      response.on("error", reject);
    });
    request.on("error", reject);
    if (init.body != null) request.write(init.body as string | Buffer);
    request.end();
  });
}

export async function fetchPublicHttps(rawUrl: string, init: RequestInit, maxRedirects = 3): Promise<Response> {
  let target = rawUrl;
  for (let redirectCount = 0; ; redirectCount += 1) {
    const { url, addresses } = await resolvePublicHttpsUrl(target);
    const response = await requestPinnedHttps(url, addresses[0], init);
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    const location = response.headers.get("location");
    await response.body?.cancel();
    if (!location || redirectCount >= maxRedirects) throw new Error("Callback redirect was rejected");
    target = new URL(location, url).toString();
  }
}
