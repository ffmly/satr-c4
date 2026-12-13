# Satr Guard • حماية الحافظة والمرفقات

**استعمل بيانات وهمية فقط.** التطبيق يخدم محليًا. افتح التطبيق وخليه مصغّر. يراقب النص في الحافظة طول ما هو مفتوح. كي يلقى بيانات حساسة يطلب منك تراجع النسخة المقنّعة. الحافظة ما تتبدلش حتى تضغط «موافق». إذا رفضت، المراقبة تبقى خدامة. كي تغلق البرنامج تتوقف.

**Use fictional examples only.** The desktop app and browser extension run independently of satr-c4-ffmly.vercel.app. Install both for clipboard monitoring and supported chat attachment checks. Neither product guarantees that sensitive information will never leave your device.

## Windows desktop

1. Download Satr-Guard-Windows-x64.zip from https://github.com/ffmly/satr-c4/releases/tag/guard-v1.0.0. Compare its SHA-256 against the published checksum. This is an unsigned prototype. Follow your device's security policy.
2. Extract the entire folder, keep the adjacent files in place and start **Satr Guard.exe**. No separate Node installation is required.
3. Monitoring starts immediately, including the current clipboard. Keep the app running or minimized. It checks the plain-text clipboard approximately every 600 ms. Click **Review** to inspect the proposal and **Approve replacement** to write it to your clipboard. Dismiss leaves it unchanged. Monitoring continues after either action. Closing quits. No startup service is installed.
4. Test by copying `Contact test@example.test`. Dismiss the alert and verify the clipboard is unchanged. Copy a different fictional value such as `0550 12 34 56`, review it, approve and paste into a blank editor. Expect `[PHONE_1]`.

A changed clipboard invalidates a pending proposal. Recopying the identical value may not trigger another alert. Polling can miss brief changes. Other applications can access the original before you approve. Clipboard history and cloud sync are outside Satr. Only plain text is checked, including sensitive text copied from other apps. The app retains a fingerprint for change detection and no intentional clipboard history. The editor clears on inactivity. The desktop app cannot block an upload in another application.

## Browser extension • Chrome or Edge on desktop

1. Download and extract https://satr-c4-ffmly.vercel.app/Satr-Guard-Extension.zip.
2. Open `chrome://extensions` or `edge://extensions`. Enable **Developer mode**, click **Load unpacked**, and select the folder containing manifest.json. Leave this folder in place. Reload existing chat tabs.
3. On claude.ai, chatgpt.com, gemini.google.com, copilot.microsoft.com, chat.deepseek.com and www.perplexity.ai, paste a fictional email. If detected, the original paste pauses. Review and edit the proposed replacement. Click **Paste masked** to insert it or **Cancel**. If an editor refuses insertion, copy or save the reviewed text manually.
4. In a supported chat, select one fictional TXT or DOCX through a standard file input. Choose **Scan locally** to permit reading the file. After review, **Attach TXT** submits a plain-text copy to the chat's attachment handler. This can start an upload immediately. The original is unchanged. Cancel at either stage. For drops and file pastes, save the reviewed TXT and attach it manually.
5. For other sites use the toolbar popup first, then paste or attach the resulting text yourself. Manual opening of a file in the desktop app or popup is explicit permission to process it locally.

**الفايل** في الشات المدعوم يتوقف أولًا. اضغط «موافق» للفحص المحلي، راجع النص، ثم «إرفاق» لرفع نسخة TXT فقط. ما تبدّلش الملف الأصلي. إذا ما ظهرتلكش نافذة الحماية، استعمل الإضافة يدويًا قبل ما ترفع أي ملف.

## Limits and privacy

- Standard text pastes, standard file inputs and drops in supported top-level pages only. Text with no matches can pass without prompting. The extension never clicks Send. Images, PDFs and multiple attachments are blocked on intercepted file events. Plain-text length limit 12,000 UTF-16 units. UTF-8 TXT up to 48 KB and simple DOCX up to 5 MB. Word formatting, images, headers and footers are excluded.
- This extension is an aid for cooperative sites. It cannot isolate the clipboard or file from the destination page. A site may read data through other events, custom pickers, frames, direct clipboard APIs or detached inputs. Some sites reject synthetic attachment events. For stronger separation, use the desktop app first and select only the already reviewed TXT. Review for missed names or context.
- No server, external AI, telemetry, clipboard history database or browser-wide clipboard permission. The desktop process reads local text to detect changes. The extension runs on six specified origins. Removing it or closing the app stops its protection.
- Browser behavior was tested on an intercepted local mock page in Chrome for Testing, without contacting a real chat. The desktop workflow was tested on Linux in an isolated graphical session. The Windows build is cross-packaged and needs a native Windows test. No code-signing or independent audit.

## Development

From the repository root run `python3 guard/build.py` to copy the shared detection engine and DOCX reader into guard/dist. Load guard/dist/extension or run `npm install && npm start` from guard/dist/desktop. Electron is pinned to 45.7.0. Build the Windows archive with `python3 guard/package_windows.py /path/to/electron-v45.7.0-win32-x64.zip` using the official release from https://github.com/electron/electron/releases/tag/v45.7.0. The script verifies the upstream SHA-256 and keeps the runtime licenses.

With Python Playwright installed, run `CHROMIUM=/path/to/chrome-for-testing python3 guard/extension_test.py`. Use a disposable desktop with a separate clipboard for guard/desktop_test.cjs. This test overwrites the test clipboard. Set SATR_ISOLATED_TEST=yes and launch the script with Electron only in that isolated session.
