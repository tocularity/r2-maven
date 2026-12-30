export function authorize(request: Request, env: Env): boolean {
    const header = request.headers.get("authorization")
    if (header) {
        const [username, password] = atob(header.replace("Basic ", "")).split(":")

        if (!username || !password) {
            // env isn't set
            return false
        }

        return cryptoEquals(env.USERNAME, username) && cryptoEquals(env.PASSWORD, password)
    } else {
        return false
    }
}

export async function getArtifact(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname.slice(1)

    // prevent wordpress and .well-known spam from querying R2
    if (path.startsWith(".") || path.startsWith("wp-content") || path.endsWith(".php")) {
        return new Response(`Artifact not found (id: ${path})`, { status: 404 })
    }

    const artifact = await env.R2.get(path, {
        onlyIf: request.headers,
    })

    if (!artifact) {
        return new Response(`Artifact not found (id: ${path})`, { status: 404 })
    }

    const headers = new Headers()
    artifact.writeHttpMetadata(headers)
    headers.set("ETag", artifact.httpEtag)

    if ("body" in artifact) {
        if (env.CACHE === "true" || !env.CACHE) {
            headers.set("Cache-Control", "public, max-age=604800, immutable")
        }

        return new Response(artifact.body, {
            status: 200,
            headers,
        })
    } else {
        return new Response(null, {
            status: 412,
            headers,
        })
    }
}

export async function putArtifact(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname.slice(1)
    await env.R2.put(path, request.body, {
        onlyIf: request.headers,
        httpMetadata: request.headers,
    })
    return new Response(null, { status: 200 })
}

function cryptoEquals(x1: string, y1: string): boolean {
    const encoder = new TextEncoder()
    const x = encoder.encode(x1)
    const y = encoder.encode(y1)
    const lengthsMatch = x.length === y.length
    return lengthsMatch ? crypto.subtle.timingSafeEqual(x, y) : !crypto.subtle.timingSafeEqual(x, x)
}

export function indexHtml(): string {
    return `
<!DOCTYPE html>
<html lang="en">
    <head>
        <title>toc's maven repository</title>
        <style>
            body {
                /* shoutout modern css */
                color-scheme: light dark;
                background: light-dark(white, black);
                color: light-dark(black, white);
            }
            a:visited {
                color: LinkText;
            }
        </style>
    </head>
    <body>
        <h1>toc's maven repository</h1>
        <p>For projects which don't deserve maven central</p>
        <p>this is open source!! <a href="https://github.com/tocularity/r2-maven">https://github.com/tocularity/r2-maven</a></p>
        <h4>Adding to gradle</h4>
        <pre>maven {
    name = "toc"
    url = uri("https://mvn.toc.sh")
}</pre>
        <br />
        <hr />
        <a href="https://toc.sh">toc.sh</a>
        -
        <a href="/packages">List of packages</a>
    </body>
</html>
    `.trim()
}

export async function packagesHtml(env: Env): Promise<string> {
    const list = await env.R2.list()
    const artifacts = list.objects
        .filter((artifact) => artifact.key.endsWith(".pom"))
        .map((artifact) => {
            const pieces = artifact.key.split("/").slice(0, -1)
            // returns in the gradle format (group:artifact:version)
            return `${pieces.slice(0, -2).join(".")}:${pieces[pieces.length - 2]}:${pieces[pieces.length - 1]}`
        })

    const response = artifacts.join("\n")
    return list.truncated ? response + "\n...and more..." : response
}
