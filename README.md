# CloudTrim

![CI](https://github.com/nimisha-m-iyer/cloudtrim/actions/workflows/ci.yml/badge.svg)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

**CloudTrim helps you find and cut wasted cloud spending.**

Companies often pay for cloud servers, disks and databases that sometimes nobody uses. CloudTrim keeps a list of these resources, spots the wasteful ones, and shows how much money you could save every month.

![Dashboard](docs/screenshots/dashboard.png)

## What it does

- **Dashboard:** shows your total monthly cost, how much of it is avoidable, and which resources would save the most.
- **Inventory:** a searchable list of all your cloud resources. Filter by provider (AWS, Azure, GCP) or environment, or show only the wasteful ones.
- **Add, edit and delete** resources. Mistakes are explained next to the field, for example "Monthly cost cannot be negative".
- **Keep:** if a flagged resource is there on purpose, click Keep and it stops counting as waste. You can review it again later.
- **Duplicate protection:** you can't add the same resource twice. The same name is fine in a different provider, region or environment.

### How waste is detected

Every resource is checked against a few simple rules. They live in one file, `server/src/services/wasteAnalyzer.js`, so they are easy to read and test.

| Finding | What it means | Rule | Savings counted |
|---|---|---|---|
| Orphaned | Paying for something that isn't in use | The resource is unattached or stopped | 100% of its cost |
| Idle | Almost never used | Compute or database with average CPU **below 5%** | 90% of its cost |
| Oversized | Bigger than it needs to be | Compute or database with average CPU from **5% up to 20%** | 50% of its cost |
| No owner | Nobody is responsible for it | The owner field is empty | Nothing, it only needs an owner |

A few more details:
- Storage and network resources are never judged by CPU.
- A resource with no CPU data is never called idle.
- For idle resources in production, the message asks you to confirm with the owner first instead of suggesting to stop them.
- Resources you mark as **Keep** are ignored.

## Screenshots

| Inventory | Add a resource | Duplicate error |
|---|---|---|
| ![Inventory](docs/screenshots/inventory.png) | ![Add form](docs/screenshots/add-form.png) | ![Duplicate error](docs/screenshots/duplicate-error.png) |

## Technologies

| Part | Tools |
|---|---|
| Database | MongoDB with Mongoose |
| Backend | Node.js, Express |
| Frontend | React (built with Vite) |
| Validation | Zod |
| Testing | Jest and Supertest |
| Running and checking | Docker, Docker Compose, GitHub Actions |

## How it is built

```mermaid
flowchart LR
  A[React app] -->|API calls| B[Express API]
  B --> C[Waste checker]
  B --> D[(MongoDB)]
```

The React app asks the Express API for data. The API checks the input, saves resources in MongoDB, and uses the waste checker to decide what is wasteful.

```
cloudtrim/
├── client/                 React app
│   └── src/
│       ├── components/     Dashboard, Inventory, ResourceForm
│       └── api.js          talks to the backend
├── server/                 Express API
│   ├── src/                app, routes, controllers, models, validators, services, seed script
│   └── tests/              unit tests and API tests
├── docs/screenshots/       images used in this README
├── docker-compose.yml      runs everything with one command
└── .github/workflows/      automatic tests on GitHub
```

## Setup and run

### Step 1: Get the code (needed for both options)

You need [Git](https://git-scm.com/downloads). Open a terminal and run:

```bash
git clone https://github.com/nimisha-m-iyer/cloudtrim.git
cd cloudtrim
```

All the commands below are run from inside this `cloudtrim` folder.

### Option 1: Docker (easiest)

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/), and it must be running.

```bash
docker compose up --build
```

Wait until the logs settle, then open a **second terminal**, go to the same `cloudtrim` folder, and load the sample data:

```bash
docker compose exec server node src/seed.js
```

Open **http://localhost:8080**. The sample data has 12 resources costing $3,109 per month, with $1,358 that could be saved.

To stop: press `Ctrl+C` in the first terminal, then run `docker compose down`.

### Option 2: Run on your computer

You need [Node.js](https://nodejs.org/) 22 and a MongoDB database (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster works).

**1. Start the backend** (from the `cloudtrim` folder)

```bash
cd server
cp .env.example .env
notepad .env
```

Open `.env` and fill in your values. At minimum, set `MONGODB_URI` to your database address.
Set `MONGODB_URI` to your database address, for example:
- a free MongoDB Atlas address: `mongodb+srv://USER:PASSWORD@YOUR-CLUSTER.mongodb.net/cloudtrim?retryWrites=true&w=majority`
- or a MongoDB running on your own computer: `mongodb://127.0.0.1:27017/cloudtrim`

The database name at the end must be `cloudtrim`, with one slash before it. Then:

```bash
npm install
npm run seed      # adds the sample data
npm run dev       # API runs on http://localhost:5000
```

**2. Start the frontend** (open a new terminal, go to the `cloudtrim` folder)

```bash
cd client
npm install
npm run dev       # app runs on http://localhost:5173
```
Please be careful to remove the "#" comments before copying to cmd.

Open **http://localhost:5173**.

## Tests

```bash
cd server
npm test
```

There are 23 automatic tests:
- 13 unit tests for the waste rules.
- 10 API tests that create, filter, update and delete resources, send bad input, and try duplicates.

The API tests delete data, so they need a separate database. Set `TEST_MONGODB_URI` in `.env` to a database whose name ends in `_test`. The tests refuse to run against any other name. Without it, the tests try to start a temporary in-memory MongoDB, which downloads a large file the first time.

GitHub Actions runs all the tests and builds the frontend on every push, so the badge at the top shows whether the project is healthy.

I also tested these by hand: search, both filters, "Only wasteful", paging, add, edit, Keep, delete, the duplicate error, and what the app shows when the backend is stopped.

## API

| Method | Path | What it does |
|---|---|---|
| GET | `/api/resources` | List resources (filters: `search`, `provider`, `environment`, `wasteOnly`, `page`, `limit`) |
| POST | `/api/resources` | Add a resource |
| GET | `/api/resources/:id` | Get one resource |
| PUT | `/api/resources/:id` | Update a resource |
| PATCH | `/api/resources/:id/dismiss` | Mark "keep on purpose", or undo it |
| DELETE | `/api/resources/:id` | Delete a resource |
| GET | `/api/stats/summary` | Numbers for the dashboard |

Bad input returns a clear error message, and validation errors say which field is wrong.

## AI development experience (Code0)

I used the Code0 VS Code extension to understand my own code, review it for problems, and find gaps in my tests. I treated every suggestion as a draft, I read it, checked it against how my app really works, and tested it before keeping anything. Some suggestions were wrong or didn't apply, and I rejected those and implemented the useful ones.

I also used Claude as a general assistant to debug setup problems (Vite, Docker, CI) and code.

### 1. Understanding and reviewing the database model
I used the freemodels in codezero.

- **What I asked Code0:** "Explain `server/src/models/Resource.js` line by line, then suggest any missing validations or indexes, and explain why each would help."
- **How it helped:** It explained every line of the model. It also noticed that my unique index only used name, provider and region, so a development and a production copy of the same server name in the same region would wrongly block each other. It also suggested extra indexes and validations.
- **What I checked myself:** I compared each suggestion with how the app really works. The environment point was correct. The suggestion to allow CPU values only for compute resources would conflict with my waste rules, which also use CPU for databases. The extra indexes would not make a noticeable difference with this small amount of data.
- **Result:** I added `environment` to the unique index and wrote an API test that adds the same name in two environments (allowed) and twice in one (blocked, 409). The seed script also resets old indexes, so databases created earlier get the new one. I kept the other index ideas as future improvements.

### 2. Reviewing the inventory page for bugs

- **What I asked Code0:** "Review `Inventory.jsx` for bugs, such as slow responses arriving out of order."
- **How it helped:** It found eight points. The most useful one was a real race condition: when someone types in the search box quickly, an older slow response can arrive last and overwrite the newer results. It also noticed that the Keep and Delete buttons stay clickable while a request is running.
- **What I checked myself:** I tested each point instead of trusting it. Two were wrong: changing the page number already triggers a reload (so no extra refetch is needed), and its proposed cancel code returns the cleanup function from inside an async function, so it would never cancel anything. Two more did not apply: each resource has at most one finding of each type, and React already escapes text, so there is no XSS risk.
- **Result:** I fixed the race condition by numbering every request and ignoring any answer that is not from the newest one. To test it, I temporarily made one-letter searches slow, typed `w` and then `e`, and saw the old results for `w` replace the correct results for `we`. After the fix, the table stayed correct. I removed the temporary delay afterwards.

### 3. Finding missing tests

- **What I asked Code0:** "Look at `resources.api.test.js` and `resourceController.js`. Which important cases are not tested?"
- **How it helped:** It compared my API tests with the controller and listed cases I had not covered: requests for ids that do not exist, combined filters, validation limits, pagination edge cases, and analyzer cases for databases and network resources.
- **What I checked myself:** I opened the tests and the controller and checked each point. Some were wrong. It said the dismiss endpoint was untested and listed it as a POST route, but the real route is PATCH and my update test already used it. It also said the "Only wasteful" checkbox might not refetch, but changing any filter reloads the list. I skipped ideas like floating-point rounding on huge datasets, because they add little for this app.
- **Result:** I added four tests: a 404 for every route when the id does not exist, a combined provider and environment filter, validation errors for a name over 100 characters and an unknown resource type, and dismissing twice to turn the warning back on. The suite went from 23 to 27 tests and all pass. 

### 4. Reviewing the add and edit form

- **What I asked Code0:** "Review `ResourceForm.jsx` for bugs and usability problems, such as the number fields, error messages and what happens while saving."
- **How it helped:** Code0 read the file and gave a long list, but most of it was wrong. One point was useful: the CPU field has no maximum of 100, so the browser accepts values the server rejects. It also correctly noted that the Save button is disabled while saving. It did not notice that old error messages stay on screen after the user starts correcting the form. I found that while testing.
- **What I checked myself:** I compared each claim with the real file and tried the form in the browser. Its main "bug" was wrong: it said the number fields carry an options object, but those fields have no options, so they start empty as intended. It also listed problems that belong to `Inventory.jsx` (the search delay, an unused action function, page buttons) and an unused import that does not exist in this file. In the browser I added a duplicate resource to see the error, started editing the name, and typed 150 into the CPU field.
- **Result:** I made two changes. Error messages now disappear as soon as the user starts correcting the form, and the CPU field now blocks values above 100 in the browser as well as on the server. I did not change the rest, because those suggestions were wrong or did not apply to this file.

## Problems I solved

- **Every query failed but the server looked healthy.** A double slash in the database address (`mongodb.net//cloudtrim`) made the database name `/cloudtrim`. The error message showed the bad name, and removing one slash fixed it.
- **Tests failed in CI and on my machine.** The error was "Missing required sub-document 'driver'". I traced it to a known bug in version 7.6 of the MongoDB Node driver when it runs under Jest. I added the workaround MongoDB suggests (`runtimeAdapters: { os: require('os') }`) in the test connection.

## Known limitations

- There is no login, so anyone who opens the app can change the data.
- Resources are typed in by hand. It does not connect to real cloud accounts or billing data.
- Costs are in US dollars only.
- The waste rules are simple and based on CPU use, status and owner.   They  don't look at history over time.

## Ideas for the future

Login and teams, importing real billing data, cost charts over time, and email alerts when new waste appears.