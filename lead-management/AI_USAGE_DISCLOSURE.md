# AI Usage Disclosure

## Tools Used
- **Claude (Anthropic)** — used to generate the initial scaffold and boilerplate for the project

## What AI Was Used For
- Generating the initial folder structure and file scaffolding
- Boilerplate for Express middleware (error handler, auth middleware)
- Initial React component structure and CSS variables
- SQL schema suggestions for the leads and activity_logs tables

## What Was Done Manually / Requires Your Review
- **Business logic decisions**: round-robin vs least-loaded assignment strategy choice
- **Concurrency handling**: the `SELECT FOR UPDATE SKIP LOCKED` approach for safe concurrent assignment
- **Security decisions**: refresh token rotation, rate limiting strategy, role authorization logic
- **Database index choices**: which columns to index based on query patterns
- **API design**: pagination response format, error response structure, role-based filtering
- **Environment configuration**: all actual credentials and secrets are set by the developer
- **Testing**: the developer must write and run tests manually
- **Integration**: connecting the frontend Axios interceptors to the backend refresh flow

## Notes
The AI was used as a productivity tool for scaffolding. All architectural decisions, security considerations, and business logic were reviewed and validated by the developer before submission. The code should be fully understood before presenting it — be ready to explain any part of it.
