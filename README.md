# Bruno 101 + AI webinar workspace

A Bruno workspace with the Orders API collection and the mock API it talks to.
Everything runs on your machine, so the demo does not depend on the network.

## Layout

```
bruno-webinar-workspace/
├── workspace.yml                 # workspace config: name, collections, docs
├── README.md
├── .gitignore
├── environments/                 # global environments (none needed for this demo)
├── collections/
│   └── orders-api/
│       ├── opencollection.yml
│       ├── environments/
│       │   ├── local.yml
│       │   └── staging.yml
│       ├── auth/
│       │   ├── folder.yml
│       │   └── login.yml
│       └── orders/
│           ├── folder.yml
│           ├── create-order.yml
│           └── get-order.yml
└── mock-servers/
    └── orders-api.js             # ports 3000 (local) and 3001 (staging)
```

## Before the demo

1. Start the mock API (Node.js 18 or later, no install step):

   ```bash
   node mock-servers/orders-api.js
   ```

2. In Bruno, open the workspace: workspace dropdown, **Open workspace**, then pick
   this folder (the one that contains `workspace.yml`).

3. **Orders API:** select the collection environment `local` and set the secret
   variable `password` to `bruno`. Do the same for `staging`. Secret values are
   not stored in the environment files.

The MCP material lives in its own workspace, `bruno-mcp-testing-workspace`.

## Orders API (Bruno 101)

| Request | Shows |
| --- | --- |
| `auth/login` | Environment variables in a JSON body, a post-response script that saves `accessToken`, two JavaScript tests |
| `orders/create-order` | Auth inherited from `orders/folder.yml`, a script that saves `orderId`, tests |
| `orders/get-order` | A runtime variable in the URL, declarative assertions |

Suggested flow: show the files on disk, send `auth/login`, switch `local` to
`staging` and send again, open the Tests and Assertions tabs, run the collection
in the runner, then run it from a terminal:

```bash
npm install -g @usebruno/cli
cd collections/orders-api
bru run --env local --env-var password=bruno
bru run --env staging --env-var password=bruno
bru run --env local --env-var password=bruno --tags smoke
```

To show a failing run, change `{{orderId}}` to `{{order_id}}` in
`orders/get-order.yml`. `get-order` returns 404, its assertions fail and
`bru run` exits with code 1.

## Mock server reference

**Orders API** (`http://localhost:3000` as local, `http://localhost:3001` as staging)

| Method and path | Notes |
| --- | --- |
| `GET /health` | No auth |
| `POST /auth/login` | Body `{ username, password }`. Password must be `bruno` |
| `POST /orders` | Bearer token. Body `{ sku, qty }`. Returns 201 |
| `GET /orders` | Bearer token |
| `GET /orders/:id` | Bearer token. 404 if missing |

The server keeps everything in memory and resets on restart.
