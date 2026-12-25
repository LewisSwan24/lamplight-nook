import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * A text read into a sound file by the voices Windows has (plan-2.1.md K290): nothing leaves the computer, and nothing is paid. The
 * words go through a file, never through the command line.
 */
const LONGEST_MS = 10 * 60_000;
const NO_VOICE = 3;
const SCRIPT = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$v = $s.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -like ($env:NOOK_LANG + '*') } | Select-Object -First 1
if (-not $v) { exit ${NO_VOICE} }
$s.SelectVoice($v.VoiceInfo.Name)
$s.Rate = [int]$env:NOOK_RATE
$f = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
$s.SetOutputToWaveFile($env:NOOK_OUT, $f)
$s.Speak([System.IO.File]::ReadAllText($env:NOOK_IN, [System.Text.Encoding]::UTF8))
$s.Dispose()
`;

/** `speed`: 0.5 to 2, as the reading aloud in the settings has it. */
export async function recordAloud(text: string, to: string, lang: string, speed: number): Promise<'done' | 'noVoice'> {
  const dir = mkdtempSync(join(tmpdir(), 'lamplight-aloud-'));
  try {
    const from = join(dir, 'words.txt');
    writeFileSync(from, text, 'utf8');
    const env = { ...process.env, NOOK_IN: from, NOOK_OUT: to, NOOK_LANG: lang.slice(0, 2), NOOK_RATE: String(Math.max(-5, Math.min(5, Math.round(Math.log2(speed) * 5)))) };
    return await new Promise((done, fail) => {
      execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(SCRIPT, 'utf16le').toString('base64')], { env, windowsHide: true, timeout: LONGEST_MS }, (err) => {
        if (!err) return done('done');
        if (err.code === NO_VOICE) return done('noVoice');
        // Half a recording is of no use to anyone.
        rmSync(to, { force: true });
        fail(err);
      });
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
