# Prompt Testing Playground

A tool for testing prompts the way you would test code. Write several versions of a prompt, give it a labelled test set, and it runs every version on every case through the Gemini API, scores the outputs automatically, and shows which version works best, with the evidence.

![Results grid: prompt versions compared on 26 test cases](docs/results.png)
![Earlier 16-case run: the optimized v2 scored 93.8% against 75% for the original](docs/optimizer-run.png)

## Why I built it

Prompts are usually judged by trying a few examples and going with a feeling. This project replaces that with measurement: the same test cases, the same scoring rules, and a number for each prompt version.

## What it does

- **Prompt versions:** edit, add and remove versions, and tick which ones to include in a run. `{{input}}` marks where each test case goes.
- **Test sets:** edit a labelled set as JSON, or upload a `.json` file.
- **Automatic scoring:** six checks, chosen per run:
  - `json_valid`: the reply parses as JSON
  - `required_fields`: the expected fields are present
  - `label_match`: the label equals the expected one
  - `label_in_text`: a lenient check that the expected label appears anywhere in the reply
  - `max_length`: the reply stays within a character limit
  - `contains`: required keywords appear
- **Results grid:** accuracy per prompt, plus a prompt-by-test grid. Click any cell to see the input, the expected answer, the model's actual output, and why each check passed or failed.
- **Run history:** every run is saved and can be reopened.
- **Prompt optimizer:** sends a prompt and its failed cases to Gemini and asks for an improved version, which you can add and re-run to see whether it really helps.
- **Rate-limit handling:** calls are paced to the free-tier limit, retried when Google says to wait, and answers are cached so unchanged prompts cost nothing to re-run.

## Example experiment

Task: classify customer feedback as `positive`, `negative`, `neutral` or `question`, with two business rules the model cannot guess (any complaint, even inside praise, counts as negative; questions get the `question` label). 26 labelled cases, including sarcasm, mixed feelings, negation, emoji, Hinglish and Tanglish, and a prompt-injection attempt.

| Prompt version | What it contains | Score (26 cases) |
|---|---|---|
| v1 - basic | One plain sentence | 0% |
| v2 - role + strict format | Role and "reply with JSON only" | 57.7% |
| v3 - rules + examples | v2 plus the two rules and 3 examples | 96.2% |
| v4 - rules only | v2 plus the two rules, no examples | 96.2% |

What the results show:

- **v1's 0% measures format, not understanding.** It answered in sentences, so every JSON check failed. With a lenient scorer on an earlier 12-case set, it got 11 of 12 sentiments right.
- **A format instruction fixes the output structure, but only rules fix the cases that depend on your own logic.** v2 failed the cases that rely on the two rules.
- **Examples added nothing once the rules were clear.** v3 and v4 tied.
- **The optimizer helped.** On an earlier test set, it raised v2 from 75% to 93.8% after seeing only two failures. A second round on the other prompt version took it from 60% to 95%.

## How a run works

1. The browser sends the ticked prompts, the test cases and the scorers to the server.
2. For each prompt and each test case, the server puts the test text into `{{input}}` and calls Gemini (temperature 0).
3. The scorers check the reply against the expected answer.
4. A case passes only if **every** check passes. Accuracy is passed cases divided by scored cases. Cases where the API itself failed (for example a rate limit) are excluded, so they never count against a prompt.
5. The run is saved to `server/data/runs/` and returned to the browser.

## Tech stack

React (create-react-app), Node.js, Express, Gemini API. Results are stored as JSON files, and there is no database.

## Project structure

```
prompt-playground/
├── client/                      React app
│   └── src/
│       ├── App.jsx              state, tabs, Run button
│       ├── api.js               all calls to the server
│       └── components/
│           ├── PromptEditor.jsx     edit prompt versions, include in run
│           ├── TestSetEditor.jsx    edit or upload the test set
│           ├── ResultsTable.jsx     accuracy cards, grid, failure details
│           ├── RunHistory.jsx       saved runs
│           └── Optimizer.jsx        suggest an improved prompt
└── server/
    ├── data/
    │   ├── sample-task.json     example task: 4 prompts, 26 tests, 3 scorers
    │   └── runs/                saved runs (not committed)
    └── src/
        ├── index.js             Express entry point
        ├── routes/runs.js       API routes
        ├── runner.js            runs every prompt on every test, pacing and cache
        ├── scorers.js           the automatic checks
        ├── llm.js               the only file that calls Gemini
        └── optimizer.js         builds the improvement request
```

## Run it locally

You need Node.js 18 or newer and a free Gemini API key from Google AI Studio.

**1. Server**
```bash
cd server
npm install
cp .env.example .env     # on Windows: copy .env.example .env, then add your key
npm run dev
```

`server/.env`:
```
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=5000
RPM_LIMIT=14
CONCURRENCY=1
USE_CACHE=true
```

**2. Client** (in a second terminal)
```bash
cd client
npm install
npm start
```

Open http://localhost:3000. The app loads the sample task, and you can click **Run experiment**.

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Is the server up |
| GET | `/api/sample` | The example task |
| POST | `/api/run` | Run prompts against tests and score them |
| GET | `/api/runs` | List saved runs |
| GET | `/api/runs/:id` | One saved run in full |
| POST | `/api/optimize` | Suggest an improved prompt from failed cases |

## Limitations

- **Small test set.** 26 cases on one model and one task. It cannot separate v3 from v4, which tied.
- **The labels encode my rules.** The expected answers follow the two rules I wrote, so prompts that state those rules are expected to do well. One case (`n7`, "Works as described.") is genuinely ambiguous between neutral and positive.
- **Optimizer cases are not fully held out.** Some test cases were later shown to optimizer rounds, so they are no longer unseen data.


