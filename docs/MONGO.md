# Using MongoDB

Set these in your .env:

MONGODB_URI="mongodb+srv://<username>:<password>@<cluster-host>/"
MONGODB_DB="expesmane"

Notes:
- When MONGODB_URI is set, the server uses Mongo (Mongoose) automatically.
- If not set, it falls back to in-memory (non-persistent) storage.
- UUIDs are generated in app code and stored as strings.
