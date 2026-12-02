FROM node:24-bookworm-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f
WORKDIR /moodle-agent-lab
COPY worker.mjs table-recipe.mjs table-review-fixture.mjs ./
COPY confinement-check.mjs ./
USER node
ENTRYPOINT ["node", "worker.mjs"]
