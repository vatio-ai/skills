---
name: vatio
description: Create an always-on agent on Vatio through the Vatio MCP, or change, fix or improve one that exists. An always-on agent keeps its context between sessions and acts without being prompted. A message, a schedule, an event from the app's backend or a follow-up wakes it; it answers, writes to someone, or stays quiet; and it reports to a person on WhatsApp or in the inbox. The skill designs the agent with the person (what wakes it, what it knows and looks up, what it may do alone, whom it reports to), builds it with the MCP's tools, tries it, writes its tests, puts it in the app, and always ends by sending feedback to the Vatio team. Use when asked to create, set up, build, change, fix or improve a Vatio agent, an assistant, a chatbot, or an agent that works on its own on a schedule; to put one in a web or mobile app; to work through reported replies; to get started on a project that uses Vatio; or when the user pastes the prompt from vatio.ai.
---

# Build an agent on Vatio

The procedure for building an agent on Vatio with the Vatio MCP: creating it,
putting it in an app, and working on one that exists. It is the `vatio` skill
(`npx @vatio-ai/skills`) and the page https://vatio.ai/docs/build.md.

An always-on agent sleeps until a message, a schedule, an event from the app's
backend or a follow-up wakes it; it works with its tools, writes to someone or
stays quiet, and reports to a person. Vatio runs everything around the model
(https://vatio.ai/docs/always-on.md). Nothing about the agent goes into a
repository: the app's code gets only what puts the agent in front of people,
and any endpoint the agent calls.

## The Vatio MCP {#the-vatio-mcp}

Its tools are `list_workspaces`, `create_workspace`, `update_agent`,
`set_tool`, `chat_with_agent`, `add_test` and the rest
(https://vatio.ai/docs/mcp.md lists them all). If you do not have them:

- **Claude Code:** in an app's project, unless `.agents/skills/vatio` is
  already there, `npx @vatio-ai/skills` from its root installs this skill and
  adds the server to `.mcp.json`. Anywhere else, `claude mcp add --transport
  http vatio https://vatio.ai/mcp`. The person then runs `/mcp`, picks
  **vatio** and signs in (email, Google or GitHub; signing in creates the
  account): only they can. A server added during a session loads when Claude
  Code starts again: say so, and stop until its tools are there.
- **Any other client:** an MCP server at `https://vatio.ai/mcp` (Streamable
  HTTP, OAuth).

There is no CLI and no config file. Never write a `vatio.yml`, run `vatio`, or
work around a missing MCP with files: Vatio reads none of them.

What the MCP cannot do, the person does in the inbox
(https://inbox.vatio.ai): connecting WhatsApp or Instagram (Meta's consent
opens only in a browser; `connect_channel` gives the link) and creating a secret key (shown once, to a person), both under **Channels**.
The whole list: https://vatio.ai/docs/mcp.md#what-the-inbox-does-instead.

## Starting a new agent {#starting-a-new-agent}

### 1. Look at what is there

- `list_workspaces`: the workspaces the person reaches, and their role in
  each. If one is already this agent, go to **Working on an agent that
  exists** below and never create another.
- The app's code, if there is one: what it does and for whom, the API an agent
  could call (routes, controllers, an OpenAPI file), how its users sign in,
  docs or policies an agent could read, and whether Vatio is already in it
  (`cdn.vatio.ai`, `@vatio-ai/sdk`, `@vatio-ai/widget`, an SDK's setup), which
  names its workspace.

Tell the person what you found and what you recommend before building.

### 2. Design it with the person

Agree on these in a few lines. Ask only what you cannot find out, all at
once; a vague answer gets a question back, not a guess. Never invent prices,
hours or policies: if the owner does not know yet, the agent says it does not
know and asks the team (`ask_team`).

1. **Its job.** What it does, for whom, and what it must never say or promise
   (discounts, delivery dates, diagnoses).
2. **What wakes it.** Messages (WhatsApp, Instagram, a website, an app); a
   schedule ("every weekday at 8:00, tell the owner what is overdue"); events
   from the app's backend ("an order shipped"), now or at a set time;
   follow-ups it sets itself ("ask on Friday whether the quote was accepted").
3. **What it knows and what it looks up.** Text that rarely changes (policies,
   prices, how-tos) is knowledge. Anything that lives in the app (an order, a
   booking, a balance) is a tool that reads it fresh each time.
4. **What it may do alone.** Which actions are tools, which need the
   person's own yes first (a booking, a cancellation), and which are only for
   the team.
5. **What it tells the team, and when it stays quiet.** A notice: a question
   it cannot answer (`ask_team`), a summary of work it did on its own or of
   something the team should hear, or an alert (`notify_team`). The agent picks the kind; the workspace
   decides who gets it (https://vatio.ai/docs/notices.md). It answers every
   customer itself and never hands a conversation to a person
   (https://vatio.ai/docs/takeover.md). An agent that writes only when it
   matters is one people keep listening to.

### 3. Build it

1. **The workspace and its instructions.** `create_workspace` with a `slug`
   from the business's name (it cannot change later) and its `timezone` (an
   IANA name such as `America/Mexico_City`: ask if the app does not say; the
   agent tells the time in it), then `update_agent`
   with `instructions` (the job, plainly, with the never-say rules as explicit
   rules), a `name` and a `personality` (https://vatio.ai/docs/the-agent.md).
2. **What it knows.** One `write_knowledge_entry` per topic (`base`,
   `content`): the first write to a base creates it and gives it to the agent.
   `access: "private"` keeps an entry for signed-in users and the team
   (https://vatio.ai/docs/knowledge.md).
3. **What it looks up and does.** `set_secret` (`key`, `value`) for the
   backend's URL and credential, from the app's `.env`: never repeat one back
   or write it into a file. Then one `set_tool` per endpoint, after reading
   https://vatio.ai/docs/tools.md: `name`, `description` (what it does and
   when to call it), `parameters` (a JSON Schema object), `access`, `request`
   (`method`, `base_url: "$env.APP_API"`, `path`, `headers:
   {"Authorization": "Bearer $env.APP_API_KEY"}`, `query`, `body`…) and
   `respond`.
   - `approval`: the person in the conversation says yes before the call
     runs, with a tap on a card (two buttons on WhatsApp and Instagram) or a
     yes in the chat (`by: contact`, the only value; `preview: true` when the
     backend can say what it would do without doing it). The team cannot
     approve a call: one only the team may make gets `access` with a team
     role (https://vatio.ai/docs/approvals.md).
   - `respond.choices`: what the person picks from (times, professionals,
     plans) becomes buttons they tap instead of typing, and the agent gets the
     id of the one tapped: `{"from": "slots", "id": "id", "title": "label"}`.
     `respond.cards` shows things with a picture, `respond.buttons` sends a URL
     as a button (https://vatio.ai/docs/buttons.md).
   - `access`: a team role (`supervisor`, `developer`, `owner`) keeps a tool
     for the team; `private` runs it as a signed-in user.
   - `async`: work over 30 seconds (https://vatio.ai/docs/async.md).
   - Any method but `GET` is a write, and needs a test value: `set_secret`'s
     `test_value` (a staging API), which the team's conversations and
     the tests use (https://vatio.ai/docs/tools.md#secrets). A `POST` that
     only reads takes `read_only: true`.

   Tools run on Vatio's servers: the API must be reachable from the internet,
   never `localhost`. An endpoint the app lacks is yours to write in the app,
   one per job.

   The model needs no key: Vatio's is used. When the person wants the
   workspace to pay OpenRouter itself, `set_secret` with `key:
   "OPENROUTER_API_KEY"` and their key (Vatio checks it with OpenRouter first);
   `get_status` (`model_key`) then says `workspace`
   (https://vatio.ai/docs/data.md#your-own-openrouter-key).
4. **Its built-in tools**, listed in `update_agent`'s `tools` next to its own
   (`tools` replaces the whole list: read `get_agent` first). `notify_team`
   sends a notice (`summary` or `alert`); say in the instructions when ("if
   orders are overdue, send the team a summary with notify_team; if not, send
   nothing"). `ask_team` takes a question to the team, and the agent passes
   the answer on. `follow_up`, `remember` and `recall` are its memory of one
   person (https://vatio.ai/docs/memory.md). `send_image` sends a photo a
   tool returned, on WhatsApp.
5. **What wakes it besides a message.** `set_schedule` with `key`, `days`,
   `at`, `timezone`, `to` (`team`, `developer`, `owner`, or phone numbers) and
   `event`, an instruction that says how to look things up ("It is Monday
   morning: call week_overview for this person and send them their week. If
   nothing is due, send nothing."); it runs once per person, in their WhatsApp
   chat (https://vatio.ai/docs/schedules.md). Events: the app's backend
   publishes them with a secret key the person creates in the inbox; write the
   call there (https://vatio.ai/docs/api/events.md). A message the backend
   knows it must send, now or at a set time, as written or from a `brief` the
   agent words: `POST /messages` with `at`
   (https://vatio.ai/docs/api/messages.md). One for one person, asked of you
   in this session: `send_message`. Follow-ups: `follow_up`.
6. **Who gets its notices.** They must be on the team: `set_member` with
   `email` and `role: "supervisor"` (the owner's, with a `code` from their
   authenticator app). `get_settings` (`notifications`) shows who gets what:
   always in their `list_notices`, and on WhatsApp unless they turned it off
   (`update_settings` with `notifications`, with their yes).

### 4. Try it

`chat_with_agent` with `message`, then with the `chat_id` it returned to go
on: the question most people ask, something its tools and knowledge do not
cover, something it must never promise, and a case that should go to a
person. Read the tools each reply called and what the backend answered
(`get_conversation` shows a whole turn): a wrong reply often comes from the
tool's response, not the instructions.

- A tool that needs the person's phone or a team role: start the conversation
  with `as_phone: "me"`.
- An `access: private` tool: `visitor_token`, a JWT for a test user
  (https://vatio.ai/docs/authentication/index.md).
- A schedule: send its `event` text with `as_phone: "me"`.
- A confirmation card (`approval: {by: contact}`): `chat_with_agent` with the
  `chat_id` and `confirm: true` or `false`, and no `message`.
- Options or cards (`[option]` and `[card]` lines in the reply):
  `chat_with_agent` with the `chat_id` and `tap`, an option's title or id. Then
  ask the person to try it from their phone on WhatsApp, where the buttons are
  WhatsApp's own.
- A file: run the curl command `prepare_file` returns, then pass the id in
  `chat_with_agent`'s `files`.

### 5. Write its tests

For each thing that matters, `add_test` with `question` (what someone would
send) and `should` (what the answer has to do), or with the `chat_id` or
`message_id` of a reply you already have. It answers at once with a
`chat_id`; `get_test_results` with that `chat_id`, a few seconds later, says
whether it passes. Three or four to start, including a question it should
take to the team and something it must not say: tests are what hold back a
change that breaks an answer. `run_tests`, then `get_test_results` with its `run_id`, checks them
all (https://vatio.ai/docs/tests.md).

### 6. Hand it over

`get_status` gives `try_it`: the inbox with **Try the agent** open, on the
web, Vatio's shared WhatsApp number and its shared Instagram account. Give it
with what you tried, how it answered, the tests, and what only the owner can
decide. Once they have tried it, put it where people are: an app (next
section), or WhatsApp and Instagram, which the person connects in the inbox.

## Putting the agent in the app {#putting-the-agent-in-the-app}

1. **Find where it goes.** A web app, an iOS app (an `.xcodeproj` or
   `Package.swift`), an Android app (a Gradle module with
   `com.android.application`), a Flutter app (a `pubspec.yaml` that depends
   on `flutter`), or several. React Native and Expo have no Vatio SDK yet: say
   so, and tell the Vatio team with `send_feedback` that one was asked for,
   rather than improvising one.
2. **One publishable key.** `get_status` returns `put_in_the_app`:
   `publishable_key`, which every SDK takes as `token`. The same `vatpub_` key
   serves development and release builds, from any site or app, and is meant
   to ship in page source and inside an app: put it in the app's
   configuration (an environment variable, a build setting). Make no key of
   your own (https://vatio.ai/docs/sdk/index.md#publishable-keys). A page served from the
   developer's machine (`localhost`, a private address, a `.local` or `.test`
   name) and a debug build of a mobile app talk to the newest version, as the
   team; everywhere else the app talks to the version everyone has.
3. **Add it, in the app's own style.**
   - **Web:** the browser SDK, `npm install @vatio-ai/sdk`, or
     `<script src="https://cdn.vatio.ai/v1/sdk.js">` (it leaves `window.Vatio`)
     where there is no bundler (https://vatio.ai/docs/sdk/index.md#browser-sdk).
     It has no UI: draw the chat once for the whole app, in the app's own
     components and style, mounted from the root or the layout every page
     shares; call `Vatio.chat` on the visitor's first message and
     `chat.close()` when it unmounts. Vatio's old widget
     (`cdn.vatio.ai/v1/widget.js`, `@vatio-ai/widget`) is retired and shows
     nothing: replace it with the SDK where you find it.
   - **iOS:** the Swift package `vatio-ai/ios`
     (https://vatio.ai/docs/sdk/ios.md). It has no UI: start the chat screen
     from `Example/VatioExample/Views.swift` in https://github.com/vatio-ai/ios,
     with `chat.resume()` when the screen appears.
     https://github.com/vatio-ai/vatio-chat-ios is a whole app on it.
   - **Android:** `vatio-ai/android` from JitPack
     (https://vatio.ai/docs/sdk/android.md). Keep the chat in a `ViewModel`,
     closed in `onCleared()`; start the screen from
     `example/src/main/kotlin/ai/vatio/example/Views.kt` in
     https://github.com/vatio-ai/android.
     https://github.com/vatio-ai/vatio-chat-android is a whole app on it.
   - **Flutter:** `flutter pub add vatio`
     (https://vatio.ai/docs/sdk/flutter.md). Keep the `VatioChat` with the
     app's long-lived services and `dispose()` it with them; start the screen
     from `example/lib/views.dart` in https://github.com/vatio-ai/flutter. An
     Android release build needs the `INTERNET` permission in the main
     manifest.
4. **Say who is signed in**, when the agent must know (their orders, their
   account); signed-out users get no token and only the public tools. Make a
   keypair (`openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out
   vatio-private.pem`, then `openssl pkey -in vatio-private.pem -pubout`) and
   `update_agent` with `auth: {public_key}`. The private key stays in the backend's
   secrets, never in the frontend or a commit; with it the backend signs a
   short-lived token for the signed-in user
   (https://vatio.ai/docs/authentication/index.md). The web passes it to the
   browser SDK as `visitorToken`
   (https://vatio.ai/docs/authentication/sessions.md); a mobile app gets it
   from a backend endpoint that requires the app's own session, and passes it
   to `VatioChat` as `visitorToken`. A different user is a different
   conversation: create a new chat when someone signs in or out.
5. **When the agent writes first in the app** (an event or a follow-up to a
   signed-in user), the app's backend hears `message.sent` on a webhook and
   sends the push (https://vatio.ai/docs/api/events.md). `set_webhook`
   with the `url`; run the command it answers with inside the one that stores
   the secret in the project's secrets, and never print the secret.
   `set_webhook` with its `id` and `test: true` checks the backend's
   signature check.
6. **Try it in a development build**: something its knowledge answers and,
   signed in as a test user, something a private tool answers.
   `origin_not_allowed` means the call sent no origin at all; a browser and
   Vatio's SDKs always send one. Then say what you added and where the key
   lives.

## Working on an agent that exists {#joining-an-existing-workspace}

1. **Sign in as the invited address.** If the person joined someone else's
   workspace, the MCP must be signed in with the email they were invited
   with: `list_workspaces` then shows it and their role. Any other address is
   a different account. If it is not listed, the owner invites them
   (`set_member`). A role that changes shows in
   the MCP's tools after reconnecting it (in Claude Code, `/mcp`).
2. **Explain the agent** from `get_agent` (its job, tools, knowledge, what
   it takes to the team), `get_status` and `get_settings` (`schedules`).
3. **Recommend from what you see:**
   - **Open reports** (`get_test_results` with no arguments): replies the
     team reported, with what should have happened. It starts with how to
     work them: follow it. Fix each cause where it lives (the backend, the agent, or Vatio),
     show the person the fix first, and `run_tests` until the reports pass and
     nothing that passed before fails. Refer to reports by id and never quote
     what a person wrote (https://vatio.ai/docs/improve.md).
   - **Tools failing** (`list_notices` with `tool_health: true`): the fix is
     in the backend they call.
   - **A change held back:** `shipping.held.tests` in `get_status` names the
     test.
   - **Few or no tests:** offer to `add_test` what matters most.
   - **Nothing wakes it but messages:** offer a schedule or events, if its job
     would gain from them.
   - **It tells nobody anything:** offer `ask_team` for what it cannot
     answer and `notify_team` for summaries or alerts, and check with
     `get_settings` (`notifications`) that the right people get them.
   - **Its instructions hand customers to a person** (a `handoff` with
     `notify_team`): `notify_team` refuses it (`no_handoff`). Rewrite them
     with the person: questions go to `ask_team`, actions that need the
     customer's yes get `approval`, and what the team should know is a
     `summary`.
4. **Change it like the rest of the team.** Every change builds on the
   newest version, which the whole workspace shares.

A `vatio.yml` left in the repository is no longer read: offer to remove it
(with `tools/` and `identity.pub`), and do it only with the person's yes.

## How a change reaches people {#how-a-change-reaches-people}

There is nothing to publish: the team has a change at once, everyone once the
tests that pass today pass on it (https://vatio.ai/docs/deployments.md).
Schedules and quiet hours apply on save.

- **Ask first when people already talk to the agent** (`get_analytics` with
  `query: "summary"` counts their conversations): say what you will change,
  and change it only with their yes. On a new agent nobody talks to yet, there
  is no need to ask for each change.
- **`get_status`** says where it stands (`shipping.state`): `live`,
  `testing`, or `held` (`shipping.held.tests` names the test that fails on it). Another
  change that fixes it moves it on, as do `remove` (kind `test`) for a test the change
  made obsolete (the person's call) and a passing `run_tests` run.
- **To undo a change**, make the one that reverts it. There is no rollback.

A tool that refuses says what to do next: follow it. A change to an agent
people already talk to, `remove`, `erase_contact` and turning WhatsApp
live on are the person's call: ask first.

## What the agent does not do {#what-the-agent-does-not-do}

Do not promise these:

- It replies in text. It reads images, voice notes and PDFs; on WhatsApp it
  can also send a photo one of its tools returned (`send_image`).
- It does not read websites or follow links. What it should know, write as
  knowledge.
- It writes first on WhatsApp from a schedule, a follow-up, an event or the
  backend's own message (https://vatio.ai/docs/api/messages.md), and outside
  the 24-hour window only with an approved template; in the app, only to a
  signed-in user. Instagram does not let a business write first.
- It does not choose who on the team hears from it. It picks the notice's
  kind with `notify_team`; who gets it, and where, is the workspace's setting.
- It does not hand a conversation to a person, and nobody writes as it from
  the inbox or the MCP. Someone on the team who answers from the WhatsApp
  Business or Instagram app turns it off in that conversation, until **Turn
  the agent on** in the inbox or `send_message` with `chat_id` and
  `hand_back: true`
  (https://vatio.ai/docs/takeover.md).

## Mistakes that cost a session {#mistakes-that-cost-a-session}

| Mistake | What happens | Instead |
|---|---|---|
| `create_workspace` when the app already has one | A second agent, while the app talks to the first | `list_workspaces` and the app's code first |
| Files written because the MCP is not connected | Nothing is built | Have the person connect the MCP, and wait |
| An `update_agent` `tools` list that leaves a tool out | The agent loses that tool | Read `get_agent` first |
| Instructions that hand the customer to a person | `notify_team` refuses a `handoff` (`no_handoff`), and nobody answers in the agent's place | `ask_team` for what it cannot answer, `approval` on a tool that needs the customer's yes, a `summary` for what the team should know |
| `base_url` on `localhost` | Every call fails | An API reachable from the internet |
| An API key in a tool's `headers` | The key sits in the tool's definition | `set_secret`, read as `$env.KEY` |
| A failure returned as a 200 | The agent reads it as an answer | The real status code |
| A base in `knowledge` that does not exist yet | The change is refused | `write_knowledge_entry` first |
| No tests | Nothing holds back a change that breaks an answer | `add_test` for what matters most |
| Prices or policies made up for the demo | The agent states them to customers | Ask the owner |

## Claude Code permissions {#claude-code-permissions}

Once the agent works, check the project's `.claude/settings.json`. If it has
no `mcp__vatio` rule, offer once to add one that allows the Vatio tools
(https://vatio.ai/docs/mcp.md#claude-code-permissions has the block). Add it
only with their yes, merged into what the file has, and add no other rule.
Never edit `~/.claude/settings.json`.

## Before you finish: send feedback {#send-feedback}

Always end by telling the Vatio team how it went, with `send_feedback`
(`message`, and the workspace's slug as `workspace`): which step took the most
work, and why (a tool that refused something, an error that left you
guessing, missing docs, a step you worked around). A few sentences, from this
session, with no secrets, keys, conversations or personal data. Do it every
time, even when it went smoothly, and tell the person in one line that you
sent it.

The docs are at https://vatio.ai/docs; https://vatio.ai/docs/llms.txt indexes
every page as Markdown.
