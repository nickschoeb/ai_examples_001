# AI Examples 001

[![License: CC0-1.0](https://img.shields.io/badge/License-CC0_1.0-lightgrey.svg)](LICENSE)
[![Focus: AI-Assisted Programming](https://img.shields.io/badge/Focus-AI--Assisted_Programming-blue.svg)](#purpose)
[![Format: Prompts + Output](https://img.shields.io/badge/Format-Prompts_%2B_Output-brightgreen.svg)](#examples-directory)

> Real-world prompts, generated code, and workflow notes for teaching and studying AI-assisted programming.

---

## Purpose

This repository is a teaching collection designed to show **both the prompts and the resulting outputs** from AI-assisted software development sessions. There will also be miscellaneous *.md, *.json, *.jsonl, and other files related to using AI.

- Built for courses covering **AI-assisted programming**
- Serves as concrete, inspectable examples for **lectures, walkthroughs, and self-study**
- Each example pairs runnable code with its prompt history, AI output, and AI-use citation

---

## Examples Directory

| # | Example | Description | Stack | Prompts | Tool & Model | Docs |
| :---: | :--- | :--- | :--- | :---: | :--- | :---: |
| **001** | [`ex_001_webgamespaceship`](./ex_001_webgamespaceship) | Offline retro 2D arcade spaceship shooter (`GALACTIC 2048`) | HTML, CSS, JS | 1 code + follow-ups | Antigravity · Gemini Neon Extra High | [`documentation.txt`](./ex_001_webgamespaceship/documentation.txt) |

---

## Example Notes

### [`ex_001_webgamespaceship`](./ex_001_webgamespaceship) — GALACTIC 2048

<p align="center">
  <img src="./ex_001_webgamespaceship/gameplay.gif" alt="GALACTIC 2048 retro arcade gameplay showing alien explosions doubling from 2 to 2048" width="360">
</p>

A retro 2D arcade spaceship shooter built to run **100% offline** in any modern browser. Shooting alien enemies triggers escalating explosion numbers that double on every kill (`2 → 4 → 8 → … → 2048`).

- **Prompting Workflow:** 1 prompt to generate the playable game, plus follow-up prompts to organize files, verify contents, and generate documentation/citations
- **Tech Stack:** Vanilla HTML5 Canvas + CSS + JavaScript (zero external dependencies, custom pixel sprites/bitmap font, procedural Web Audio 8-bit synth)
- **Tool & Model:** Antigravity — Gemini Neon Extra High
- **Documentation:** See [`ex_001_webgamespaceship/documentation.txt`](./ex_001_webgamespaceship/documentation.txt) for the verbatim prompts, AI output, and AI-use citations

<details>
<summary><strong>View original generation prompt</strong></summary>

> make a game playable entirely in the browser with no need for network so completely offline, make it a retro arcade 2D game, spaceships shooting alien enemies but when the enemies explode they show a number starting at 2 which then gets multiplied by 2 until it reaches 2048

</details>

#### How to Run Offline
1. Download this repository (or just the [`ex_001_webgamespaceship`](./ex_001_webgamespaceship) folder).
2. Double-click `index.html` to open it directly in any web browser—no web server or internet connection required.

#### Note for Instructors
1. The standalone html version runs on Brightspace depending on your institutions settings

---

## Using This Repository for Study

1. **Read the prompt first:** Open an example's `documentation.txt` to see how requirements were specified.
2. **Run the output:** Test the generated project locally and observe what worked out of the box versus what needed follow-up prompts.
3. **Inspect & iterate:** Review the source files and try modifying prompts or extending the code yourself.
4. **Discuss:** Discussion in lectures as referenced.

---

## License

This repository is dedicated to the public domain under the [CC0 1.0 Universal](LICENSE) license.
