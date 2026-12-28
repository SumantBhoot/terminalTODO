# Terminal Todo: backend spec

The frontend in `public/` is finished. You write the server.

This document says **what** the server must do and never **how**. When a rule and the frontend seem to disagree, the rule here wins, and that is a frontend bug to report.

Contents: [1 Ground rules](#1-ground-rules) ·
[2 Running it](#2-running-it) ·
[3 Static files](#3-static-files) ·
[4 The todo](#4-the-todo) ·
[5 API conventions](#5-api-conventions) ·
[6 Endpoints](#6-endpoints) ·
[7 Live events](#7-live-events) ·
[8 Persistence](#8-persistence) ·
[9 Milestones](#9-milestones) ·
[10 Stretch goals](#10-stretch-goals)

---

## 1 Ground rules

- Node.js core modules only: `node:http`, `node:path`, `node:fs`, `node:events` and friends.
  No Express. No database.
- One dependency is allowed, `sanitize-html`, and only if you want it.
- Lay out your own server files however you like, as long as none of them are inside `public/`.
- Don't edit `public/` to make a milestone pass.

### Getting help

Ask me at any point. I'll first ask what you know about the topic and what you've tried, then give
the smallest hint that could unblock you. The "Think first" questions in section 9 are the ones
I'm most likely to ask, so answering them before coding is a head start.

### Your testing tools

| Tool | Use it for |
|---|---|
| `!` in the app's prompt | Sending any request and seeing the status, headers and body. `! GET /api/todos` |
| `! POST /path --type text/plain hi` | The same, with a Content-Type you choose. The default is `application/json` when there is a body |
| Ctrl+O in the app | Showing the HTTP exchange behind every normal command |
| `/status` in the app | Checking the API and the live connection, with the section to read if one is off |
| `curl.exe` in a terminal | Anything a browser refuses to send, such as `/../` paths |

When a reply breaks this spec, the app says what was wrong and names the section to read.

---

## 2 Running it

| Rule | Value |
|---|---|
| Start command | `npm start` |
| Port | `PORT` environment variable, otherwise `8000` |
| Address | Listen on `127.0.0.1` only |
| On start | Log the URL |
| Port in use | Log one readable line and exit with a non-zero code |

---

## 3 Static files

Any path that is not `/api` and does not start with `/api/` is a file request.

| # | Rule |
|---|---|
| 3.1 | `GET /` serves `public/index.html` |
| 3.2 | `GET /css/style.css` serves `public/css/style.css`, and so on for every file |
| 3.3 | The query string plays no part in finding the file: `/css/style.css?v=2` works |
| 3.4 | Percent-encoded paths are decoded before lookup |
| 3.5 | Missing files and directories get status 404 with the contents of `public/404.html` |
| 3.6 | No request can read a file outside `public/`, however the path is written or encoded |
| 3.7 | A path that cannot be decoded (`/%zz`) or contains a null byte (`/%00`) gets 400, as `text/plain` |
| 3.8 | Methods other than GET get 405 with the header `Allow: GET`, as `text/plain` |
| 3.9 | Every reply, API included, carries `X-Content-Type-Options: nosniff` |
| 3.10 | Files arrive byte for byte as they are on disk, fonts included |

Content types:

| Extension | Content-Type |
|---|---|
| `.html` | `text/html; charset=utf-8` |
| `.css` | `text/css; charset=utf-8` |
| `.js` | `text/javascript; charset=utf-8` |
| `.json` | `application/json; charset=utf-8` |
| `.svg` | `image/svg+xml` |
| `.woff2` | `font/woff2` |
| `.txt` | `text/plain; charset=utf-8` |
| anything else | `application/octet-stream` |

---

## 4 The todo

```json
{
  "id": 7,
  "text": "buy oat milk",
  "status": "pending",
  "priority": "high",
  "tag": "home",
  "createdAt": "2026-12-02T09:30:00.000Z",
  "updatedAt": "2026-12-02T09:30:00.000Z",
  "completedAt": null
}
```

| Field | Type | Who sets it | Rules |
|---|---|---|---|
| `id` | positive integer | server | Counts up from 1. **Never reused**, even after a delete and a restart |
| `text` | string | client | 1 to 200 characters after cleaning (4.1) |
| `status` | string | client | `pending`, `in_progress` or `done`. Default `pending` |
| `priority` | string | client | `high`, `medium` or `low`. Default `medium` |
| `tag` | string or null | client | 1 to 20 characters from `a-z`, `0-9` and `-`. Default `null` |
| `createdAt` | ISO 8601 UTC string | server | Set once |
| `updatedAt` | ISO 8601 UTC string | server | Equals `createdAt` at creation, then set on every successful update |
| `completedAt` | ISO 8601 UTC string or null | server | Set when `status` becomes `done`, kept while it stays `done`, cleared when it changes to anything else |

Every reply contains all eight fields.

### 4.1 Cleaning `text`

Apply in this order:

1. Remove HTML tags. Remove `<script>` and `<style>` together with what is inside them.
2. Turn every run of whitespace, line breaks included, into one space.
3. Trim both ends.
4. Check the length.

| Input | Stored and returned |
|---|---|
| `  buy \n  milk  ` | `buy milk` |
| `<b>buy</b> milk` | `buy milk` |
| `hi<script>alert(1)</script>` | `hi` |
| `<img src=x onerror=alert(1)>` | rejected: nothing is left |
| `Tom & Jerry` | `Tom & Jerry` |
| `buy if price < 5` | `buy if price < 5` |
| `naïve ☕ 日本語` | `naïve ☕ 日本語` |

The frontend inserts text as plain text, so replies must not contain HTML entities. `&amp;` would
show up on screen as `&amp;`.

---

## 5 API conventions

### 5.1 Requests

| # | Rule |
|---|---|
| 5.1.1 | POST and PATCH need `Content-Type: application/json`. A `charset` after it is fine. Anything else gets 415 |
| 5.1.2 | A body over 10 KB (10,240 bytes) gets 413, without holding the whole body in memory |
| 5.1.3 | A body that is not valid JSON, or is empty, gets 400 `INVALID_JSON` |
| 5.1.4 | Valid JSON that is not an object (`null`, `[]`, `"x"`, `3`) gets 400 `VALIDATION` |
| 5.1.5 | An unknown field in the body gets 400 `VALIDATION`. This includes `id` and the date fields |
| 5.1.6 | Wrong types are rejected and never converted: `"text": 5` is an error |
| 5.1.7 | Unknown query parameters are ignored. If one is repeated, the first wins. An empty value counts as absent |
| 5.1.8 | A trailing slash is a different path: `/api/todos/` gets 404 |

### 5.2 Errors

Every API error is JSON in this shape:

```json
{
  "error": {
    "code": "VALIDATION",
    "message": "text must be 1 to 200 characters",
    "field": "text"
  }
}
```

`message` is shown to the user as is, so write it for them. `field` is only present on `VALIDATION`
errors that concern a single field.

| Status | Code | When |
|---|---|---|
| 400 | `INVALID_JSON` | The body could not be parsed |
| 400 | `VALIDATION` | The body or a query parameter breaks a rule |
| 404 | `NOT_FOUND` | No such todo, or no such API route |
| 405 | `METHOD_NOT_ALLOWED` | The route exists but not for this method. Must send an `Allow` header |
| 413 | `PAYLOAD_TOO_LARGE` | See 5.1.2 |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | See 5.1.1 |
| 500 | `INTERNAL` | Anything unexpected. `message` must not reveal a stack trace or a file path |

When several apply, the order is: route (404), method (405), Content-Type (415), size (413),
JSON (400), fields (400), todo lookup (404).

### 5.3 Replies

- JSON replies use `Content-Type: application/json; charset=utf-8`.
- API replies send `Cache-Control: no-store`.
- Every request gets exactly one reply. No request, however broken, may hang or stop the server.

---

## 6 Endpoints

| | Method and path | Does |
|---|---|---|
| 6.1 | `GET /api/todos` | List, filter, search, sort |
| 6.2 | `GET /api/todos/:id` | Read one |
| 6.3 | `POST /api/todos` | Create |
| 6.4 | `PATCH /api/todos/:id` | Update |
| 6.5 | `DELETE /api/todos/:id` | Delete one |
| 6.6 | `DELETE /api/todos?status=done` | Delete every done todo |
| 6.7 | `GET /api/stats` | Counts |
| 7 | `GET /api/events` | Live events |

An `:id` that is not a positive integer written in plain digits (`abc`, `0`, `-1`, `1.5`, `1e3`,
`0x1`, `01`) gets 404 `NOT_FOUND`.

### 6.1 `GET /api/todos`

| Parameter | Values | Default | Meaning |
|---|---|---|---|
| `status` | one status, or several separated by commas | all | Keep todos with any of these |
| `priority` | `high`, `medium`, `low` | all | Exact match |
| `tag` | a valid tag | all | Exact match |
| `q` | text | none | `text` contains it, ignoring case |
| `sort` | `createdAt`, `updatedAt`, `priority` | `createdAt` | `priority` ascending means low, medium, high |
| `order` | `asc`, `desc` | `asc` | Ties are always broken by `id`, ascending, in both orders |

Filters combine: a todo must pass all of them. A value not listed gets 400 `VALIDATION` with
`field` set to the parameter's name.

**200**

```json
{ "todos": [], "count": 0, "total": 12 }
```

`count` is the number of todos in this reply. `total` is the number stored, before filtering.
Finding nothing is still 200.

### 6.2 `GET /api/todos/:id`

**200** `{ "todo": { … } }`, or 404.

### 6.3 `POST /api/todos`

Body: `text` is required. `status`, `priority` and `tag` are optional.

**201** `{ "todo": { … } }`, with the header `Location: /api/todos/7`.

A todo created with `status: "done"` has `completedAt` equal to `createdAt`.

### 6.4 `PATCH /api/todos/:id`

Body: one or more of `text`, `status`, `priority`, `tag`. Fields that are left out keep their value.
`"tag": null` removes the tag. An empty object gets 400 `VALIDATION`.

**200** `{ "todo": { … } }`, or 404.

If any field is invalid, nothing changes. A PATCH that sets the values already stored still
succeeds and still moves `updatedAt`.

### 6.5 `DELETE /api/todos/:id`

**204** with no body, or 404. Deleting the same todo twice gives 204, then 404.

### 6.6 `DELETE /api/todos?status=done`

**200** `{ "deleted": [3, 8] }`, the deleted ids in ascending order. `[]` if there were none.

`status` must be exactly `done`. If it is missing or anything else, reply 400 `VALIDATION` and
delete nothing.

### 6.7 `GET /api/stats`

**200**

```json
{
  "total": 4,
  "byStatus": { "pending": 2, "in_progress": 1, "done": 1 },
  "byPriority": { "high": 1, "medium": 3, "low": 0 },
  "byTag": { "home": 2 },
  "completedToday": 1
}
```

`byStatus` and `byPriority` always list every key, zeros included. `byTag` lists only tags in use.
Todos without a tag are not in it. `completedToday` uses the server's local date.

The counts must be right for **every** valid tag.

---

## 7 Live events

`GET /api/events` keeps its reply open and sends Server-Sent Events, so that every open tab stays
in sync.

### 7.1 The stream

| # | Rule |
|---|---|
| 7.1.1 | Status 200, `Content-Type: text/event-stream`, `Cache-Control: no-store` |
| 7.1.2 | The first event is `ready`, sent straight away |
| 7.1.3 | A comment line goes out every 15 seconds so idle connections stay open |
| 7.1.4 | A closed connection is forgotten at once: no more writes to it, and no timer left running for it |
| 7.1.5 | One broken connection never affects the others |
| 7.1.6 | `data` is always JSON on one line |

### 7.2 The events

| Event | Data | Sent to | When |
|---|---|---|---|
| `ready` | `{ "clients": 2 }` | the new client | It connects |
| `presence` | `{ "clients": 2 }` | everyone | A client connects or leaves |
| `todo.created` | `{ "todo": { … } }` | everyone | After 6.3 succeeds |
| `todo.updated` | `{ "todo": { … } }` | everyone | After 6.4 succeeds |
| `todo.deleted` | `{ "todo": { … } }` | everyone | After 6.5 succeeds, with the todo as it was |
| `todos.pruned` | `{ "deleted": [3, 8] }` | everyone | After 6.6 deletes at least one |

`clients` includes the client being told. "Everyone" includes the tab that made the change: the
frontend recognises its own changes.

One change sends exactly one event, and only after the change is safely on disk. A failed request
sends none.

---

## 8 Persistence

| # | Rule |
|---|---|
| 8.1 | Todos live in `data/todos.json`, next to `public/`. You choose the shape of the file |
| 8.2 | If the folder or file is missing at startup, start empty and create what is needed |
| 8.3 | If the file is there but is not valid, log a readable line and exit. Never overwrite it |
| 8.4 | A change is on disk before its reply is sent |
| 8.5 | If the write fails, reply 500, and later reads show the state from before the request |
| 8.6 | Requests that arrive together never lose each other's changes |
| 8.7 | A crash halfway through a write leaves either the old file or the new one, never half of one |
| 8.8 | File access while serving requests is asynchronous |

---

## 9 Milestones

Build in this order. Each one ends with something you can see working.

### Schedule

One 3-hour session a day, with a break after every three. One milestone each, except M3, which is the
biggest and gets two. The order is fixed, the dates are not.

| | Session | Milestone | Deadline | Planned for |
|---|---|---|---|---|
| [x] | S1 | M3, first half: accept and check a new todo | | Done |
| [ ] | S2 | M3, second half: save it safely | 29 Dec 2026 | Tue 29 Dec 2026 |
| [ ] | S3 | M4: update and delete | 1 day after S2 is done | Wed 30 Dec 2026 |
| [ ] | S4 | M5: filter, search, sort and count | 1 day after S3 is done | Thu 31 Dec 2026 |
| [ ] | S5 | M6: live events | 2 days after S4 is done (break between) | Sat 2 Jan 2027 |
| [ ] | S6 | M7: break it | 1 day after S5 is done | Sun 3 Jan 2027 |
| [ ] | Spare | Anything unfinished, otherwise a stretch goal | 1 day after S6 is done | Mon 4 Jan 2027 |

**Rules**

- Start with the first task listed, not with rereading the spec.
- Stuck for 20 minutes? Ask for a hint.
- When the time is up, stop, commit, and write down the next step.
- The Deadline column is the one that counts. "Planned for" only shows the dates if nothing slips.
- Missed a deadline? Carry on with the same session on your next free day. Later deadlines count from
  the day you finish, so they move by themselves. Don't double up to catch up.
- Finished a session? Tick it and write the date you finished in place of its deadline.

**S1: accept and check a new todo** (sections 4.1, 5.1, 6.3)

| Time | Task |
|---|---|
| 0:00 to 0:20 | Commit your current work. Then fix starting from another folder: run `node C:\Users\clbho\scrimba\terminalTODO\server.js` from `C:\` |
| 0:20 to 1:15 | Read the body: Content-Type (415), size (413), JSON (400) |
| 1:15 to 2:00 | Check the fields. Errors carry your own `message` and the right `field` |
| 2:00 to 2:40 | Clean `text` |
| 2:40 to 3:00 | Run the checks, commit |

Finished when `POST /api/todos` replies 201 with a complete todo, and every M3 check passes except
"survives a restart" and "20 different ids". Nothing is saved yet.

**S2: save it safely** (section 8)

| Time | Task |
|---|---|
| 0:00 to 0:20 | On paper: the shape of the file, and where the next id comes from |
| 0:20 to 1:10 | Save a new todo and load it back after a restart |
| 1:10 to 2:00 | Requests that arrive together (8.6), and failed writes (8.5) |
| 2:00 to 2:40 | Crashes halfway through a write (8.7), and a missing or invalid file at startup (8.2, 8.3) |
| 2:40 to 3:00 | Run the checks, commit |

Finished when every M3 check passes.

**S3: update and delete** (sections 6.4 to 6.6)

| Time | Task |
|---|---|
| 0:00 to 1:20 | PATCH, reusing the field checks from S1 |
| 1:20 to 1:50 | The `completedAt` and `updatedAt` rules |
| 1:50 to 2:35 | Delete one, then delete every done todo |
| 2:35 to 3:00 | Run the checks, commit |

Finished when every M4 check passes.

**S4: filter, search, sort and count** (sections 6.1 and 6.7)

| Time | Task |
|---|---|
| 0:00 to 0:40 | Read and check the query parameters, repeated and empty ones included (5.1.7) |
| 0:40 to 1:20 | Filters and search |
| 1:20 to 1:55 | Sorting, with ties |
| 1:55 to 2:35 | Stats |
| 2:35 to 3:00 | Run the checks, commit |

Finished when every M5 check passes.

**S5: live events** (section 7)

| Time | Task |
|---|---|
| 0:00 to 0:45 | One tab connects and gets `ready` |
| 0:45 to 1:30 | Several tabs: `presence`, and forgetting closed ones |
| 1:30 to 2:20 | Send an event after each successful change |
| 2:20 to 2:35 | The 15-second comment line |
| 2:35 to 3:00 | Run the checks, commit |

Finished when every M6 check passes.

**S6: break it**

| Time | Task |
|---|---|
| 0:00 to 1:45 | Go through the M7 checks and fix what breaks |
| 1:45 to 2:30 | Run the checks from M1 to M6 again |
| 2:30 to 3:00 | Delete commented-out code and leftover logs, commit |

Finished when every box in section 9 is ticked.

### M1: Serve the frontend (sections 2 and 3)

Think first:

- Which paths are relative to the folder you ran `node` from, and which to the file you wrote?
- A font is not text. What changes when you read one?
- After joining `public` and a path from the user, how can you tell whether the result is still inside `public`?
- Would `C:\app\public-secret` pass your check?

Done when:

- [x] `/` shows the welcome box, in Cascadia Mono, with no console errors except the missing `/api` ones
- [x] The app reports "Todos not loaded", naming section 6.1
- [x] `/some/missing/page` shows the styled 404 page, with status 404
- [x] It still works when started from a different folder
- [x] None of these print anything from outside `public/`, and the server survives all of them:

```powershell
curl.exe -i --path-as-is http://localhost:8000/../package.json
curl.exe -i --path-as-is http://localhost:8000/%2e%2e%2fpackage.json
curl.exe -i --path-as-is http://localhost:8000/..%5cpackage.json
curl.exe -i http://localhost:8000/%zz
curl.exe -i http://localhost:8000/%00
curl.exe -i -X POST http://localhost:8000/
```

### M2: Read todos (sections 4, 5.2, 5.3, 6.1 without parameters, 6.2)

Put a few todos in `data/todos.json` by hand for this one.

Think first:

- How does your server decide between "API" and "file"? What about `/apiary`?
- What does `Number('')` return? `parseInt('12abc')`?
- Where do 404 and 405 get decided, so you only write that logic once?

Done when:

- [x] Your todos appear above the prompt
- [x] `/show 1` works, and `/show 999` prints your own error message
- [x] `! GET /api/todos/1e0` gives 404, and `! PUT /api/todos` gives 405 with `Allow`
- [x] `! GET /api/nope` gives a JSON 404, not the HTML page

### M3: Create todos (sections 4.1, 5.1, 6.3, 8)

Think first:

- How does a request body arrive? What if `☕` is split across two pieces of it?
- Where do you count bytes so that a 5 GB body never fills memory?
- Where does the next id come from after you delete the newest todo and restart?
- Two POSTs arrive together. Both read the file, both add a todo, both write. What's in the file?
- Where is the line between sanitizing and validating, and which goes first?

Done when:

- [ ] `buy oat milk #home !high` adds a todo that survives a restart
- [ ] Every row of the table in 4.1 behaves as listed
- [x] `! POST /api/todos {"text": oops}` gives 400 `INVALID_JSON`
- [x] `! POST /api/todos null` and `! POST /api/todos []` give 400 `VALIDATION`
- [x] `! POST /api/todos --type text/plain hi` gives 415
- [x] `! POST /api/todos {"text":"x","id":99}` gives 400 `VALIDATION`
- [ ] Pasting this in the DevTools console adds 20 todos with 20 different ids:

```js
await Promise.all(Array.from({ length: 20 }, (_, i) => fetch('/api/todos', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ text: `parallel ${i}` }),
})));
```

- [x] This gives 413:

```js
(await fetch('/api/todos', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ text: 'x'.repeat(20000) }),
})).status
```

### M4: Update and delete (sections 6.4 to 6.6)

Think first:

- How do you tell "`tag` was left out" from "`tag` is null"?
- Which validation from M3 can you reuse, and what is different about it here?
- If the second of three fields is invalid, has the first already changed?

Done when:

- [ ] `/start`, `/done`, `/reopen`, `/edit`, `/priority`, `/tag`, `/delete` and `/prune` all work
- [ ] `/done 1` sets `completedAt`, running it again keeps it, and `/reopen 1` clears it
- [ ] `! DELETE /api/todos` gives 400 and deletes nothing
- [ ] `! PATCH /api/todos/1 {}` gives 400
- [ ] Delete the newest todo, restart, add one: its id is new

### M5: Filter, search, sort and count (sections 6.1 and 6.7)

Think first:

- Would one function per filter read better than one long condition?
- Does sorting change the array you stored?
- What does sorting priorities alphabetically give you?
- What does `{}['constructor']` return, and which valid tags does that affect?

Done when:

- [ ] Shift+Tab cycles the list between all, open and done
- [ ] `/list open #home !high milk sort:priority order:desc` combines every filter
- [ ] `! GET /api/todos?status=banana` gives 400 naming `status`
- [ ] `/list sort:priority` and `/list sort:priority order:desc` both list ties by id
- [ ] A search for `50% & more` finds the todo with that text
- [ ] `/stats` is right, and still right after `/tag 1 constructor`

### M6: Live events (section 7)

Think first:

- What exactly separates two events in the stream?
- Your route that creates a todo should not know about browser tabs. What could sit between them?
- How do you find out that a tab was closed?
- What happens in the browser when your server restarts?

Done when:

- [ ] The footer says "live, 1 session", and a second tab makes both say 2
- [ ] Adding a todo in one tab shows a `Live(created)` line in the other, and only there
- [ ] Closing a tab brings the other back to 1 session
- [ ] Restarting the server brings the footer back to "live" without a reload
- [ ] After opening and closing ten tabs, the session count is right

### M7: Break it

- [ ] Put `{` in `data/todos.json` and start: a readable error, and the file is untouched
- [ ] Delete the `data` folder and start: it works
- [ ] Make `data/todos.json` read-only or lock its folder, then add a todo: 500, and the list is unchanged
- [ ] Start a second server on the same port: one readable line
- [ ] Throw an error on purpose inside a route: 500 `INTERNAL` with no details, and the server keeps running
- [ ] Kill the server during the 20-POST test: the file is still valid JSON

---

## 10 Stretch goals

None of these need frontend changes unless noted.

1. **Caching.** Send an `ETag` for static files and answer `If-None-Match` with 304.
2. **Streaming.** Send static files without loading each one fully into memory.
3. **Compression.** Gzip text files when `Accept-Encoding` allows it.
4. **HEAD.** Support it wherever GET works, and update 3.8 and `Allow` to match.
5. **Graceful shutdown.** On Ctrl+C, finish writes in progress, end every event stream, then exit.
6. **Rate limiting.** More than 30 writes in 10 seconds from one address gets 429 with `Retry-After`.
7. **Content-Security-Policy.** The frontend already works under `default-src 'self'`.
8. **Event replay.** Give events an `id` and use `Last-Event-ID` to resend what a tab missed.
9. **Tests.** Cover your validation and filters with `node:test`.
10. **Due dates.** Design the field, rules and parameters yourself, then ask me for the frontend.
