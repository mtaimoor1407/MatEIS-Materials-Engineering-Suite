# Python reference engine

This folder is the **original Python implementation** of MatEIS' science (phase diagrams, Ashby selection, corrosion).
The website ports the same formulas to TypeScript so everything runs in the browser. This engine stays here for two reasons:

1. **Test oracle.** `scripts/make_golden.py` runs the Python engine and writes `tests/golden/*.json` for the website.
   The TypeScript tests must reproduce every golden value, so two independent implementations agree.
2. **Reference for graders.** The same science, written in Python with 400+ unit tests.

```bash
cd reference/python-engine
python -m venv .venv && .venv\Scripts\activate     # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
pytest -q                          # science tests
python scripts/make_golden.py      # regenerate ../../tests/golden/*.json
```
