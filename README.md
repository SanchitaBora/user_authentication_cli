# Magenta Canvas CLI
Standalone QA authentication product. No Canvas UI checkout, nvm dependency, npm link, or manual symlink required.

## Installation
Node.js 22+ and npm, a graphical desktop and access to Canvas QA are required. After publication to the configured internal registry: `npm install -g @telekom/magenta-canvas-cli`.
Using Github, install using: `npm install -g git+https://github.com/SanchitaBora/user_authentication_cli.git`
For local evaluation, install the supplied tarball: `npm install -g ./telekom-magenta-canvas-cli-1.0.0.tgz`.

## Usage
`magenta-canvas login qa` (QA is case insensitive). Chromium setup runs automatically; complete SSO/MFA in the browser. The CLI waits for the Canvas frontend login flag and validates the dashboard before saving. `magenta-canvas validate qa` checks server authentication; `magenta-canvas logout qa` removes the local file only. Failures exit nonzero; a failed login does not replace an existing session.

## Development
Run `npm test` and `npm pack`. Publish only to an approved internal registry after dependency audit and security review. The pinned Playwright version is inherited from the earlier project baseline and needs review before release.
