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
| **002** | [`ex_002_antigravity_remote_project_setup`](./ex_002_antigravity_remote_project_setup) | Cross-platform Antigravity skill enforcing scoped Google Drive `read/` + `write/` + `recycle_bin/` permissions | Markdown (Antigravity Skill), `gdrive` CLI | Interactive setup + `/learn` | Antigravity (Remote Agents) | [`gdrive_project_permissions.md`](./ex_002_antigravity_remote_project_setup/gdrive_project_permissions.md) |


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

### [`ex_002_antigravity_remote_project_setup`](./ex_002_antigravity_remote_project_setup) — Cross-Platform Google Drive Permissions Skill

This is an example of an *.md file you can use when setting up projects uniformly. I prefer to set up a dedicated folder for each project to isolate and organize. `read` is a folder which should remain immutable, `write` is a folder which the AI can use as needed, and `recylce_bin` is a safe guard against losing anything especially when letting the agentic stuff run a little more free.

A reusable, **cross-platform Antigravity skill** (portable across Antigravity Web/Remote Agents, Desktop App, Mobile, and CLI) developed interactively and persisted with `/learn`. It defines a repeatable, cross-project permission boundary for AI agents working with Google Drive:

- **Strict Project Scope:** Confines all `gdrive` activity to the current project's designated Drive folder.
- **Immutable `read/` Folder:** Restricts the agent to `gdrive readonly` operations on user-supplied source files (any edits must be saved as new copies in `write/`).
- **Writable `write/` Folder + `recycle_bin/`:** Allows creating, editing, organizing, and soft-deleting files inside `write/` by moving deleted items into `write/recycle_bin/` and notifying the user, without permanently purging files.
- **Prompting Workflow:** Created iteratively while setting up a remote project, refined for cross-project reuse (stripping all project-specific IDs), and persisted via `/learn`.
- **Format & Tools:** Antigravity `SKILL.md` (Markdown with YAML frontmatter) + `gdrive` CLI conventions
- **Tool & Surface:** Antigravity (Remote Agents / Web)
- **Skill File:** See [`ex_002_antigravity_remote_project_setup/gdrive_project_permissions.md`](./ex_002_antigravity_remote_project_setup/gdrive_project_permissions.md)

#### How to Use This Skill in Antigravity
1. Save or upload [`gdrive_project_permissions.md`](./ex_002_antigravity_remote_project_setup/gdrive_project_permissions.md) as a skill (`SKILL.md`) in Antigravity—either via **Plugins > Skills > `+` (Add Skill)** for cross-platform account-level reuse, or as `.agents/skills/gdrive-project-permissions/SKILL.md` inside a workspace/repository.
2. Connect a project's Google Drive folder with `read/`, `write/`, and `write/recycle_bin/` subfolders.
3. The skill activates across Antigravity surfaces whenever the agent browses, edits, or sets up Google Drive folders for a project.

---

## Using This Repository for Study

1. **Read the prompt first:** Open an example's `documentation.txt` to see how requirements were specified.
2. **Run the output:** Test the generated project locally and observe what worked out of the box versus what needed follow-up prompts.
3. **Inspect & iterate:** Review the source files and try modifying prompts or extending the code yourself.
4. **Discuss:** Discussion in lectures as referenced.

---

## License

This repository is dedicated to the public domain under the [CC0 1.0 Universal](LICENSE) license.
