---
name: gdrive-project-permissions
description: 'Enforces the user''s cross-project Google Drive folder permission structure: strictly scoping all Drive activity to the current project''s designated Drive folder, treating its `read/` subfolder as immutable/read-only, and confining file creation, edits, and soft-deletes (via `write/recycle_bin/` with user notification) to its `write/` subfolder. Use this skill whenever browsing, reading, creating, editing, deleting, organizing, or setting up Google Drive files or folders in any project.'
---

# Google Drive Project Folder Permissions

Each project uses a standardized Google Drive folder structure with explicit
read/write boundaries. Always resolve the current project's designated Drive
folder from attached project resources or the user's prompt before running any
`gdrive` command.

## Core Rules

1. **Strict Project Folder Scope**
   - Only access the Google Drive folder explicitly designated for the current
     project.
   - Do **not** list, search, inspect, or modify any files or folders outside
     the current project's designated Drive folder (including parent folders or
     Drive root).
   - When searching, always scope searches inside the allowed project folder or
     its subfolders using `--parent-id <FOLDER_ID>`.

2. **Immutable `read/` Subfolder**
   - Treat `<ProjectFolder>/read/` and everything inside it as strictly
     **read-only / immutable**.
   - Only use `gdrive readonly` commands (`ls`, `info`, `download`, `export`,
     `search --parent-id`, `tree`, `count`) on `read/`.
   - **Never** upload, edit, update, rename, move, trash, delete, or change
     permissions on any file or subfolder inside `read/`.
   - If a task requires editing or transforming a file from `read/`, create a
     new output file inside `write/` and leave the original in `read/`
     untouched.

3. **Writable `write/` Subfolder & Recycle Bin**
   - Treat `<ProjectFolder>/write/` as the workspace where you may create,
     upload, edit, update, rename, organize, and manage files and subfolders.
   - **Deleting inside `write/`:** Deletions inside `write/` are permitted as
     soft-deletes:
     - Move files or folders to be deleted into
       `<ProjectFolder>/write/recycle_bin/` using `gdrive mutate mv` (create
       `recycle_bin` inside `write/` first if it does not already exist).
     - **Always notify the user** in your response, listing every item moved to
       `write/recycle_bin/`.
     - Never permanently delete items from `write/recycle_bin/` or run
       `gdrive mutate empty-trash` unless explicitly requested by the user.
   - Do not create or modify files directly at the project folder root outside
     `write/` unless the user explicitly asks.
   - Never widen sharing permissions (e.g., `gdrive mutate share --type anyone`)
     unless explicitly requested.

## Setting Up a New Project Folder

When setting up Google Drive for a new project:

1. Verify access with `gdrive readonly info <PROJECT_FOLDER_ID> --json`.
2. If `gdrive` returns `404 File not found` / `permission denied`, do **not**
   search outside the folder—ask the user to select/connect the folder via the
   project's Google Drive picker or share it with the connected Google account.
3. Inspect existing children with
   `gdrive readonly ls <PROJECT_FOLDER_ID> --max 50 --json`.
4. Create any missing standard folders when requested:
   - `gdrive mutate mkdir "read" --parent <PROJECT_FOLDER_ID>`
   - `gdrive mutate mkdir "write" --parent <PROJECT_FOLDER_ID>`
   - `gdrive mutate mkdir "recycle_bin" --parent <WRITE_FOLDER_ID>`
