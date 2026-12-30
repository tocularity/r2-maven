import { authorize, getArtifact, indexHtml, packagesHtml, putArtifact } from "./repository"

export default {
    async fetch(request, env): Promise<Response> {
        const path = new URL(request.url).pathname

        if (path === "" || path === "/" || path === "/index.html") {
            if (env.HTML === "true" || !env.HTML) {
                return new Response(indexHtml(), {
                    status: 200,
                    headers: {
                        "Content-Type": "text/html",
                        "Cache-Control": "public, max-age=86400, immutable",
                    },
                })
            } else {
                return new Response(null, {
                    status: 307,
                    headers: {
                        Location: "https://github.com/tocularity/r2-maven",
                        "Cache-Control": "public, max-age=86400, immutable",
                    },
                })
            }
        } else if (path === "/packages" && (env.PACKAGES === "true" || !env.PACKAGES)) {
            return new Response(await packagesHtml(env), {
                status: 200,
                headers: {
                    "Content-Type": "text/raw",
                    "Cache-Control": "public, max-age=30, s-maxage=0",
                },
            })
        } else {
            if (request.method === "GET") {
                return getArtifact(request, env)
            } else if (request.method === "PUT") {
                if (authorize(request, env)) {
                    return putArtifact(request, env)
                } else {
                    return new Response(null, { status: 401 })
                }
            } else {
                return new Response("Method not allowed", {
                    status: 405,
                    headers: {
                        Allow: "GET, PUT",
                    },
                })
            }
        }
    },
} satisfies ExportedHandler<Env>
