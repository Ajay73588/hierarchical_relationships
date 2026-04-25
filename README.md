# BFHL Hierarchy Project

Complete Node.js + Express backend and a simple frontend for the SRM Full Stack Engineering Challenge PDF.

## Folder Structure

```text
Bajaj/
├── backend/
│   ├── package.json
│   └── src/
│       ├── config.js
│       ├── server.js
│       └── treeProcessor.js
├── frontend/
│   ├── app.js
│   ├── index.html
│   └── styles.css
├── tools/
│   └── extract-pdf-text.js
├── .gitignore
└── README.md
```

## Run Instructions

1. Open a terminal in `backend`.
2. Install dependencies:

```bash
npm install
```

3. Optional: set your identity fields before starting the server.

Windows PowerShell:

```powershell
$env:USER_ID="kajay_23122004"
$env:EMAIL_ID="kk1204@srmist.edu.in"
$env:COLLEGE_ROLL_NUMBER="RA2311050010046"
```

4. Start the app:

```bash
npm start
```

5. Open `http://localhost:3000` in the browser.

## API

### Endpoint

`POST /bfhl`

### Request Body

```json
{
  "data": ["A->B", "A->C", "B->D"]
}
```

### Response Fields

- `user_id`
- `email_id`
- `college_roll_number`
- `hierarchies`
- `invalid_entries`
- `duplicate_edges`
- `summary`

## Example Input From The PDF

```json
{
  "data": [
    "A->B",
    "A->C",
    "B->D",
    "C->E",
    "E->F",
    "X->Y",
    "Y->Z",
    "Z->X",
    "P->Q",
    "Q->R",
    "G->H",
    "G->H",
    "G->I",
    "hello",
    "1->2",
    "A->"
  ]
}
```

## Example Output From The PDF

```json
{
  "user_id": "johndoe_17091999",
  "email_id": "john.doe@college.edu",
  "college_roll_number": "21CS1001",
  "hierarchies": [
    {
      "root": "A",
      "tree": {
        "A": {
          "B": {
            "D": {}
          },
          "C": {
            "E": {
              "F": {}
            }
          }
        }
      },
      "depth": 4
    },
    {
      "root": "X",
      "tree": {},
      "has_cycle": true
    },
    {
      "root": "P",
      "tree": {
        "P": {
          "Q": {
            "R": {}
          }
        }
      },
      "depth": 3
    },
    {
      "root": "G",
      "tree": {
        "G": {
          "H": {},
          "I": {}
        }
      },
      "depth": 2
    }
  ],
  "invalid_entries": ["hello", "1->2", "A->"],
  "duplicate_edges": ["G->H"],
  "summary": {
    "total_trees": 3,
    "total_cycles": 1,
    "largest_tree_root": "A"
  }
}
```

## Logic Notes

- Entries are trimmed before validation.
- Only the exact `X->Y` format is valid, where `X` and `Y` are single uppercase letters.
- Self-loops such as `A->A` are invalid.
- Duplicate edges are tracked once after the first occurrence.
- Multi-parent conflicts keep the first encountered parent and silently discard later parent edges for that child.
- Connected groups are processed independently.
- Cyclic groups return `tree: {}` and `has_cycle: true`, without a `depth` field.
- Non-cyclic groups return a nested tree and depth equal to the longest root-to-leaf node count.
- If a cyclic group has no natural root, the lexicographically smallest node is used.
- `largest_tree_root` prefers greater depth and uses lexicographical order as the tie-breaker.
