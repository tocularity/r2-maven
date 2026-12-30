Maven repository in Cloudflare R2
===

a custom maven repository made with cloudflare workers and R2

i use this for projects which don't need to go onto maven central

(there is also a version of this for npm registries, if you also need that: [r2-npm-registry](https://github.com/tocularity/r2-npm-registry))

## Setup

- run `pnpm install`
- deploy to cloudflare with `pnpm deploy`
- in the dashboard, under Settings -> Runtime variables and secrets, add two secrets, 'USERNAME' and 'PASSWORD' with your desired values
    - in .env.example there is other secrets you might want, but they're not required
- add to the repositories block in your gradle project

### Adding to gradle

```kotlin
repositories {
    maven {
        name = "example"
        url = uri("http://localhost:8787")
    }
}
```

## Publishing

When publishing you need to provide authentication, which is done using PasswordCredentials. add it to your publishing function like this:

```kotlin
publishing {
    repositories {
        maven {
            name = "example"
            url = uri("http://localhost:8787")
            authentication { create<BasicAuthentication>("basic") }

            // embed the credentials (dangerous but simple)
            credentials {
                username = "..."
                password = "..."
            }

            // OR use this, which gets the credentials from ~/.gradle/gradle.properties
            // add `exampleUsername` and `examplePassword` keys to the file (uses the repository name provided above)
            credentials(PasswordCredentials::class)
        }
    }
}
```

## Developing

- install `pnpm` (or alternative)
- run `pnpm i` to install, and `pnpm cf-typegen` to generate types
- then run `pnpm dev` to start the dev server on `localhost:8787`
    - this includes a local R2 for testing which you can browse at `localhost:8787/cdn-cgi/local/explorer`
- if you want to test this with gradle make sure to add `isAllowInsecureProtocol = true` to the maven block in repositories
