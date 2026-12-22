# Renders text with a voice that is already installed in Windows, and writes the time of every word.
# Input: a JSON file with [{ "text", "wav", "json" }, ...]
param([string]$Jobs, [string]$Voice = 'Microsoft Mark', [double]$Rate = 0.98)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
[void][Windows.Media.SpeechSynthesis.SpeechSynthesisStream, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$synth.Voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -eq $Voice } | Select-Object -First 1
$synth.Options.IncludeWordBoundaryMetadata = $true
$synth.Options.SpeakingRate = $Rate
foreach ($job in (Get-Content -Raw -Encoding UTF8 $Jobs | ConvertFrom-Json)) {
  $task = $asTask.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream]).Invoke($null, @($synth.SynthesizeTextToStreamAsync($job.text)))
  $task.Wait(); $stream = $task.Result
  $in = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream)
  $out = [System.IO.File]::Create($job.wav); $in.CopyTo($out); $out.Close()
  $cues = foreach ($c in $stream.TimedMetadataTracks[0].Cues) { , @($c.StartPositionInInput, [math]::Round($c.StartTime.TotalSeconds, 3), $c.Text) }
  ConvertTo-Json -Compress -InputObject @($cues) | Out-File -Encoding utf8 $job.json
}
