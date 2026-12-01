param(
  [Parameter(Mandatory)] [string] $Pdf,
  [Parameter(Mandatory)] [string] $OutDir,
  [int] $First = 1,
  [int] $Last = 0,
  [int] $Width = 1100
)
# Render PDF pages to PNG with the built-in Windows.Data.Pdf API (no extra software).
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Wait-Op($op, [Type] $type) {
  $t = $asTaskGeneric.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(-1) | Out-Null; $t.Result
}
function Wait-Action($act) {
  $m = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' } | Select-Object -First 1
  $t = $m.Invoke($null, @($act)); $t.Wait(-1) | Out-Null
}

New-Item -ItemType Directory -Force $OutDir | Out-Null
$file = Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync((Resolve-Path $Pdf).Path)) ([Windows.Storage.StorageFile])
$doc = Wait-Op ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($file)) ([Windows.Data.Pdf.PdfDocument])
if ($Last -le 0 -or $Last -gt $doc.PageCount) { $Last = $doc.PageCount }
"pages: $($doc.PageCount)"
for ($i = $First; $i -le $Last; $i++) {
  $page = $doc.GetPage($i - 1)
  $opts = New-Object Windows.Data.Pdf.PdfPageRenderOptions
  $opts.DestinationWidth = $Width
  $mem = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
  Wait-Action ($page.RenderToStreamAsync($mem, $opts))
  $net = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($mem.GetInputStreamAt(0))
  $out = [System.IO.File]::Create((Join-Path $OutDir ("p{0:D3}.png" -f $i)))
  $net.CopyTo($out); $out.Close(); $net.Close(); $page.Dispose()
}
"rendered $First..$Last"
