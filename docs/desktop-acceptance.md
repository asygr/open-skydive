# Desktop acceptance on disposable systems

These checks cover parts of [the v0.7.0 device checklist](https://github.com/Valen-Team/open-skydive/issues/78). The application source was [363579f](https://github.com/Valen-Team/open-skydive/tree/363579f215d4f8230b27315b9d00014f39de0a84) unless a release is named. The linked jobs used disposable GitHub-hosted VMs and fictional data. Their logs expire. The [experiment scripts](https://github.com/Valen-Team/open-skydive/tree/c0af473cd23d5decb8de0cc7c4f4ca565ca31cea/tools) are separate from the release workflow. The packaged [X11 recovery report](testing.md#packaged-x11-recovery) covers [#195](https://github.com/Valen-Team/open-skydive/issues/195).

## Released downloads and upgrades · [#224](https://github.com/Valen-Team/open-skydive/issues/224)

All four tested v0.6.5 downloads (EXE, DEB, PKG and DMG) matched their individual checksum files and the corresponding entries in [SHA256SUMS.txt](https://github.com/Valen-Team/open-skydive/releases/download/v0.6.5/SHA256SUMS.txt) and [latest.json](https://github.com/Valen-Team/open-skydive/releases/download/v0.6.5/latest.json).

On each OS the harness checked the downloaded files against pinned SHA-256 values, installed v0.6.3, then upgraded to v0.6.5 on the same profile. It checked the running version, saved an Alt+Shift+V shortcut and a parameterized workflow, and replayed that workflow with a different title after upgrading. All three profiles retained the shortcut and workflow, reported the offline speech pack ready and completed the Practice Canvas replay. This tested manual installation. It did not exercise the in-app updater or speech recognition.

| Runner and installer | Observed result |
| --- | --- |
| [Ubuntu 24.04 x64, DEB](https://github.com/Valen-Team/open-skydive/actions/runs/51943795640/job/160600099976) | APT upgraded the installed package. Both launches used Xvfb on Linux. |
| [Windows Server 2025 x64, NSIS](https://github.com/Valen-Team/open-skydive/actions/runs/51943795640/job/160600099994) | Both EXEs returned `NotSigned`. The v0.6.5 SHA-256 was `f7e62d4bdbe3251323bd184fa784a5b6920e1af91a9afb38a780d279016ec138`. A signed release is still needed to compare Authenticode, the signing job digest and the published manifest. |
| [macOS 15 arm64, PKG and DMG](https://github.com/Valen-Team/open-skydive/actions/runs/51945319104/job/160604848884) | The [first attempt](https://github.com/Valen-Team/open-skydive/actions/runs/51943795640/job/160600099568) stopped at the unsigned v0.6.3 PKG. The retry used that pinned package as the upgrade baseline. The v0.6.5 PKG and DMG each passed signature, stapled ticket and Gatekeeper assessment. The installed PKG app and the copy from the mounted DMG each passed code verification, Gatekeeper, launch and replay. The upgrade used PKG. Interactive first launch from a browser download was untested. |

### Installed update checks

The [update harness](https://github.com/Valen-Team/open-skydive/blob/9ae09be778c02e249fc61046c3b057a0a4462f51/tools/upgrade-check.mjs) called the installed application's update check before and after upgrading. Each guest kept a disposable profile with Alt+Shift+V and a saved workflow. The practice replay changed the title to “Old Forest” before the upgrade and “Green Valley” after it. All three guests reported the offline speech pack ready on both versions.

| System | v0.6.3 checking for v0.6.5 | After manual upgrade |
| --- | --- | --- |
| [Ubuntu 24.04 x64](https://github.com/Valen-Team/open-skydive/actions/runs/51956847048/job/160641009379) | The installed DEB reported `available` with no in-place installation. | After APT replaced the package, v0.6.5 reported `up-to-date`. |
| [macOS 15 arm64](https://github.com/Valen-Team/open-skydive/actions/runs/51956847048/job/160641009286) | The PKG installation reported `available` with no in-place installation. | Both the PKG upgrade and a separate copy from the DMG reported `up-to-date`. The v0.6.5 packages passed signature, ticket and Gatekeeper checks. |
| [Windows Server 2025 x64](https://github.com/Valen-Team/open-skydive/actions/runs/51956847048/job/160641008948) | The updater downloaded the release EXE and reported `ready`. Its SHA-256 matched the published file above. Authenticode returned `NotSigned`. | After running the NSIS installer, v0.6.5 reported `up-to-date`. |

A [separate Ubuntu 24.04 DEB upgrade](https://github.com/Valen-Team/open-skydive/actions/runs/51955675175/job/160637351268) ran both versions as native Wayland clients under GNOME Shell 46.0 nested on Xvfb. Both launches reported an empty `DISPLAY`, `WAYLAND_DISPLAY=wayland-test` and `--ozone-platform=wayland`. APT unpacked v0.6.5 over v0.6.3. The shortcut, saved workflow, pack and replay passed again. This covers a virtual desktop.

### Windows in-app installation

The [first attempt](https://github.com/Valen-Team/open-skydive/actions/runs/51957469568/job/160642952574) lost the Playwright process handle during cleanup. On [retry](https://github.com/Valen-Team/open-skydive/actions/runs/51957923089/job/160644404861) the old process exited with code 0 but the staged installer remained. A [diagnostic run](https://github.com/Valen-Team/open-skydive/actions/runs/51958696495/job/160646771759) confirmed the expected hash with Windows PowerShell. After 100 seconds plus a six-second grace period, the helper file remained, the registry still showed 0.6.3 and no main process was running at the installed path.

A [standalone launch](https://github.com/Valen-Team/open-skydive/actions/runs/51959284836/job/160648604004) of the installed v0.6.3 executable reproduced the failure without Playwright's Electron launcher. The harness connected to its disposable profile over loopback. The app downloaded the pinned v0.6.5 installer, returned `ready` and exited normally after the update request. The helper and staged EXE remained, the installed version was still 0.6.3 and no restarted process was observed.

The [source updater check](https://github.com/Valen-Team/open-skydive/actions/runs/51959867057/job/160650439830) used the updater from [f0600e7](https://github.com/Valen-Team/open-skydive/blob/f0600e70264531381933405dffb252ab15205512/desktop/updater.mjs) after closing the installed v0.6.3 app. It passed the old PID, executable and profile to the updater and observed the real helper's exit. The helper returned 0, but both files remained and the registry still showed 0.6.3. A successful process exit alone cannot verify installation.

In the [startup comparison](https://github.com/Valen-Team/open-skydive/actions/runs/51960189523/job/160651461073), a short PowerShell script only had to write a marker file. All six processes exited with code 0. None of the four detached launches wrote the file, including runs that changed window visibility or captured output. Both non-detached launches wrote it. The accompanying detached installer attempt failed again. In the [first fix attempt](https://github.com/Valen-Team/open-skydive/actions/runs/51960521614/job/160652493306), launching PowerShell without detaching it still left the registry at 0.6.3 after Electron exited.

The [two-process trial](https://github.com/Valen-Team/open-skydive/actions/runs/51961186049/job/160654605199) replaced only the updater module in a disposable v0.6.3 installation. A short-lived launcher started an independent worker before Electron quit. The registry changed to 0.6.5, a replacement process appeared and replay passed. The job still failed. When the test suite ran the worker directly with a modified dummy file, Windows PowerShell could not find `Get-FileHash`. This prevented the test from verifying a checksum mismatch.

The [Windows Server 2025 retest](https://github.com/Valen-Team/open-skydive/actions/runs/51961486406/job/160655542606) used the [candidate updater](https://github.com/Valen-Team/open-skydive/blob/bad6a6c1cc6275fc93c2fef4f8b3cb048b49bd8d/desktop/updater.mjs) with a streaming .NET SHA-256 check. Only that module was replaced in the disposable v0.6.3 installation. After the in-app request the original process exited with code 0, the helper and staged installer disappeared, the registry showed 0.6.5 and one main process appeared at the installed path. An independent launch verified v0.6.5, the saved shortcut and workflow, the ready speech pack, a completed replay and an `up-to-date` result. All nine updater tests passed, including explicit rejection of a changed dummy file.

This verifies the candidate on the hosted system. The automatic restart check counted a process. Only the independent launch checked the UI. Existing downloads retain their original updater. Until a release includes the fix, use the [manual upgrade](#installed-update-checks) if the old app exits without installing the new version. The Windows EXE still needs a signed release for the Authenticode comparison.

## Windows UI Automation · [#144](https://github.com/Valen-Team/open-skydive/issues/144)

The [native reader job](https://github.com/Valen-Team/open-skydive/actions/runs/51944624350/job/160602702543) used one 1024 × 768 display at 100% on Windows Server 2025, build 26100. A disposable Electron window contained two Save buttons in separate panels and a password field. An [initial attempt](https://github.com/Valen-Team/open-skydive/actions/runs/51944404718/job/160602028356) returned `window_unconfirmed`. The retry explicitly focused the fixture.

The snapshot found both buttons and protected the password value (139.06 ms). The first target matched (49.25 ms), failed when disabled (8.04 ms), matched when re-enabled (49.43 ms) and failed after movement (`outside_window`, 0.23 ms). This was a reader probe with no input dispatch. The 33 automated cases cover simulated configurations including mixed scaling. A pending approval across two differently scaled displays on Windows 10 or 11, Settings and elevated-window checks still need a suitable desktop.

The [installed v0.6.5 run](https://github.com/Valen-Team/open-skydive/actions/runs/51946588665/job/160608837330) used a fresh profile on the same runner type with Single vision, local reading on, metadata sharing off and Ask every time. The app identified both Save buttons and one protected region (54.16 ms). After `click 1` opened review for the first Save, the fixture disabled it. On approval the app cancelled the action because the target had changed. The form recorded zero pointer-down and click events. In Guide only, the loopback model received one image, no shared control list and no plaintext password. Its fixed response produced an overlay. Marker accuracy and password handling in history were untested.

The [v0.6.5 repeat on Windows Server 2025](https://github.com/Valen-Team/open-skydive/actions/runs/51955941129/job/160638175894) on the same single-display configuration opened a fresh approval for each change to the first Save button. Disabling the button, moving its window or covering the button all cancelled the click. Neither Save received a pointer-down or click. A second window behind the original target recorded zero events at the old position. The installed snapshot took 60.73 ms. A separate reader probe took 185.52 ms for the snapshot and 37.15 ms for the first hit test. The [initial attempt](https://github.com/Valen-Team/open-skydive/actions/runs/51955675175/job/160637351118) stopped because the test did not recognize the valid refusal reason `context_mismatch`.

In Guide only, a loopback response aimed at a known canvas position placed the mark within 1 DIP of its center on each axis. The panel states and subsequent request contained no plaintext test password. After sharing ended, a local title edit completed without another request or fixture click. This checks coordinate mapping and the observed messages. It does not test model accuracy or all stored history.

The [source repeat at 76f835a](https://github.com/Valen-Team/open-skydive/actions/runs/51956368546/job/160639506651) passed the three approval cases, canvas and shutdown checks. The English panel showed the numbered commands in English. The [mixed-DPI regression](../tests/ax-windows.test.mjs) additionally moved a simulated window from 150% to 200% while approval was pending. The original approval failed with `outside_window` before UIA looked up the stale point. No input was dispatched. Windows 10/11 with two physical displays, Settings and elevated windows remain open.

## Offline speech · [#226](https://github.com/Valen-Team/open-skydive/issues/226)

One Apple M2 running macOS 26.7.3 replayed the same 12 generated utterances through the source for each version. The offline `zh-en` Zipformer pack ran at normal speed. System voices Tingting and Samantha used `say -r 145` and `-r 175`. Each 16 kHz mono PCM file had one second of leading and three seconds of trailing silence. The harness sent 20 ms frames through `Speech`, `SpeechTurns.local` and `planLocal` with fictional theme coordinates. A pass required exactly one expected event. A cancellation required an explicit stop. No user input or approval was dispatched.

| Utterance | Expected event | [v0.6.3](https://github.com/Valen-Team/open-skydive/tree/baac9c78d7b8548471b0e924d04d9b45ebc40e1c) | [v0.6.5](https://github.com/Valen-Team/open-skydive/tree/ce9790ef7c856a74e2f2f439c101488500f8fa51) | 363579f |
| --- | --- | --- | --- | --- |
| 把配色改成日落，不对，改成森林 | Forest | 0/2 | 2/2 | 2/2 |
| Click Sunset, actually click Forest | Forest | 1/2 | 1/2 | 2/2 |
| 把配色改成日落，算了取消 | Stop | 0/2 | 2/2 | 2/2 |
| 把配色改成日落，别改了 | Stop | 0/2 | 0/2 | 2/2 |
| Click Sunset, cancel | Stop | 0/2 | 2/2 | 2/2 |
| Change the color to Sunset | Sunset | 2/2 | 2/2 | 2/2 |
| **All trials** | | **3/12** | **9/12** | **12/12** |

v0.6.3 proposed Sunset four times in error and left four cancellations unresolved. v0.6.5 proposed Sunset twice for “别改了”. Both releases split the slower English correction into an unresolved fragment followed by Forest. The current source handled the transcribed “Clicks on set actually click forest” as a single correction.

Engine construction took 1,539 / 1,714 / 2,482 ms in version order (one sample each, cache state uncontrolled). On 363579f the expected event arrived a median 1,466 ms after the end of the generated sample in the audio stream (nearest-rank p95 1,604 ms, n = 12). Frames were fed offline. These offsets cannot measure real-time proposal or execution latency.

A separate macOS fake-device attempt produced no transcript in three trials and was stopped during a fourth. None counted as a successful cancellation. All 301 local tests of follow-up, interruption, paused UI, provider event handling, editor recovery and voice guards passed with simulated inputs. The [four-turn Qwen Live case](https://github.com/Valen-Team/open-skydive/blob/363579f215d4f8230b27315b9d00014f39de0a84/tests/qwen-live.test.mjs#L325-L428) used Ask every time. One Completed proposal was cancelled, no click occurred during the answer or correction, and one approved Active click executed after Continue. The editor fixtures exercised interrupted typing and manual edits separately from this provider test.

### Human microphone on macOS

One speaker used the built-in microphone on an Apple silicon Mac running macOS 26.7.3. The installed v0.6.5 release ran first, then a locally staged build of [9e54f4e](https://github.com/Valen-Team/open-skydive/tree/9e54f4e2308464af65842edf58df54708f89a009). Each used a separate profile, the same verified offline `zh-en` pack, Mandarin language preference, toggle listening and local Practice Canvas commands without desktop approvals. The speaker read the six prompts in order, five times on the release and four times on the later build.

Each trial started on Sea. A stop required one explicit stop without a color change. A correction required one change straight to Forest and a completion event. Errors always failed. Observation continued for about 1.55 seconds after the first terminal event. The last two columns give median milliseconds from the last above-threshold microphone sample to the visible change or stop, with successful sample counts in parentheses. This proxy cannot measure proposal latency. The groups are too small for a useful p95.

| Prompt | Expected | v0.6.5 | 9e54f4e | v0.6.5 ms (n) | 9e54f4e ms (n) |
| --- | --- | --- | --- | --- | --- |
| 把配色改成日落 | Sunset | 4/5 | 4/4 | 1554 (4) | 1981 (4) |
| 把配色改成日落，算了取消 | Stop | 2/5 | 4/4 | 1455 (2) | 1934 (4) |
| 把配色改成日落，别改了 | Stop | 0/5 | 4/4 | — | 1956 (4) |
| 把配色改成日落，不对，改成森林 | Forest | 5/5 | 4/4 | 1673 (5) | 2095 (4) |
| Click Sunset, cancel | Stop | 1/5 | 4/4 | 1336 (1) | 1700 (4) |
| Click Sunset, actually click Forest | Forest | 0/5 | 0/4 | — | — |
| **All trials** | | **12/30** | **20/24** | | |

On v0.6.5, 10 of 15 cancellation attempts and 3 of 10 corrections selected Sunset. On 9e54f4e none did. All four failures on that build were English corrections that left Sea unchanged with an error. The last trial matched the words “for rest” in a partial transcript and reported an unsupported local command. The first three failures lack enough transcript evidence to assign the same cause. No audio or full transcripts were retained. The speaker read each prompt again, so timing and delivery may differ.

No optional Qwen3-ASR or network sessions with Gemini Live, OpenAI Realtime or Qwen Live ran in this comparison. Cold startup, interruption-to-stop, last input, approval delay and verified desktop task completion remain unmeasured.

### Microphone interruptions in a macOS test window

One speaker used a MacBook Air (M2, 16 GB, macOS 26.7.3) with the built-in microphone and a locally instrumented source build of [74979d7](https://github.com/Valen-Team/open-skydive/tree/74979d7c476b4c3a4178b43d44659dfe0a73d172). The app used the cached offline `zh-en` pack, Mandarin preference and toggle listening for both languages. The app handled speech, follow-ups, approval state and recovery. A local driver planned a fixed set of actions, approved each allowed step under Ask every time and operated real controls inside an isolated Electron window. It also simulated a manual title edit. No external apps or delivery services were connected.

**Filters.** Ask for Completed, approve opening Filters and interrupt the pending selection with a progress question. In all four trials the old approval cleared. There were zero new Completed proposals after interruption, zero Completed clicks and zero clicks during the answer.

| Spoken correction after the question | Finished | Observed result |
| --- | --- | --- |
| 改成进行中，然后继续 | 0/2 | Both stayed paused. Both keyword logs contained 进行中 and 继续. |
| 改成进行中, then 继续 in a separate turn | 1/1 | The second turn replaced the first Active proposal. One approved Active click. |
| Use active instead and continue | 1/1 | One approved Active click. |

**Draft.** Start a 19-character fictional body, interrupt typing, change the title and refocus the body before asking to resume. The first driver stopped after all four interruptions because it expected a specific speech routing label. Typing paused at 4 and 7 characters in Mandarin and 4 and 6 in English. Neither English keyword log confirmed “Pause”. These four trials ended before recovery.

The repeat checked the paused state and interrupted input directly. “输入正文 / 暂停 / 继续” stopped at 4 characters and “Type the body / Please wait / Resume” at 2. Both finished with the exact body, no repeated characters, the changed title intact and zero send events. The driver verified the focused text field and caret before approving the missing suffix. The [native verifier](https://github.com/Valen-Team/open-skydive/blob/74979d7c476b4c3a4178b43d44659dfe0a73d172/desktop/main.mjs#L1132) runs only on Windows. In a separate **injected-text control** without the test verifier, one resume left recovery uncertain and paused at 3 of 19 characters, preserving the edited title.

**Timing.** Values are median milliseconds (sample count). The first and last microphone samples above RMS 0.016 approximate speech boundaries. Input offsets are signed relative to interruption onset. One English trial inserted four characters after onset, the last at +1,588 ms. All six drafts stopped writing by the paused state.

| Interval | Filters | Draft |
| --- | ---: | ---: |
| Initial speech end to first proposal (open Filters or type) | 1,844.5 (4) | 1,675 (6) |
| Interruption onset to paused state | 1,066 (4) | 962.5 (6) |
| Last input before pause relative to onset | −2,021.5 (4) | −219 (6) |
| Proposal to scripted approval, approved steps only | 828.5 (6) | 1,624 (8) |
| Final speech end to verified completion in the window | 2,728 (2) | 3,605.5 (2) |

The driver paced typing and approvals. These samples are too small for p95. Cold startup and audio stop time were unavailable with a warmed cache and playback disabled. The two tasks lack a same-device v0.6.3 versus v0.7.0 comparison, native macOS typing verification and runs with local Qwen3-ASR, Gemini Live, OpenAI Realtime or Qwen Live.

### Installed Practice Canvas

A separate [Ubuntu 24.04 run](https://github.com/Valen-Team/open-skydive/actions/runs/51946063878/job/160607205643) fed eSpeak NG audio through Chromium's fake microphone to the installed v0.6.5 DEB. Each trial started with the Sea theme. The English positive control changed to Sunset. All four Mandarin trials ended in an error with the theme unchanged, including both rates of “算了取消”. The measurement job completed, but an unchanged theme with an error does not count as a successful cancellation.

The [diagnostic repeat](https://github.com/Valen-Team/open-skydive/actions/runs/51946391430/job/160608214867) passed the English positive control again. All six Mandarin inputs failed, including a plain request for Sunset. For “把配色改成日落，算了取消” at rate 145 the last partial transcript was “one”. At 175 it was “U four f, I'm for free, I want”. No final transcript was exposed to the test listener. These failures include recognition problems, so this run cannot isolate the cancellation logic. The synthetic results above do not establish how a human microphone trial would behave.

### Replaying Mandarin on Linux

The [same-WAV comparison](https://github.com/Valen-Team/open-skydive/actions/runs/51952203879/job/160626391138) exposed a problem in the input audio. On Ubuntu 24.04, `espeak-ng -v cmn -q -x '把配色改成日落'` switched to English phonemes and pronounced tone numbers as words. The bundled recognizer produced English even when it received that WAV directly, bypassing Chromium. This explains the failed synthetic control. It does not establish a Linux microphone defect.

[The replay tool](../tools/check-linux-speech.mjs) uses Kokoro v1.1-zh with the Mandarin lexicon and retains eSpeak NG for the English control. It passes the same 16 kHz mono WAV first to the bundled recognizer in 20 ms frames and then to the installed app through Chromium's fake microphone. The direct path requires one matching final transcript, ignoring case, spaces and punctuation. Each canvas trial starts on Sea in a new profile. Cancellation requires an explicit stop with no errors or theme changes, including transient changes. Corrections must select Forest without first selecting Sunset.

The [first run with Mandarin audio](https://github.com/Valen-Team/open-skydive/actions/runs/51953407683/job/160630142741) passed six of seven trials. The direct transcript contained “不对改成森林”. The microphone's last partial contained “部队改成森林” and the canvas selected Sunset. The practice planner now accepts the homophone only in a spoken theme correction with two known swatches. An incomplete or ambiguous replacement rejects the request. This leaves dictation and desktop control unchanged.

The [Ubuntu 24.04 DEB retest](https://github.com/Valen-Team/open-skydive/actions/runs/51954019158/job/160632139544) at `cbd59d9` passed 7/7. The English and Mandarin controls each selected Sunset once. “算了取消” at 1× and 1.2×, its unpunctuated 1× variant and “别改了” each produced one stop and no theme changes. “不对，改成森林” selected Forest once. The last microphone partial in that trial contained “不对”. A [session regression](../tests/session.test.mjs) separately replays the earlier “部队” transcript. These synthetic samples cannot measure human recognition accuracy or real microphone latency.

To repeat on a disposable Ubuntu desktop, install the DEB built from this checkout with the bundled `zh-en` pack. Install Node 24, Xvfb, xauth, SoX and eSpeak NG. Run from the repository root. The test synthesizer stays outside the application.

```sh
set -eu
npm ci --ignore-scripts --no-fund --no-audit
work=$(mktemp -d)
model=kokoro-int8-multi-lang-v1_1
curl -fLsS "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/$model.tar.bz2" -o "$work/tts.tar.bz2"
echo "259c9c8bc906d6078e4e0570421885dabb68b539c2f970fcbb890a58eeaf3e9c  $work/tts.tar.bz2" | sha256sum -c -
tar -xjf "$work/tts.tar.bz2" -C "$work"
SKYDIVE_SPEECH_WARMUP=0 SKYDIVE_TEST_KOKORO="$work/$model" xvfb-run -a node tools/check-linux-speech.mjs
```

## Native Wayland · [#196](https://github.com/Valen-Team/open-skydive/issues/196)

The [Ubuntu 24.04 test](https://github.com/Valen-Team/open-skydive/actions/runs/51946391430/job/160608215123) used a native GTK 3 window under KWin 5.27.11 nested on an isolated Xvfb display. The GTK backend and display socket were Wayland. The source probe configured Guide only, local reading on and metadata sharing off. Three AT-SPI reads identified two Save buttons and a protected region without the password value (17.03 / 5.53 / 4.05 ms). The fixture swapped panels before the first hit test. Both the app's local access layer and the worker refused hit tests with `wayland_occlusion_unverified`. Disabling reading returned `local_ax_disabled`.

The KDE portal (5.27.11, ScreenCast v5) granted one monitor stream and zero input devices. PipeWire timed out on the first frame, [even with an actively changing form](https://github.com/Valen-Team/open-skydive/actions/runs/51946722614/job/160609254370). A [Weston-backed retry](https://github.com/Valen-Team/open-skydive/actions/runs/51946854971/job/160609656946) logged a missing DRM render node and a KWin crash during portal startup. These failures occurred before the packaged guide test. The 16 local Wayland tests passed, including simulated revocation and capture mapping. They cannot establish that the desktop received real frames.

The [first GNOME Shell 46 run](https://github.com/Valen-Team/open-skydive/actions/runs/51947207322/job/160610749038) reported `window_ambiguous` during active-window discovery. The reader declined to select a window. That run reached the screen chooser without completing authorization.

The [GNOME retry](https://github.com/Valen-Team/open-skydive/actions/runs/51947577352/job/160611902889) granted one stream with no input devices. The helper captured a nonblank 1280 × 800 BGRA frame and refused a new frame after close (`closed`). Active-window discovery still reported `window_ambiguous`. The packaged app returned a switch and a button instead of the expected pair of Save buttons. It refused a hit test with `wayland_occlusion_unverified`. The loopback model received an image. The harness could not verify an overlay and lost the panel before it could check shutdown.

The [next GNOME run](https://github.com/Valen-Team/open-skydive/actions/runs/51947876181/job/160612852682) isolated the fixture by starting only GNOME Shell with `NO_AT_BRIDGE=1`. The GTK target remained on the active accessibility bus. All three direct reads found two Save buttons and one protected region. The helper captured a frame and refused another after close. With local reading off, the packaged app sent an image to the loopback service and reached the done state. The harness did not confirm a visible mark and the process exited with `SIGTRAP` when the harness requested desktop mode off.

A [passive observation](https://github.com/Valen-Team/open-skydive/actions/runs/51951709106/job/160624860758) reproduced the trap before the harness requested shutdown. The main process crashed in Chromium's `ui::XdgSurface::SetWindowGeometry` after the overlay reappeared. Keeping the Wayland surface mapped [prevented the crash](https://github.com/Valen-Team/open-skydive/actions/runs/51952154837/job/160626237651).

The [packaged retest on GNOME Shell 46](https://github.com/Valen-Team/open-skydive/actions/runs/51952769195/job/160628150617) at `5919c7a` waited for the renderer to hide the ink before capture. The portal probe obtained one 1280 × 800 stream with zero input devices. With local reading on, the app saw both Save buttons and a protected region, withheld the password value and refused a hit test after the form moved. With reading off, the loopback service received one image and no shared control list. The mark was visible again after capture and the panel remained open five seconds later. Leaving desktop mode produced no additional images or clicks, and the process exited with code 0. The [X11 run](https://github.com/Valen-Team/open-skydive/actions/runs/51952769195/job/160628150354) also passed. This verifies the mark's DOM bounds and window visibility on a nested desktop. Physical display placement and the KDE portal remain unverified.
