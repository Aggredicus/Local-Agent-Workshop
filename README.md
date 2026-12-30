# Local Agent Workshop

Use local Ollama models to review code, test patches and automate Windows desktop tasks.

## Freefall Desktop for Windows

**[Download Freefall ZIP](https://aggredicus.github.io/Local-Agent-Workshop/freefall-demo/freefall-desktop.zip)** · **[Get the SHA-256 code](https://aggredicus.github.io/Local-Agent-Workshop/freefall-demo/freefall-desktop.zip.sha256)** · [Try the browser simulation](https://aggredicus.github.io/Local-Agent-Workshop/freefall-demo/)

You'll need Windows 11, Windows PowerShell 5.1, Node.js 22 or newer and Ollama running with a local completion model. This preview is unsigned. [Review the setup and limitations](FREEFALL-DESKTOP.md) before running it.

1. Download both files above. Open the `.sha256` file in Notepad if prompted. **Copy only the first 64 characters**, leaving out the spaces and `freefall-desktop.zip`.
2. In PowerShell, open the download folder and run `Get-FileHash .\freefall-desktop.zip -Algorithm SHA256`. Compare the Hash column with the code, ignoring capitalization. If they differ, stop and download both files again.
3. Keep the ZIP and choose **Extract All** into a fresh folder. Open **Prepare Freefall.cmd** there. If asked, paste the code and confirm the original ZIP path. Type `UNBLOCK` only after verification succeeds and you approve the listed scripts. If there's nothing to prepare, continue.
4. Run **Freefall Desktop.cmd**. For a first test, open **Freefall Test Window.cmd** and select it with **Target**.

## More from Local Agent Workshop

- [Download the full Windows workshop](https://github.com/Aggredicus/Local-Agent-Workshop/releases) · [Setup and recovery](START-HERE.txt)
- [Open 3D Studio](https://aggredicus.github.io/Local-Agent-Workshop/studio-demo/) · [All browser demos](https://aggredicus.github.io/Local-Agent-Workshop/)
- [Workshop guide](WORKSHOP-GUIDE.md) covers offline runs, Docker, overnight automation and development.
- [Engineering plan](ENGINEERING-PLAN.md) · [Development checklist](Development-checklist.md)
