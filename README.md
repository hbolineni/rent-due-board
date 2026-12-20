# FWAI starter folder

This folder works with any AI coding agent: Kilo, GitHub Copilot, Cursor, Claude Code, Codex, Gemini CLI, Windsurf, Cline, Aider and others. AGENTS.md holds the rules. The other small files only tell each tool to read AGENTS.md.

1. Unzip this into Documents. Keep the name fwai-starter.
2. Open the folder in your agent. In Kilo, VS Code or Cursor: File > Open Folder and pick fwai-starter. In a terminal agent: cd into fwai-starter, then start it.
3. If it asks whether you trust the authors, press Yes, it is your own folder.
4. Ask your agent: Read AGENTS.md and list the rules you must follow before you say a task is done.
5. New project? Duplicate this folder, rename the copy, open the copy.
6. Never paste a key or token into these files. Your agent keeps your key in its own settings.

## Which model?

Each tool picks its model in its own settings. kilo.jsonc sets DeepSeek for Kilo only; other tools ignore it.

To use DeepSeek in GitHub Copilot (VS Code 1.122 or newer):

1. Open the Command Palette.
2. Run "Chat: Manage Language Models".
3. Add a Custom Endpoint, and choose type Chat Completions.
4. Base URL: https://api.deepseek.com/v1
5. Model: deepseek-flash
6. Paste your DeepSeek key there, not in any file.

Agent mode needs a model that supports tools. deepseek-flash does. If you do not see Custom Endpoint, update VS Code.

Any other agent that lets you add an OpenAI-compatible model can use the same base URL, model name and key.
