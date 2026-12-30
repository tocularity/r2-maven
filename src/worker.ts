import { authorize, getArtifact, indexHtml, putArtifact } from "./repository"

export default {
    async fetch(request, env): Promise<Response> {
        const path = new URL(request.url).pathname

        if (path === "" || path === "/") {
            return new Response(indexHtml(), {
                status: 200,
                headers: {
                    "Content-Type": "text/html",
                    "Cache-Control": "public, max-age=86400, immutable",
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
